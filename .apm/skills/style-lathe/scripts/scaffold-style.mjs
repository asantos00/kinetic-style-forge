import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { draftMarker, readJson } from './style-release-lib.mjs';

const template = name => readJson(new URL(`../templates/${name}`, import.meta.url));
const json = value => `${JSON.stringify(value, null, 2)}\n`;

const evaluation = `# Release evidence

This is a draft, not an approved style. Author the child skill, contract, renderer and calibration examples from scratch. Remove the draft marker from \`SKILL.md\` and \`renderer/API.md\` only after replacing them with real instructions.

## Freeze and test

1. Fill \`style-contract.json\`, including \`motion.stageEntry\` and \`interactionKinds\` on each playbook. For multiple themes, list distinct names in \`render.themes\`. Set the contract to selected and snapshot the stage entry and all shared renderer, input, preview and capture files before formal preflight. Pass child-relative paths, stage entry first; \`renderer/API.md\` is included automatically:

   \`node <skill-dir>/scripts/check-release.mjs --snapshot-preflight <child-dir> <stage-entry-file> [<other-shared-files> ...]\`

   Run each calibration exercise and fill \`eval/interaction-preflight.json\` (see the creator's \`references/interaction-preflight.md\`). Freeze the same files before authoring holdouts:

   \`node <skill-dir>/scripts/check-release.mjs --freeze <child-dir> <stage-entry-file> [<other-shared-files> ...]\`

   This creates \`eval/freeze.json\` once. The contract fingerprint includes all JSON fields except the top-level \`status\`; JSON whitespace and object key order do not matter. Renderer files and the interaction preflight record are hashed byte for byte. Status may move from selected to validated without invalidating the freeze. Keep the old freeze and evidence with the prior version when revising; use a new version and fresh holdouts rather than editing the freeze.
2. Record at least two calibration cases, with at least one per declared playbook. Give independent authors at least three new written holdout briefs across all declared playbooks, with the frozen rules and API, not peer answers. Keep first-pass notes and misses even if artifacts are later revised; disclose revisions and what authors saw in limitations.
3. Run browser checks with tools appropriate to your renderer. Inspect the response and intended-size placement. Give reviewers anonymized captures or demos without the brief, expected answer, or style name. Retain the actual blind reports and record positive results for object recognition at rest, readable motion, craft, spatial construction and visible cause/consequence as separate checks; changing pose alone is not causality. Each calibration needs at least one reviewer; each holdout needs two distinct reviewers. Separately, ask at least two blinded reviewers to group the family by shared construction, ideally among distractors. They may also review individual cases.
4. Review the completed evidence with \`node <skill-dir>/scripts/check-release.mjs <child-dir>\`. A passing gate verifies evidence and metadata, not visual appearance, authenticity of review, or generalization. It does not update the contract or approve a style.

## File format

Fill \`eval/release-evidence.json\`: \`placement\` and \`limitations\` are nonempty strings describing tested sizes/contexts and scope, misses or revisions. \`calibration\` and \`holdouts\` are arrays of case objects in the format below. All file paths are relative to the child directory and must point to nonempty files inside it, even when using symlinks. Use forward slashes and no dot segments. Holdout brief text must be distinct within holdouts and from calibration briefs, not just different filenames. Reviewer IDs may be anonymized but must identify different reviewers on the same case, each with a separate report file.

\`\`\`json
{
  "playbook": "exact name from motion.playbooks",
  "brief": "eval/case/brief.md",
  "artifact": "eval/case/figure.html",
  "browserReport": "eval/case/browser.json",
  "captures": {
    "rest": "eval/case/rest.png",
    "response": "eval/case/response.png",
    "intendedRest": "eval/case/intended-rest.png",
    "intendedResponse": "eval/case/intended-response.png"
  },
  "firstPass": { "status": "failed", "notes": "Record the original miss.", "evidence": "eval/case/first-pass.png", "prevention": "Record the shared change and regression check, or why this was local." },
  "reviews": [
    { "reviewer": "reviewer-a", "blinded": true, "rest": true, "motion": true, "craft": true, "causality": true, "spatial": true, "report": "eval/case/reviewer-a.md" }
  ]
}
\`\`\`

The paths above illustrate the format, not existing files. The artifact is the runnable figure (HTML is an example, not required). Each case needs its own artifact and browser report, even if you ran all the checks together. Capture rest and response both for general inspection and at the intended placement size. First-pass status is \`passed\` or \`failed\` with nonempty notes; use the original outcome, not the revised result. On a failure, link the preserved first-pass capture or interaction trace in \`firstPass.evidence\`. In \`firstPass.prevention\`, record what shared stage, drawing rule, brief, or review check would catch it next time and how it is checked, or explain why this was figure-local. A change to anything frozen needs a new version and fresh holdouts. Add a second review entry for each holdout. The release gate checks recorded browser and review results, not the media itself.

The release-level \`cohesion\` array needs at least two distinct reviewers, each with a separate report file and both booleans set to true. Use this entry format:

\`\`\`json
{ "reviewer": "reviewer-a", "blinded": true, "groupedByConstruction": true, "report": "eval/cohesion/reviewer-a.md" }
\`\`\`

Each \`browserReport\` is JSON with \`status\` equal to \`"passed"\`, \`frozenShell\` set to \`true\`, and these checks set to boolean \`true\`. Also add the check keys for the case's declared interaction kinds (see the creator's interaction preflight reference). With two or more entries in \`render.themes\`, also require \`checks.themes\` to be \`true\`. Normalize output from your browser tool to this format after running the checks, and manually inspect intermediate poses and mechanism contacts. Do not mark unchecked behavior or a custom-shell workaround as passed.

\`\`\`json
{
  "status": "passed",
  "frozenShell": true,
  "checks": {
    "deterministicRest": true,
    "visibleResponse": true,
    "bounds": true,
    "pointer": true,
    "keyboard": true,
    "touch": true,
    "reducedMotion": true,
    "offscreen": true,
    "console": true,
    "intermediatePosesInspected": true,
    "mechanismContactInspected": true,
    "truthfulInputLabels": true,
    "demoUsesLiveTransitions": true
  }
}
\`\`\`
`;

