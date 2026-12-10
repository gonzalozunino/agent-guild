// Pure rendering helpers for agent-guild. No mods API calls live here:
// register.js owns every call to `$`, so `claude plugin validate` lists them all.

import { HERO_SIZE, heroParts, heroForAgent } from './sprites.js'

// Each node is a 32 x 32 hero from sprites.js: the leader (hero 0) for the orchestrator and
// agents 1-12 for subagents and threads. The state shows as a colored plate under the feet
// and as an animation.
export const SPRITE_COLUMNS = HERO_SIZE
export const SPRITE_ROWS = HERO_SIZE

export const STATE_COLORS = {
  working: { body: '#2F6FD6', dark: '#1D4E9E' },
  idle: { body: '#A8A396', dark: '#7A766B' },
  done: { body: '#3E9A55', dark: '#2A6E3B' },
  error: { body: '#D0603A', dark: '#9A3F20' },
  orchestrator: { body: '#5A564E', dark: '#2E2C28' },
}

export const STATE_ORDER = ['working', 'idle', 'done', 'error']

// Animation per state, from the 500 ms frame counter:
// working and orchestrator bob one pixel, the enchanted weapon pulses and its sparks twinkle;
// idle stands still with a dim glow and a "z"; done stands still without glow;
// error shakes sideways and shows a "!".
function motion(state, frame) {
  const odd = frame % 2 === 1
  if (state === 'working' || state === 'orchestrator') return { dx: 0, dy: odd ? -1 : 0, halo: odd ? 0.85 : 0.45, spark: !odd }
  if (state === 'idle') return { dx: 0, dy: 0, halo: 0.25, spark: false }
  if (state === 'error') return { dx: odd ? 1 : -1, dy: 0, halo: 0, spark: false }
  return { dx: 0, dy: 0, halo: 0, spark: false }
}

function unitRect(x, y, w, h, fill) {
  return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"/>'
}

// One hero whose top-left corner is (x0, y0), drawn with `px`-sized pixels
export function hero(x0, y0, px, index, state, frame) {
  const colors = STATE_COLORS[state] || STATE_COLORS.idle
  const parts = heroParts(index)
  const m = motion(state, frame || 0)
  let svg = '<g transform="translate(' + x0 + ' ' + y0 + ') scale(' + px + ')" shape-rendering="crispEdges">'
  // State plate under the feet, drawn first so the boots' outline sits on it
  svg += unitRect(7, 31, 18, 2, colors.body)
  svg += '<g transform="translate(' + m.dx + ' ' + m.dy + ')">'
  if (m.halo > 0) svg += '<g opacity="' + m.halo + '">' + parts.halo + '</g>'
  svg += parts.body
  if (m.spark) svg += parts.spark
  svg += '</g>'
  if (state === 'error') svg += unitRect(28, -6, 2, 4, '#C9711A') + unitRect(28, -1, 2, 1, '#C9711A')
  if (state === 'idle') svg += unitRect(26, -6, 4, 1, '#7A766B') + unitRect(28, -5, 1, 1, '#7A766B') + unitRect(27, -4, 1, 1, '#7A766B') + unitRect(26, -3, 4, 1, '#7A766B')
  return svg + '</g>'
}

export { heroForAgent }

export function escapeXml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function truncate(text, max) {
  const s = String(text)
  return s.length > max ? s.slice(0, max - 1) + '…' : s
}

// Colors for light and dark, chosen by the app's color scheme
const STYLE =
  '<style>' +
  '.ink{fill:#1F1E1B}.muted{fill:#6B6860}.line{stroke:#BDB8AC}.line-faint{stroke:#D6D2C8}.flow{stroke:#3A3832}' +
  '.badge{fill:#1F1E1B}.badge-text{fill:#FFFFFF}.ring{stroke:#D97757}' +
  '@media (prefers-color-scheme: dark){' +
  '.ink{fill:#F2F0EA}.muted{fill:#A8A498}.line{stroke:#5C5850}.line-faint{stroke:#45423C}.flow{stroke:#E8E4DA}' +
  '.badge{fill:#F2F0EA}.badge-text{fill:#1F1E1B}.ring{stroke:#E08A6A}}' +
  '</style>'

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value))
}

