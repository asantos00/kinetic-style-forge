import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [destination, ...extra] = process.argv.slice(2);
if (!destination || extra.length) throw Error('usage: node scripts/stage-pages-experiments.mjs <site-root>/experiments');
const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(destination);
const escapeMarkup = value => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

// Stage a fixed allowlist into a new directory, so no evidence files can ride along from the archive or a previous build.
await mkdir(output);
async function copy(source, target) {
  const file = join(output, target);
  await mkdir(dirname(file), { recursive: true });
  await copyFile(join(root, source), file);
}
for (const name of ['index.html', 'experiments.css']) await copy(`pages/experiments/${name}`, name);

const foundry = 'experiments/foundry-figure';
const vise = `${foundry}/examples/vise`;
await stageStudy({
  slug: 'foundry-vise',
  family: 'Foundry',
  figure: vise,
  renderer: 'foundry',
  runtime: `${foundry}/lib/foundry-runtime.js`,
  mount: 'mountFoundry',
  options: 'fallback, ...config',
  surface: 'canvas',
  poster: 'poster.webp',
  fallbackText: 'Still view shown. This study needs JavaScript and WebGL 2 for live 3D.',
  files: {
    'poster.webp': `${vise}/poster.webp`,
    'rest.webp': `${foundry}/look/vise/small-rest.webp`,
    'answer.webp': `${foundry}/look/vise/small-answer.webp`,
    'vendor/three.module.min.js': `${foundry}/vendor/three.module.min.js`,
    'vendor/three.core.min.js': `${foundry}/vendor/three.core.min.js`,
    'vendor/THREE-LICENSE.txt': `${foundry}/vendor/THREE-LICENSE.txt`,
  },
  license: '<a href="./vendor/THREE-LICENSE.txt">Three.js MIT notice</a>',
});

await stageStudy({
  slug: 'cutwork-lens-cap',
  family: 'Cutwork Relief',
  figure: 'experiments/cutwork-relief/examples/camera-cap',
  renderer: 'cutwork',
  runtime: 'experiments/cutwork-relief/lib/runtime.js',
  mount: 'mountCutwork',
  options: 'config',
  surface: 'svg',
  poster: 'rest.webp',
  fallbackText: 'Still view shown. Enable JavaScript to move the lens cap.',
  files: {
    'rest.webp': 'pages/experiments/posters/cutwork-lens-cap-rest.webp',
    'answer.webp': 'pages/experiments/posters/cutwork-lens-cap-answer.webp',
  },
});

const threadwork = 'experiments/threadwork';
const inkCast = 'experiments/ink-cast';
for (const [target, source] of Object.entries({
  'threadwork-pressure/index.html': 'pages/experiments/threadwork-pressure.html',
  'threadwork-pressure/queue.webp': 'pages/experiments/posters/threadwork-pressure-queue.webp',
  'threadwork-pressure/retry.webp': 'pages/experiments/posters/threadwork-pressure-retry.webp',
  'threadwork-pressure/examples/pressure.mjs': `${threadwork}/examples/pressure.mjs`,
  'threadwork-pressure/lib/pressure-engine.js': `${threadwork}/lib/pressure-engine.js`,
  'threadwork-pressure/lib/pressure-preview.js': `${threadwork}/lib/pressure-preview.js`,
  'threadwork-pressure/lib/threadwork-board.js': `${threadwork}/lib/threadwork-board.js`,
  'ink-cast-tongs/index.html': 'pages/experiments/ink-cast-tongs.html',
  'ink-cast-tongs/rest.png': 'pages/experiments/posters/ink-cast-tongs-rest.png',
  'ink-cast-tongs/squeezed.png': 'pages/experiments/posters/ink-cast-tongs-squeezed.png',
  'ink-cast-tongs/examples/tongs.mjs': `${inkCast}/examples/tongs.mjs`,
  'ink-cast-tongs/renderer/ink.mjs': `${inkCast}/renderer/ink.mjs`,
  'ink-cast-tongs/renderer/stage.mjs': `${inkCast}/renderer/stage.mjs`,
})) await copy(source, target);

async function stageStudy(study) {
  const { slug, family, figure, renderer, runtime, mount, options, surface, poster, fallbackText, files, license } = study;
  for (const [target, source] of Object.entries({ ...files, 'model.js': `${figure}/model.js`, 'lib/runtime.js': runtime })) {
    await copy(source, `${slug}/${target}`);
  }
  const manifest = JSON.parse(await readFile(join(root, figure, 'figure.json'), 'utf8'));
  const { title, description, instruction, open, forward, reverse } = manifest;
  const config = Object.fromEntries(['open', 'closed', 'progress', 'forward', 'reverse', 'reverseDrag'].filter(key => key in manifest).map(key => [key, manifest[key]]));
  const esc = escapeMarkup;
  await writeFile(join(output, slug, 'index.html'), `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${esc(description)}">
  <title>${esc(title)} — ${family} · Style Lathe</title>
  <link rel="stylesheet" href="../../style.css">
  <link rel="stylesheet" href="../experiments.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header shell">
    <a class="brand" href="../../">Style Lathe</a>
    <nav aria-label="Main"><a href="../">← Experiments</a></nav>
  </header>
  <main class="study" id="main">
    <p class="eyebrow"><span class="mark" aria-hidden="true"></span> Archive study / ${family}</p>
    <h1>${esc(title)}</h1>
    <p class="study-instruction">${esc(instruction)}</p>
    <div id="scene" class="study-art ${renderer}" role="img" aria-label="${esc(description)}"><img src="./${poster}" alt=""></div>
    <div class="study-controls">
      <div class="study-positions">
        <label for="jaw">Position</label>
        <input id="jaw" type="range" min="0" max="100" value="0" aria-valuetext="${esc(open)}" disabled>
      </div>
      <button id="demo" class="button primary" type="button" data-forward="${esc(forward)}" data-reverse="${esc(reverse)}" disabled>${esc(forward)}</button>
      <p class="study-unavailable" id="fallback">${fallbackText}</p>
    </div>
    <footer class="study-provenance"><a href="../">Compare the stills and read the study notes</a>${license ?? ''}</footer>
  </main>
  <script type="module">
    import { ${mount} } from './lib/runtime.js';
    import { model } from './model.js';

    const art = document.getElementById('scene');
    const slider = document.getElementById('jaw');
    const button = document.getElementById('demo');
    const fallback = document.getElementById('fallback');
    const config = ${JSON.stringify(config).replaceAll('<', '\\u003c')};
    ${mount}({ art, slider, button, model, ${options} });
    if (art.querySelector('${surface}')) {
      slider.disabled = button.disabled = false;
      fallback.hidden = true;
    }
  </script>
</body>
</html>
`);
}
