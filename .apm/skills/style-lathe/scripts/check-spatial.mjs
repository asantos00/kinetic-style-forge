import { readFileSync } from 'node:fs';

const usage = 'Usage: node scripts/check-spatial.mjs <spatial-evidence.json>';
const require = (condition, label, message) => { if (!condition) throw new Error(`${label}: ${message}`); };
const has = (record, key) => Object.hasOwn(record, key);
function record(value, label, keys) {
  require(value !== null && typeof value === 'object' && !Array.isArray(value), label, 'expected an object');
  if (keys) for (const key of Object.keys(value)) require(keys.includes(key), label, `unknown field ${key}`);
  return value;
}
function list(value, label, minimum = 1) {
  require(Array.isArray(value) && value.length >= minimum, label, `expected a list with at least ${minimum} item(s)`);
  return value;
}
function name(value, label) {
  require(typeof value === 'string' && value.trim() !== '', label, 'expected a non-blank name');
}
function number(value, label) {
  require(Number.isFinite(value), label, 'expected a finite number');
  return value;
}
function threshold(value, label, allowZero = false) {
  number(value, label);
  require(allowZero ? value >= 0 : value > 0, label, allowZero ? 'expected a non-negative number' : 'expected a positive number');
  return value;
}
function vector(value, size, label) {
  require(Array.isArray(value) && value.length === size, label, `expected ${size} coordinates`);
  value.forEach((v, i) => number(v, `${label}[${i}]`));
  return value;
}
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

