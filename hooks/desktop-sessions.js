// Adapter for the Claude Desktop tools a Project coordinator uses to start and follow
// threads. These tool names and their result text are not part of the documented mods
// API, so everything that depends on them lives here. If a Desktop update changes them,
// threads stop appearing in the graph; subagents keep working, since they come from the
// documented `agent.spawn` event.
//
// Pure functions only: no mods API calls.

export const START_SESSION_TOOL = 'mcp__ccd_session__start_session'

export function isSessionTool(tool) {
  return typeof tool === 'string' && tool.startsWith('mcp__ccd_session')
}

// A tool that sends work to an existing thread puts it back to work
export function isSendToSessionTool(tool) {
  return isSessionTool(tool) && tool !== START_SESSION_TOOL && /send|message|resume|reply/i.test(tool)
}

// A Desktop session id: `local_` or `session_` and one token of letters, digits and dashes
// that has at least one digit, so words like `session_token_xyz` or `local_storage` are not ids
const SESSION_ID_RE = /\b(?:local|session)_(?=[0-9a-zA-Z-]*[0-9])[0-9a-zA-Z-]{6,}\b/g

// Every session id found in any string inside `value`, searched a few levels deep
export function sessionIdsIn(value) {
  const found = new Set()
  const visit = (v, depth) => {
    if (depth > 6 || v === null || v === undefined) return
    if (typeof v === 'string') {
      for (const match of v.match(SESSION_ID_RE) || []) found.add(match)
      return
    }
    if (Array.isArray(v)) {
      for (const item of v) visit(item, depth + 1)
      return
    }
    if (typeof v === 'object') {
      for (const key of Object.keys(v)) visit(v[key], depth + 1)
    }
  }
  visit(value, 0)
  return [...found]
}

function shortString(value, max) {
  return typeof value === 'string' && value.length > 0 ? value.slice(0, max) : ''
}

// What the graph shows for a thread, read from the start_session call.
// The thread's prompt is never read.
export function threadFromCall(e) {
  return {
    name: shortString(e && e.name, 64),
    task: shortString(e && e.title, 120),
    model: shortString(e && e.model, 40),
  }
}

// The coordinator is woken when a thread finishes its turn. A wake text can name several
// threads, so each thread's outcome is read only from the sentence or line that names it,
// and only when that sentence says so explicitly. Nothing from the text is kept.
const FAILED_RE = /\b(failed|failure|errored|error)\b/i
const FINISHED_RE = /\b(finished|done|completed|complete|idle|stopped|ended|succeeded)\b/i
const RUNNING_RE = /\b(running|working|started|starting|in progress|busy)\b/i

function segments(text) {
  return String(text || '').split(/\n+|(?<=[.;!?])\s+/)
}

// Returns { [sessionId]: 'done' | 'error' | 'working' } for the ids the text speaks about
export function threadOutcomes(text) {
  const out = {}
  for (const segment of segments(text)) {
    const ids = segment.match(SESSION_ID_RE) || []
    if (ids.length === 0) continue
    let outcome = null
    if (FAILED_RE.test(segment)) outcome = 'error'
    else if (FINISHED_RE.test(segment)) outcome = 'done'
    else if (RUNNING_RE.test(segment)) outcome = 'working'
    if (!outcome) continue
    for (const id of ids) if (!out[id]) out[id] = outcome
  }
  return out
}

// For the debug command: ids and status words only, never the rest of the text
export function outline(text) {
  const words = []
  for (const re of [FAILED_RE, FINISHED_RE, RUNNING_RE]) {
    const all = String(text || '').match(new RegExp(re.source, 'gi')) || []
    for (const w of all) words.push(w.toLowerCase())
  }
  return { ids: sessionIdsIn(text), words: [...new Set(words)], outcomes: threadOutcomes(text) }
}
