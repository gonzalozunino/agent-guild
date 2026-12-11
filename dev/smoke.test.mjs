// Smoke test for agent-guild, run with: node --test dev/smoke.test.mjs
// Simulates the Claude Code engine with event shapes observed in Claude Code.
import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from '../hooks/register.js'
import { sessionIdsIn, threadOutcomes } from '../hooks/desktop-sessions.js'
import { escapeXml, renderGraph, hero } from '../hooks/graph.js'
import { validate, HERO_NAMES, CHARACTERS } from '../hooks/sprites.js'

const hooks = []
const on = (name, a, b) => {
  const matcher = typeof a === 'function' ? null : a
  hooks.push({ name, matcher, fn: typeof a === 'function' ? a : b })
  return { catch() {} }
}
const find = (name, matcher) => hooks.find((h) => h.name === name && JSON.stringify(h.matcher) === JSON.stringify(matcher ?? null))

const calls = []
const store = {}
const el = (type) => (props) => ({ type, props })
const $ = {
  command: { register: async (c) => calls.push(['command.register', c.name]) },
  store: { get: async (k) => store[k], set: async (k, v) => { store[k] = v } },
  clock: { every: () => {} },
  ui: {
    open: async () => ({ isPlaced: true }),
    invalidate: () => {},
    resolve: () => ({ Box: el('Box'), Text: el('Text'), Button: el('Button'), Input: el('Input'), Svg: el('Svg'), Markdown: el('Markdown') }),
  },
}
const pass = (value) => async () => value
const pane = { requestId: 'agent-guild', surface: 'desktop', props: { bodyColumns: 90, placement: 'dock', scroll: { bodyRows: 50 } } }
const render = async (event = pane) => find('ui.render', { component: 'Pane' }).fn($, event, pass(null))
const flat = (node, out = []) => {
  if (!node || typeof node !== 'object') return out
  out.push(node)
  for (const c of (node.props && node.props.children) || []) flat(c, out)
  return out
}
const texts = (tree) => tree.map((n) => n.type === 'Markdown' ? n.props.text : n.type === 'Text' ? (n.props.children || []).filter((c) => typeof c === 'string').join('') : '').filter(Boolean).join('\n')
const button = (tree, label) => tree.find((n) => n.type === 'Button' && n.props.label === label)
const svgOf = (tree) => tree.find((n) => n.type === 'Svg').props.source

test('registers both commands and every hook once', async () => {
  register(on, { language: 'es' })
  const names = hooks.map((h) => h.name + (h.matcher ? JSON.stringify(h.matcher) : ''))
  assert.equal(new Set(names).size, names.length)
  await find('session.start').fn($, {}, pass(undefined))
  assert.deepEqual(calls.slice(0, 2), [['command.register', 'agent-guild'], ['command.register', 'agent-guild-debug']])
})

test('before any agent, the pane shows a card that explains what will appear', async () => {
  const tree = flat(await render())
  const card = tree.find((n) => n.type === 'Box' && n.props.borderStyle === 'round')
  assert.ok(card, 'a card')
  const all = texts(tree)
  assert.match(all, /Esperando al primer agente/)
  assert.match(all, /usa dos subagentes/)
})

test('a subagent appears in the header and the list', async () => {
  const toolCall = find('tool.call').fn
  await toolCall($, { tool: 'Agent', tool_use_id: 'A1', description: 'Mapear pagos', model: 'haiku', subagent_type: 'general-purpose' },
    pass({ result: { agentId: 'ag1', resolvedModel: 'claude-haiku-5-5' } }))
  await find('agent.spawn').fn($, { tool_use_id: 'A1', description: 'Mapear pagos', subagentType: 'general-purpose' }, pass({ agentId: 'ag1', model: 'claude-haiku-5-5' }))
  await toolCall($, { tool: 'Glob', agentId: 'ag1', tool_use_id: 'G1', pattern: 'C:/projects/example/**' }, pass({}))
  await toolCall($, { tool: 'Bash', agentId: 'ag1', tool_use_id: 'B1', command: 'dir C:/projects/example', description: 'Listar archivos' }, pass({}))
  await find('command.run', { command: 'agent-guild' }).fn($, {})
  const tree = flat(await render())
  assert.match(svgOf(tree), /Herrera/)
  assert.match(svgOf(tree), /prefers-color-scheme: dark/)
  assert.ok(button(tree, '▸ 1 · Herrera'))
  assert.match(texts(tree), /Trabajando · /)
})

