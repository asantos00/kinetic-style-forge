import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { pressureEngine, pressureRates } from '../../experiments/threadwork/lib/pressure-engine.js';
import tongs from '../../experiments/ink-cast/examples/tongs.mjs';

const repo = new URL('../../', import.meta.url);
const stagePages = fileURLToPath(new URL('scripts/stage-pages.sh', repo));
const stageExperiments = fileURLToPath(new URL('scripts/stage-pages-experiments.mjs', repo));

async function listFiles(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(entry => {
    const name = `${prefix}${entry.name}`;
    return entry.isDirectory() ? listFiles(join(directory, entry.name), `${name}/`) : name;
  }));
  return files.flat().sort();
}

test('stage-pages publishes only the guide, creator and four curated studies', async t => {
  const scratch = await mkdtemp(join(tmpdir(), 'style-lathe-pages-experiments-'));
  t.after(() => rm(scratch, { recursive: true, force: true }));
  const site = join(scratch, 'site');
  const output = join(site, 'experiments');
  const archive = 'style-lathe-creator.zip';
  const run = () => spawnSync('bash', [stagePages, site], { cwd: scratch, encoding: 'utf8' });
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual((await readdir(site)).sort(), [
    'experiments', 'index.html', 'install-skill.py', 'install.md', 'llms.txt', 'quickstart.md',
    'skill-manifest.json', 'specimens.js', archive, 'style.css',
  ]);
  const home = await readFile(join(site, 'index.html'), 'utf8');
  const manifest = JSON.parse(await readFile(join(site, 'skill-manifest.json'), 'utf8'));
  assert.ok(home.includes('<title>Style Lathe — A factory for illustration styles</title>'));
  assert.ok(home.includes('<h3>Folded Plate</h3>'));
  assert.ok(home.includes('href="./experiments/">More live studies'));
  assert.equal(manifest.name, 'style-lathe');
  assert.equal(manifest.package.url, `https://asantos00.github.io/style-lathe/${archive}`);
  assert.equal(manifest.github.repository, 'https://github.com/asantos00/style-lathe');
  assert.equal(manifest.github.skillDirectory, '.apm/skills/style-lathe/');
  assert.equal(manifest.skillsCli.command, 'npx skills add https://github.com/asantos00/style-lathe --skill style-lathe');
  assert.equal(manifest.apm.package, 'asantos00/style-lathe#v0.2.0');
  assert.equal(manifest.apm.skillDirectory, '.agents/skills/style-lathe/');
  assert.ok(home.includes(`href="./${archive}"`));
  assert.ok(home.includes(manifest.skillsCli.command));
  assert.ok(home.includes(`apm install '${manifest.apm.package}' --target ${manifest.apm.target}`));
  const extracted = join(scratch, 'extracted');
  const unzip = spawnSync('python3', ['-m', 'zipfile', '-e', join(site, archive), extracted], { encoding: 'utf8' });
  assert.equal(unzip.status, 0, unzip.stderr);
  assert.equal(manifest.package.root, 'style-lathe/');
  assert.deepEqual(await readdir(extracted), ['style-lathe']);
  const packaged = join(extracted, manifest.package.root);
  assert.deepEqual(await readdir(new URL('.apm/skills/', repo)), ['style-lathe']);
  const canonical = fileURLToPath(new URL(manifest.github.skillDirectory, repo));
  const skillFiles = await listFiles(canonical);
  assert.deepEqual(await listFiles(packaged), skillFiles);
  for (const file of skillFiles) {
    assert.deepEqual(await readFile(join(packaged, file)), await readFile(join(canonical, file)), file);
  }
  const copies = {
    'index.html': 'pages/experiments/index.html',
    'experiments.css': 'pages/experiments/experiments.css',
    'foundry-vise/poster.webp': 'experiments/foundry-figure/examples/vise/poster.webp',
    'foundry-vise/rest.webp': 'experiments/foundry-figure/look/vise/small-rest.webp',
    'foundry-vise/answer.webp': 'experiments/foundry-figure/look/vise/small-answer.webp',
    'foundry-vise/lib/runtime.js': 'experiments/foundry-figure/lib/foundry-runtime.js',
    'foundry-vise/model.js': 'experiments/foundry-figure/examples/vise/model.js',
    'foundry-vise/vendor/THREE-LICENSE.txt': 'experiments/foundry-figure/vendor/THREE-LICENSE.txt',
    'foundry-vise/vendor/three.core.min.js': 'experiments/foundry-figure/vendor/three.core.min.js',
    'foundry-vise/vendor/three.module.min.js': 'experiments/foundry-figure/vendor/three.module.min.js',
    'cutwork-lens-cap/rest.webp': 'pages/experiments/posters/cutwork-lens-cap-rest.webp',
    'cutwork-lens-cap/answer.webp': 'pages/experiments/posters/cutwork-lens-cap-answer.webp',
    'cutwork-lens-cap/lib/runtime.js': 'experiments/cutwork-relief/lib/runtime.js',
    'cutwork-lens-cap/model.js': 'experiments/cutwork-relief/examples/camera-cap/model.js',
    'threadwork-pressure/index.html': 'pages/experiments/threadwork-pressure.html',
    'threadwork-pressure/queue.webp': 'pages/experiments/posters/threadwork-pressure-queue.webp',
    'threadwork-pressure/retry.webp': 'pages/experiments/posters/threadwork-pressure-retry.webp',
    'threadwork-pressure/examples/pressure.mjs': 'experiments/threadwork/examples/pressure.mjs',
    'threadwork-pressure/lib/pressure-engine.js': 'experiments/threadwork/lib/pressure-engine.js',
    'threadwork-pressure/lib/pressure-preview.js': 'experiments/threadwork/lib/pressure-preview.js',
    'threadwork-pressure/lib/threadwork-board.js': 'experiments/threadwork/lib/threadwork-board.js',
    'ink-cast-tongs/index.html': 'pages/experiments/ink-cast-tongs.html',
    'ink-cast-tongs/rest.png': 'pages/experiments/posters/ink-cast-tongs-rest.png',
    'ink-cast-tongs/squeezed.png': 'pages/experiments/posters/ink-cast-tongs-squeezed.png',
    'ink-cast-tongs/examples/tongs.mjs': 'experiments/ink-cast/examples/tongs.mjs',
    'ink-cast-tongs/renderer/ink.mjs': 'experiments/ink-cast/renderer/ink.mjs',
    'ink-cast-tongs/renderer/stage.mjs': 'experiments/ink-cast/renderer/stage.mjs',
  };
  const files = [...Object.keys(copies), 'cutwork-lens-cap/index.html', 'foundry-vise/index.html'].sort();
  assert.deepEqual(await listFiles(output), files);
  for (const [file, original] of Object.entries(copies)) {
    assert.deepEqual(await readFile(join(output, file)), await readFile(new URL(original, repo)), file);
  }
  const gallery = await readFile(join(output, 'index.html'), 'utf8');
  assert.ok(gallery.includes('<title>Experiments — Style Lathe</title>'));
  for (const [slug, study] of [
    ['foundry-vise', 'Bench Vise — Foundry'],
    ['cutwork-lens-cap', 'Swing-away Lens Cap — Cutwork Relief'],
    ['threadwork-pressure', 'Conveyor with a Retry Loop — Threadwork'],
    ['ink-cast-tongs', 'Spring Kitchen Tongs — Ink Cast'],
  ]) {
    assert.ok(gallery.includes(`href="./${slug}/"`));
    const html = await readFile(join(output, slug, 'index.html'), 'utf8');
    assert.ok(html.includes(`<title>${study} · Style Lathe</title>`));
    assert.ok(html.includes('href="../../style.css"'));
  }
  for (const file of files.filter(name => /\.(?:html|css|m?js)$/.test(name) && !name.includes('/vendor/'))) {
    const path = join(output, file);
    const source = await readFile(path, 'utf8');
    assert.doesNotMatch(source, /candlelit|dark[ -]field|witness[ -]light|porcelain|hairline|\/(?:home|tmp)\//i, file);
    for (const [, htmlLink, moduleLink] of source.matchAll(/(?:href|src)="(\.{1,2}\/[^"#]*)"|from '(\.{1,2}\/[^']+)'/g)) {
      const ref = htmlLink ?? moduleLink;
      const target = resolve(dirname(path), ref);
      assert.ok(target === site || target.startsWith(`${site}${sep}`), `${file}: ${ref} leaves staged site`);
      await assert.doesNotReject(stat(target), `${file}: ${ref} must resolve`);
    }
  }
  assert.notEqual(run().status, 0, 'a site directory must be new');
  const repeatedExperiments = spawnSync(process.execPath, [stageExperiments, output], { cwd: scratch, encoding: 'utf8' });
  assert.notEqual(repeatedExperiments.status, 0);
  assert.match(repeatedExperiments.stderr, /EEXIST/);
});

test('the fixed tongs pointer region covers both handles as drawn at rest', () => {
  const [left, top, width, height] = tongs.hit;
  for (const [label, x, y] of [['upper handle', 200, 97], ['lower handle', 200, 151],
    ['upper grip', 318, 83], ['lower grip', 330, 185]]) {
    // Hand-measured points from the 448 × 336 native rest capture.
    assert.ok(x / 448 > left && x / 448 < left + width
      && y / 336 > top && y / 336 < top + height, `${label} must be touchable`);
  }
});

test('Threadwork pressure engine stops new arrivals without stopping service and retries the same parcel', () => {
  const engine = pressureEngine();
  const fast = engine.tick(4);
  assert.equal(fast.backpressure, true);
  assert.equal(fast.queued, 5);

  engine.rate(pressureRates.paused);
  const stopped = engine.tick(4);
  assert.equal(stopped.issued, fast.issued);
  assert.ok(stopped.accepted > fast.accepted);
  assert.equal(stopped.returning, 2);

  engine.rate(pressureRates.slow);
  const finish = engine.tick(30);
  assert.equal(finish.accepted, 8);
  assert.equal(finish.done, true);
  for (const event of ['reject', 'retry-admitted']) {
    assert.deepEqual(engine.history().filter(row => row.event === event).map(row => row.id), [2]);
  }
});
