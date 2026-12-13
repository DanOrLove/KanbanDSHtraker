hookCursor = 0
hookState = []
let tree = render(Body(props))
flushEffects()
const rerender = () => { hookCursor = 0; tree = render(Body(props)); flushEffects() }

// Editing an agent's name and colour through the chip editor.
const chips = find(tree, (node) => node.props.className === 'ab-chip')
const checkerChip = chips.find((chip) => text(chip).includes('checker'))
if (checkerChip === undefined) throw new Error('checker chip missing')
checkerChip.props.onClick({ detail: 1, currentTarget: { focus() {} } })
rerender()
const editor = find(tree, (node) => node.props.className === 'ab-editor')
if (editor.length !== 1) throw new Error('editor did not open')
find(editor[0], (node) => node.props.className === 'ab-input')[0]
  .props.onChange({ target: { value: 'Проверяющий' } })
rerender()
find(tree, (node) => node.props.className === 'ab-swatch')
  .find((node) => node.props.style.background === '#10B981').props.onClick()
rerender()
find(tree, (node) => node.props.className === 'ab-button')
  .find((node) => node.props.children === 'agent.save').props.onClick()
rerender()
const saved = JSON.parse(storage.get('dsh.agent-board.v1'))
if (saved.names['child-2'] !== 'Проверяющий') throw new Error('name not stored: ' + JSON.stringify(saved.names))
if (saved.colors['child-2'] !== '#10B981') throw new Error('colour not stored: ' + JSON.stringify(saved.colors))
if (find(tree, (node) => node.props.className === 'ab-editor').length !== 0) throw new Error('editor did not close')
const reviewCard = find(tree, (node) => node.props['data-column'] === 'review')[0]
if (text(find(reviewCard, (node) => node.props.className === 'ab-card-agent-name')[0]) !== 'Проверяющий') {
  throw new Error('the card did not pick up the new name')
}

// Empty board, with every agent idle so no live card fills it.
const idleStatuses = new Map([...statuses].map(([id, status]) => [id, { ...status, running: false, pendingInteraction: undefined }]))
props.useSessionStatus = (selector) => selector(idleStatuses)
props.useSessions = (selector) => selector({
  ...list,
  projectionsBySession: { ...list.projectionsBySession, 'root-1': { state: 'ready', values: { agentTeam: { enabled: true, tasks: [] }, subagentCatalog: [] } } },
})
rerender()
if (!text(find(tree, (node) => node.props.className === 'ab-note')).includes('board.empty')) throw new Error('empty note missing')
if (find(tree, (node) => node.props.className === 'ab-column').length !== 0) throw new Error('columns drawn for an empty board')

// Teamwork off, and projections not loaded yet.
props.useSessions = (selector) => selector({
  ...list,
  projectionsBySession: { ...list.projectionsBySession, 'root-1': { state: 'ready', values: { agentTeam: { enabled: false, tasks: [] } } } },
})
rerender()
if (!text(tree).includes('board.off.title')) throw new Error('off state copy missing')
props.useSessions = (selector) => selector({ ...list, projectionsBySession: {} })
rerender()
if (!text(tree).includes('board.loading')) throw new Error('loading copy missing')
console.log('INTERACTION OK')
