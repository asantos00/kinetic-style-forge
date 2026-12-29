import { mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { childPath, draftMarker, fileDigest, readJson, releaseContract, text } from './style-release-lib.mjs';

import { checksFor } from './interaction-checks.mjs';

const freezePath = 'eval/freeze.json';
const preflightPath = 'eval/interaction-preflight.json';
const snapshotPath = 'eval/preflight-kernel.json';
const apiPath = 'renderer/API.md';
const browserChecks = ['deterministicRest', 'visibleResponse', 'bounds', 'pointer', 'keyboard', 'touch', 'reducedMotion', 'offscreen', 'console', 'intermediatePosesInspected', 'mechanismContactInspected'];
const normalize = value => value.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase();
const require = (condition, message) => { if (!condition) throw new Error(message); };

function rendererSamples(root, paths) {
  require(paths.length > 0, 'freeze requires at least one renderer file');
  const targets = new Set();
  return paths.map(path => {
    const target = childPath(root, path);
    require(!targets.has(target), `duplicate renderer file: ${path}`);
    targets.add(target);
    return { path, sha256: fileDigest(target) };
  });
}

function preflight(root, playbooks) {
  const file = childPath(root, preflightPath);
  const record = readJson(file);
  const expected = new Map(playbooks.map(item => [item.name, item.interactionKinds]));
  require(Array.isArray(record?.playbooks), `${preflightPath}: expected a playbooks list`);
  for (const item of record.playbooks) {
    const name = item?.playbook;
    const label = `${preflightPath} [${String(name)}]`;
    require(expected.has(name), `${label}: unknown or duplicate playbook`);
    require(text(item.exercise), `${label}: describe the calibration exercise and its observed outcome`);
    for (const check of ['pointer', 'keyboard', 'touch', 'reducedMotion', 'offscreen', ...checksFor(expected.get(name))]) {
      require(item.checks?.[check] === true, `${label}: checks.${check} must be true before freeze`);
    }
    expected.delete(name);
  }
  require(!expected.size, `${preflightPath}: missing playbooks: ${[...expected.keys()].join(', ')}`);
  return fileDigest(file);
}

function writeOnce(root, name, data) {
  try {
    mkdirSync(join(root, 'eval'));
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  const file = join(childPath(root, 'eval', 'directory'), name.split('/').at(-1));
  try {
    writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, { flag: 'wx' });
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error(`${name} already exists; refusing to overwrite it`);
    throw error;
  }
}

function snapshotPreflight(root, paths) {
  const { contract, digest: contractSha256 } = releaseContract(root);
  require(paths[0] === contract.motion.stageEntry, 'first shared file must be the contract motion.stageEntry');
  const renderer = rendererSamples(root, [apiPath, ...paths]);
  writeOnce(root, snapshotPath, { contractSha256, renderer });
  console.log(`Recorded ${snapshotPath}; run calibration against these files.`);
}

function freeze(root, paths) {
  const { contract, digest: contractSha256 } = releaseContract(root);
  require(paths[0] === contract.motion.stageEntry, 'first shared file must be the contract motion.stageEntry');
  const renderer = rendererSamples(root, [apiPath, ...paths]);
  const preflightSha256 = preflight(root, contract.motion.playbooks);
  const snapshot = readJson(childPath(root, snapshotPath));
  require(snapshot?.contractSha256 === contractSha256, 'contract changed since the preflight kernel snapshot');
  const current = new Map(renderer.map(item => [item.path, item.sha256]));
  require(Array.isArray(snapshot.renderer) && snapshot.renderer.length === current.size, 'freeze and preflight snapshot must cover the same shared files');
  for (const item of snapshot.renderer) {
    require(current.has(item?.path), 'freeze and preflight snapshot must cover the same shared files');
    require(current.get(item.path) === item.sha256, `file changed since the preflight kernel snapshot: ${item.path}`);
    current.delete(item.path);
  }
  writeOnce(root, freezePath, { contractSha256, preflightSha256, renderer });
  console.log(`Recorded ${freezePath} with ${renderer.length} shared file(s); release evidence has not been checked.`);
}

function checkFreeze(root, digest, playbooks) {
  const frozen = readJson(childPath(root, freezePath));
  require(frozen?.contractSha256 === digest, 'stale freeze: style-contract.json content changed');
  require(Array.isArray(frozen.renderer), `${freezePath}: renderer must be a list of frozen files`);
  const samples = rendererSamples(root, frozen.renderer.map(sample => sample?.path));
  for (const [index, sample] of samples.entries()) {
    require(sample.sha256 === frozen.renderer[index]?.sha256, `stale freeze: renderer file changed: ${sample.path}`);
  }
  require(text(frozen.preflightSha256), 'freeze predates interaction preflight; validate a new child version instead of replacing its freeze');
  const preflightFile = childPath(root, preflightPath);
  require(fileDigest(preflightFile) === frozen.preflightSha256, `stale freeze: ${preflightPath} changed`);
  preflight(root, playbooks);
}

function evidenceFile(root, path, label) {
  try { return childPath(root, path); } catch (error) { throw new Error(`${label}: ${error.message}`); }
}

function checkReviews(root, reviews, label, minimum, positives, outcome) {
  const reviewers = new Set();
  const reports = new Set();
  require(Array.isArray(reviews), `${label}: expected a reviews list`);
  for (const [index, review] of reviews.entries()) {
    require(text(review?.reviewer), `${label}: each review needs a reviewer ID`);
    const reviewer = normalize(review.reviewer);
    require(!reviewers.has(reviewer), `${label}: reviews must have distinct reviewers`);
    require(review.blinded === true && positives.every(field => review[field] === true), `${label}: each review must be blinded with ${outcome}`);
    const report = evidenceFile(root, review.report, `${label}[${index}].report`);
    require(!reports.has(report), `${label}: use a separate report file for each reviewer`);
    reports.add(report);
    reviewers.add(reviewer);
  }
  require(reviewers.size >= minimum, `${label}: expected at least ${minimum} distinct blinded reviewer(s)`);
}

function checkCase(root, item, label, playbooks, requiredChecks, minReviewers, usedCaseFiles, firstPassFiles, finalFiles) {
  require(playbooks.has(item?.playbook), `${label}: playbook must match a name in motion.playbooks`);
  const firstPass = item.firstPass;
  require(['passed', 'failed'].includes(firstPass?.status) && text(firstPass.notes), `${label}: record firstPass status and notes`);
  const artifact = (path, field) => evidenceFile(root, path, `${label}.${field}`);
  if (firstPass.status === 'failed') {
    firstPassFiles.set(artifact(firstPass.evidence, 'firstPass.evidence'), `${label}.firstPass.evidence`);
    require(text(firstPass.prevention), `${label}.firstPass.prevention: record the shared change and regression check, or why the miss was local`);
  }
  const brief = readFileSync(artifact(item.brief, 'brief'), 'utf8');
  require(text(brief), `${label}.brief: expected written brief text`);
  function reserve(path, field) {
    const resolved = artifact(path, field);
    require(!usedCaseFiles.has(resolved), `${label}.${field}: file already used by ${usedCaseFiles.get(resolved)}; give each case its own runnable figure and browser report`);
    usedCaseFiles.set(resolved, `${label}.${field}`);
    return resolved;
  }
  finalFiles.add(reserve(item.artifact, 'artifact'));
  const browserFile = reserve(item.browserReport, 'browserReport');
  finalFiles.add(browserFile);
  const browser = readJson(browserFile);
  for (const field of ['rest', 'response', 'intendedRest', 'intendedResponse']) {
    finalFiles.add(artifact(item.captures?.[field], `captures.${field}`));
  }
  require(browser?.status === 'passed', `${label}.browserReport: status must be passed`);
  require(browser.frozenShell === true, `${label}.browserReport: frozenShell must be true; a figure-local workaround does not validate shell transfer`);
  for (const check of [...requiredChecks, ...checksFor(playbooks.get(item.playbook))]) {
    require(browser.checks?.[check] === true, `${label}.browserReport: checks.${check} must be true`);
  }
  checkReviews(root, item.reviews, `${label}.reviews`, minReviewers, ['rest', 'motion', 'craft', 'causality', 'spatial'], 'positive rest, motion and craft plus causality and spatial construction');
  return normalize(brief);
}

function checkRelease(root) {
  const { contract, digest } = releaseContract(root);
  checkFreeze(root, digest, contract.motion.playbooks);
  for (const doc of ['SKILL.md', 'renderer/API.md']) {
    const content = readFileSync(childPath(root, doc), 'utf8');
    require(text(content) && !content.includes(draftMarker), `${doc}: replace the draft with authored instructions`);
  }
  const evidence = readJson(childPath(root, 'eval/release-evidence.json'));
  require(text(evidence?.limitations) && text(evidence?.placement), 'release evidence must record limitations and placement');
  require(Array.isArray(evidence.calibration) && evidence.calibration.length >= 2, 'release evidence requires at least two calibration cases');
  require(Array.isArray(evidence.holdouts) && evidence.holdouts.length >= 3, 'release evidence requires at least three holdout cases');
  const playbooks = new Map(contract.motion.playbooks.map(item => [item.name, item.interactionKinds]));
  const requiredChecks = (contract.render.themes?.length ?? 0) > 1 ? [...browserChecks, 'themes'] : browserChecks;
  const usedCaseFiles = new Map();
  const firstPassFiles = new Map();
  const finalFiles = new Set();
  function checkGroup(group, minReviewers) {
    const cases = evidence[group];
    const briefs = cases.map((item, index) => checkCase(root, item, `${group}[${index}]`, playbooks, requiredChecks, minReviewers, usedCaseFiles, firstPassFiles, finalFiles));
    const covered = new Set(cases.map(item => item.playbook));
    require(covered.size >= 2, `${group}: use at least two distinct playbooks`);
    const missing = [...playbooks.keys()].filter(name => !covered.has(name));
    require(!missing.length, `${group}: missing declared playbooks: ${missing.join(', ')}`);
    return briefs;
  }
  const calibrationBriefs = new Set(checkGroup('calibration', 1));
  const holdoutBriefs = checkGroup('holdouts', 2);
  for (const [file, label] of firstPassFiles) {
    require(!finalFiles.has(file), `${label}: keep first-pass evidence separate from final artifacts, browser reports and captures`);
  }
  require(new Set(holdoutBriefs).size === holdoutBriefs.length, 'holdouts: use distinct written briefs');
  require(!holdoutBriefs.some(brief => calibrationBriefs.has(brief)), 'holdouts: written briefs must not duplicate calibration briefs');
  checkReviews(root, evidence.cohesion, 'cohesion', 2, ['groupedByConstruction'], 'groupedByConstruction set to true');
  console.log('Release gate passed: verifies evidence and metadata, not appearance or generalization.');
}

const args = process.argv.slice(2);
const mode = args[0];
const writing = mode === '--freeze' || mode === '--snapshot-preflight';
if (writing ? args.length < 3 : args.length !== 1 || args[0].startsWith('--')) {
  console.error('usage: node scripts/check-release.mjs <child-dir> | (--snapshot-preflight | --freeze) <child-dir> <stage-entry-file> [<other-shared-file> ...]');
  process.exitCode = 2;
} else {
  try {
    const root = realpathSync(args[writing ? 1 : 0]);
    require(statSync(root).isDirectory(), 'child must be a directory');
    if (mode === '--snapshot-preflight') snapshotPreflight(root, args.slice(2));
    else if (mode === '--freeze') freeze(root, args.slice(2));
    else checkRelease(root);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
