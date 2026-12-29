import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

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

test('stage-pages publishes only the guide, creator and the two curated studies', async t => {
  const scratch = await mkdtemp(join(tmpdir(), 'forge-pages-experiments-'));
  t.after(() => rm(scratch, { recursive: true, force: true }));
  const site = join(scratch, 'site');
  const output = join(site, 'experiments');
  const run = () => spawnSync('bash', [stagePages, site], { cwd: scratch, encoding: 'utf8' });
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual((await readdir(site)).sort(), [
    'experiments', 'index.html', 'install-skill.py', 'install.md', 'kinetic-style-forge-creator.zip',
    'llms.txt', 'quickstart.md', 'skill-manifest.json', 'specimens.js', 'style.css',
  ]);
  const extracted = join(scratch, 'extracted');
  const unzip = spawnSync('python3', ['-m', 'zipfile', '-e', join(site, 'kinetic-style-forge-creator.zip'), extracted], { encoding: 'utf8' });
  assert.equal(unzip.status, 0, unzip.stderr);
  assert.deepEqual(await readdir(extracted), ['kinetic-style-forge']);
  const packaged = join(extracted, 'kinetic-style-forge');
  const canonical = fileURLToPath(new URL('.apm/skills/kinetic-style-forge/', repo));
  const skillFiles = await listFiles(canonical);
  assert.deepEqual(await listFiles(packaged), skillFiles);
  for (const file of skillFiles) {
    assert.deepEqual(await readFile(join(packaged, file)), await readFile(join(canonical, file)), file);
  }
  assert.deepEqual(await listFiles(output), [
    'cutwork-lens-cap/answer.webp',
    'cutwork-lens-cap/index.html',
    'cutwork-lens-cap/lib/runtime.js',
    'cutwork-lens-cap/model.js',
    'cutwork-lens-cap/rest.webp',
    'experiments.css',
    'foundry-vise/answer.webp',
    'foundry-vise/index.html',
    'foundry-vise/lib/runtime.js',
    'foundry-vise/model.js',
    'foundry-vise/poster.webp',
    'foundry-vise/rest.webp',
    'foundry-vise/vendor/THREE-LICENSE.txt',
    'foundry-vise/vendor/three.core.min.js',
    'foundry-vise/vendor/three.module.min.js',
    'index.html',
  ]);
  for (const [file, original] of Object.entries({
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
  })) {
    assert.deepEqual(await readFile(join(output, file)), await readFile(new URL(original, repo)), file);
  }
  const gallery = await readFile(join(output, 'index.html'), 'utf8');
  for (const slug of ['foundry-vise', 'cutwork-lens-cap']) {
    assert.ok(gallery.includes(`href="./${slug}/"`));
    const html = await readFile(join(output, slug, 'index.html'), 'utf8');
    assert.ok(html.includes('href="../../style.css"'));
    assert.ok(!html.includes(scratch));
  }
  assert.notEqual(run().status, 0, 'a site directory must be new');
  const repeatedExperiments = spawnSync(process.execPath, [stageExperiments, output], { cwd: scratch, encoding: 'utf8' });
  assert.notEqual(repeatedExperiments.status, 0);
  assert.match(repeatedExperiments.stderr, /EEXIST/);
});
