# Maintaining agent-guild

## Where each kind of node comes from

- **Subagents** come from the documented `agent.spawn` event and from tool calls that carry
  an `agentId`. The `Agent` tool call gives the task description; the value `agent.spawn`
  resolves to gives the `agentId`, matched through `tool_use_id`. A `SubagentHandback` call
  from that `agentId`, or the end of its turn (`turn.complete`), marks it done. A turn that
  ends in an error, a refusal or a stop, or an `Agent` call that comes back with `isError` or
  `deny`, marks it failed.
- **Project threads** come from `hooks/desktop-sessions.js`, the only file that knows about the
  Desktop app's session tools (`mcp__ccd_session__*`). The thread id is the `local_…` or
  `session_…` id in the result text of `start_session`, and a thread is marked finished when a
  main-conversation turn names that id, which is how the coordinator is woken.

## When threads stop appearing

That is the expected failure after a Desktop update that renames those tools or changes their
result text. Subagents keep working, because they do not depend on that file.

To see what the tools look like now, load a small debug mod that logs `tool.call` results and
`turn.start` events in a Project coordinator, start a thread, and read the shape of the
`start_session` result and of the next main-conversation `turn.start`. Then change only
`desktop-sessions.js`.

## Known limits of the heuristics

- A thread shows as working from the moment it starts until the coordinator is woken. The
  coordinator does not see a thread's own steps, so a thread's event count stays low.
- A wake text can name several threads, so each thread's outcome is read only from the
  sentence or line that names it, and only when that sentence says so (`failed`/`error`,
  `finished`/`done`/`idle`/`stopped`, or `running`/`working`). Anything vaguer changes nothing.
  `/agent-guild-debug` prints, for the latest notices, only the ids, the status words and
  how they were read, so a changed notice format can be fixed without seeing its text.
- A thread waiting on the user also reads as done when its notice says `idle`.
- Where the built-in mods guard loads, `classic.SessionStart` hooks don't run, so `/clear` does
  not empty the graph.
- The mods API gives no event when a pane closes. A redraw that gets no render for five
  seconds (`CLOSED_AFTER_MS` in `register.js`) marks the pane closed, so the clock stops
  redrawing it; the next render marks it open again.
- Only the newest `MAX_KEPT` agents and threads and `MAX_ALIASES` aliases are kept; the
  oldest finished agents and threads go first.
- A subagent with no activity for twenty seconds shows as idle, so one long tool call can
  show a working subagent as idle until its next event.

## Fitting the pane

The Desktop app reports a pane in columns and rows of its code font, not in pixels.
`PX_PER_COLUMN` and `PX_PER_ROW` in `register.js` turn them into CSS pixels and err small, so
the drawing never runs past the pane. `/agent-guild-debug` prints the columns and rows the
pane reported and the size the drawing used; if the drawing is clearly short of the pane on
most machines, raise those two values a little.

## The heroes

`hooks/sprites.js` holds the cast as 32 x 32 string matrices built from reusable layers
(`BASE_BODY`, `CAPE_LAYER`, `HEAD_GEAR`, `WEAPON_LAYER` and per-hero `DETAILS`), each hero with
its own light and shadow palette. `compose()` adds the `#141013` outline and the glow around
enchanted pixels (`g`/`G`); `heroParts()` turns a hero into one SVG path per color and caches
it. `graph.js` only places heroes and animates them by state (`motion()`); it never edits
pixels. Hero 0 is the orchestrator; subagents and threads take heroes 1-12 in the order they
appear (`nextHero()` in `register.js`), and the agent names in `HERO_NAMES` follow that order.

To change a hero, edit its layers or palette and run the smoke test, which checks that every
layer row has the same width, every hero fits in 32 x 32, and a full pane stays under the
SVG size limit.

## Hooks the module registers

| Event | When it fires | What the module does |
| --- | --- | --- |
| `session.start` | The session starts or the module reloads | Adds `/agent-guild`, loads your aliases, starts the redraw timer |
| `classic.SessionStart` | You run `/clear` | Empties the graph |
| `turn.start` | Every turn, yours or a subagent's | Records a subagent's activity, or a thread's finish when the coordinator is woken |
| `turn.complete` | A turn ends | For a subagent: an answer marks it done and keeps its first 1200 characters as the summary when there was no handback; an error, refusal or stop marks it failed |
| `agent.spawn` | A subagent starts or resumes | Adds or reopens its node |
| `tool.call` | Before every tool call | Reads the tool name, ids and the call's short description when it has one; for a new subagent or thread, its task and model; for a subagent's handback, its message. Then lets the call run unchanged |
| `command.run` | You run `/agent-guild` or `/agent-guild-debug` | Opens the pane, or prints the session ids and status words it read from thread notices |
| `ui.render` | The pane is drawn | Draws the graph and the list of agents, with the open row's detail and, on ✎, its alias field |

## When the host misbehaves

Every call to the mods API that a hook waits on goes through `settle()` in `register.js`,
which gives up after `HOST_TIMEOUT_MS` (1.5 s) and on any error, so a hook always passes its
event on. Saved aliases are written only after a load has succeeded, so a failed load can't
replace them with an empty set. Claude Code also skips a hook that throws or runs past its
time limit. `dev/resilience.test.mjs` covers these cases.

## Checking a change

Run `npm test` (the smoke test and the failure tests in `dev/`), then `claude plugin validate --strict .` at the
repository root (it also checks `.claude-plugin/marketplace.json`). The `hooks:` line must list exactly
the events in the table above, and the `calls:` line must list only
`$.command.register` (for `agent-guild` and `agent-guild-debug`), `$.store.get`, `$.store.set`, `$.clock.every`, `$.ui.open`,
`$.ui.invalidate` and `$.ui.resolve`. Anything else needs a change to the table above, to the README's privacy section and a review.

## Releasing

`version` is set in `.claude-plugin/plugin.json`, so raise it on every release; users who run
`claude plugin update` keep the old copy otherwise. Keep `"defaultEnabled": false`, because
the module observes every tool call.
