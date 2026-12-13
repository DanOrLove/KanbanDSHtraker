const userMessage = (text) => ({ type: 'event', event: { type: 'user/message', data: { content: [{ type: 'text', text }] } } })

// One completed task plus two task-less agents: a live card must follow each
// conversation without touching a Session history.
const liveList = {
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
          tasks: [{
            id: 'task-1', revision: 3, subject: 'Дизайн лендинга кофейни', description: '',
            status: 'completed', blockedBy: [], writeScopes: [], ownerId: 'child-1',
            ownerName: 'фрик дизайнер', ready: true, writeScopeWarnings: [],
          }],
        },
        subagentCatalog: [
          { id: 'child-1', createdAt: 1, mode: 'continuable', label: 'design', name: 'фрик дизайнер' },
          { id: 'child-2', createdAt: 2, mode: 'continuable', label: 'review', name: 'фрик проверяющий' },
          { id: 'child-3', createdAt: 3, mode: 'continuable', label: 'build', name: 'фрик программист' },
        ],
      },
    },
    'child-1': { state: 'ready', values: { subagentCatalog: [], title: 'Дизайн лендинга «Тёплый пар»' } },
    'child-2': { state: 'ready', values: { subagentCatalog: [], title: 'Проверка макета' } },
    'child-3': { state: 'ready', values: { subagentCatalog: [], title: 'Вёрстка макета' } },
  },
}
const liveStatuses = new Map([
  ['root-1', { running: false, pendingInteraction: undefined, completionUnread: false }],
  ['child-1', { running: true, pendingInteraction: undefined, completionUnread: false }],
  ['child-2', { running: true, pendingInteraction: { key: 'q', kind: 'question', sessionId: 'child-2', callId: 'c-1', questions: [{ id: 'q1', question: 'Какой шрифт?' }], answer: async () => {} }, completionUnread: false }],
  ['child-3', { running: true, pendingInteraction: undefined, completionUnread: false }],
])
conversationBindings.set('child-1', {
  eventSource: { getSnapshot: () => ({ entries: [userMessage('Перепроверь макет и поправь отступы'), userMessage('Ещё раз проверь hero')] }) },
})

hookCursor = 0
hookState = []
props.useSessions = (selector) => selector(liveList)
props.useSessionStatus = (selector) => selector(liveStatuses)
let tree = render(Body(props))
flushEffects()
const rerender = () => { hookCursor = 0; tree = render(Body(props)); flushEffects() }
const column = (id) => find(tree, (node) => node.props['data-column'] === id)[0]
const cards = (id) => find(column(id), (node) => node.props.className === 'ab-card')
const titleOf = (card) => text(find(card, (node) => node.props.className === 'ab-card-subject'))
const byTitle = (id, title) => cards(id).find((card) => titleOf(card) === title)

// Running agent: its completed task shows in work, titled by the conversation.
const design = byTitle('work', 'Дизайн лендинга «Тёплый пар»')
if (design === undefined) throw new Error('the live card did not take the conversation title: ' + JSON.stringify(cards('work').map(titleOf)))
if (!text(design).includes('Ещё раз проверь hero')) throw new Error('the newest user message is not the brief: ' + text(design))
if (!text(design).includes('card.taskNote')) throw new Error('the task the card belongs to is not named')
if (byTitle('done', 'Дизайн лендинга кофейни') !== undefined) throw new Error('the live card stayed in Done')

// Task-less agents appear while they work, in the column their activity implies.
if (byTitle('work', 'Вёрстка макета') === undefined) throw new Error('a task-less running agent has no card')
const review = byTitle('decision', 'Проверка макета')
if (review === undefined) throw new Error('a waiting agent is not in the waiting column: ' + JSON.stringify(cards('decision').map(titleOf)))
if (find(review, (node) => node.props.className === 'ab-card-brief').length !== 0) throw new Error('a card without a loaded conversation shows a brief')

// Idle again: the card returns to its own stage and its own text.
liveStatuses.set('child-1', { running: false, pendingInteraction: undefined, completionUnread: false })
liveStatuses.set('child-2', { running: false, pendingInteraction: undefined, completionUnread: false })
liveStatuses.set('child-3', { running: false, pendingInteraction: undefined, completionUnread: false })
rerender()
if (byTitle('done', 'Дизайн лендинга кофейни') === undefined) throw new Error('an idle agent does not return its task to Done')
if (cards('work').length !== 0) throw new Error('idle agents keep live cards: ' + JSON.stringify(cards('work').map(titleOf)))
if (cards('decision').length !== 0) throw new Error('an idle agent stays in the waiting column')
console.log('live work:', JSON.stringify(cards('done').map(titleOf)))
console.log('LIVE OK')