test('expanding a row shows task, now, steps and model, without paths or commands', async () => {
  button(flat(await render()), '▸ 1 · Herrera').props.onPress()
  const tree = flat(await render())
  const all = texts(tree)
  assert.ok(button(tree, '▾ 1 · Herrera'))
  assert.match(all, /Mapear pagos/)
  assert.match(all, /\*\*Ahora\*\*/)
  assert.ok(tree.some((n) => n.type === 'Markdown'))
  assert.match(all, /Listar archivos/)
  assert.match(all, /Glob/)
  assert.match(all, /claude-haiku-5-5/)
  assert.doesNotMatch(all, /projects\/example/)
  assert.match(svgOf(tree), /class="ring"/)
})

test('the pencil turns the name into a field in the same row', async () => {
  button(flat(await render()), '✎').props.onPress()
  let tree = flat(await render())
  assert.ok(!button(tree, '▾ 1 · Herrera'), 'the name button is replaced by the field')
  await tree.find((n) => n.type === 'Input').props.onSubmit('Investigadora')
  assert.equal(store.aliases['agent:ag1'], 'Investigadora')
  tree = flat(await render())
  assert.ok(button(tree, '▾ 1 · Investigadora'))
  assert.ok(!tree.some((n) => n.type === 'Input'))
})

test('the handback message shows as the summary', async () => {
  await find('tool.call').fn($, { tool: 'SubagentHandback', agentId: 'ag1', tool_use_id: 'H1', message: 'Encontré 14 carpetas.' }, pass({}))
  const all = texts(flat(await render()))
  assert.match(all, /\*\*Resumen\*\*/)
  assert.match(all, /^> /m)
  assert.match(all, /Encontré 14 carpetas/)
  assert.match(all, /Terminó · /)
})

test('each thread finishes on its own, and a vague notice changes nothing', async () => {
  const start = (useId, name, id) => find('tool.call').fn($, { tool: 'mcp__ccd_session__start_session', tool_use_id: useId, name, title: name, prompt: 'SECRETO' },
    pass({ result: [{ type: 'text', text: 'Started session ' + id }] }))
  await start('S2', 'alfa', 'local_aaaaaaaa-0001')
  await start('S3', 'beta', 'local_bbbbbbbb-0002')
  const turn = find('turn.start').fn
  await turn($, { text: 'Session local_aaaaaaaa-0001 finished its turn. Session local_bbbbbbbb-0002 is still running.' }, pass(undefined))
  let svg = svgOf(flat(await render()))
  const near = (name) => svg.slice(svg.indexOf('>' + name + '<'), svg.indexOf('>' + name + '<') + 400)
  assert.match(near('alfa'), /Terminó · thread/)
  assert.match(near('beta'), /Trabajando · thread/)
  assert.doesNotMatch(svg, /SECRETO/)
  await turn($, { text: 'Here is a summary mentioning local_bbbbbbbb-0002 for you' }, pass(undefined))
  svg = svgOf(flat(await render()))
  assert.match(near('beta'), /Trabajando · thread/)
  await turn($, { text: 'Session local_bbbbbbbb-0002 failed with an error' }, pass(undefined))
  svg = svgOf(flat(await render()))
  assert.match(near('beta'), /Falló · thread/)
  const debug = await find('command.run', { command: 'agent-guild-debug' }).fn($, {})
  assert.match(debug.text, /local_bbbbbbbb-0002/)
  assert.doesNotMatch(debug.text, /summary mentioning/)
})