// Positions for n nodes inside `area`. One row on a gentle arc when they fit; otherwise
// staggered rows, so each thread line passes between the heroes of the rows above.
export function layoutNodes(n, area, nodeWidth, rowStep) {
  if (n === 0) return { points: [], perRow: 1 }
  const perRow = Math.max(1, Math.min(n, Math.floor(area.w / nodeWidth)))
  const rows = Math.ceil(n / perRow)
  const gap = rows === 1 ? 0 : Math.min(rowStep, area.h / (rows - 1))
  const blockH = gap * (rows - 1)
  const startY = area.y + Math.max(0, (area.h - blockH) * 0.45)
  const spacing = area.w / perRow
  const points = []
  for (let i = 0; i < n; i += 1) {
    const row = Math.floor(i / perRow)
    const col = i - row * perRow
    const inRow = row === rows - 1 ? n - perRow * (rows - 1) : perRow
    let x
    if (rows === 1) {
      const margin = Math.min(nodeWidth / 2 + 6, area.w / 2)
      x = area.x + margin + (inRow === 1 ? (area.w - margin * 2) / 2 : ((area.w - margin * 2) * col) / (inRow - 1))
    } else {
      const center = (perRow - inRow) * spacing / 2
      const stagger = row % 2 === 1 && inRow < perRow + 1 ? spacing / 2 : 0
      x = area.x + spacing * (col + 0.5) + (inRow < perRow ? center : 0) + (inRow === perRow ? stagger : 0)
      x = Math.min(area.x + area.w - nodeWidth / 2, Math.max(area.x + nodeWidth / 2, x))
    }
    const ratio = inRow === 1 ? 0.5 : col / (inRow - 1)
    const lift = rows === 1 ? Math.min(48, area.h * 0.2) * Math.sin(Math.PI * ratio) : 0
    points.push({ x: Math.round(x), y: Math.round(startY + row * gap + lift) })
  }
  return { points, perRow }
}

