// agent-guild — hooks module.
//
// Builds a live graph of the orchestrator (the conversation you type in), the subagents it
// starts, and, in a Project coordinator, the threads it starts, and draws it in a pane.
//
// What it keeps: event names, ids, tool names, the short `description` a tool call carries
// when it has one, a subagent's task, model, handback message or final answer, and a thread's name,
// title and model. To follow Project threads it also pattern-scans the main conversation's
// turn text and the Desktop session tools' inputs and results for session ids, and keeps
// only those ids and the status words next to them, never the text itself. It never reads
// paths, patterns, commands or other tool results. What it keeps stays in memory for the
// session and shows only in the pane; the only thing saved is the aliases you type. It
// makes no network calls and starts no processes.

import { renderGraph, STATE_COLORS, STATE_ORDER } from './graph.js'
import { HERO_NAMES, heroForAgent } from './sprites.js'
import { START_SESSION_TOOL, isSendToSessionTool, outline, sessionIdsIn, threadFromCall, threadOutcomes } from './desktop-sessions.js'

const PANE = 'agent-guild'
const IDLE_AFTER_MS = 20000
const MAX_NODES = 6
const MAX_STEPS = 6
const TICK_MS = 500
const DEBUG_KEEP = 5
// Memory stays bounded however long the session runs: the oldest finished agents and
// threads are dropped first, and only the most recent aliases are kept
const MAX_KEPT = 40
const MAX_PENDING = 20
const MAX_ALIASES = 60
// The host stops rendering a pane once it is closed. If a redraw asked for this long ago
// got no render, the pane counts as closed and the clock stops redrawing it; the next
// render (the pane shown again, or /agent-guild) turns it back on.
const CLOSED_AFTER_MS = 5000

// A host call that takes longer than this is given up on, so a hook never waits on it forever
const HOST_TIMEOUT_MS = 1500

// Resolves to the call's value, or to `fallback` if it rejects, throws or takes too long
async function settle(call, fallback) {
  let timer
  try {
    return await Promise.race([
      Promise.resolve().then(call),
      new Promise((resolve) => { timer = setTimeout(() => resolve(fallback), HOST_TIMEOUT_MS) }),
    ])
  } catch (err) {
    return fallback
  } finally {
    clearTimeout(timer)
  }
}

// Asks for a redraw without ever letting a failure reach the event chain
function redraw($) {
  try { $.ui.invalidate('ui.render') } catch (err) { /* drawing is best effort */ }
}

// Redraws the pane only while it is open, and notices when it was closed
let lastRenderAt = 0
let redrawAskedAt = 0
function redrawIfOpen($, now) {
  if (!paneOpen) return
  if (redrawAskedAt > lastRenderAt && now - redrawAskedAt > CLOSED_AFTER_MS) {
    paneOpen = false
    redrawAskedAt = 0
    return
  }
  if (redrawAskedAt <= lastRenderAt) redrawAskedAt = now
  redraw($)
}

// Keeps a Map to its newest `max` entries (Maps iterate oldest first)
function trimMap(map, max) {
  while (map.size > max) map.delete(map.keys().next().value)
}
// Desktop reports the pane in columns and rows of its code font. These turn them into CSS
// pixels; they err small, so the drawing never runs past the pane and starts to scroll.
const PX_PER_COLUMN = 7.2
const PX_PER_ROW = 17

