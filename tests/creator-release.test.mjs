import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const scripts = fileURLToPath(new URL('../scripts/', import.meta.url));
function run(script, ...args) {
  const result = spawnSync(process.execPath, [join(scripts, `${script}.mjs`), ...args], { encoding: 'utf8' });
  if (result.error) throw result.error;
  return result;
}
const scaffold = (...args) => run('scaffold-style', ...args);
const release = (...args) => run('check-release', ...args);
function pass(result) { assert.equal(result.status, 0, result.stderr); }
function reject(result, diagnostic) {
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, diagnostic);
}
function sandbox(t) {
  const dir = mkdtempSync(join(tmpdir(), 'creator-release-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
function write(root, path, value) {
  const target = join(root, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, typeof value === 'string' ? value : JSON.stringify(value));
  return path;
}
const read = (root, path) => readFileSync(join(root, path), 'utf8');
const contractPath = 'style-contract.json';
const renderer = 'renderer/draw.mjs';
const stage = 'renderer/stage.mjs';
const snapshotPath = 'eval/preflight-kernel.json';
const freezePath = 'eval/freeze.json';
const evidencePath = 'eval/release-evidence.json';
const preflightPath = 'eval/interaction-preflight.json';
const checks = Object.fromEntries(['deterministicRest', 'visibleResponse', 'bounds', 'pointer', 'keyboard', 'touch', 'reducedMotion', 'offscreen', 'console', 'intermediatePosesInspected', 'mechanismContactInspected', 'truthfulInputLabels', 'demoUsesLiveTransitions', 'stableDistinctStates', 'distinctEndsHoldAndReverse'].map(name => [name, true]));
const browserPass = { status: 'passed', frozenShell: true, checks };

function readyFixture(t) {
  const dir = sandbox(t);
  const child = join(dir, 'child');
  pass(scaffold('release-test', child));
  write(child, 'SKILL.md', '# Test style\nAuthor a local figure using the renderer API.');
  write(child, 'renderer/API.md', '# Test renderer\nCall draw with a fixed input value.');
  write(child, renderer, 'export const draw = v => v;\n');
  write(child, stage, "export { draw as render } from './draw.mjs';\n");
  const contract = {
    name: 'release-test', status: 'selected',
    references: ['A', 'B'].map(source => ({ source, observed: 'test observation', provenance: 'synthetic fixture' })),
    render: { medium: 'test medium', plane: 'test plane', primitives: ['line', 'disk', 'hinge'], paintRoles: ['body', 'arm'], occlusion: 'fixed', forbidden: ['drift', 'glow'] },
    composition: { rest: 'closed', telltales: ['pin', 'base'], smallWidth: 240 },
    motion: { stageEntry: stage, hitSpace: 'fixed', playbooks: [['latch', 'toggle'], ['slide', 'bounded']].map(([name, kind]) => ({ name, input: 'press', clock: 'fixed', answer: 'opens', interactionKinds: [kind] })), limits: 'fixed', reduced: 'discrete', offscreen: 'paused' },
    input: { pointer: 'press', keyboard: 'enter', touch: 'tap' },
    fixtures: ['A', 'B', 'C'].map(brief => ({ brief, object: 'test object', gesture: 'press', rest: 'closed' })),
    extra: { status: 'nested content stays frozen' },
  };
  write(child, contractPath, contract);
  const preflight = { playbooks: ['latch', 'slide'].map(playbook => ({ playbook, exercise: 'Synthetic preflight.', checks: { ...checks } })) };
  write(child, preflightPath, preflight);
  function evidenceCase(label, index, numReviews) {
    const path = `eval/${label}-${index}`;
    return {
      playbook: index % 2 ? 'slide' : 'latch',
      brief: write(child, `${path}/brief.md`, `A written brief for ${label} ${index}.`),
      artifact: write(child, `${path}/figure.html`, '<!doctype html><title>Synthetic fixture</title>'),
      browserReport: write(child, `${path}/browser.json`, browserPass),
      captures: Object.fromEntries(['rest', 'response', 'intendedRest', 'intendedResponse'].map(role => [role, write(child, `${path}/${role}.txt`, `synthetic ${role} capture`)])),
      firstPass: { status: 'passed', notes: 'Original outcome noted.' },
      reviews: Array.from({ length: numReviews }, (_, i) => ({
        reviewer: `reader-${i}`, blinded: true, rest: true, motion: true, craft: true, causality: true, spatial: true,
        report: write(child, `${path}/reader-${i}.md`, 'Synthetic reviewer report.'),
      })),
    };
  }
  const evidence = {
    placement: 'Test panel at 240px.', limitations: 'Synthetic records for metadata checks only.',
    calibration: [0, 1].map(index => evidenceCase('calibration', index, 1)),
    holdouts: [0, 1, 2].map(index => evidenceCase('holdout', index, 2)),
    cohesion: [0, 1].map(index => ({
      reviewer: `reader-${index}`, blinded: true, groupedByConstruction: true,
      report: write(child, `eval/cohesion/reader-${index}.md`, 'Synthetic family review.'),
    })),
  };
  write(child, evidencePath, evidence);
  const snapshot = () => release('--snapshot-preflight', child, stage, renderer);
  pass(snapshot());
  const resnapshot = () => { rmSync(join(child, snapshotPath)); pass(snapshot()); };
  return { dir, child, contract, evidence, preflight, snapshot, resnapshot, freeze: () => release('--freeze', child, stage, renderer) };
}

test('scaffold-style creates only draft files and refuses existing paths and invalid slugs', t => {
  const dir = sandbox(t);
  const child = join(dir, 'study folder');
  reject(scaffold('New-Study', child), /lowercase-slug/);
  assert.equal(existsSync(child), false);
  pass(scaffold('new-study', child));
  assert.deepEqual(readdirSync(child, { recursive: true }).sort(), [
    'SKILL.md', 'eval', 'eval/README.md', evidencePath, preflightPath, 'examples', 'examples/README.md', 'renderer', 'renderer/API.md', contractPath,
  ].sort());
  const contract = JSON.parse(read(child, contractPath));
  assert.equal(contract.name, 'new-study');
  assert.equal(contract.status, 'audition');
  assert.deepEqual(contract.references, []);
  assert.deepEqual(JSON.parse(read(child, evidencePath)), { placement: '', limitations: '', calibration: [], holdouts: [], cohesion: [] });
  assert.match(read(child, 'SKILL.md'), /scaffold: draft/);
  reject(scaffold('different', child), /refusing to overwrite/i);
  assert.equal(JSON.parse(read(child, contractPath)).name, 'new-study');
  write(dir, 'existing.txt', 'preserve');
  reject(scaffold('different', join(dir, 'existing.txt')), /refusing to overwrite/i);
  assert.equal(read(dir, 'existing.txt'), 'preserve');
  reject(release(child), /selected or validated/);
  reject(release('--freeze', child, 'renderer/API.md'), /selected or validated/);
  assert.equal(existsSync(join(child, freezePath)), false);
  contract.status = 'selected';
  write(child, contractPath, contract);
  reject(release('--freeze', child, 'renderer/API.md'), /references: expected/);
});

test('check-release accepts complete evidence and a status-only contract change; freeze is write-once', t => {
  const { child, contract, freeze } = readyFixture(t);
  pass(freeze());
  const original = read(child, freezePath);
  const record = JSON.parse(original);
  assert.match(record.contractSha256, /^[a-f0-9]{64}$/);
  assert.match(record.preflightSha256, /^[a-f0-9]{64}$/);
  assert.deepEqual(record.renderer.map(sample => sample.path), ['renderer/API.md', stage, renderer]);
  assert.match(record.renderer[0].sha256, /^[a-f0-9]{64}$/);
  reject(freeze(), /already exists/);
  assert.equal(read(child, freezePath), original);
  const { status, ...content } = contract;
  write(child, contractPath, JSON.stringify({ ...content, status: 'validated' }, null, 2));
  const result = release(child);
  pass(result);
  assert.match(result.stdout, /verifies evidence and metadata, not appearance or generalization/);
});

test('check-release rejects stale contract and renderer samples', t => {
  const { child, contract, freeze } = readyFixture(t);
  pass(freeze());
  write(child, contractPath, { ...contract, extra: { status: 'changed nested field' } });
  reject(release(child), /stale freeze.*style-contract/);
  write(child, contractPath, contract);
  write(child, renderer, 'export const draw = v => v * 2;\n');
  reject(release(child), /stale freeze.*renderer file/);
});

test('check-release requires authored child instructions and distinct holdout briefs/playbooks', t => {
  const { child, evidence, freeze } = readyFixture(t);
  pass(freeze());
  const api = read(child, 'renderer/API.md');
  write(child, 'renderer/API.md', '<!-- scaffold: draft -->\n');
  reject(release(child), /stale freeze.*API\.md/);
  write(child, 'renderer/API.md', api);
  write(child, evidencePath, { ...evidence, holdouts: evidence.holdouts.slice(0, 2) });
  reject(release(child), /at least three holdout/);
  write(child, evidencePath, { ...evidence, holdouts: evidence.holdouts.map(item => ({ ...item, playbook: 'latch' })) });
  reject(release(child), /holdouts: use at least two distinct playbooks/);
  write(child, evidencePath, evidence);
  write(child, evidence.holdouts[2].brief, `  ${read(child, evidence.holdouts[0].brief).toUpperCase()}  \n`);
  reject(release(child), /distinct written briefs/);
  write(child, evidence.holdouts[2].brief, `  ${read(child, evidence.calibration[0].brief).toUpperCase()}  \n`);
  reject(release(child), /must not duplicate calibration briefs/);
});

test('check-release cannot reuse a runnable figure or browser report as a fresh case', t => {
  const { child, evidence, freeze } = readyFixture(t);
  pass(freeze());
  const [first, second, third] = evidence.holdouts;
  const changeSecond = changes => write(child, evidencePath, { ...evidence, holdouts: [first, { ...second, ...changes }, third] });
  const alias = 'eval/figure-alias.html';
  symlinkSync(join(child, first.artifact), join(child, alias));
  changeSecond({ artifact: alias });
  reject(release(child), /holdouts\[1\]\.artifact: file already used by holdouts\[0\]\.artifact/);
  changeSecond({ browserReport: evidence.calibration[0].browserReport });
  reject(release(child), /holdouts\[1\]\.browserReport: file already used by calibration\[0\]\.browserReport/);
});

test('check-release requires distinct positive blinded reviewers and complete first-pass records', t => {
  const { child, evidence, freeze } = readyFixture(t);
  pass(freeze());
  const item = evidence.holdouts[0];
  const [first, second] = item.reviews;
  const changeHoldout = changes => write(child, evidencePath, { ...evidence, holdouts: [{ ...item, ...changes }, ...evidence.holdouts.slice(1)] });
  changeHoldout({ reviews: [first] });
  reject(release(child), /at least 2 distinct blinded reviewer/);
  changeHoldout({ reviews: [first, { ...second, reviewer: first.reviewer.toUpperCase() }] });
  reject(release(child), /reviews must have distinct reviewers/);
  const alias = 'eval/report-alias.md';
  symlinkSync(join(child, first.report), join(child, alias));
  changeHoldout({ reviews: [first, { ...second, report: alias }] });
  reject(release(child), /separate report file/);
  changeHoldout({ reviews: [first, { ...second, blinded: false }] });
  reject(release(child), /must be blinded/);
  changeHoldout({ reviews: [first, { ...second, craft: false }] });
  reject(release(child), /positive rest, motion and craft/);
  changeHoldout({ firstPass: { status: 'passed', notes: '' } });
  reject(release(child), /record firstPass status and notes/);
});

test('check-release requires two blinded cohesion reports that group the family by construction', t => {
  const { child, evidence, freeze } = readyFixture(t);
  pass(freeze());
  const [first, second] = evidence.cohesion;
  write(child, evidencePath, { ...evidence, cohesion: [first] });
  reject(release(child), /cohesion: expected at least 2 distinct blinded reviewer/);
  write(child, evidencePath, { ...evidence, cohesion: [first, { ...second, groupedByConstruction: false }] });
  reject(release(child), /cohesion: .*groupedByConstruction/);
  write(child, evidencePath, { ...evidence, cohesion: [first, { ...second, report: '../outside.md' }] });
  reject(release(child), /cohesion\[1\]\.report: expected a safe child-relative/);
});

test('check-release requires passed browser reports and theme checks for multi-theme contracts', t => {
  const { child, contract, evidence, resnapshot, freeze } = readyFixture(t);
  contract.render.themes = ['light', 'dark'];
  write(child, contractPath, contract);
  resnapshot();
  pass(freeze());
  reject(release(child), /checks\.themes must be true/);
  for (const item of [...evidence.calibration, ...evidence.holdouts]) {
    write(child, item.browserReport, { ...browserPass, checks: { ...checks, themes: true } });
  }
  const report = evidence.calibration[0].browserReport;
  write(child, report, { status: 'failed', checks: { ...checks, themes: true } });
  reject(release(child), /status must be passed/);
  write(child, report, { ...browserPass, checks: { ...checks, themes: true, offscreen: false } });
  reject(release(child), /checks\.offscreen must be true/);
  write(child, report, { ...browserPass, checks: { ...checks, themes: true } });
  pass(release(child));
});

test('check-release refuses renderer and artifact paths outside the child, including symlinks', t => {
  const { dir, child, evidence, freeze } = readyFixture(t);
  write(dir, 'outside.txt', 'outside the child');
  const outside = join(dir, 'outside.txt');
  symlinkSync(outside, join(child, 'renderer/escape.mjs'));
  reject(release('--freeze', child, stage, 'renderer/escape.mjs'), /escapes the child/);
  reject(release('--freeze', child, stage, '../outside.txt'), /safe child-relative/);
  assert.equal(existsSync(join(child, freezePath)), false);
  pass(freeze());
  const item = evidence.holdouts[0];
  const artifact = item.artifact;
  for (const escapedPath of [outside, '../outside.txt']) {
    item.artifact = escapedPath;
    write(child, evidencePath, evidence);
    reject(release(child), /artifact: expected a safe child-relative/);
  }
  const alias = 'eval/artifact-alias.html';
  symlinkSync(join(child, artifact), join(child, alias));
  item.artifact = alias;
  write(child, evidencePath, evidence);
  pass(release(child));
  item.artifact = artifact;
  write(child, evidencePath, evidence);
  rmSync(join(child, artifact));
  symlinkSync(outside, join(child, artifact));
  reject(release(child), /artifact: .*escapes the child/);
  assert.equal(read(dir, 'outside.txt'), 'outside the child');
});

test('check-release never writes a freeze through an escaping eval or existing symlink', t => {
  const { dir, child, freeze, preflight, snapshot } = readyFixture(t);
  const outside = join(dir, 'outside');
  mkdirSync(outside);
  rmSync(join(child, 'eval'), { recursive: true });
  symlinkSync(outside, join(child, 'eval'), 'dir');
  reject(freeze(), /eval\/interaction-preflight\.json: path escapes the child/);
  assert.deepEqual(readdirSync(outside), []);
  rmSync(join(child, 'eval'));
  mkdirSync(join(child, 'eval'));
  write(child, preflightPath, preflight);
  pass(snapshot());
  symlinkSync(join(outside, 'freeze.json'), join(child, freezePath));
  reject(freeze(), /already exists/);
  assert.deepEqual(readdirSync(outside), []);
});

test('preflight blocks mislabeled bounded motion, untested playbooks, and post-freeze edits', t => {
  const { child, contract, preflight, freeze } = readyFixture(t);
  contract.motion.playbooks[1].interactionKinds = ['turns'];
  write(child, contractPath, contract);
  reject(freeze(), /interactionKinds/);
  contract.motion.playbooks[1].interactionKinds = ['bounded'];
  write(child, contractPath, contract);
  const [toggle, bounded] = preflight.playbooks;
  write(child, preflightPath, { playbooks: [toggle] });
  reject(freeze(), /missing playbooks: slide/);
  write(child, preflightPath, { playbooks: [toggle, { ...bounded, checks: { ...checks, truthfulInputLabels: false } }] });
  reject(freeze(), /truthfulInputLabels must be true before freeze/);
  write(child, preflightPath, { playbooks: [toggle, { ...bounded, checks: { ...checks, distinctEndsHoldAndReverse: false } }] });
  reject(freeze(), /distinctEndsHoldAndReverse must be true before freeze/);
  assert.equal(existsSync(join(child, freezePath)), false);
  write(child, preflightPath, preflight);
  pass(freeze());
  write(child, preflightPath, { playbooks: [toggle, { ...bounded, exercise: 'Changed after viewing the holdouts.' }] });
  reject(release(child), /stale freeze.*interaction-preflight/);
});

test('retained effects and branching require their own checks before freeze and after transfer', t => {
  const { child, contract, evidence, preflight, resnapshot, freeze } = readyFixture(t);
  contract.motion.playbooks[0].interactionKinds.push('retained', 'branch');
  write(child, contractPath, contract);
  resnapshot();
  const routeChecks = { outcomeSurvivesActuatorReturn: true, repeatAndReset: true, independentChoiceFromCommonStart: true, allRoutesTraceable: true, midRunChoicePolicy: true };
  const [toggle] = preflight.playbooks;
  reject(freeze(), /outcomeSurvivesActuatorReturn/);
  toggle.checks = { ...checks, ...routeChecks, independentChoiceFromCommonStart: false };
  write(child, preflightPath, preflight);
  reject(freeze(), /independentChoiceFromCommonStart/);
  toggle.checks.independentChoiceFromCommonStart = true;
  write(child, preflightPath, preflight);
  pass(freeze());
  for (const item of [...evidence.calibration, ...evidence.holdouts].filter(item => item.playbook === 'latch')) {
    write(child, item.browserReport, { ...browserPass, checks: { ...checks, ...routeChecks } });
  }
  pass(release(child));
  const report = evidence.holdouts[0].browserReport;
  write(child, report, { ...browserPass, checks: { ...checks, ...routeChecks, outcomeSurvivesActuatorReturn: false } });
  reject(release(child), /outcomeSurvivesActuatorReturn/);
  write(child, report, { ...browserPass, checks: { ...checks, ...routeChecks, allRoutesTraceable: false } });
  reject(release(child), /allRoutesTraceable/);
});

test('passing a narrow subset cannot validate every advertised playbook', t => {
  const { child, contract, evidence, preflight, resnapshot, freeze } = readyFixture(t);
  contract.motion.playbooks.push({ name: 'revolve', input: 'turn', clock: 'direct', answer: 'changes angle', interactionKinds: ['periodic'] });
  preflight.playbooks.push({ playbook: 'revolve', exercise: 'Synthetic cycle.', checks: { ...checks, matchingPhysicalCycleEnds: true } });
  write(child, contractPath, contract);
  write(child, preflightPath, preflight);
  resnapshot();
  pass(freeze());
  reject(release(child), /calibration: missing declared playbooks: revolve/);
  const cycleReport = write(child, 'eval/calibration-2/browser.json', { ...browserPass, checks: { ...checks, matchingPhysicalCycleEnds: true } });
  evidence.calibration.push({
    ...evidence.calibration[0], playbook: 'revolve', browserReport: cycleReport,
    artifact: write(child, 'eval/calibration-2/figure.html', 'Synthetic cycle figure.'),
    brief: write(child, 'eval/calibration-2/brief.md', 'Synthetic cycle brief.'),
  });
  write(child, evidencePath, evidence);
  reject(release(child), /holdouts: missing declared playbooks: revolve/);
});

test('release distinguishes a custom shell and a visible motion from spatial and causal clarity', t => {
  const { child, evidence, freeze } = readyFixture(t);
  pass(freeze());
  const item = evidence.holdouts[0];
  write(child, item.browserReport, { ...browserPass, frozenShell: false });
  reject(release(child), /frozenShell must be true/);
  write(child, item.browserReport, { ...browserPass, checks: { ...checks, mechanismContactInspected: false } });
  reject(release(child), /mechanismContactInspected must be true/);
  write(child, item.browserReport, browserPass);
  for (const field of ['causality', 'spatial']) {
    item.reviews[0][field] = false;
    write(child, evidencePath, evidence);
    reject(release(child), /plus causality and spatial construction/);
    item.reviews[0][field] = true;
  }
  item.firstPass = { status: 'failed', notes: 'Contact hidden on first pass.' };
  write(child, evidencePath, evidence);
  reject(release(child), /firstPass\.evidence/);
  item.firstPass.evidence = write(child, 'eval/first-pass.txt', 'Synthetic preserved first attempt.');
  write(child, evidencePath, evidence);
  reject(release(child), /firstPass\.prevention/);
  item.firstPass.prevention = 'Test the contact region separately at the intended size.';
  const firstEvidence = item.firstPass.evidence;
  const alias = 'eval/revised-alias.txt';
  symlinkSync(join(child, item.captures.response), join(child, alias));
  for (const revised of [alias, item.browserReport, evidence.holdouts[1].artifact]) {
    item.firstPass.evidence = revised;
    write(child, evidencePath, evidence);
    reject(release(child), /keep first-pass evidence separate/);
  }
  item.firstPass.evidence = firstEvidence;
  write(child, evidencePath, evidence);
  pass(release(child));
});

test('preflight locks the declared stage, its renderer, and the author-facing API', t => {
  const { child, freeze, snapshot } = readyFixture(t);
  reject(snapshot(), /already exists/);
  reject(release('--freeze', child, renderer), /must be the contract motion\.stageEntry/);
  reject(release('--freeze', child, stage), /same shared files/);
  for (const file of [stage, renderer, 'renderer/API.md']) {
    const prior = read(child, file);
    write(child, file, `${prior}\nchanged since calibration\n`);
    reject(freeze(), /file changed since the preflight kernel snapshot/);
    write(child, file, prior);
  }
  pass(freeze());
});
