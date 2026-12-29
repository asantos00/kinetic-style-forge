import { view } from './ink.mjs';

let count = 0;
const clamp = n => Math.min(1, Math.max(0, n));
const clocks = { squeeze: [165, 220], hinge: [395, 325], crank: [0, 0] };
const delay = 1000;

export function mountStage(host, figure) {
  if (!Object.hasOwn(clocks, figure.playbook)) throw new TypeError(`Unknown playbook: ${figure.playbook}`);
  const id = `cast-${++count}`;
  const playbook = figure.playbook;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal: listeners.signal });
  const node = (tag, cls, label = '') => {
    const el = document.createElement(tag);
    el.className = cls;
    if (label) el.textContent = label;
    return el;
  };
  const button = (cls, label = '') => Object.assign(node('button', cls, label), { type: 'button' });
  const stage = node('div', 'cast-stage');
  const surface = node('div', 'cast-surface');
  const art = node('div', 'cast-art');
  const touch = playbook === 'crank' ? node('div', 'cast-hit') : button('cast-hit');
  const toolbar = node('div', 'cast-toolbar');
  const demo = button('button primary', 'Show action');
  const hint = node('p', 'cast-hint', figure.hint);
  hint.id = `${id}-hint`;
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', figure.title);
  stage.dataset.playbook = playbook;
  stage.dataset.visible = 'true';
  stage.dataset.reduced = String(motion.matches);
  const [x,y,w,h] = figure.hit;
  Object.assign(touch.style, { left: `${x*100}%`, top: `${y*100}%`, width: `${w*100}%`, height: `${h*100}%` });
  if (playbook === 'crank') touch.setAttribute('aria-hidden', 'true');
  else {
    touch.setAttribute('aria-label', figure.action);
    touch.setAttribute('aria-describedby', hint.id);
  }
  surface.append(art, touch);
  stage.append(surface, toolbar, hint);
  let range;
  if (playbook === 'crank') {
    const label = node('label', 'cast-range', 'Crank position');
    range = Object.assign(node('input', 'cast-slider'), { type: 'range', min: '0', max: '100', step: '1', value: '0' });
    range.setAttribute('aria-describedby', hint.id);
    label.append(range);
    toolbar.append(label);
  }
  toolbar.append(demo);

  let pose = 0;
  let target = 0;
  let raf = 0;
  let timer = 0;
  let animation;
  let activeDemo = false;
  let restore = false;
  let visible = true;
  let observed = true;
  let pointer = null;
  let key = '';

  function draw(value) {
    pose = value;
    if (visible) {
      stage.dataset.pose = String(value);
      art.innerHTML = view(figure, value, id).svg;
    }
  }
  function stopFrame() {
    cancelAnimationFrame(raf);
    raf = 0;
    animation = undefined;
  }
  function step(now) {
    raf = 0;
    const { start, from, duration, linear } = animation;
    const t = clamp((now - start) / duration);
    const eased = linear ? t : t*t*(3 - 2*t);
    draw(t === 1 ? target : from + (target - from) * eased);
    if (t < 1) raf = requestAnimationFrame(step);
    else animation = undefined;
  }
  function drive(value, duration, linear = false) {
    stopFrame();
    target = clamp(value);
    if (playbook === 'hinge') touch.setAttribute('aria-pressed', String(target === 1));
    if (range) {
      range.value = String(Math.round(target * 100));
      range.setAttribute('aria-valuetext', `${Math.round(target * 360)} degrees`);
    }
    const ms = duration ?? clocks[playbook][target > pose ? 0 : 1] * Math.abs(target - pose);
    if (!visible || motion.matches || ms < 1 || pose === target) draw(target);
    else {
      animation = { start: performance.now(), from: pose, duration: ms, linear };
      raf = requestAnimationFrame(step);
    }
  }
  function cancelDemo() {
    clearTimeout(timer);
    timer = 0;
    activeDemo = false;
    restore = false;
    demo.textContent = 'Show action';
  }
  function operate(value) {
    cancelDemo();
    drive(value);
  }
  function visibility() {
    const next = observed && !document.hidden;
    if (next === visible) return;
    visible = next;
    stage.dataset.visible = String(visible);
    stopFrame();
    if (!visible) {
      const reset = activeDemo || (playbook === 'squeeze' && !restore);
      if (!restore) cancelDemo();
      pointer = null;
      key = '';
      if (reset) drive(0);
    } else draw(target);
  }
  const observer = new IntersectionObserver(([entry]) => {
    observed = entry.isIntersecting;
    visibility();
  });
  observer.observe(surface);
  on(document, 'visibilitychange', visibility);
  on(motion, 'change', () => {
    stage.dataset.reduced = String(motion.matches);
    drive(target, 0);
  });
  on(demo, 'click', () => {
    if (restore || activeDemo) { operate(0); return; }
    if (motion.matches) {
      drive(figure.answer, 0);
      restore = true;
      demo.textContent = 'Restore rest';
      return;
    }
    activeDemo = true;
    demo.textContent = 'Stop demo';
    drive(0, 0);
    drive(figure.answer, playbook === 'crank' ? 510 : undefined, playbook === 'crank');
    timer = setTimeout(() => {
      drive(0, playbook === 'crank' ? 510 : undefined, playbook === 'crank');
      cancelDemo();
    }, delay + (playbook === 'crank' ? 510 : 0));
  });

  if (playbook === 'squeeze') {
    on(touch, 'pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || pointer !== null) return;
      pointer = event.pointerId;
      touch.setPointerCapture(event.pointerId);
      operate(1);
    });
    const release = event => {
      if (pointer !== event.pointerId) return;
      pointer = null;
      if (!key) operate(0);
    };
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) on(touch, event, release);
    on(touch, 'keydown', event => {
      if (![' ', 'Enter'].includes(event.key)) return;
      event.preventDefault();
      if (event.repeat || key) return;
      key = event.key;
      operate(1);
    });
    on(touch, 'keyup', event => {
      if (event.key !== key) return;
      event.preventDefault();
      key = '';
      if (pointer === null) operate(0);
    });
    on(touch, 'blur', () => { if (key) { key = ''; if (pointer === null) operate(0); } });
    on(touch, 'click', event => {
      if (event.detail !== 0 || key || pointer !== null) return;
      operate(1);
      timer = setTimeout(() => drive(0), motion.matches ? 600 : 430);
    });
    on(touch, 'contextmenu', event => event.preventDefault());
  } else if (playbook === 'hinge') {
    on(touch, 'click', () => operate(target ? 0 : 1));
  } else {
    let drag;
    on(range, 'input', () => operate(range.valueAsNumber / 100));
    on(touch, 'pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || pointer !== null) return;
      cancelDemo();
      drive(pose);
      pointer = event.pointerId;
      drag = { start: event.clientX, from: target, span: surface.clientWidth * 0.42, moved: false };
      touch.setPointerCapture(event.pointerId);
    });
    on(touch, 'pointermove', event => {
      if (pointer !== event.pointerId) return;
      const dx = event.clientX - drag.start;
      if (!drag.moved && Math.abs(dx) < 5) return;
      drag.moved = true;
      operate(drag.from + dx / drag.span);
    });
    on(touch, 'pointerup', event => {
      if (pointer !== event.pointerId) return;
      pointer = null;
      if (!drag.moved) operate((target + 0.25) % 1);
    });
    for (const event of ['pointercancel', 'lostpointercapture']) on(touch, event, evt => {
      if (pointer === evt.pointerId) pointer = null;
    });
  }
  drive(0, 0);
  host.replaceChildren(stage);
  return {
    stage,
    destroy() {
      cancelDemo();
      stopFrame();
      observer.disconnect();
      listeners.abort();
      stage.remove();
    }
  };
}