const TEXT = {
  en: {
    title: 'Agent Guild',
    orchestrator: 'Orchestrator',
    command: 'Open the Agent Guild pane',
    states: { working: 'Working', idle: 'Idle', done: 'Done', error: 'Failed' },
    kinds: { agent: 'subagent', thread: 'thread' },
    names: HERO_NAMES.en.slice(1),
    emptyTitle: 'Waiting for the first agent',
    empty: 'When Claude hands work to a subagent or starts a thread, it appears here with its task, what it is doing and a summary when it finishes.',
    emptyTip: 'Try asking: “use two subagents to review two folders”',
    more: 'Not shown, older: ',
    rename: 'Rename',
    requests: 'requests',
    thisConversation: 'this conversation',
    now: 'Now',
    steps: 'Steps',
    summary: 'Summary',
    ago: 'ago',
    waitingThread: 'Working on its own; the coordinator hears back when it finishes',
    noSteps: 'No steps yet',
    olderNodes: 'older, only in the list',
    defaultModel: 'Default',
    debug: 'Show what agent-guild read from thread notices',
    task: 'Task',
    model: 'Model',
    type: 'Type',
    time: 'Running for',
    events: 'Events seen',
    id: 'Id',
    alias: 'Alias',
    aliasHint: 'Type a name and press Enter',
    aliasNote: 'An alias only changes the name you see here.',
    unknown: '—',
  },
  es: {
    title: 'Agent Guild',
    orchestrator: 'Orquestador',
    command: 'Abre el panel de Agent Guild',
    states: { working: 'Trabajando', idle: 'Inactivo', done: 'Terminó', error: 'Falló' },
    kinds: { agent: 'subagente', thread: 'thread' },
    names: HERO_NAMES.es.slice(1),
    emptyTitle: 'Esperando al primer agente',
    empty: 'Cuando Claude le pase trabajo a un subagente o inicie un thread, aparecerá aquí con su pedido, lo que está haciendo y un resumen al terminar.',
    emptyTip: 'Prueba con: “usa dos subagentes para revisar dos carpetas”',
    more: 'Más antiguos sin mostrar: ',
    rename: 'Renombrar',
    requests: 'pedidos',
    thisConversation: 'esta conversación',
    now: 'Ahora',
    steps: 'Pasos',
    summary: 'Resumen',
    ago: 'atrás',
    waitingThread: 'Trabaja por su cuenta; el coordinador recibe aviso al terminar',
    noSteps: 'Sin pasos todavía',
    olderNodes: 'más antiguos, solo en la lista',
    defaultModel: 'Predeterminado',
    debug: 'Muestra lo que agent-guild leyó de los avisos de threads',
    task: 'Pedido',
    model: 'Modelo',
    type: 'Tipo',
    time: 'Tiempo',
    events: 'Eventos vistos',
    id: 'Id',
    alias: 'Alias',
    aliasHint: 'Escribe un nombre y pulsa Enter',
    aliasNote: 'El alias solo cambia el nombre que ves aquí.',
    unknown: '—',
  },
}

let lang = 'en'
let aliases = {}
let aliasesLoaded = false
let frame = 0
let paneOpen = false
let heroCount = 0
let renamingKey = null
let expandedKey = null
let lastSize = null
const recentWakes = []

const nodes = new Map()
const pendingAgents = new Map()
const pendingThreads = new Map()

function t() {
  return TEXT[lang]
}

function short(value, max) {
  return typeof value === 'string' && value.length > 0 ? value.slice(0, max) : ''
}

// Each new subagent or thread takes the next hero of the cast (agents 1-12, then again).
function nextHero() {
  const order = heroCount
  heroCount += 1
  return { hero: heroForAgent(order), round: Math.floor(order / t().names.length) }
}

// A subagent is named after its hero; the second round adds a number ("Knight 2").
function friendlyName(h) {
  const base = t().names[h.hero - 1]
  return h.round === 0 ? base : base + ' ' + (h.round + 1)
}

function stateOf(node, now) {
  if (node.finished) return node.finished
  if (node.kind === 'thread') return 'working'
  return now - node.lastAt < IDLE_AFTER_MS ? 'working' : 'idle'
}

function aliasKey(node) {
  return node.kind === 'thread' && node.name ? 'thread:' + node.name : node.key
}

function labelOf(node) {
  return aliases[aliasKey(node)] || node.name || node.id
}

