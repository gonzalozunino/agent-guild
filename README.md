# Agent Guild

Agent Guild turns the agents working for you in Claude Code into a live pixel-art party, so you can see at a glance who is working, who is stuck and who is done.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/graph-dark.png">
  <img alt="The Agent Guild pane: the Orchestrator, drawn as an Archmage, linked to five heroes, three working, one done and one failed" src="docs/graph-light.png">
</picture>

## Table of Contents

- [How it works](#how-it-works)
- [Installation](#installation)
  - [Claude Desktop](#claude-desktop)
  - [Claude Code CLI](#claude-code-cli)
  - [VS Code](#vs-code)
  - [Turn it on](#turn-it-on)
- [The Basic Workflow](#the-basic-workflow)
- [When Something Goes Wrong](#when-something-goes-wrong)
- [Community](#community)
- [What's Inside](#whats-inside)
- [Philosophy](#philosophy)
- [Contributing](#contributing)
- [Updating](#updating)
- [How it was made](#how-it-was-made)
- [License](#license)
- [Privacy](#privacy)

## How it works

You ask Claude for something big. Claude, sensibly, splits it up: one subagent reads the docs, another audits the code, a third compares two versions. In a Project it may even start whole threads that run on their own. Normally all of that happens out of sight, and you find out how it went when the summaries come back.

Agent Guild puts it on screen. The conversation you're typing in is the **Orchestrator**, drawn as an Archmage. Every subagent it hands work to, and every thread it starts, joins the party as the next hero, linked to the Orchestrator by a line. A working hero bobs and its weapon glows. An idle one dozes off with a "z". A failed one shakes with a "!". A finished one fades out, its job done.

Under the picture there's a row for each agent. Open one and you see its task, what it's doing right now, its last few steps, its model and, once it's back, its summary. If "Knight" doesn't tell you much, click ✎ and call it "Payments auditor" instead.

It only watches. Every tool call goes through untouched, nothing leaves your machine, and the only thing it ever saves is the names you give your heroes.

## Installation

Agent Guild is a Claude Code mod, so it runs wherever Claude Code runs:

| Where | Minimum version |
| --- | --- |
| Claude Desktop, Code tab | v2.1.286 (type `/status` in a Code tab session to check) |
| Claude Code CLI | v2.1.287 (`claude --version`) |
| VS Code extension | v2.1.299 |

### Claude Desktop

1. Add the marketplace once. Desktop's Code tab, the CLI and VS Code share the same plugin settings on your computer, so run this in a terminal:

   ```bash
   claude plugin marketplace add gonzalozunino/agent-guild
   ```

2. In the Desktop app, open a local session in the **Code** tab.
3. Click **+** next to the prompt box and select **Add plugins**. If the menu shows **Plugins** instead, select **Plugins**, then **Browse plugins**.
4. Select **agent-guild** and choose where to install it (your user account is the usual choice).

### Claude Code CLI

Register the marketplace, then install:

```bash
claude plugin marketplace add gonzalozunino/agent-guild
claude plugin install agent-guild@agent-guild
```

### VS Code

Type `/plugins` in the Claude Code panel, add `gonzalozunino/agent-guild` on the **Marketplaces** tab, then install **agent-guild** from the **Plugins** tab.

### Turn it on

Agent Guild installs turned off, because it watches every tool call and you should get to decide that. Turn it on in any of these places:

- **Desktop**: click **+** next to the prompt box, then **Plugins > Manage plugins**.
- **CLI**: open `/plugin`, go to the **Installed** tab and enable **agent-guild**.
- **Shell**: `claude plugin enable agent-guild@agent-guild`

The interface is in English. To switch to Spanish, open **agent-guild** on the **Installed** tab of `/plugin`, choose **Configure options** and set the language to `es`.

## The Basic Workflow

1. **`/agent-guild`** - Opens the pane. The Orchestrator waits for company.
2. **Delegate** - Ask for work that splits up, for example "use two subagents to review the `src` and `tests` folders". Each subagent appears as a new hero.
3. **Watch** - The legend counts who is working, idle, done and failed. Heroes update as their agents act.
4. **Open a row** - See the task, what it's doing now, its steps and its model.
5. **Rename** - Click ✎ on a row, type a name and press Enter.
6. **Read the summary** - When a subagent finishes, its summary shows in its row. If it fails, it turns orange.
7. **`/clear`** - Starts a new conversation and empties the party.

The pane draws in the Desktop app's Code tab and in VS Code. In the terminal the same information shows as text.

## When Something Goes Wrong

If the pane doesn't open, check that the plugin is enabled in `/plugin` and that your Claude Code version is recent enough.

If subagents show up but Project threads don't, run `/agent-guild-debug`. It prints the thread ids and status words the plugin picked up, without any of the surrounding text, which is exactly what an issue report needs.

## Community

- **Issues**: https://github.com/gonzalozunino/agent-guild/issues

## What's Inside

**The party**

- **Orchestrator** - The conversation you type in, drawn as an Archmage.
- **Runesmith, Knight, Bard, Druid, Alchemist, Archer, Orc, Witch, Smuggler, Huntress, Gnome, Priestess** - Twelve heroes, handed out in order to each subagent or thread.

**States**

- **Working** (blue) - Bobbing, weapon glowing.
- **Idle** (grey) - No activity for twenty seconds. Shows a "z".
- **Done** (green) - Finished with an answer. Fades out.
- **Failed** (orange) - Ended with an error, was refused or was stopped. Shakes, with a "!".

**Commands**

- **`/agent-guild`** - Open the pane.
- **`/agent-guild-debug`** - Show the thread ids and status words read from thread notices.

## Philosophy

- **Watch, never steer** - Every event passes through unchanged.
- **Private by default** - No network, no processes, nothing saved but your aliases.
- **Off until you say so** - It installs disabled.
- **Glanceable** - State shows in motion and color before you read a word.

## Contributing

1. Fork the repository.
2. Create a branch for your change.
3. Run the tests: `npm test`.
4. Run `claude plugin validate --strict .` and check that its `hooks:` and `calls:` lines still match [MAINTAINERS.md](MAINTAINERS.md).
5. Open a pull request.

[MAINTAINERS.md](MAINTAINERS.md) explains where each node comes from, the hero sprites and the heuristics.

## Updating

Third-party marketplaces don't auto-update by default. Run `claude plugin update agent-guild@agent-guild`, or turn on auto-update for the `agent-guild` marketplace in the **Marketplaces** tab of `/plugin`.

## How it was made

Agent Guild was built entirely with [Claude Code](https://claude.com/claude-code), from the hooks module to the pixel-art heroes. It has been tested on Claude Desktop for Windows, in the Code tab.

## License

MIT License - see [LICENSE](LICENSE) for details.

## Privacy

Agent Guild makes no network calls and starts no processes. It reads tool names, ids, each call's short description, a subagent's task, model and final summary, and thread names. It never reads file paths or commands. To follow Project threads, it scans turn text and thread tool calls for thread ids and keeps only those ids and their status. Everything stays in memory and shows only in your pane; the only thing saved is your aliases, on your machine.