test('the header fits the pane: wider pane, wider drawing', async () => {
  const narrow = svgOf(flat(await render({ ...pane, props: { bodyColumns: 50, placement: 'dock', scroll: { bodyRows: 60 } } })))
  const wide = svgOf(flat(await render({ ...pane, props: { bodyColumns: 160, placement: 'dock', scroll: { bodyRows: 60 } } })))
  const w = (svg) => Number(svg.match(/viewBox="0 0 (\d+)/)[1])
  assert.ok(w(wide) > w(narrow))
})

test('the terminal gets text instead of an Svg; other panes are left alone', async () => {
  const tree = flat(await render({ requestId: 'agent-guild', surface: 'terminal', props: {} }))
  assert.ok(!tree.some((n) => n.type === 'Svg'))
  assert.match(texts(tree), /Agent Guild/)
  const theirs = { theirs: true }
  assert.equal(await find('ui.render', { component: 'Pane' }).fn($, { requestId: 'other' }, pass(theirs)), theirs)
})

test('the summary is cut at a sentence, and agent text cannot inject formatting', async () => {
  await find('tool.call').fn($, { tool: 'Agent', tool_use_id: 'A9', description: 'Tarea *rara* [x]', model: 'haiku' }, pass({ result: { agentId: 'ag9', resolvedModel: 'm' } }))
  await find('agent.spawn').fn($, { tool_use_id: 'A9', description: 'Tarea *rara* [x]' }, pass({ agentId: 'ag9', model: 'm' }))
  const long = 'Primera oración completa. ' + 'palabra '.repeat(80) + 'final.'
  await find('tool.call').fn($, { tool: 'SubagentHandback', agentId: 'ag9', tool_use_id: 'H9', message: long }, pass({}))
  const tree = flat(await render())
  const row = tree.find((n) => n.type === 'Button' && /Tarea|Herrera|Caballero|Bardo|Druida|Alquimista|Arquera|Orco|Bruja|Corsario|Cazadora|Gnomo|Sacerdotisa/.test(n.props.label) && n.props.label.startsWith('▸'))
  row.props.onPress()
  const md = flat(await render()).find((n) => n.type === 'Markdown').props.text
  assert.match(md, /Tarea \\\*rara\\\* \\\[x\\\]/)
  assert.match(md, /> Primera oración completa\. (palabra )+palabra…$/m)
})

test('helpers', () => {
  assert.deepEqual(sessionIdsIn({ a: [{ text: 'x local_abc12345 y' }] }), ['local_abc12345'])
  assert.deepEqual(threadOutcomes('mentions local_x1234567 only'), {})
  assert.equal(escapeXml('<a & "b">'), '&lt;a &amp; &quot;b&quot;&gt;')
  assert.ok(renderGraph({ title: 'T', orchestratorLabel: 'O', nodes: [], legend: [] }, 0, { width: 600, height: 300 }).length < 131072)
})

test('the cast: 13 valid 32 x 32 heroes with names in both languages', () => {
  assert.deepEqual(validate(), [])
  assert.equal(CHARACTERS.length, 13)
  assert.equal(HERO_NAMES.en.length, 13)
  assert.equal(HERO_NAMES.es.length, 13)
})

test('the graph draws heroes, not spiders, and stays small with a full pane', () => {
  const states = ['working', 'idle', 'done', 'error', 'working', 'idle']
  const nodes = states.map((state, i) => ({ key: 'k' + i, number: i + 1, hero: i + 1, label: 'N' + i, state, stateLabel: state, selected: i === 0 }))
  const legend = [{ state: 'working', label: 'Working', count: 2 }]
  for (const size of [{ width: 360, height: 260 }, { width: 760, height: 520 }, { width: 1400, height: 900 }]) {
    for (const frame of [0, 1]) {
      const svg = renderGraph({ title: 'T', orchestratorLabel: 'O', nodes, legend }, frame, size)
      assert.ok(svg.length < 131072, 'size ' + svg.length)
      assert.ok(!/rotate\(/.test(svg), 'pixel art is never rotated')
      assert.match(svg, /#141013/)
    }
  }
  // working heroes bob and twinkle between frames; done heroes do not glow
  assert.notEqual(hero(0, 0, 2, 1, 'working', 0), hero(0, 0, 2, 1, 'working', 1))
  assert.ok(!/opacity="/.test(hero(0, 0, 2, 1, 'done', 1)))
})

test('session ids need a digit and no underscores after the prefix', () => {
  assert.deepEqual(sessionIdsIn('session_token_xyz local_storage session_abcdefgh'), [])
  assert.deepEqual(sessionIdsIn('a session_token_xyz123 b'), [])
  assert.deepEqual(sessionIdsIn('see session_012ZJvQg4Q7Da1MaqiFi9dGW and local_1b2c3d4e-0000-4a5b-9c8d-123456789abc'),
    ['session_012ZJvQg4Q7Da1MaqiFi9dGW', 'local_1b2c3d4e-0000-4a5b-9c8d-123456789abc'])
  assert.deepEqual(sessionIdsIn('mcp__ccd_session__start_session_12345678'), [])
})