// Markdown helpers: content from agents is escaped so it never turns into formatting
function md(text) {
  return String(text || '').replace(/([\\`*_[\]<>#|~])/g, '\\$1')
}

// Up to `max` characters, cut at the end of a sentence when there is one, else at a word
function clip(text, max) {
  const s = String(text || '').trim()
  if (s.length <= max) return s
  const head = s.slice(0, max)
  const sentence = Math.max(head.lastIndexOf('. '), head.lastIndexOf('.\n'), head.lastIndexOf('! '), head.lastIndexOf('? '))
  if (sentence > max * 0.5) return head.slice(0, sentence + 1)
  const word = head.lastIndexOf(' ')
  return (word > 0 ? head.slice(0, word) : head) + '…'
}

function detailMarkdown(node, state, now, words) {
  const parts = []
  parts.push('**' + words.task + '**  \n' + md(node.task || words.unknown))
  if (node.kind === 'thread') {
    parts.push('**' + words.now + '**  \n' + md(state === 'working' ? words.waitingThread : words.states[state]))
  } else {
    const last = node.steps[node.steps.length - 1]
    parts.push('**' + words.now + '**  \n' + (last
      ? '**' + md(last.tool) + '**' + (last.desc ? ' · ' + md(last.desc) : '') + ' · _' + elapsed(now - last.at) + ' ' + words.ago + '_'
      : '_' + words.noSteps + '_'))
    if (node.steps.length > 0) {
      parts.push('**' + words.steps + '**\n\n' + node.steps.map((step) =>
        '- `+' + elapsed(step.at - node.createdAt) + '` ' + md(step.tool) + (step.desc ? ' · ' + md(step.desc) : '')).join('\n'))
    }
  }
  parts.push('**' + words.model + '** · ' + md(node.model || (node.kind === 'thread' ? words.defaultModel : words.unknown)))
  if (node.summary) {
    const lines = clip(node.summary, 360).split(/\n+/).filter(Boolean)
    parts.push('**' + words.summary + '**\n\n' + lines.map((line) => '> ' + md(line)).join('\n>\n'))
  }
  return parts.join('\n\n')
}

function elapsed(ms) {
  const total = Math.max(0, Math.round(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return minutes === 0 ? seconds + 's' : minutes + 'm ' + String(seconds).padStart(2, '0') + 's'
}

// --- Bookkeeping. None of these call the mods API, and none of them throw past a hook.

// Drops the oldest finished nodes first, then the oldest of any kind, down to MAX_KEPT
function trimNodes() {
  if (nodes.size <= MAX_KEPT) return
  for (const [key, node] of nodes) {
    if (nodes.size <= MAX_KEPT) return
    if (node.finished) nodes.delete(key)
  }
  trimMap(nodes, MAX_KEPT)
}

function addNode(node) {
  nodes.set(node.key, node)
  trimNodes()
}

function agentNode(agentId, now) {
  const key = 'agent:' + agentId
  let node = nodes.get(key)
  if (!node) {
    const h = nextHero()
    node = { key, kind: 'agent', id: agentId, name: friendlyName(h), hero: h.hero, task: '', model: '', type: '', createdAt: now, lastAt: now, endedAt: 0, events: 0, finished: null, steps: [], summary: '' }
    addNode(node)
  }
  return node
}

function addAgent(agentId, spawnEvent, model, now) {
  const node = agentNode(agentId, now)
  const pending = pendingAgents.get(spawnEvent.tool_use_id)
  pendingAgents.delete(spawnEvent.tool_use_id)
  node.task = node.task || (pending && pending.task) || short(spawnEvent.description, 120)
  node.type = node.type || (pending && pending.type) || short(spawnEvent.subagentType || spawnEvent.subagent_type, 40)
  node.model = short(model, 40) || node.model || (pending && pending.model) || ''
  if (typeof spawnEvent.tool_use_id === 'string') node.toolUseId = spawnEvent.tool_use_id
  node.lastAt = now
}

function touchAgent(agentId, now) {
  const node = agentNode(agentId, now)
  node.lastAt = now
  node.events += 1
  return node
}

function finish(node, outcome, now) {
  node.finished = outcome
  node.endedAt = now
}

function reopen(node, now) {
  node.finished = null
  node.endedAt = 0
  node.lastAt = now
}

function noteToolCall(e, tool, now) {
  if (typeof e.agentId === 'string') {
    const node = touchAgent(e.agentId, now)
    if (tool === 'SubagentHandback') {
      node.summary = short(e.message, 1200)
      finish(node, 'done', now)
      return
    }
    // Only the tool name and its own short description; never paths, patterns or commands
    node.steps.push({ at: now, tool, desc: short(e.description, 90) })
    if (node.steps.length > MAX_STEPS) node.steps.shift()
    return
  }
  if (tool === 'Agent') {
    pendingAgents.set(e.tool_use_id, { task: short(e.description, 120), model: short(e.model, 40), type: short(e.subagent_type, 40) })
    trimMap(pendingAgents, MAX_PENDING)
  } else if (tool === START_SESSION_TOOL) {
    pendingThreads.set(e.tool_use_id, threadFromCall(e))
    trimMap(pendingThreads, MAX_PENDING)
  } else if (isSendToSessionTool(tool)) {
    for (const id of sessionIdsIn(e)) {
      const node = nodes.get('thread:' + id)
      if (node) reopen(node, now)
    }
  }
}

function noteToolResult(e, tool, result, now) {
  if (tool === 'Agent') {
    const inner = result && result.result
    const agentId = inner && typeof inner.agentId === 'string' ? inner.agentId : null
    if (agentId) addAgent(agentId, e, inner.resolvedModel, now)
    // A refused or failed Agent call: the subagent it started, if any, failed
    if (result && (result.isError || result.deny)) {
      pendingAgents.delete(e.tool_use_id)
      for (const node of nodes.values()) {
        if (node.kind === 'agent' && node.toolUseId === e.tool_use_id && !node.finished) finish(node, 'error', now)
      }
    }
    return
  }
  if (tool === START_SESSION_TOOL) {
    const info = pendingThreads.get(e.tool_use_id) || { name: '', task: '', model: '' }
    pendingThreads.delete(e.tool_use_id)
    const id = sessionIdsIn(result)[0]
    if (!id) return
    const key = 'thread:' + id
    if (!nodes.has(key)) {
      addNode({ key, kind: 'thread', id, name: info.name, hero: nextHero().hero, task: info.task, model: info.model, type: '', createdAt: now, lastAt: now, endedAt: 0, events: 0, finished: null, steps: [], summary: '' })
    }
  }
}

function noteTurn(e, now) {
  if (typeof e.agentId === 'string') {
    touchAgent(e.agentId, now)
    return
  }
  const ids = sessionIdsIn(e.text)
  if (ids.length === 0) return
  recentWakes.unshift({ at: now, ...outline(e.text) })
  if (recentWakes.length > DEBUG_KEEP) recentWakes.length = DEBUG_KEEP
  // Only the thread a sentence speaks about changes, and only to what that sentence says
  const outcomes = threadOutcomes(e.text)
  for (const id of Object.keys(outcomes)) {
    const node = nodes.get('thread:' + id)
    if (!node) continue
    node.events += 1
    if (outcomes[id] === 'working') reopen(node, now)
    else if (!node.finished) finish(node, outcomes[id], now)
  }
}

// A subagent's turn ended: an answer means done, anything else means it failed
function noteTurnEnd(e, now) {
  if (typeof e.agentId !== 'string') return
  const node = nodes.get('agent:' + e.agentId)
  if (!node || node.finished) return
  node.lastAt = now
  if (e.reason === 'answer') {
    node.summary = node.summary || short(e.answer, 1200)
    finish(node, 'done', now)
  } else if (e.reason === 'error' || e.reason === 'refusal' || e.reason === 'aborted') {
    finish(node, 'error', now)
  }
}

// The header drawing's size in CSS pixels, from the pane's columns and rows
function headerSize(e) {
  const props = (e && e.props) || {}
  const columns = typeof props.bodyColumns === 'number' ? props.bodyColumns : 100
  const docked = props.placement === 'dock' && props.scroll && typeof props.scroll.bodyRows === 'number'
  const width = Math.round(columns * PX_PER_COLUMN)
  let height = Math.round(Math.max(240, Math.min(420, width < 520 ? 420 : width * 0.45)))
  if (docked) height = Math.min(height, Math.round(props.scroll.bodyRows * PX_PER_ROW * 0.5))
  height = Math.max(220, height)
  lastSize = { columns, rows: docked ? props.scroll.bodyRows : null, placement: props.placement || '—', width, height }
  return { width, height }
}

function debugText(now) {
  const lines = ['agent-guild debug: the last main-conversation turns that named a session id.', 'Only ids and status words are shown.']
  if (recentWakes.length === 0) lines.push('  (none yet)')
  for (const w of recentWakes) {
    lines.push('  ' + Math.round((now - w.at) / 1000) + 's ago · ids: ' + (w.ids.join(', ') || '—') + ' · words: ' + (w.words.join(', ') || '—') + ' · read as: ' + JSON.stringify(w.outcomes))
  }
  if (lastSize) lines.push('Pane: ' + lastSize.columns + ' columns × ' + (lastSize.rows === null ? '—' : lastSize.rows) + ' rows (' + lastSize.placement + ') → drawing ' + lastSize.width + ' × ' + lastSize.height + ' px')
  lines.push('Threads known:')
  for (const node of nodes.values()) {
    if (node.kind === 'thread') lines.push('  ' + node.id + ' · ' + (node.name || '—') + ' · ' + stateOf(node, now))
  }
  return lines.join('\n')
}

function hasActive(now) {
  for (const node of nodes.values()) if (stateOf(node, now) === 'working') return true
  return false
}

function allNodes() {
  return [...nodes.values()].sort((a, b) => a.createdAt - b.createdAt)
}

function visibleNodes() {
  const all = allNodes()
  return { shown: all.slice(-MAX_NODES), hidden: Math.max(0, all.length - MAX_NODES) }
}

function numberOf(node) {
  return allNodes().indexOf(node) + 1
}

function buildModel(now) {
  const words = t()
  const { shown, hidden } = visibleNodes()
  const counts = {}
  const graphNodes = shown.map((node, i) => {
    const state = stateOf(node, now)
    counts[state] = (counts[state] || 0) + 1
    return {
      key: node.key,
      number: numberOf(node),
      label: labelOf(node),
      hero: node.hero,
      state,
      stateLabel: node.kind === 'thread' ? words.states[state] + ' · ' + words.kinds.thread : words.states[state],
      selected: node.key === expandedKey,
    }
  })
  const legend = STATE_ORDER.filter((s) => counts[s]).map((s) => ({ state: s, label: words.states[s], count: counts[s] }))
  return { title: words.title, orchestratorLabel: words.orchestrator, nodes: graphNodes, legend, hidden, shown }
}

function textTree(now) {
  const words = t()
  const model = buildModel(now)
  const lines = [words.orchestrator]
  if (model.nodes.length === 0) lines.push('  ' + words.empty)
  model.shown.forEach((node, i) => {
    const state = model.nodes[i].state
    const end = node.endedAt || now
    lines.push('  ■ ' + labelOf(node) + ' — ' + words.states[state] + ' · ' + words.kinds[node.kind] + ' · ' + elapsed(end - node.createdAt) + ' · ' + node.events + ' ' + words.events.toLowerCase())
  })
  if (model.hidden > 0) lines.push('  ' + words.more + model.hidden)
  return lines.join('\n')
}

// Loads saved aliases. Until a load succeeds, aliases are never written back, so a failed
// load can't wipe what was saved before.
async function loadAliases($) {
  const missing = {}
  const saved = await settle(() => $.store.get('aliases'), missing)
  if (saved === missing) return false
  aliases = trimAliases({ ...(saved && typeof saved === 'object' ? saved : {}), ...aliases })
  aliasesLoaded = true
  return true
}

// Keeps the newest MAX_ALIASES aliases (objects keep string keys in insertion order)
function trimAliases(all) {
  const keys = Object.keys(all)
  const kept = {}
  for (const key of keys.slice(Math.max(0, keys.length - MAX_ALIASES))) {
    if (typeof all[key] === 'string') kept[key] = all[key]
  }
  return kept
}

function setAlias(key, value) {
  delete aliases[key]
  if (value) aliases[key] = value
  aliases = trimAliases(aliases)
}

async function saveAliases($) {
  if (!aliasesLoaded && !(await loadAliases($))) return
  await settle(() => $.store.set('aliases', aliases))
}

export function register(on, options) {
  lang = options && options.language === 'es' ? 'es' : 'en'

  on('session.start', async ($, e, next) => {
    // Each step stands alone, and none can hold up the session: a call that fails or
    // hangs is given up on and the rest still run
    await Promise.all([
      settle(() => $.command.register({ name: 'agent-guild', description: t().command, immediate: true })),
      settle(() => $.command.register({ name: 'agent-guild-debug', description: t().debug, immediate: true })),
      loadAliases($),
    ])
    try {
      $.clock.every(TICK_MS, () => {
        if (!paneOpen) return
        frame += 1
        // Animate while something works; otherwise refresh every few seconds for the idle state
        const now = Date.now()
        if (hasActive(now) || frame % 4 === 0) redrawIfOpen($, now)
      })
    } catch (err) { /* no animation; the pane still redraws on events */ }
    return next(e)
  })

  // /clear starts a new conversation, so the graph starts over too
  on('classic.SessionStart', { source: ['clear'] }, async ($, e, next) => {
    nodes.clear()
    pendingAgents.clear()
    pendingThreads.clear()
    heroCount = 0
    expandedKey = null
    renamingKey = null
    redraw($)
    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    try { noteTurn(e, Date.now()) } catch (err) { /* never block a turn */ }
    redrawIfOpen($, Date.now())
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    try { noteTurnEnd(e, Date.now()) } catch (err) { /* observation only */ }
    redrawIfOpen($, Date.now())
    return next(e)
  })

  on('agent.spawn', async ($, e, next) => {
    const result = await next(e)
    try {
      const now = Date.now()
      if (e.resume && typeof e.resume.agentId === 'string') {
        reopen(agentNode(e.resume.agentId, now), now)
      } else if (result && typeof result.agentId === 'string') {
        addAgent(result.agentId, e, result.model, now)
      }
    } catch (err) { /* observation only */ }
    redrawIfOpen($, Date.now())
    return result
  })

  // Observes every tool call and lets it run unchanged. Only the tool name, ids, and the
  // fields named in noteToolCall are read.
  on('tool.call', async ($, e, next) => {
    const tool = typeof e.tool === 'string' ? e.tool : ''
    const now = Date.now()
    try { noteToolCall(e, tool, now) } catch (err) { /* observation only */ }
    if (tool !== 'Agent' && tool !== START_SESSION_TOOL) {
      redrawIfOpen($, Date.now())
      return next(e)
    }
    const result = await next(e)
    try { noteToolResult(e, tool, result, Date.now()) } catch (err) { /* observation only */ }
    redrawIfOpen($, Date.now())
    return result
  })

  on('command.run', { command: 'agent-guild' }, async ($) => {
    // If the pane can't open, answer with the same information as text
    const res = await settle(() => $.ui.open({ id: PANE, title: t().title, focus: true, closeOnEscape: true }), null)
    paneOpen = Boolean(res && res.isPlaced)
    redrawAskedAt = 0
    redrawIfOpen($, Date.now())
    return paneOpen ? {} : { text: textTree(Date.now()) }
  })

  on('command.run', { command: 'agent-guild-debug' }, async ($) => {
    return { text: debugText(Date.now()) }
  })

  on('ui.render', { component: 'Pane' }, async ($, e, next) => {
    if (e.requestId !== PANE) return next(e)
    paneOpen = true
    lastRenderAt = Date.now()
    const ui = $.ui.resolve(e)
    const words = t()
    const now = Date.now()
    const redraw = () => $.ui.invalidate('ui.render')
    if (expandedKey && !nodes.has(expandedKey)) expandedKey = null
    if (renamingKey && !nodes.has(renamingKey)) renamingKey = null
    const model = buildModel(now)
    const drawsSvg = typeof ui.Svg === 'function' && e.surface !== 'terminal'
    const children = []

    // Header: the pixel-art graph, light or dark to match the app
    if (drawsSvg) {
      children.push(ui.Svg({ source: renderGraph(model, frame, headerSize(e)), alt: textTree(now) }))
    } else {
      children.push(ui.Text({ bold: true, children: [words.title] }))
    }

    const list = allNodes()
    if (list.length === 0) {
      children.push(ui.Box({
        flexDirection: 'column',
        borderStyle: 'round',
        borderColor: 'subtle',
        backgroundColor: 'userMessageBackground',
        paddingX: 1,
        children: [
          ui.Text({ bold: true, children: [words.emptyTitle] }),
          ui.Text({ wrap: 'wrap', children: [words.empty] }),
          ui.Text({ dimColor: true, wrap: 'wrap', children: [words.emptyTip] }),
        ],
      }))
      return ui.Box({ flexDirection: 'column', gap: 1, children })
    }
    children.push(ui.Box({
      flexDirection: 'row',
      columnGap: 1,
      children: [
        ui.Text({ bold: true, children: [words.orchestrator] }),
        ui.Text({ dimColor: true, children: ['· ' + words.thisConversation + ' · ' + list.length + ' ' + words.requests] }),
      ],
    }))

    const rows = []
    for (const node of list) {
      const state = stateOf(node, now)
      const open = node.key === expandedKey
      const number = numberOf(node)
      const left = [ui.Text({ color: STATE_COLORS[state].body, children: ['●'] })]
      if (renamingKey === node.key) {
        left.push(ui.Text({ bold: true, children: [number + ' ·'] }))
        left.push(ui.Input({
          key: 'alias-' + node.key,
          placeholder: words.aliasHint,
          value: aliases[aliasKey(node)] || labelOf(node),
          autoFocus: true,
          submitLabel: '↵',
          onSubmit: async (value) => {
            const clean = String(value || '').trim().slice(0, 32)
            const fallback = node.name || node.id
            setAlias(aliasKey(node), clean && clean !== fallback ? clean : '')
            renamingKey = null
            redraw()
            await saveAliases($)
          },
        }))
      } else {
        left.push(ui.Button({
          key: 'row-' + node.key,
          plain: true,
          label: (open ? '▾ ' : '▸ ') + number + ' · ' + labelOf(node),
          onPress: () => { expandedKey = open ? null : node.key; renamingKey = null; redraw() },
        }))
        if (open) {
          left.push(ui.Button({ key: 'rename-' + node.key, plain: true, label: '✎', onPress: () => { renamingKey = node.key; redraw() } }))
        }
        left.push(ui.Text({ dimColor: true, children: [words.kinds[node.kind]] }))
      }
      const header = ui.Box({
        flexDirection: 'row',
        justifyContent: 'space-between',
        children: [
          ui.Box({ flexDirection: 'row', columnGap: 1, children: left }),
          ui.Text({ dimColor: !open, children: [words.states[state] + ' · ' + elapsed((node.endedAt || now) - node.createdAt)] }),
        ],
      })
      const cardChildren = [header]
      if (open) {
        const content = detailMarkdown(node, state, now, words)
        cardChildren.push(ui.Box({
          paddingX: 2,
          children: [typeof ui.Markdown === 'function' ? ui.Markdown({ text: content }) : ui.Text({ wrap: 'wrap', children: [content] })],
        }))
      }
      // One card per agent; the open one carries its detail inside, in the accent color
      rows.push(ui.Box({
        flexDirection: 'column',
        gap: open ? 1 : 0,
        borderStyle: 'round',
        borderColor: open ? 'claude' : 'subtle',
        backgroundColor: 'userMessageBackground',
        paddingX: 1,
        children: cardChildren,
      }))
    }
    children.push(ui.Box({ flexDirection: 'column', gap: 1, children: rows }))
    return ui.Box({ flexDirection: 'column', gap: 1, children })
  })
}
