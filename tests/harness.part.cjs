const fs = require('node:fs')
// Renders the board body with a tiny React stand-in to exercise the data pipeline.
const path = require('node:path')

const storage = new Map()
global.window = {
  localStorage: {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => { storage.set(k, String(v)) },
  },
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (id) => clearTimeout(id),
}
global.document = {
  head: { appendChild() {} },
  createElement: () => ({ dataset: {}, textContent: '', remove() {} }),
}
let loaded
window.__ModuleLoader__ = { load(definition) { loaded = definition } }

// --- minimal React -------------------------------------------------------
let hookCursor = 0
let hookState = []
function createElement(type, props, ...children) {
  const merged = { ...(props || {}) }
  if (children.length === 1) merged.children = children[0]
  else if (children.length > 1) merged.children = children
  return { type, props: merged }
}
class Component {
  constructor(props) { this.props = props; this.state = {} }
}
Component.prototype.isReactComponent = {}
const effectQueue = []
let dirty = false
const React = {
  Component,
  createElement,
  useState(initial) {
    const slot = hookCursor++
    if (!(slot in hookState)) hookState[slot] = typeof initial === 'function' ? initial() : initial
    return [hookState[slot], (next) => {
      const value = typeof next === 'function' ? next(hookState[slot]) : next
      if (value === hookState[slot]) return
      hookState[slot] = value
      dirty = true
    }]
  },
  // Effects and refs persist by hook position, like React, so a re-render keeps
  // the same ref object and does not re-run an effect whose deps did not change.
  useEffect(fn, deps) {
    const slot = hookCursor++
    const previous = hookState[slot]
    const changed = previous === undefined
      || deps === undefined
      || previous.deps === undefined
      || deps.length !== previous.deps.length
      || deps.some((value, index) => value !== previous.deps[index])
    if (!changed) return
    hookState[slot] = { deps, cleanup: previous === undefined ? undefined : previous.cleanup }
    effectQueue.push({ slot, fn, previous: previous === undefined ? undefined : previous.cleanup })
  },
  useRef(value) {
    const slot = hookCursor++
    if (!(slot in hookState)) hookState[slot] = { current: value }
    return hookState[slot]
  },
  useMemo(factory) { hookCursor++; return factory() },
  useCallback(fn) { hookCursor++; return fn },
  useSyncExternalStore(subscribe, getSnapshot) { hookCursor++; return getSnapshot() },
}
/**
 * Render until no state update is pending, like React does, and fail the way
 * React fails when an update keeps scheduling another one.
 */
function drive(renderTree, limit = 12) {
  let passes = 0
  for (;;) {
    dirty = false
    hookCursor = 0
    const tree = renderTree()
    flushEffects()
    passes += 1
    if (!dirty) return { tree, passes }
    if (passes >= limit) throw new Error('render loop: state still changing after ' + limit + ' passes')
  }
}

// Run the effects a render scheduled, after that render finished.
function flushEffects() {
  const pending = effectQueue.splice(0, effectQueue.length)
  for (const entry of pending) {
    if (typeof entry.previous === 'function') entry.previous()
    const cleanup = entry.fn()
    if (hookState[entry.slot] !== undefined) hookState[entry.slot].cleanup = typeof cleanup === 'function' ? cleanup : undefined
  }
}

function render(element) {
  if (element === null || element === undefined || element === false) return null
  if (typeof element === 'string' || typeof element === 'number') return { text: String(element) }
  if (Array.isArray(element)) return element.map(render).filter(Boolean)
  const { type, props } = element
  if (typeof type === 'function' && type.prototype !== undefined && type.prototype.isReactComponent !== undefined) {
    const instance = new type(props)
    return render(instance.render())
  }
  if (typeof type === 'function') return render(type(props))
  const children = props.children === undefined ? [] : [].concat(props.children).map(render).filter(Boolean)
  return { tag: type, props, children }
}
function text(node) {
  if (node === null || node === undefined) return ''
  if (node.text !== undefined) return node.text
  if (Array.isArray(node)) return node.map(text).join(' ')
  return node.children.map(text).join(' ')
}
function find(node, predicate, out = []) {
  if (node === null || node === undefined) return out
  if (Array.isArray(node)) { for (const child of node) find(child, predicate, out); return out }
  if (node.text !== undefined) return out
  if (predicate(node)) out.push(node)
  for (const child of node.children) find(child, predicate, out)
  return out
}

storage.set('dsh.agent-board.v1', JSON.stringify({ names: { 'child-1': 'Аудитор' }, colors: { 'child-1': '#EF4444' } }))
// Load the shipped browser module with a stubbed loader and no bundler.
const pluginSource = fs.readFileSync(path.resolve(__dirname, '..', 'client.js'), 'utf8')
new Function('window', pluginSource)(global.window)

