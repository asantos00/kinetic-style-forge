# Style Lathe

**Ask your coding agent to make a visual skill for your brand.** Style Lathe helps it turn your art direction into a separate, reusable skill, then test it on fresh subjects. Your agent runs the tools; you choose the direction.

[Read the guide and try the interactive examples](https://asantos00.github.io/style-lathe/) · [Selected experiments](https://asantos00.github.io/style-lathe/experiments/) · [Quick start](https://asantos00.github.io/style-lathe/quickstart.md) · [For agents (`llms.txt`)](https://asantos00.github.io/style-lathe/llms.txt).

**Inspired by [Hairline by Lucas Marques](https://github.com/lucasmarkes/hairline):** motion that shows how things work. [What we learned from Hairline](references/method.md). No Hairline art or runtime is bundled.

**What ships:** the creator, its scaffolder, templates, and evaluation tools. The public showcase is separate from the install. A new child skill uses its *own* renderer and examples, not ours.

## Install the creator

Paste this into your coding agent:

> Install Style Lathe from https://github.com/asantos00/style-lathe. Use it to create a reusable illustration skill for my brand. Ask for my brand guidelines and what the visuals should explain, then show me two directions.

Or run the standard [skills CLI](https://github.com/vercel-labs/skills) from the project directory:

```sh
npx skills add https://github.com/asantos00/style-lathe --skill style-lathe
```

Other installs:

- **Offline ZIP:** [Download the creator](https://asantos00.github.io/style-lathe/style-lathe-creator.zip), unzip it, and put the `style-lathe/` folder in your agent’s configured skills directory or point the agent at its `SKILL.md`.
- **GitHub:** Run `git clone --depth 1 https://github.com/asantos00/style-lathe.git`. Use only the checkout’s [`.apm/skills/style-lathe/`](.apm/skills/style-lathe/) folder as above; don’t install the entire checkout as a skill.
- **APM:** From the project using the skill, run `apm install 'asantos00/style-lathe#v0.2.0' --target agent-skills`. This deploys to `.agents/skills/style-lathe/`; choose a different [APM target](https://microsoft.github.io/apm/reference/targets-matrix/) if your agent uses another location.

The [installation guide](https://asantos00.github.io/style-lathe/install.md) also covers upgrades and the optional local ZIP installer. These paths install the same [Agent Skill](https://agentskills.io/specification): `SKILL.md`, `references/`, `scripts/`, and `templates/`. Use Node.js 22+ for the tools. There is no background service or package-manager dependency. Optional browser probes use separately installed Playwright and Chromium.

## Create a style skill

1. **Brief it.** Name the visual direction, placement, and action.
2. **Audition it.** Pick drawing rules, not just a palette. Have your agent scaffold the new skill with `node scripts/scaffold-style.mjs my-style ./my-style`.
3. **Test and freeze it.** Check the shared renderer and controls with [interaction preflight](references/interaction-preflight.md).
4. **Try fresh subjects.** Let other authors use those rules. Ask blind readers what moved and why. Keep the misses.

The [creator skill](.apm/skills/style-lathe/SKILL.md) has the full procedure.

Style Lathe is **not a drawing kit or a one-click image generator**. The method is style-agnostic, not a guarantee of quality for any look or subject. A child skill is ready within the construction, motion, and placement it actually demonstrates. Treat holdout failures as input to the shared rules. Keep the failed evidence and document the preventive check, or why the issue is figure-local. Existing skills don't acquire these guarantees automatically: evaluate a new version under the current gate without overwriting its old freeze.

## Curated showcase, not a drawing kit

[Try the Foundry Bench Vise and the Cutwork Swing-away Lens Cap](https://asantos00.github.io/style-lathe/experiments/). The vise shows one moving mechanism on a fixed stage; the lens cap shows a revision after a blind-review miss. These are authored studies, not validated child skills. The blind visual pilots used model-agent reviewers, not human participants.

![Foundry Bench Vise calibration specimen, with cast red housing, machined jaws and a visible screw handle](experiments/foundry-figure/examples/vise/poster.webp)

The vise uses Three.js; see the [third-party notices](THIRD_PARTY_NOTICES.md). No project-wide license grant is specified for Style Lathe’s original material.

## Work on the creator

Edit [`style-lathe-skill.md`](style-lathe-skill.md) and the root `references/`, `scripts/`, and `templates/`. There is deliberately no root `SKILL.md`: APM would install the entire checkout as a single skill bundle. Generate a fresh skill folder and use it to update `.apm/skills/style-lathe/` after changing creator files:

```sh
node scripts/package-creator.mjs ./dist/style-lathe
```

CI checks that the generated skill matches the APM copy. Run `node --test tests/*.test.mjs pages/experiments/stage-pages-experiments.test.mjs` for the creator and curated Pages tests, or stage the guide into a new directory with `bash scripts/stage-pages.sh ./dist/site` (the parent directory must exist).
