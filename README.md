# Kinetic Style Forge

**Turn an art direction into an illustration skill your team can use again.** Give Kinetic Style Forge an original brief or rights-cleared references, a placement, and the kind of behavior you want to show. It helps you build a standalone skill with drawing rules, a reusable renderer, and controls that let viewers see what changes and why. Then it tests that skill on subjects the original author didn’t draw.

[Read the guide and try the interactive examples](https://asantos00.github.io/kinetic-style-forge/) · [Selected experiments](https://asantos00.github.io/kinetic-style-forge/experiments/) · [Quick start](https://asantos00.github.io/kinetic-style-forge/quickstart.md) · [For agents (`llms.txt`)](https://asantos00.github.io/kinetic-style-forge/llms.txt).

**Method credit:** [Hairline by Lucas Marques](https://github.com/lucasmarkes/hairline/blob/034f4bf9902c6adcf3cf39d82f85e6010cb4e094/skills/hairline-create/concepts.md) informed Forge’s approach to recognizable objects, meaningful gestures, and visual review. See the [pattern breakdown](references/method.md) for what Forge takes from the pinned upstream work and what it leaves behind. Forge does not include Hairline’s runtime or artwork.

**What ships:** the creator, its scaffolder, templates, and evaluation tools. The public showcase is separate from the install. A new child skill uses its *own* renderer and examples, not ours.

## Install the creator

Paste this into your coding agent:

> Install the kinetic-style-forge skill from https://github.com/asantos00/kinetic-style-forge into this project using the skills CLI. Use this project’s agent target, or ask me if it isn’t clear. Then load the skill and ask what I want to illustrate and what it should look like.

Or run the standard [skills CLI](https://github.com/vercel-labs/skills) from the project directory:

```sh
npx skills add https://github.com/asantos00/kinetic-style-forge --skill kinetic-style-forge
```

Other installs:

- **Offline ZIP:** [Download the creator](https://asantos00.github.io/kinetic-style-forge/kinetic-style-forge-creator.zip), unzip it, and put the `kinetic-style-forge/` folder in your agent’s configured skills directory or point the agent at its `SKILL.md`.
- **GitHub:** Run `git clone --depth 1 https://github.com/asantos00/kinetic-style-forge.git`. Use only the checkout’s [`.apm/skills/kinetic-style-forge/`](.apm/skills/kinetic-style-forge/) folder as above; don’t install the entire checkout as a skill.
- **APM:** From the project using the skill, run `apm install 'asantos00/kinetic-style-forge#v0.1.0' --target agent-skills`. This deploys to `.agents/skills/kinetic-style-forge/`; choose a different [APM target](https://microsoft.github.io/apm/reference/targets-matrix/) if your agent uses another location.

The [installation guide](https://asantos00.github.io/kinetic-style-forge/install.md) also covers the optional local ZIP installer. These paths install the same [Agent Skill](https://agentskills.io/specification): `SKILL.md`, `references/`, `scripts/`, and `templates/`. Use Node.js 22+ for the tools. There is no background service or package-manager dependency. Optional browser probes use separately installed Playwright and Chromium.

## Create a style skill

1. **Start from the style, not a kit.** Use [`SKILL.md`](.apm/skills/kinetic-style-forge/SKILL.md) to audition distinct ways of drawing a shared brief. Extract concrete rules for form, materials, projection, edges, and motion. Choose the renderer that fits the style rather than repainting somebody else's renderer.
   For examples of how to choose between a full system map, a detail, a component motif, or a fair before/after, read [Editorial placement](references/editorial-placement.md).
2. **Create a draft.** Run `node scripts/scaffold-style.mjs my-style ./my-style`. This gives you a child skill workspace, a draft contract, and an evaluation layout. It deliberately does not choose a camera, drawing API, or visual solution for you.
3. **Author and calibrate.** Build a fixed renderer and two polished examples with distinct interactions. Review the resting silhouette, overlaps, actual mechanism, and intended placement. Before freeze, record a passing [interaction preflight](references/interaction-preflight.md) for all promised playbooks. Workarounds don't count as support. Then freeze the contract, renderer and preflight before giving new briefs to other authors.
4. **Try to break it.** Use at least three unseen briefs covering every declared playbook. Have fresh reviewers examine the figures without captions or target images. Score visible motion, causal explanation, and spatial construction separately. Preserve evidence of first-pass failures even after revision. Run `node scripts/check-release.mjs ./my-style` for the structural and evidence gate. That command checks the record; people still judge the art.

Forge is **not a drawing kit or a one-click image generator**. The method is style-agnostic, not a guarantee of quality for any look or subject. A child skill is ready within the construction, motion, and placement it actually demonstrates. Treat holdout failures as input to the shared rules. Keep the failed evidence and document the preventive check, or why the issue is figure-local. Existing skills don't acquire these guarantees automatically: evaluate a new version under the current gate without overwriting its old freeze.

## Curated showcase, not a drawing kit

[Try the Foundry Bench Vise and the Cutwork Swing-away Lens Cap](https://asantos00.github.io/kinetic-style-forge/experiments/). The vise shows one moving mechanism on a fixed stage; the lens cap shows a revision after a blind-review miss. These are authored studies, not validated child skills. The blind visual pilots used model-agent reviewers, not human participants.

![Foundry Bench Vise calibration specimen, with cast red housing, machined jaws and a visible screw handle](experiments/foundry-figure/examples/vise/poster.webp)

The vise uses Three.js; see the [third-party notices](THIRD_PARTY_NOTICES.md). No project-wide license grant is specified for Forge’s original material.

## Work on the creator

Edit [`forge-skill.md`](forge-skill.md) and the root `references/`, `scripts/`, and `templates/`. There is deliberately no root `SKILL.md`: APM would install the entire checkout as a single skill bundle. Generate a fresh skill folder and use it to update `.apm/skills/kinetic-style-forge/` after changing creator files:

```sh
node scripts/package-creator.mjs ./dist/kinetic-style-forge
```

CI checks that the generated skill matches the APM copy. Run `node --test tests/*.test.mjs pages/experiments/stage-pages-experiments.test.mjs` for the creator and curated Pages tests, or stage the guide into a new directory with `bash scripts/stage-pages.sh ./dist/site` (the parent directory must exist).
