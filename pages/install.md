# Install Kinetic Style Forge

Install from the public GitHub repository with the standard [`skills` CLI](https://github.com/vercel-labs/skills), or paste the prompt below into your coding agent. Both install just the creator as a standalone [Agent Skill](https://agentskills.io/specification), not the showcase or a drawing kit. Node.js 22+ runs the Forge tools; optional browser probes use Playwright and Chromium.

## Paste into your coding agent

> Install the kinetic-style-forge skill from https://github.com/asantos00/kinetic-style-forge into this project using the skills CLI. Use this project’s agent target, or ask me if it isn’t clear. Then load the skill and ask what I want to illustrate and what it should look like.

From a terminal, run:

```sh
npx skills add https://github.com/asantos00/kinetic-style-forge --skill kinetic-style-forge
```

This works without a ZIP or GitHub login. Pick your agent when prompted. Reload it if it only looks for skills at startup.

## Offline fallback: install the Pages ZIP

1. Download and unpack the ZIP. Keep the entire `kinetic-style-forge/` folder, including its `scripts/`, `references/`, and `templates/` directories.
2. Put that folder in an agent's configured skills directory. The agent or user should choose the directory; do not assume there is a universal install location or overwrite an existing folder. Alternatively, leave it anywhere and tell your agent to load `kinetic-style-forge/SKILL.md` by path. For a runner without skills, ask it to read the entry point and referenced files as project instructions.
3. Open or reload the agent and say: “Use Kinetic Style Forge. Start with the [quick-start brief](./quickstart.md).”

## Install from GitHub without APM

```sh
git clone --depth 1 https://github.com/asantos00/kinetic-style-forge.git
```

In the checkout, copy only [`.apm/skills/kinetic-style-forge/`](https://github.com/asantos00/kinetic-style-forge/tree/main/.apm/skills/kinetic-style-forge) into your agent’s configured skills directory, or point the agent to `kinetic-style-forge/.apm/skills/kinetic-style-forge/SKILL.md` from the directory where you cloned. Don’t install the entire checkout as a skill or overwrite an existing installation.

## Install with APM

With [Agent Package Manager](https://microsoft.github.io/apm/getting-started/installation/) installed, run this from the project where you want to use Forge:

```sh
apm install 'asantos00/kinetic-style-forge#v0.1.0' --target agent-skills
```

The `agent-skills` target deploys `.agents/skills/kinetic-style-forge/SKILL.md` and the supporting folders. If your agent requires a different location, choose its [APM target](https://microsoft.github.io/apm/reference/targets-matrix/) instead. APM records the resolved revision in the consuming project’s lockfile. Reload your agent or select the installed skill, then try the [quick-start brief](./quickstart.md).

## Optional command-line installer for the ZIP

With Python 3.9 or newer, download the [ZIP](./kinetic-style-forge-creator.zip) and the [installer](./install-skill.py). Inspect the script before running it. It reads a **local** archive, checks the package paths, and refuses to replace an installed copy. It does not fetch files, install dependencies, or modify any agent configuration.

```sh
python3 install-skill.py ./kinetic-style-forge-creator.zip /path/to/your/agent/skills
```

For automation, [`skill-manifest.json`](./skill-manifest.json) lists the skills CLI command, ZIP, GitHub skill directory, and APM package.
