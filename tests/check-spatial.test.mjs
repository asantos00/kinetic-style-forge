import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const cli = fileURLToPath(new URL('../scripts/check-spatial.mjs', import.meta.url));
const doc = readFileSync(new URL('../references/spatial-holdouts.md', import.meta.url), 'utf8');
const example = () => JSON.parse(doc.match(/```json\n([\s\S]*?)\n```/)[1]);
const poses = () => [{ id: 'rest', at: 0 }, { id: 'between', at: 0.4 }, { id: 'answer', at: 1 }];
function run(evidence) {
  const dir = mkdtempSync(join(tmpdir(), 'style-lathe-spatial-'));
  try {
    const path = join(dir, 'measurements.json');
    writeFileSync(path, typeof evidence === 'string' ? evidence : JSON.stringify(evidence));
    return spawnSync(process.execPath, [cli, path], { cwd: dir, encoding: 'utf8' });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('check-spatial runs the documented basis, changing overlap and contact evidence', () => {
  const evidence = example();
  const passed = run(evidence);
  assert.equal(passed.status, 0, passed.stderr);
  assert.match(passed.stdout, /Spatial witnesses passed \(projection: 3; overlap: 3; contact: 2\)/);
  assert.match(passed.stdout, /supplied measurements only/);

  evidence.poses[1].points[0].screen[0] += 1;
  const failed = run(evidence);
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /pose "crossing".*projection "slide\.tip".*measured \[16,19\], expected \[15,19\]; error 1 > 0\.25.*shared camera\/basis/);
});

test('check-spatial supports independent projector witnesses and reports omitted families', () => {
  const evidence = { source: 'Fixed-camera screen witnesses', poses: poses(), projection: { maxError: 5 } };
  for (const pose of evidence.poses) {
    pose.points = [{ id: 'fixed datum', expected: [10, 10], screen: [13, 14] }];
  }
  const passed = run(evidence);
  assert.equal(passed.status, 0, passed.stderr);
  assert.match(passed.stdout, /projection: 3; overlap: not checked; contact: not checked/);

  evidence.poses[2].points[0].screen = [14, 14];
  const failed = run(evidence);
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /pose "answer".*"fixed datum".*expected \[10,10\]/);
});

test('check-spatial finds missing intermediate overlap and unexpected endpoint overlap', () => {
  const evidence = example();
  evidence.poses[1].parts.slide.bounds = [10, 18, 15, 21];
  evidence.poses[2].parts.slide.bounds = [17, 18, 21, 21];
  const failed = run(evidence);
  assert.equal(failed.status, 1);
  assert.match(failed.stdout, /failed \(2 mismatch\(es\)\)/);
  assert.match(failed.stderr, /pose "crossing".*"slide" \/ "guide".*area 0, expected >= 2.*motion path/);
  assert.match(failed.stderr, /pose "answer".*area 3, expected < 2.*projected clearance/);
});

test('check-spatial checks changing named order at overlapping poses and rejects tied ranks', () => {
  const evidence = example();
  const later = structuredClone(evidence.poses[1]);
  later.id = 'return crossing';
  later.at = 0.75;
  evidence.poses.splice(2, 0, later);
  evidence.overlaps[0].frontByPose[later.id] = 'guide';
  const reversed = run(evidence);
  assert.equal(reversed.status, 1);
  assert.match(reversed.stderr, /pose "return crossing".*expected "guide" in front \(rank 0\) of "slide" \(rank 1\).*paint\/depth order/);

  later.parts.guide.rank = 1;
  const tied = run(evidence);
  assert.equal(tied.status, 1);
  assert.match(tied.stderr, /front \(rank 1\) of "slide" \(rank 1\)/);

  later.parts.guide.rank = 2;
  const passed = run(evidence);
  assert.equal(passed.status, 0, passed.stderr);
  assert.match(passed.stdout, /overlap: 4/);
});

test('check-spatial measures clearance in screen space and contact gaps in assembly depth', () => {
  const evidence = { source: 'Two anchor readings from the probe', poses: poses() };
  evidence.poses[0].contacts = [{ id: 'pad / seat', space: 'screen', a: [0, 0], b: [3, 4], minGap: 5 }];
  evidence.poses[1].contacts = [{ id: 'pin / socket', space: 'assembly', a: [1, 2, 3], b: [1, 2, 4], maxGap: 1 }];
  const passed = run(evidence);
  assert.equal(passed.status, 0, passed.stderr);
  assert.match(passed.stdout, /projection: not checked; overlap: not checked; contact: 2/);

  evidence.poses[0].contacts[0].b = [0, 4];
  evidence.poses[1].contacts[0].b = [1, 2, 5];
  const failed = run(evidence);
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /pose "rest".*"pad \/ seat" \(screen\): gap 4, expected >= 5.*travel limit/);
  assert.match(failed.stderr, /pose "between".*"pin \/ socket" \(assembly\): gap 2, expected <= 1.*same joint\/stop/);
});

test('check-spatial rejects invalid input instead of silently skipping requested checks', () => {
  const noMiddle = example();
  noMiddle.poses.splice(1, 1);
  const badProgress = example();
  badProgress.poses[1].at = 1;
  const noFront = example();
  delete noFront.overlaps[0].frontByPose.crossing;
  const noRank = example();
  delete noRank.poses[1].parts.slide.rank;
  const badBounds = example();
  badBounds.poses[1].parts.slide.bounds = [14, 18, 14, 21];
  const ambiguous = example();
  ambiguous.poses[1].contacts[0].minGap = 2;
  for (const [invalid, error] of [
    [noMiddle, /poses: expected a list with at least 3/],
    [badProgress, /strictly increasing progress/],
    [noFront, /frontByPose: missing pose "crossing"/],
    [noRank, /measured front\/back rank for "slide"/],
    [badBounds, /parts\["slide"\].*bounds must have/],
    [ambiguous, /set exactly one of maxGap .* or minGap/],
    [{ source: 'Nothing measured', poses: poses() }, /include at least one/],
    ['{', /Invalid spatial evidence/],
  ]) {
    const failed = run(invalid);
    assert.equal(failed.status, 2, failed.stderr);
    assert.match(failed.stderr, error);
    assert.equal(failed.stdout, '');
  }
});
