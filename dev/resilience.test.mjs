// Host calls that fail, reject or hang must never stop the session or lose saved data.
// Run with: node --test dev/
import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from '../hooks/register.js'

const el = (type) => (props) => ({ type, props })
const elements = { Box: el('Box'), Text: el('Text'), Button: el('Button'), Input: el('Input'), Svg: el('Svg'), Markdown: el('Markdown') }
const never = () => new Promise(() => {})
const boom = () => { throw new Error('boom') }
const reject = async () => { throw new Error('rejected') }

function engine(overrides = {}) {
  const hooks = []
  const on = (name, a, b) => { hooks.push({ name, matcher: typeof a === 'function' ? null : a, fn: typeof a === 'function' ? a : b }) }
  const find = (name, matcher) => hooks.find((h) => h.name === name && JSON.stringify(h.matcher) === JSON.stringify(matcher ?? null)).fn
  const writes = []
  const $ = {
    command: { register: overrides.register || (async () => {}) },
    store: { get: overrides.get || (async () => ({})), set: async (k, v) => { writes.push([k, { ...v }]) } },
    clock: { every: overrides.every || (() => {}) },
    ui: { open: overrides.open || (async () => ({ isPlaced: true })), invalidate: overrides.invalidate || (() => {}), resolve: () => elements },
  }
  register(on, { language: 'en' })
  return { $, find, writes }
}

const flat = (n, o = []) => { if (!n || typeof n !== 'object') return o; o.push(n); for (const c of (n.props && n.props.children) || []) flat(c, o); return o }
const pane = { requestId: 'agent-guild', surface: 'desktop', props: { bodyColumns: 90, placement: 'dock', scroll: { bodyRows: 50 } } }
const render = async (find, $) => flat(await find('ui.render', { component: 'Pane' })($, pane, async () => null))
const svgOf = (tree) => tree.find((n) => n.type === 'Svg').props.source
const near = (svg, name) => svg.slice(svg.indexOf('>' + name + '<'), svg.indexOf('>' + name + '<') + 400)

test('session.start continues when every host call throws or rejects', async () => {
  const { $, find } = engine({ register: reject, get: reject, every: boom })
  let continued = false
  await find('session.start')($, {}, async () => { continued = true })
  assert.ok(continued)
})

test('session.start continues when a host call never answers', async () => {
  const { $, find } = engine({ register: never, get: never })
  let continued = false
  const started = Date.now()
  await find('session.start')($, {}, async () => { continued = true })
  assert.ok(continued)
  assert.ok(Date.now() - started < 5000)
})

test('a failed alias load never overwrites saved aliases', async () => {
  const { $, find, writes } = engine({ get: reject })
  await find('session.start')($, {}, async () => {})
  const tc = find('tool.call')
  await tc($, { tool: 'Agent', tool_use_id: 'R1', description: 'Rename me' }, async () => ({ result: { agentId: 'r1' } }))
  await find('command.run', { command: 'agent-guild' })($, {})
  let tree = await render(find, $)
  tree.find((n) => n.type === 'Button' && /^▸ /.test(n.props.label)).props.onPress()
  tree = await render(find, $)
  tree.find((n) => n.type === 'Button' && n.props.label === '✎').props.onPress()
  tree = await render(find, $)
  await tree.find((n) => n.type === 'Input').props.onSubmit('Scout')
  assert.deepEqual(writes, [])
})

test('/agent-guild answers with text when the pane cannot open', async () => {
  const { $, find } = engine({ open: reject })
  const res = await find('command.run', { command: 'agent-guild' })($, {})
  assert.equal(typeof res.text, 'string')
  assert.match(res.text, /Orchestrator/)
})

test('a redraw that throws never changes a tool call result', async () => {
  const { $, find } = engine({ invalidate: boom })
  await find('command.run', { command: 'agent-guild' })($, {})
  const result = { ok: true }
  assert.equal(await find('tool.call')($, { tool: 'Read', tool_use_id: 'X1' }, async () => result), result)
  let continued = false
  await find('turn.start')($, { text: 'hi' }, async () => { continued = true })
  assert.ok(continued)
})

test('a subagent whose turn ends in an error shows as failed', async () => {
  const { $, find } = engine()
  await find('command.run', { command: 'agent-guild' })($, {})
  const tc = find('tool.call')
  await tc($, { tool: 'Agent', tool_use_id: 'F1', description: 'Will fail' }, async () => ({ result: { agentId: 'f1' } }))
  await tc($, { tool: 'Agent', tool_use_id: 'D1', description: 'Will answer' }, async () => ({ result: { agentId: 'd1' } }))
  await find('turn.complete')($, { agentId: 'f1', reason: 'error' }, async () => undefined)
  await find('turn.complete')($, { agentId: 'd1', reason: 'answer', answer: 'All good.' }, async () => undefined)
  const tree = await render(find, $)
  const svg = svgOf(tree)
  assert.match(svg, /Failed 1/)
  assert.match(svg, /Done 1/)
})

test('a failed Agent call marks its subagent as failed', async () => {
  const { $, find } = engine()
  await find('command.run', { command: 'agent-guild' })($, {})
  await find('agent.spawn')($, { tool_use_id: 'E1', description: 'Crashes' }, async () => ({ agentId: 'e1' }))
  await find('tool.call')($, { tool: 'Agent', tool_use_id: 'E1', description: 'Crashes' }, async () => ({ isError: true }))
  const svg = svgOf(await render(find, $))
  assert.match(svg, /Failed/)
})
