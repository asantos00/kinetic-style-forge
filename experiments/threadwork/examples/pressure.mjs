const project = (x, lane) => [66 + 514 * x + 12 * lane, 269 - 118 * lane];
const point = ([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`;
const line = (points) => `M${points.map(point).join('L')}`;
const ribbon = (path, a, b) => `${line(path.map(({ at, normal }) => [
  at[0] + normal[0] * a, at[1] + normal[1] * a,
]))}L${path.slice().reverse().map(({ at, normal }) => point([
  at[0] + normal[0] * b, at[1] + normal[1] * b,
])).join('L')}Z`;

// The two half-ellipses share tangents with the straight upper run and main deck.
function returnRun() {
  const path = [];
  for (const right of [true, false]) {
    const end = right ? .73 : .17;
    for (let i = 0; i <= 20; i++) {
      const angle = Math.PI * i / 20;
      const lane = (1 + (right ? -1 : 1) * Math.cos(angle)) / 2;
      const at = project(end + (right ? .07 : -.07) * Math.sin(angle), lane);
      const dl = (right ? 1 : -1) * Math.sin(angle) / 2;
      const dx = (right ? 1 : -1) * 514 * .07 * Math.cos(angle) + 12 * dl;
      const dy = -118 * dl;
      const length = Math.hypot(dx, dy);
      path.push({ at, normal: [-dy / length, dx / length] });
    }
  }
  return path;
}

export function model(kit) {
  const { group, cut, crease, pin, turn, matrix, recut } = kit;

  // Feet and gussets tie both decks into the same underframe.
  for (const x of [108, 274, 486]) {
    cut(`M${x} 298h35l-5 34h10v13h-56v-13h12Z`, 'teal', { height: 2 });
    cut(`M${x + 4} 306h22l-5 25h-19Z`, 'ochre');
    crease(`M${x - 3} 337h38`, 'ivory');
  }
  for (const x of [182, 414]) {
    cut(`M${x} 161h24l18 100h-17l-15-58-15 58h-18Z`, 'teal', { height: 2 });
    crease(`M${x + 4} 180l-13 62M${x + 17} 180l13 62`, 'verdigris');
  }
  cut('M58 279H586L579 305Q578 312 568 313H78Q70 312 65 307Z', 'teal', { height: 2 });
  cut('M77 292H573L569 305H81Z', 'ochre');
  crease('M89 299H559', 'ivory');
  for (const x of [90, 151, 263, 322, 400, 487, 552]) pin(x, 299);

  const loop = returnRun();
  cut(ribbon(loop, -21, 21), 'teal', { height: 2 });
  cut(ribbon(loop, -16, 16), 'verdigris', { height: 0 });
  cut(ribbon(loop, -21, -16), 'ochre', { height: 0 });
  cut(ribbon(loop, 16, 21), 'ochre', { height: 0 });
  const stitchAcross = ({ at, normal }, inset = 12) => {
    const [x, y] = at;
    const [nx, ny] = normal;
    crease(line([[x - inset * nx, y - inset * ny], [x + inset * nx, y + inset * ny]]), 'teal');
  };
  for (const i of [6, 9, 12, 15, 18, 23, 26, 29, 32, 35]) stitchAcross(loop[i]);
  for (let x = .21; x < .71; x += .042) stitchAcross({ at: project(x, 1), normal: [0, 1] });

  cut('M58 249H585Q592 251 592 257V282Q591 289 584 290H58Q48 287 48 278V260Q49 252 58 249Z', 'verdigris', { height: 0 });
  for (let x = 70; x < 586; x += 16) {
    if ((x >= 114 && x <= 158) || (x >= 449 && x <= 488)) continue;
    crease(`M${x} 256l-3 24`, 'teal');
  }
  // The gaps in the far rail leave both branch entrances open.
  cut('M56 246H110l5 4-5 4H53l-3 4v-7ZM151 246H450l-4 4 2 4H157l-6-4ZM487 246H583l8 5-4 4-7-2H491l-5-3Z', 'ochre');
  cut('M51 281Q56 285 64 285H583l8-5v7l-7 6H64q-10 0-13-6Z', 'ochre', { height: 2 });
  crease('M63 288H578', 'ivory');

  // Receiving chute: a far lip and a front cheek frame the belt, leaving its mouth open.
  cut('M548 249l10-17h34l9 9v43l-9 10h-39l-7-9h40l7-7v-27l-5-4h-32l-5 8Z', 'teal', { height: 2 });
  cut('M553 250l8-13h29l6 7v7l-8-7h-25l-8 9Z', 'ivory');
  cut('M547 285h39l9-8h6l-1 10-9 10h-39Z', 'ochre', { height: 2 });
  crease('M555 291h35l6-6', 'ivory');
  pin(565, 242);
  pin(563, 291);

  // A stout pedestal carries the service shoe above the working lane.
  cut('M366 200h22l-2 28 9 15h8v10h-44v-8l9-13Z', 'teal', { height: 2 });
  cut('M375 211h8l-1 21 9 14h-19l3-14Z', 'ochre');
  crease('M363 248h34', 'ivory');
  pin(391, 247);
  const rod = cut('M350 199h8v45h-8Z', 'ochre');
  cut('M328 194q0-9 9-11h38l12 9v17l-10 9h-41l-8-7Z', 'teal', { height: 2 });
  cut('M332 194l7-7h34l9 7v11l-7 6h-36l-7-5Z', 'ochre');
  cut('M339 194h29l8 6-7 5h-30Z', 'verdigris');
  const bearingSeam = cut('M344 197h19v4h-19Z', 'shadow', { height: 0 });
  pin(339, 212);
  pin(375, 210);

  const guideMount = group();
  matrix(guideMount, 1, 0, 0, 1, 435, 285);
  cut('M-8-5H5L10 3 6 8H-8L-11 2Z', 'teal', { parent: guideMount });
  const guide = group(guideMount);
  cut('M-2-4Q19-4 34-2L41 0 35 3 0 4Z', 'ochre', { parent: guide });
  crease('M5 0L34 0', 'ivory', guide);
  pin(0, 0, guideMount);

  const parcels = Array.from({ length: 8 }, (_, i) => {
    const parent = group();
    if (i === 1) {
      cut('M-15-5l4-5h17l3 4 3-2 4 5v9l-5 5h-21l-5-5Z', 'rose', { parent, height: 2 });
      cut('M-1-9H8l-12 19h-9Z', 'ivory', { parent, height: 0 });
      crease('M-10 6L3-6', 'ochre', parent);
      pin(10, 4, parent);
    } else {
      cut('M-15-5l5-5h20l5 5v11l-5 5h-20l-5-4Z', 'ochre', { parent });
      cut('M-11 4H11V7l-3 2H-8l-3-2Z', 'teal', { parent, height: 0 });
      crease('M-10-5H10', 'ivory', parent);
    }
    return parent;
  });

  const shoe = group();
  cut('M345 240h18v27l5 5v7l-5 4h-19l-4-4v-7l5-5Z', 'ivory', { parent: shoe, height: 2 });
  cut('M350 244h8v24l5 5v4h-18v-4l5-5Z', 'teal', { parent: shoe });
  cut('M342 276h24v4l-3 2h-18l-3-2Z', 'rose', { parent: shoe, height: 0 });

  return function pose(frame) {
    for (const { id, visible, x, lane } of frame.parcels) {
      const parent = parcels[id - 1];
      if (visible) {
        const [px, py] = project(x, lane);
        matrix(parent, 1, 0, 0, 1, px, py);
      } else {
        matrix(parent, 0, 0, 0, 0, 0, 0);
      }
    }
    const rise = 33 * frame.shutter;
    matrix(shoe, 1, 0, 0, 1, 0, -rise);
    recut(rod, `M350 199h8V${244 - rise}h-8Z`);
    const seam = frame.busy ? 8 : 19;
    recut(bearingSeam, `M344 197h${seam}v4h-${seam}Z`);
    turn(guide, -32 * frame.diverter);
    return { head: frame.shutter, route: frame.diverter };
  };
}
