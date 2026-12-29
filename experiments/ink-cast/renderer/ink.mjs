// The only projection used by Ink Cast. +X is right, +Y is back, +Z is up.
const yaw = 27 * Math.PI / 180;
const pitch = 28 * Math.PI / 180;
const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
const right = [cy, sy, 0];
const down = [sy * sp, -cy * sp, -cp];
const camera = [sy * cp, -cy * cp, sp];
export const width = 360;
export const height = 270;
export const paper = '#f7efdf';
const paint = Object.freeze({
  ink: '#211c18', facet: '#352c26', edge: '#493b32', cavity: '#130f0d',
  cut: '#f0dbc1', soft: '#a69077', red: '#e64b32', shadow: '#e4d6bd', contact: '#c4ae90'
});
const weights = Object.freeze({ hair: 0.9, seam: 1.55, ridge: 2.45 });
const add = (a, b) => a.map((v, i) => v + b[i]);
const scale = (a, s) => a.map(v => v * s);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
const clamp = n => Math.min(1, Math.max(0, n));
const n = v => {
  if (!Number.isFinite(v)) throw new TypeError('Expected finite geometry');
  return Number(v.toFixed(2));
};
const tone = key => {
  if (!Object.hasOwn(paint, key)) throw new TypeError(`Unknown Ink Cast paint role: ${key}`);
  return paint[key];
};

export const frame = (origin = [0, 0, 0], u = [1, 0, 0], v = [0, 1, 0]) => ({ origin, u, v, normal: cross(u, v) });
export const point = (f, [u, v, z = 0]) => add(add(add(f.origin, scale(f.u, u)), scale(f.v, v)), scale(f.normal, z));
export const shift = (f, local) => frame(point(f, local), f.u, f.v);
export const project = p => [180 + dot(right, p), 150 + dot(down, p)];
export const ellipse = (x, y, rx, ry, count = 40) => Array.from({ length: count }, (_, i) => {
  const a = i * 2 * Math.PI / count;
  return [x + rx * Math.cos(a), y + ry * Math.sin(a)];
});
export function roundRect(x, y, w, h, r) {
  return [[x+w-r,y+h-r], [x+r,y+h-r], [x+r,y+r], [x+w-r,y+r]].flatMap(([cx, cy], j) =>
    Array.from({ length: 10 }, (_, i) => {
      const a = (j + i / 9) * Math.PI / 2;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    }));
}

// A fresh board is evaluated for every pose. All visible geometry (stroke width
// included) contributes to bounds, not only predeclared witness points.
function board(namespace, origin) {
  let content = '';
  let nextClip = 0;
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  const toSubpath = (f, vertices, closed, margin = 0) => vertices.map((p, i) => {
    const [x, y] = project(add(point(f, p), origin)).map(n);
    bounds[0] = Math.min(bounds[0], x - margin);
    bounds[1] = Math.min(bounds[1], y - margin);
    bounds[2] = Math.max(bounds[2], x + margin);
    bounds[3] = Math.max(bounds[3], y + margin);
    return `${i ? 'L' : 'M'}${x} ${y}`;
  }).join('') + (closed ? 'Z' : '');
  function fill(f, vertices, role) {
    content += `<path d="${toSubpath(f, vertices, true)}" fill="${tone(role)}"/>`;
  }
  function cut(f, vertices, role = 'cut', weight = 'hair', closed = false) {
    if (!Object.hasOwn(weights, weight)) throw new TypeError(`Unknown Ink Cast cut weight: ${weight}`);
    const w = weights[weight];
    content += `<path d="${toSubpath(f, vertices, closed, w / 2)}" fill="none" stroke="${tone(role)}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  function ring(f, outside, inside, role) {
    const d = toSubpath(f, outside, true) + toSubpath(f, inside, true);
    content += `<path d="${d}" fill="${tone(role)}" fill-rule="evenodd"/>`;
  }
  function within(f, profile, draw) {
    const id = `${namespace}-clip-${++nextClip}`;
    content += `<defs><clipPath id="${id}"><path d="${toSubpath(f, profile, true)}"/></clipPath></defs><g clip-path="url(#${id})">`;
    draw();
    content += '</g>';
  }
  function visible(f) { return dot(f.normal, camera) > 0; }
  function slab(f, outline, { thickness, face = 'ink', wall = 'facet', back = face, lightWall = wall }) {
    const base = !visible(f);
    const area = outline.reduce((sum, [x, y], i) => {
      const [a, b] = outline[(i + 1) % outline.length];
      return sum + x * b - a * y;
    }, 0);
    const sign = Math.sign(area);
    const sides = outline.map(([x, y], i) => {
      const [a, b] = outline[(i + 1) % outline.length];
      const worldNormal = add(scale(f.u, (b - y) * sign), scale(f.v, (x - a) * sign));
      if (dot(worldNormal, camera) <= 0) return null;
      return dot(worldNormal, [0.86, 0.25, 0.34]) > 0.3 * Math.hypot(a - x, b - y) ? lightWall : wall;
    });
    const start = sides.indexOf(null);
    for (let offset = 1; offset <= outline.length;) {
      const at = i => (start + i) % outline.length;
      const role = sides[at(offset)];
      if (!role) { offset++; continue; }
      const vertices = [outline[at(offset++)]];
      while (offset <= outline.length && sides[at(offset)] === role) vertices.push(outline[at(offset++)]);
      vertices.push(outline[at(offset)]);
      const lower = vertices.map(([x,y]) => [x,y,0]);
      const upper = vertices.reverse().map(([x,y]) => [x,y,thickness]);
      fill(f, [...lower, ...upper], role);
    }
    fill(base ? f : shift(f, [0, 0, thickness]), outline, base ? back : face);
  }
  return { fill, cut, ring, within, slab, visible, result: () => ({ content, bounds }) };
}

export function view(figure, value, namespace = 'ink-cast') {
  if (!/^[\w-]+$/.test(namespace)) throw new TypeError('Invalid SVG namespace');
  if (!Number.isFinite(value)) throw new TypeError('Expected finite pose');
  const kit = board(namespace, figure.origin ?? [0, 0, 0]);
  const metrics = figure.draw(kit, clamp(value));
  const { content, bounds: [left, top, right, bottom] } = kit.result();
  const bounds = { minX: 2 * left / width - 1, minY: 2 * top / height - 1, maxX: 2 * right / width - 1, maxY: 2 * bottom / height - 1 };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true"><rect width="${width}" height="${height}" fill="${paper}"/>${content}</svg>`;
  return { svg, bounds, metrics };
}
