
const message = (text) => ({ type: 'event', event: { type: 'user/message', data: { content: [{ type: 'text', text }] } } })

// Three agents, one task each, all alive at once: the situation that flooded the
// renderer before. The board must settle after every projection frame.
const makeList = (taskStatuses, cardRevision) => ({
  byId: {
    'root-1': { sessionId: 'root-1', running: false },
    'child-1': { sessionId: 'child-1', origin: 'subagent', parentSessionId: 'root-1', running: true },
    'child-2': { sessionId: 'child-2', origin: 'subagent', parentSessionId: 'root-1', running: true },
    'child-3': { sessionId: 'child-3', origin: 'subagent', parentSessionId: 'root-1', running: true },
  },
  projectionsBySession: {
    'root-1': {
      state: 'ready',
      values: {
        agentTeam: {
          enabled: true,
          tasks: [
            { id: 'task-1', revision: cardRevision, subject: 'Дизайн', description: '', status: taskStatuses[0], blockedBy: [], writeScopes: [], ownerId: 'child-1', ownerName: 'дизайнер', ready: true, writeScopeWarnings: [] },
            { id: 'task-2', revision: cardRevision, subject: 'Сайт', description: '', status: taskStatuses[1], blockedBy: [], writeScopes: [], ownerId: 'child-2', ownerName: 'программист', ready: true, writeScopeWarnings: [] },
            { id: 'task-3', revision: cardRevision, subject: 'Проверка', description: '', status: taskStatuses[2], blockedBy: [], writeScopes: [], ownerId: 'child-3', ownerName: 'проверяющий', ready: true, writeScopeWarnings: [] },
          ],
        },
        subagentCatalog: [
          { id: 'child-1', createdAt: 1, mode: 'continuable', label: 'a', name: 'дизайнер' },
          { id: 'child-2', createdAt: 2, mode: 'continuable', label: 'b', name: 'программист' },
          { id: 'child-3', createdAt: 3, mode: 'continuable', label: 'c', name: 'проверяющий' },
        ],
      },
    },
    'child-1': { state: 'ready', values: { subagentCatalog: [], title: 'Дизайн лендинга' } },
    'child-2': { state: 'ready', values: { subagentCatalog: [], title: 'Вёрстка сайта' } },
    'child-3': { state: 'ready', values: { subagentCatalog: [], title: 'Проверка работ' } },
  },
})
const liveStatus = new Map([
  ['root-1', { running: false, pendingInteraction: undefined, completionUnread: false }],
  ['child-1', { running: true, pendingInteraction: undefined, completionUnread: false }],
  ['child-2', { running: true, pendingInteraction: undefined, completionUnread: false }],
  ['child-3', { running: false, pendingInteraction: undefined, completionUnread: false }],
])
conversationBindings.set('child-1', { eventSource: { getSnapshot: () => ({ entries: [message('Поправь отступы')] }) } })
conversationBindings.set('child-2', { eventSource: { getSnapshot: () => ({ entries: [message('Сделай меню'), message('И добавь футер')] }) } })

props.useSessionStatus = (selector) => selector(liveStatus)
let current = makeList(['completed', 'completed', 'in_progress'], 3)
props.useSessions = (selector) => selector(current)

hookCursor = 0
hookState = []
const first = drive(() => render(Body(props)))
console.log('first paint passes:', first.passes)
if (first.passes > 2) throw new Error('the first paint needed ' + first.passes + ' passes')

// 40 projection frames, exactly like a streaming agent pushing updates.
let totalPasses = 0
for (let frame = 0; frame < 40; frame += 1) {
  current = makeList(['completed', 'completed', 'in_progress'], 3)
  const result = drive(() => render(Body(props)))
  totalPasses += result.passes
  if (result.passes > 2) throw new Error('frame ' + frame + ' needed ' + result.passes + ' passes')
}
console.log('40 frames passes:', totalPasses)

// A card that really changes column may settle in one extra pass, but no more.
current = makeList(['completed', 'completed', 'completed'], 4)
const moved = drive(() => render(Body(props)))
console.log('after a real move passes:', moved.passes)
if (moved.passes > 3) throw new Error('a real column change took ' + moved.passes + ' passes')

const columns = (tree, id) => find(find(tree, (node) => node.props['data-column'] === id)[0], (node) => node.props.className === 'ab-card')
const titles = (tree, id) => columns(tree, id).map((card) => text(find(card, (node) => node.props.className === 'ab-card-subject')))
console.log('work:', JSON.stringify(titles(moved.tree, 'work')), '| done:', JSON.stringify(titles(moved.tree, 'done')))
if (titles(moved.tree, 'work').length !== 2) throw new Error('the two running agents are not in work')
if (titles(moved.tree, 'done').length !== 1) throw new Error('the idle agent\'s completed task is not in Done')
if (titles(moved.tree, 'review').length !== 0) throw new Error('nothing belongs in review here')
console.log('STRESS OK')