// model: { title, orchestratorLabel, nodes: [{ key, number, label, state, stateLabel, selected }], legend, detail }
// size: { width, height } in CSS pixels, from the pane's own measurements
export function renderGraph(model, frame, size) {
  const width = Math.round(clamp((size && size.width) || 760, 320, 2400))
  const height = Math.round(clamp((size && size.height) || 360, 240, 1600))

  // Legend: beside the title when it fits, else on its own line
  const legendItems = model.legend.map((item) => ({ ...item, text: item.label + ' ' + item.count }))
  const legendW = legendItems.reduce((sum, item) => sum + Math.round(item.text.length * 6.6) + 28, 0)
  const legendOwnLine = legendW + 190 > width
  const top = legendOwnLine ? 64 : 44

  const graph = { x: 0, y: top, w: width, h: height - top }

  // Bigger pixels when there is room for them
  const px = graph.h >= 900 && graph.w >= 1300 ? 4 : graph.h >= 640 && graph.w >= 900 ? 3 : graph.h >= 420 && graph.w >= 560 ? 2 : 1.5
  const orchPx = px + (px >= 2 ? 1 : 0.5)
  const spriteW = SPRITE_COLUMNS * px
  const spriteH = SPRITE_ROWS * px
  const orchX = Math.round(graph.x + graph.w / 2 - (SPRITE_COLUMNS * orchPx) / 2)
  const orchY = graph.y + 4
  const originX = Math.round(graph.x + graph.w / 2)
  const originY = orchY + (SPRITE_ROWS + 2) * orchPx + 4

  const nodeWidth = Math.round(clamp((graph.w - 16) / Math.max(1, model.nodes.length), 100, 132))
  const nodesTop = originY + 36
  const nodesArea = { x: graph.x + 8, y: nodesTop, w: graph.w - 16, h: Math.max(0, graph.y + graph.h - nodesTop - spriteH - 2 * px - 40) }
  const placed = layoutNodes(model.nodes.length, nodesArea, nodeWidth, spriteH + 2 * px + 52)
  const points = placed.points || []
  const maxChars = Math.max(6, Math.floor(Math.min(nodeWidth, nodesArea.w / Math.max(1, placed.perRow || 1)) / 8.2) - 2)

  let lines = ''
  let bodies = ''
  let labels = ''
  model.nodes.forEach((node, i) => {
    const p = points[i]
    const active = node.state === 'working'
    const faint = node.state === 'done'
    lines += '<line class="' + (faint ? 'line-faint' : 'line') + '" x1="' + originX + '" y1="' + originY + '" x2="' + p.x + '" y2="' + p.y + '" stroke-width="2"' + (faint ? ' stroke-dasharray="4 4"' : '') + '/>'
    if (active) {
      lines += '<line class="flow" x1="' + originX + '" y1="' + originY + '" x2="' + p.x + '" y2="' + p.y + '" stroke-width="3" stroke-dasharray="3 9" stroke-dashoffset="' + -(frame * 4) + '"/>'
    }
    const x0 = p.x - spriteW / 2
    if (node.selected) {
      bodies += '<rect class="ring" x="' + (x0 - 7) + '" y="' + (p.y - 7) + '" width="' + (spriteW + 14) + '" height="' + (spriteH + 2 * px + 10) + '" rx="10" fill="none" stroke-width="2"/>'
    }
    const heroIndex = Number.isInteger(node.hero) ? node.hero : heroForAgent(Math.max(0, (node.number || 1) - 1))
    bodies += '<g' + (faint ? ' opacity="0.65"' : '') + '>' + hero(x0, p.y, px, heroIndex, node.state, frame) + '</g>'
    const labelY = p.y + spriteH + 2 * px + 16
    const name = truncate(node.label, maxChars)
    const badgeX = p.x - (name.length * 7.6 + 22) / 2
    labels += '<rect class="badge" x="' + badgeX + '" y="' + (labelY - 12) + '" width="16" height="16" rx="4"/>'
    labels += '<text class="badge-text" x="' + (badgeX + 8) + '" y="' + labelY + '" font-size="11" font-weight="700" text-anchor="middle">' + node.number + '</text>'
    labels += '<text class="ink" x="' + (badgeX + 22) + '" y="' + labelY + '" font-size="13" font-weight="700">' + escapeXml(name) + '</text>'
    labels += '<text class="muted" x="' + p.x + '" y="' + (labelY + 17) + '" font-size="11" text-anchor="middle">' + escapeXml(truncate(node.stateLabel, maxChars + 6)) + '</text>'
  })

  let legend = ''
  if (legendOwnLine) {
    let lx = 14
    for (const item of legendItems) {
      legend += '<rect x="' + lx + '" y="40" width="10" height="10" fill="' + STATE_COLORS[item.state].body + '"/>'
      legend += '<text class="ink" x="' + (lx + 14) + '" y="49" font-size="11">' + escapeXml(item.text) + '</text>'
      lx += Math.round(item.text.length * 6.6) + 28
    }
  } else {
    let lx = width - 14
    for (let i = legendItems.length - 1; i >= 0; i -= 1) {
      const item = legendItems[i]
      lx -= Math.round(item.text.length * 6.6)
      legend += '<text class="ink" x="' + lx + '" y="27" font-size="11">' + escapeXml(item.text) + '</text>'
      lx -= 14
      legend += '<rect x="' + lx + '" y="18" width="10" height="10" fill="' + STATE_COLORS[item.state].body + '"/>'
      lx -= 14
    }
  }

  const orchestrator = hero(orchX, orchY, orchPx, 0, 'orchestrator', frame)
  const orchLabel = '<text class="ink" x="' + (orchX + SPRITE_COLUMNS * orchPx + 12) + '" y="' + (orchY + 26) + '" font-size="14" font-weight="700">' + escapeXml(model.orchestratorLabel) + '</text>'

  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif">' +
    STYLE +
    '<text class="ink" x="14" y="28" font-size="16" font-weight="700">' + escapeXml(model.title) + '</text>' +
    '<g shape-rendering="crispEdges">' + lines + '</g>' + orchestrator + orchLabel + bodies + labels + legend +
    '</svg>'
  )
}
