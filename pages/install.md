# Install Style Lathe

Install from the public GitHub repository with the standard [`skills` CLI](https://github.com/vercel-labs/skills), or paste the prompt below into your coding agent. Both install just the creator as a standalone [Agent Skill](https://agentskills.io/specification), not the showcase or a drawing kit. Node.js 22+ runs the Style Lathe tools; optional browser probes use Playwright and Chromium.

## Paste into your coding agent

> Install Style Lathe from https://github.com/asantos00/style-lathe. Use it to create a reusable illustration skill for my brand. Ask for my brand guidelines and what the visuals should explain, then show me two directions.

From a terminal, run:

```sh
npx skills add https://github.com/asantos00/style-lathe --skill style-lathe
```

This works without a ZIP or GitHub login. Pick your agent when prompted. Reload it if it only looks for skills at startup.

## Offline fallback: install the Pages ZIP

1. Download and unpack [`style-lathe-creator.zip`](./style-lathe-creator.zip). Keep the entire `style-lathe/` folder, including its `scripts/`, `references/`, and `templates/` directories.
2. Put that folder in an agent's configured skills directory. The agent or user should choose the directory; do not assume there is a universal install location or overwrite an existing folder. Alternatively, leave it anywhere and tell your agent to load `style-lathe/SKILL.md` by path. For a runner without skills, ask it to read the entry point and referenced files as project instructions.
3. Open or reload the agent and say: “Use Style Lathe. Start with the [quick-start brief](./quickstart.md).”

## Install from GitHub without APM

```sh
git clone --depth 1 https://github.com/asantos00/style-lathe.git
```

In the checkout, copy only [`.apm/skills/style-lathe/`](https://github.com/asantos00/style-lathe/tree/main/.apm/skills/style-lathe) into your agent’s configured skills directory, or point the agent to `style-lathe/.apm/skills/style-lathe/SKILL.md` from the directory where you cloned. Don’t install the entire checkout as a skill or overwrite an existing installation.

## Install with APM

With [Agent Package Manager](https://microsoft.github.io/apm/getting-started/installation/) installed, run this from the project where you want to use Style Lathe:

```sh
apm install 'asantos00/style-lathe#v0.2.0' --target agent-skills
```

The `agent-skills` target deploys `.agents/skills/style-lathe/SKILL.md` and the supporting folders. If your agent requires a different location, choose its [APM target](https://microsoft.github.io/apm/reference/targets-matrix/) instead. APM records the resolved revision in the consuming project’s lockfile. Reload your agent or select the installed skill, then try the [quick-start brief](./quickstart.md).

## Upgrade from v0.1.0

The skill directory and name changed in `v0.2.0`. The historical tag `asantos00/style-lathe#v0.1.0` still contains the old `kinetic-style-forge` skill. If your project uses APM, replace the old dependency entry with `asantos00/style-lathe#v0.2.0` and rerun APM for your project's target. For other install methods, install `style-lathe` using the steps above.

Reload your agent and confirm it finds `style-lathe`. If an old `kinetic-style-forge/` installation remains, removal is optional and up to you. Use your installer's removal command only if it can target just the old skill. If you installed it manually, remove only the old folder from your configured skills directory. Leave the new `style-lathe/` folder in place.

## Optional command-line installer for the ZIP

With Python 3.9 or newer, download the [ZIP](./style-lathe-creator.zip) and the [installer](./install-skill.py). Inspect the script before running it. It reads a **local** archive, checks the package paths, and refuses to replace an installed copy. It does not fetch files, install dependencies, or modify any agent configuration.

```sh
python3 install-skill.py ./style-lathe-creator.zip /path/to/your/agent/skills
```

For automation, [`skill-manifest.json`](./skill-manifest.json) lists the skills CLI command, ZIP, GitHub skill directory, and APM package.