// --- stubbed context -----------------------------------------------------
const localeBinds = []
const components = new Map()
const ctx = {
  effect(callback) { const d = callback(); effects.push(typeof d === 'function' ? d : null); return () => {} },
  on() { return () => {} },
  get(name) {
    if (name !== 'userQuestionPanels') return undefined
    return { reveal: (sessionId, callId) => { revealed.push([sessionId, callId]); return true } }
  },
  locale: {
    bind: (ns) => (key, params) => {
      localeBinds.push(key)
      if (params === undefined) return key
      return Object.entries(params).reduce((out, [k, v]) => out.replaceAll('{' + k + '}', String(v)), key)
    },
    register() { return () => {} },
  },
  slots: {
    inject(name, callback) { callback() },
    register(options, component) { components.set(options.key, component); return () => {} },
  },
  sidebarRightTabs: { register: () => () => {} },
  uiWorkspace: { openSession: (id) => { opened.push(id) } },
  inject(deps, callback) {
    callback({ remote: { subagents: {
      interruptByUser: async (id) => { interrupted.push(id); return { ok: true, value: { accepted: true } } },
      prompt: async (request) => { prompted.push(request); return { ok: true, value: { messageId: 'm-1' } } },
    } } })
    return () => {}
  },
  sidebarRight: { mounted: { getSnapshot: () => undefined, subscribe: () => () => {} } },
  sessions: {
    list: { getSnapshot: () => ({ byId: {}, projectionsBySession: {} }), subscribe: () => () => {} },
    refreshProjections: async () => {},
    binding: (id) => conversationBindings.get(id),
  },
}
const effects = []
const opened = []
const interrupted = []
const conversationWindows = new Map()
const conversationBindings = new Map()
const revealed = []
const prompted = []
const mod = loaded.factory((name) => (name === 'react' ? React : require(name)))
mod.apply(ctx)
const Body = components.get('@local/agent-board')
if (!Body) throw new Error('board body was not registered')

// --- scenario ------------------------------------------------------------
const rootId = 'root-1'
const list = {
  byId: {
    'root-1': { sessionId: 'root-1', running: true },
    'child-1': { sessionId: 'child-1', origin: 'subagent', parentSessionId: 'root-1', running: true },
    'child-2': { sessionId: 'child-2', origin: 'subagent', parentSessionId: 'root-1', running: false },
    'child-3': { sessionId: 'child-3', origin: 'subagent', parentSessionId: 'root-1', running: true },
  },
  projectionsBySession: {
    'root-1': {
      state: 'ready',
      values: {
        agentTeam: {
          enabled: true,
          tasks: [
            { id: 'task-1', revision: 1, subject: 'Inspect the diff', description: '', status: 'pending', blockedBy: [], writeScopes: [], ready: true, writeScopeWarnings: [] },
            { id: 'task-2', revision: 2, subject: 'Rewrite the parser', description: 'Split the matcher.', status: 'in_progress', blockedBy: [], writeScopes: ['src/parse.ts'], ownerId: 'child-1', ownerName: 'reviewer', ready: true, writeScopeWarnings: [] },
            { id: 'task-3', revision: 2, subject: 'Audit the tests', description: '', status: 'in_progress', blockedBy: [], writeScopes: [], ownerId: 'child-2', ownerName: 'checker', ready: true, writeScopeWarnings: [] },
            { id: 'task-4', revision: 2, subject: 'Pick the migration plan', description: '', status: 'in_progress', blockedBy: [], writeScopes: [], ownerId: 'child-3', ownerName: 'helper', ready: true, writeScopeWarnings: [] },
            { id: 'task-5', revision: 3, subject: 'Bootstrap the workspace', description: '', status: 'completed', blockedBy: [], writeScopes: [], ready: true, writeScopeWarnings: [] },
            { id: 'task-6', revision: 1, subject: 'Wire the release job', description: '', status: 'pending', blockedBy: ['task-2'], writeScopes: [], ready: false, writeScopeWarnings: [] },
          ],
        },
        subagentCatalog: [
          { id: 'child-1', createdAt: 1, mode: 'continuable', label: 'parser work', name: 'reviewer' },
          { id: 'child-2', createdAt: 2, mode: 'continuable', label: 'test work', name: 'checker' },
          { id: 'child-3', createdAt: 3, mode: 'continuable', label: 'plan work', name: 'helper' },
        ],
      },
    },
    'child-1': { state: 'ready', values: { subagentCatalog: [] } },
    'child-2': { state: 'ready', values: { subagentCatalog: [] } },
    'child-3': { state: 'ready', values: { subagentCatalog: [] } },
  },
}
const statuses = new Map([
  ['root-1', { running: false, pendingInteraction: undefined, completionUnread: false }],
  ['child-1', { running: true, pendingInteraction: undefined, completionUnread: false }],
  ['child-2', { running: false, pendingInteraction: undefined, completionUnread: true }],
  ['child-3', { running: true, pendingInteraction: { key: 'q', kind: 'question', sessionId: 'child-3' }, completionUnread: false }],
])

const props = {
  sessionId: 'root-1',
  useSessions: (selector) => selector(list),
  useSessionStatus: (selector) => selector(statuses),
  t: ctx.locale.bind('agentBoard'),
}
