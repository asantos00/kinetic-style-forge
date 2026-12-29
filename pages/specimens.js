'use strict';

const railTravel = document.querySelector('#rail-travel');
const carriage = document.querySelector('#rail-carriage');
const railReadout = document.querySelector('#rail-readout');

function renderRail() {
  const travel = railTravel.valueAsNumber;
  carriage.setAttribute('transform', `translate(${146 * travel / 100} 0)`);
  railReadout.textContent = `${travel}%`;
  const stop = travel === 0 ? ', left stop' : travel === 100 ? ', right stop' : '';
  railTravel.setAttribute('aria-valuetext', `${travel}%${stop}`);
}

railTravel.addEventListener('input', renderRail);
renderRail();
railTravel.disabled = false;

const barrierToggle = document.querySelector('#barrier-toggle');
const barrierReadout = document.querySelector('#barrier-readout');
const arm = document.querySelector('#barrier-arm');
const front = document.querySelector('#barrier-front');
const sides = document.querySelector('#barrier-sides');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const [pinX, pinY] = [159, 157];
const [depthX, depthY] = [12, -8];
const raisedAngle = -41;
const outline = Array.from(front.points, ({ x, y }) => [x - pinX, y - pinY]);
const faces = outline.map(() => document.createElementNS(front.namespaceURI, 'polygon'));
sides.replaceChildren(...faces);
let angle = 0;
let raised = false;
let animation;

function renderBarrier(nextAngle) {
  angle = nextAngle;
  const radians = angle * Math.PI / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const points = outline.map(([x, y]) => [pinX + x * cos - y * sin, pinY + x * sin + y * cos]);
  arm.setAttribute('transform', `rotate(${angle} ${pinX} ${pinY})`);

  // Rotate in the front plane, then extrude along the same fixed screen vector as the base.
  for (const [index, [x, y]] of points.entries()) {
    const [nextX, nextY] = points[(index + 1) % points.length];
    const face = faces[index];
    const visible = (nextX - x) * depthY - (nextY - y) * depthX < 0;
    face.style.display = visible ? '' : 'none';
    if (!visible) continue;
    face.setAttribute('points', `${x},${y} ${nextX},${nextY} ${nextX + depthX},${nextY + depthY} ${x + depthX},${y + depthY}`);
    face.setAttribute('class', Math.abs(nextX - x) > Math.abs(nextY - y) ? 'action-top' : 'action-side');
  }
}

function settleBarrier() {
  cancelAnimationFrame(animation);
  renderBarrier(raised ? raisedAngle : 0);
}

barrierToggle.addEventListener('click', () => {
  raised = !raised;
  barrierToggle.setAttribute('aria-pressed', String(raised));
  barrierReadout.textContent = raised ? 'Up · clear' : 'Down · blocked';
  cancelAnimationFrame(animation);
  if (reducedMotion.matches) {
    settleBarrier();
    return;
  }

  const from = angle;
  const to = raised ? raisedAngle : 0;
  const start = performance.now();
  function step(now) {
    const progress = Math.min(1, (now - start) / 300);
    const eased = progress * progress * (3 - 2 * progress);
    renderBarrier(from + (to - from) * eased);
    if (progress < 1) animation = requestAnimationFrame(step);
  }
  animation = requestAnimationFrame(step);
});

reducedMotion.addEventListener('change', settleBarrier);
renderBarrier(0);
barrierToggle.disabled = false;

const copyStatus = document.querySelector('#copy-status');
for (const button of document.querySelectorAll('[data-copy]')) {
  const source = document.getElementById(button.dataset.copy);
  if (!source || !copyStatus) continue;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(source.textContent.trim());
      copyStatus.textContent = 'Copied.';
    } catch {
      const selection = window.getSelection();
      if (!selection) return;
      const range = document.createRange();
      range.selectNodeContents(source);
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = 'Text selected. Copy it using your browser or keyboard.';
    }
  });
}
