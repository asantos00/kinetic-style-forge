import { model } from '../examples/pressure.mjs';
import { pressureEngine, pressureRates } from './pressure-engine.js';
import { threadworkBoard } from './threadwork-board.js';

const art = document.getElementById('scene');
const play = document.getElementById('play-pressure');
const step = document.getElementById('step-pressure');
const reset = document.getElementById('reset-pressure');
const count = document.getElementById('pressure-count');
const status = document.getElementById('pressure-status');
const rates = [...document.querySelectorAll('input[name="speed"]')];
const { kit, surface } = threadworkBoard(document.createDocumentFragment());
const pose = model(kit);
let engine = pressureEngine();
let running = false;
let lastTime = 0;
let request = 0;

function publish(frame) {
  pose(frame);
  const numbers = `${frame.queued} waiting · ${frame.accepted} completed · ${frame.rejected} sent to retry`;
  if (count.textContent !== numbers) count.textContent = numbers;
  const detail = frame.done ? 'All eight completed.'
    : frame.backpressure ? 'Infeed blocked: no space for the next parcel.'
    : frame.returning ? 'The marked parcel is on the return track.'
    : frame.busy ? 'The station is working; the gate is down.'
    : frame.rate === 0 ? 'Arrivals are stopped; work already inside can finish.'
    : frame.issued === 0 ? 'The station is ready.'
    : 'The track is open to new work.';
  if (status.textContent !== detail) status.textContent = detail;
  play.disabled = step.disabled = frame.done;
}

function stop() {
  running = false;
  cancelAnimationFrame(request);
  request = lastTime = 0;
  play.textContent = 'Run';
}

function advance(seconds) {
  const frame = engine.tick(seconds);
  publish(frame);
  if (frame.done) stop();
}

function drive(now) {
  if (lastTime) advance(Math.min(.08, (now - lastTime) / 1000));
  lastTime = now;
  if (running) request = requestAnimationFrame(drive);
}

play.addEventListener('click', () => {
  if (running) return stop();
  running = true;
  play.textContent = 'Pause machine';
  request = requestAnimationFrame(drive);
});
step.addEventListener('click', () => {
  stop();
  advance(1);
});
reset.addEventListener('click', () => {
  stop();
  engine = pressureEngine();
  const rate = rates.find(input => input.checked).value;
  publish(engine.rate(pressureRates[rate]));
});
for (const input of rates) {
  input.addEventListener('change', () => {
    if (input.checked) publish(engine.rate(pressureRates[input.value]));
  });
}
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting && running) stop();
}).observe(document.getElementById('machine'));
document.addEventListener('visibilitychange', () => {
  if (document.hidden && running) stop();
});

publish(engine.frame());
art.replaceChildren(surface);
document.getElementById('fallback').hidden = true;
document.getElementById('pressure-panel').hidden = false;