function scaffold(slug, dir) {
  const contract = { ...template('style-contract.json'), name: slug, status: 'audition' };
  const evidence = template('release-evidence.json');
  mkdirSync(dir);
  for (const subdir of ['renderer', 'eval', 'examples']) mkdirSync(join(dir, subdir));
  const files = {
    'SKILL.md': `---
name: ${slug}
description: Draft style study; not ready to use.
---

${draftMarker}

# ${slug} (draft)

## When to use this style

## Drawing and motion rules

See [style contract](style-contract.json) and [renderer API](renderer/API.md).

## Authoring and verification

See [evaluation instructions](eval/README.md).
`,
    'style-contract.json': json(contract),
    'renderer/API.md': `# Renderer API (draft)

${draftMarker}

## Entry points and preview

## Geometry, paint and occlusion

## Input and lifecycle

## Capture and verification
`,
    'eval/release-evidence.json': json(evidence),
    'eval/interaction-preflight.json': json({ playbooks: [] }),
    'eval/README.md': evaluation,
    'examples/README.md': '# Calibration examples (draft)\n\nNo examples are supplied. Author at least two calibration figures, with at least one per declared playbook.\n',
  };
  for (const [file, content] of Object.entries(files)) writeFileSync(join(dir, file), content, { flag: 'wx' });
  console.log(`Created draft style ${slug} at ${dir}; not approved.`);
}

const [slug, dir, ...extra] = process.argv.slice(2);
if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !dir || extra.length) {
  console.error('usage: node scripts/scaffold-style.mjs <lowercase-slug> <new-dir>');
  process.exitCode = 2;
} else {
  try {
    scaffold(slug, dir);
  } catch (error) {
    console.error(error.code === 'EEXIST' ? `Refusing to overwrite an existing path: ${error.path}` : error.message);
    process.exitCode = 1;
  }
}
