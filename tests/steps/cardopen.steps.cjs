const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
const question = {
  key: 'question:child-3:call-9',
  kind: 'question',
  sessionId: 'child-3',
  callId: 'call-9',
  questions: [{ id: 'q1', question: 'Какой размер стакана?', options: [{ label: 'Большой' }] }],
  answer: async () => {},
}
const statusesQ = new Map(statuses)
statusesQ.set('child-3', { running: true, pendingInteraction: question, completionUnread: false })

async function main() {
  props.useSessionStatus = (selector) => selector(statusesQ)
  hookCursor = 0
  hookState = []
  let tree = render(Body(props))
  flushEffects()
  const rerender = () => { hookCursor = 0; tree = render(Body(props)); flushEffects() }
  const column = (id) => find(tree, (node) => node.props['data-column'] === id)[0]
  const cardOf = (columnId, title) => find(column(columnId), (node) => node.props.className === 'ab-card')
    .find((card) => text(find(card, (node) => node.props.className === 'ab-card-subject')) === title)
  const headOf = (card) => find(card, (node) => node.props.className === 'ab-card-head')[0]

  // A running card opens its agent's conversation; a single click still expands.
  const workHead = headOf(cardOf('work', 'Rewrite the parser'))
  if (typeof workHead.props.onDoubleClick !== 'function') throw new Error('no double click on the card')
  if (!String(workHead.props.title).includes('card.openHint')) throw new Error('the card does not advertise the double click')
  workHead.props.onClick({ detail: 1 })
  rerender()
  if (find(cardOf('work', 'Rewrite the parser'), (node) => node.props.className === 'ab-card-detail').length !== 1) {
    throw new Error('a single click must expand the details')
  }
  headOf(cardOf('work', 'Rewrite the parser')).props.onClick({ detail: 2 })
  rerender()
  if (find(cardOf('work', 'Rewrite the parser'), (node) => node.props.className === 'ab-card-detail').length !== 1) {
    throw new Error('the second click of a double click toggled the details')
  }
  headOf(cardOf('work', 'Rewrite the parser')).props.onDoubleClick({ preventDefault() {} })
  if (JSON.stringify(opened) !== JSON.stringify(['child-1'])) throw new Error('opened: ' + JSON.stringify(opened))
  if (revealed.length !== 0) throw new Error('a card without a question must not raise a question panel')

  // A waiting card lands on the question itself.
  headOf(cardOf('decision', 'Pick the migration plan')).props.onDoubleClick({ preventDefault() {} })
  if (JSON.stringify(opened) !== JSON.stringify(['child-1', 'child-3'])) throw new Error('opened: ' + JSON.stringify(opened))
  if (JSON.stringify(revealed) !== JSON.stringify([['child-3', 'call-9']])) throw new Error('question panel not raised: ' + JSON.stringify(revealed))

  // A card whose agent Session the client never loaded is not a navigation target.
  props.useSessions = (selector) => selector({ ...list, byId: { 'root-1': {} } })
  rerender()
  const stayed = headOf(cardOf('work', 'Rewrite the parser'))
  if (stayed.props.onDoubleClick !== undefined) throw new Error('an unloaded agent must not be a target')
  if (stayed.props.title !== undefined) throw new Error('no hint without a target')
  console.log('opened:', JSON.stringify(opened), '| revealed:', JSON.stringify(revealed))
  console.log('CARD OPEN OK')
}
main().catch((error) => { console.error(error); process.exit(1) })
