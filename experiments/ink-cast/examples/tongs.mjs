import { ellipse, frame, point, shift } from '../renderer/ink.mjs';

// The large steps at the end of each stamped blank are the contact scallops.
const arm = [[-10,-9],[4,-15],[27,-16],[85,-14],[140,-9],[175,-8],[183,-13],[198,-20],
  [213,-22],[223,-18],[228,-14],[226,-10],[231,-7],[232,-2],[229,2],[232,7],[231,12],
  [226,15],[225,19],[214,23],[201,21],[187,15],[175,10],[141,10],[87,15],[30,17],[5,15],[-10,9]];
const grip = [[14,-11],[51,-11],[98,-9],[147,-5],[167,-5],[171,0],[166,5],[147,6],[97,10],[49,12],[18,11],[11,7],[9,0]];
const shoe = [[182,-5],[189,-12],[201,-17],[213,-19],[221,-16],[225,-13],[223,-9],[229,-6],
  [227,-2],[224,1],[229,5],[228,10],[224,12],[222,17],[212,20],[201,18],[191,13],[183,7],[179,0]];
const hub = [ -112, 0, 40 ];
const jaw = [222, 0, 0];
const axis = angle => frame(hub, [Math.cos(angle), 0, Math.sin(angle)], [0, 1, 0]);

export default {
  id: 'tongs', title: 'Spring kitchen tongs', playbook: 'squeeze', answer: 1,
  // Fixed hit region covers both rest handles, including the raised upper grip.
  hit: [0.15, 0.18, 0.70, 0.46], action: 'Squeeze the tongs',
  hint: 'Press and hold the handles to close the jaws. Release to open them. On a keyboard, hold Space or Enter.',
  still: ['Jaws apart', 'Jaws together'],
  draw(kit, amount) {
    const floor = frame([0, 0, 18]);
    kit.fill(floor, ellipse(11, -9, 137, 27), 'shadow');
    kit.fill(floor, ellipse(70, -9, 65, 8), 'contact');
    for (let i = 0; i < 10; i++) {
      const x = -69 + i * 18;
      kit.cut(floor, [[x,-22],[x+5,-25]], 'contact');
    }

    const upper = axis(0.32 - 0.388 * amount);
    const lower = axis(-0.066);
    const lowerBlank = shift(lower, [0, 0, -5.8]);
    kit.slab(lowerBlank, arm, { thickness: 5.2, face: 'ink', wall: 'facet', lightWall: 'edge' });
    const lowerFace = shift(lowerBlank, [0,0,5.2]);
    kit.fill(lowerFace, grip, 'facet');
    kit.cut(lowerFace, [[14,-10],[52,-11],[103,-9],[148,-5],[167,-5]], 'soft');
    kit.fill(lowerFace, shoe, 'edge');
    for (let i = 0; i < 4; i++) {
      const x = 196 + i * 7;
      kit.cut(lowerFace, [[x,-12],[x-3,-5],[x-3,4],[x+1,13]], 'soft');
    }
    kit.cut(lowerFace, [[-7,-11],[15,-14],[73,-14],[135,-10],[168,-8]], 'cut');

    const upperBlank = shift(upper, [0, 0, 1]);
    kit.slab(upperBlank, arm, { thickness: 7, face: 'ink', wall: 'facet', lightWall: 'edge' });
    const upperFace = shift(upperBlank, [0,0,7]);
    kit.fill(upperFace, grip, 'facet');
    kit.cut(upperFace, [[11,6],[18,11],[52,11],[97,9],[143,5],[159,5]], 'soft');
    kit.cut(upperFace, [[-5,-9],[15,-13],[51,-14],[84,-12],[124,-9],[157,-6],[173,-6]], 'cut', 'seam');
    kit.cut(upperFace, [[28,-7],[43,-8],[66,-8],[93,-7]], 'soft');
    for (let i = 0; i < 9; i++) {
      const x = 58 + i * 6.7;
      kit.cut(upperFace, [[x,-1],[x-3,5]], 'soft');
    }
    kit.cut(upperFace, [[149,0],[169,0],[176,-3]], 'soft');
    const insert = shift(upper, [0,0,-0.05]);
    kit.slab(insert, shoe, { thickness: 10.2, face: 'red', wall: 'ink', lightWall: 'facet' });
    const pad = shift(insert, [0,0,10.2]);
    kit.cut(pad, [[183,-4],[192,-12],[204,-16],[215,-16]], 'ink', 'seam');
    for (let i = 0; i < 4; i++) {
      const x = 197 + i * 6.4;
      kit.cut(pad, [[x,-10],[x-4,-3],[x-3,4],[x+1,12]], 'ink');
    }
    kit.cut(pad, [[190,8],[199,15],[210,17],[219,14]], 'ink');

    const pin = frame([hub[0], -11, hub[2]], [1,0,0], [0,0,1]);
    kit.slab(pin, ellipse(0,0,12,12), { thickness: 10, face: 'facet', wall: 'ink' });
    const pinFace = shift(pin,[0,0,10]);
    kit.ring(pinFace, ellipse(0,0,8.5,8.5), ellipse(0,0,6.8,6.8), 'cut');
    kit.fill(pinFace, ellipse(0,0,4.7,4.7), 'ink');
    kit.cut(pinFace, [[-2,-1],[2,1]], 'soft', 'seam');
    kit.cut(pinFace, [[-9,1],[-8,-5],[-5,-8]], 'soft');

    const a = point(upper, [jaw[0],0,-0.05]);
    const b = point(lower, [jaw[0],0,-0.6]);
    return { jawGap: a[2] - b[2], pivotX: hub[0], pivotY: hub[1], pivotZ: hub[2] };
  }
};