function checkSpatial(evidence) {
  record(evidence, 'evidence', ['source', 'poses', 'projection', 'overlaps']);
  name(evidence.source, 'source');
  const counts = { projection: 0, overlap: 0, contact: 0 };
  const failures = [];
  const poses = new Map();
  let previous = -1;
  let projection;
  if (has(evidence, 'projection')) {
    projection = record(evidence.projection, 'projection', ['maxError', 'basis']);
    threshold(projection.maxError, 'projection.maxError', true);
    if (has(projection, 'basis')) {
      record(projection.basis, 'projection.basis', ['origin', 'x', 'y', 'z']);
      for (const key of ['origin', 'x', 'y', 'z']) vector(projection.basis[key], 2, `projection.basis.${key}`);
    }
  }

  const poseList = list(evidence.poses, 'poses', 3);
  for (const [index, rawPose] of poseList.entries()) {
    const path = `poses[${index}]`;
    const pose = record(rawPose, path, ['id', 'at', 'points', 'parts', 'contacts']);
    name(pose.id, `${path}.id`);
    number(pose.at, `${path}.at`);
    const label = `pose ${JSON.stringify(pose.id)} (at ${pose.at})`;
    require(!poses.has(pose.id), path, `duplicate pose ID ${JSON.stringify(pose.id)}`);
    require(pose.at > previous && pose.at >= 0 && pose.at <= 1, `${path}.at`, 'expected strictly increasing progress from 0 to 1');
    if (index === 0 || index === poseList.length - 1) {
      require(pose.at === (index === 0 ? 0 : 1), `${path}.at`, 'first and last poses must be at 0 and 1');
    }
    previous = pose.at;
    poses.set(pose.id, pose);

    if (projection) {
      const basis = projection.basis;
      for (const [i, point] of list(pose.points, `${label}.points`).entries()) {
        const path = `${label}.points[${i}]`;
        record(point, path, ['id', 'screen', basis ? 'local' : 'expected']);
        name(point.id, `${path}.id`);
        const measured = vector(point.screen, 2, `${path}.screen`);
        let expected;
        if (basis) {
          const [x, y, z] = vector(point.local, 3, `${path}.local`);
          expected = basis.origin.map((v, axis) => v + x * basis.x[axis] + y * basis.y[axis] + z * basis.z[axis]);
        } else {
          expected = vector(point.expected, 2, `${path}.expected`);
        }
        const error = number(distance(measured, expected), `${path} error`);
        counts.projection++;
        if (error > projection.maxError) {
          failures.push(`${label} projection ${JSON.stringify(point.id)}: measured [${measured}], expected [${expected}]; error ${error} > ${projection.maxError}. Check the shared camera/basis and viewport, then apply part motion in common assembly coordinates before projecting.`);
        }
      }
    } else {
      require(!has(pose, 'points'), label, 'points need a top-level projection check');
    }

    if (has(pose, 'parts')) {
      require(has(evidence, 'overlaps'), label, 'parts need a top-level overlaps check');
      for (const [id, part] of Object.entries(record(pose.parts, `${label}.parts`))) {
        const path = `${label}.parts[${JSON.stringify(id)}]`;
        name(id, path);
        record(part, path, ['bounds', 'rank']);
        const [left, top, right, bottom] = vector(part.bounds, 4, `${path}.bounds`);
        require(left < right && top < bottom, path, 'bounds must have left < right and top < bottom');
        if (has(part, 'rank')) number(part.rank, `${path}.rank`);
      }
    }

    if (has(pose, 'contacts')) {
      for (const [i, contact] of list(pose.contacts, `${label}.contacts`).entries()) {
        const path = `${label}.contacts[${i}]`;
        record(contact, path, ['id', 'space', 'a', 'b', 'maxGap', 'minGap']);
        name(contact.id, `${path}.id`);
        const dimensions = contact.space === 'screen' ? 2 : 3;
        require(['screen', 'assembly'].includes(contact.space), `${path}.space`, 'expected screen or assembly');
        const closing = has(contact, 'maxGap');
        require(closing !== has(contact, 'minGap'), path, 'set exactly one of maxGap (contact) or minGap (clearance)');
        const field = closing ? 'maxGap' : 'minGap';
        const limit = threshold(contact[field], `${path}.${field}`, closing);
        const gap = number(distance(vector(contact.a, dimensions, `${path}.a`), vector(contact.b, dimensions, `${path}.b`)), `${path} gap`);
        counts.contact++;
        if (closing ? gap > limit : gap < limit) {
          const advice = closing ? 'Derive the mating anchors from the same joint/stop; check transforms at this pose.' : 'Check the travel limit or offset so these anchors clear at this pose.';
          failures.push(`${label} contact ${JSON.stringify(contact.id)} (${contact.space}): gap ${gap}, expected ${closing ? '<=' : '>='} ${limit}. ${advice}`);
        }
      }
    }
  }

  if (has(evidence, 'overlaps')) {
    for (const [index, overlap] of list(evidence.overlaps, 'overlaps').entries()) {
      const path = `overlaps[${index}]`;
      record(overlap, path, ['parts', 'minArea', 'frontByPose']);
      require(Array.isArray(overlap.parts) && overlap.parts.length === 2, `${path}.parts`, 'expected two part names');
      const [a, b] = overlap.parts;
      name(a, `${path}.parts[0]`);
      name(b, `${path}.parts[1]`);
      require(a !== b, `${path}.parts`, 'expected distinct parts');
      const minArea = threshold(overlap.minArea, `${path}.minArea`);
      const fronts = record(overlap.frontByPose, `${path}.frontByPose`, [...poses.keys()]);
      for (const [id, pose] of poses) {
        const label = `pose ${JSON.stringify(id)} (at ${pose.at}) overlap ${JSON.stringify(a)} / ${JSON.stringify(b)}`;
        require(has(fronts, id), `${path}.frontByPose`, `missing pose ${JSON.stringify(id)}`);
        const front = fronts[id];
        require(front === null || front === a || front === b, label, 'frontByPose must name a part in the pair, or use null for no meaningful overlap');
        const parts = pose.parts;
        require(parts && has(parts, a) && has(parts, b), label, 'both parts need measured bounds');
        const [al, at, ar, ab] = parts[a].bounds;
        const [bl, bt, br, bb] = parts[b].bounds;
        const area = number(Math.max(0, Math.min(ar, br) - Math.max(al, bl)) * Math.max(0, Math.min(ab, bb) - Math.max(at, bt)), `${label} area`);
        if (front !== null) {
          for (const part of [a, b]) require(has(parts[part], 'rank'), label, `expected a measured front/back rank for ${JSON.stringify(part)}`);
        }
        counts.overlap++;
        if ((area >= minArea) !== (front !== null)) {
          const advice = front === null ? 'Check projected clearance and the measured bounds.' : 'Check the motion path, projection and measured bounds at this crossing.';
          failures.push(`${label}: intersection area ${area}, expected ${front === null ? '<' : '>='} ${minArea}. ${advice}`);
        } else if (front !== null) {
          const back = front === a ? b : a;
          if (parts[front].rank <= parts[back].rank) {
            failures.push(`${label}: expected ${JSON.stringify(front)} in front (rank ${parts[front].rank}) of ${JSON.stringify(back)} (rank ${parts[back].rank}); front rank must be greater. Fix the paint/depth order at this crossing, or measure separate patches if a single rank is not meaningful.`);
          }
        }
      }
    }
  }
  require(Object.values(counts).some(Boolean), 'evidence', 'include at least one projection, overlap or contact check');
  return { counts, failures };
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
} else if (args.length !== 1 || args[0].startsWith('--')) {
  console.error(usage);
  process.exitCode = 2;
} else {
  try {
    const { counts, failures } = checkSpatial(JSON.parse(readFileSync(args[0], 'utf8')));
    for (const failure of failures) console.error(failure);
    const coverage = Object.entries(counts).map(([kind, count]) => `${kind}: ${count || 'not checked'}`).join('; ');
    console.log(`Spatial witnesses ${failures.length ? `failed (${failures.length} mismatch(es))` : 'passed'} (${coverage}). Checks supplied measurements only, not the rendering.`);
    if (failures.length) process.exitCode = 1;
  } catch (error) {
    console.error(`Invalid spatial evidence (${args[0]}): ${error.message}`);
    process.exitCode = 2;
  }
}
