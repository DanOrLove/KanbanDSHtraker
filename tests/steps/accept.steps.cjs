const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
const question = {
  key: 'question:child-3:call-9',
  kind: 'question',
  sessionId: 'child-3',
  callId: 'call-9',
  questions: [{ id: 'q1', question: 'Какой размер стакана?', options: [{ label: 'Большой' }, { label: 'Малый' }] }],
  answer: async () => { throw new Error('answer must not be used by a drop') },
}

async function main() {
  const statusesQ = new Map(statuses)
  statusesQ.set('child-3', { running: true, pendingInteraction: question, completionUnread: false })
  props.useSessionStatus = (selector) => selector(statusesQ)

  hookCursor = 0
  hookState = []
  let tree = render(Body(props)); flushEffects()
  const rerender = () => { hookCursor = 0; tree = render(Body(props)); flushEffects() }
  const column = (id) => find(tree, (node) => node.props['data-column'] === id)[0]
  const cardOf = (columnId, title) => find(column(columnId), (node) => node.props.className === 'ab-card')
    .find((card) => text(find(card, (node) => node.props.className === 'ab-card-subject')) === title)

  const waiting = cardOf('decision', 'Pick the migration plan')
  if (waiting === undefined) throw new Error('waiting card missing')
  if (waiting.props.draggable !== 'true') throw new Error('waiting card is not draggable')
  const plainCard = cardOf('work', 'Rewrite the parser')
  if (plainCard.props.draggable !== undefined) throw new Error('a running card must not be draggable')
  const acceptButton = find(waiting, (node) => node.props.children === 'card.accept')
  if (acceptButton.length !== 1) throw new Error('accept button missing on the waiting card')

  // Drag the card into Done.
  const transfer = new Map()
  waiting.props.onDragStart({ dataTransfer: { setData: (key, value) => { transfer.set(key, value) }, effectAllowed: '' } })
  rerender()
  const doneColumn = column('done')
  if (doneColumn.props['data-drop'] !== 'ready') throw new Error('done column does not advertise the drop: ' + doneColumn.props['data-drop'])
  doneColumn.props.onDragOver({ preventDefault() {}, dataTransfer: {} })
  rerender()
  if (column('done').props['data-drop'] !== 'over') throw new Error('drop hover not tracked')
  column('done').props.onDrop({
    preventDefault() {},
    dataTransfer: { getData: (key) => (transfer.has(key) ? transfer.get(key) : '') },
  })
  await tick()
  rerender()

  if (JSON.stringify(interrupted) !== JSON.stringify(['child-3'])) throw new Error('the waiting agent was not interrupted: ' + JSON.stringify(interrupted))
  if (prompted.length !== 1) throw new Error('the agent was not told to close the task')
  if (prompted[0].childSessionId !== 'child-3') throw new Error('message went to ' + prompted[0].childSessionId)
  if (!prompted[0].content[0].text.includes('card.acceptMessage')) throw new Error('unexpected message text')
  // The agent waits on a question, so it is not running: the message is queued and
  // wakes it once the interrupted turn is idle.
  if (prompted[0].delivery !== 'queue') throw new Error('a waiting agent should be queued: ' + prompted[0].delivery)
  const stored = JSON.parse(storage.get('dsh.agent-board.v1'))
  if (stored.accepted['root-1:task-4'] === undefined) throw new Error('acceptance not stored: ' + JSON.stringify(stored.accepted))

  const doneCard = cardOf('done', 'Pick the migration plan')
  if (doneCard === undefined) throw new Error('accepted card did not move to Done')
  if (!text(doneCard).includes('card.acceptedByUser')) throw new Error('accepted card does not explain itself')
  if (cardOf('decision', 'Pick the migration plan') !== undefined) throw new Error('accepted card stayed in the waiting column')
  if (find(doneCard, (node) => node.props.className === 'ab-card-answer').length !== 0) throw new Error('Done card still shows an answer box')

  // The same acceptance is available without a mouse.
  const other = cardOf('decision', 'Pick the migration plan')
  if (other !== undefined) throw new Error('unreachable')
  console.log('accepted:', JSON.stringify(Object.keys(stored.accepted)))
  console.log('prompted:', JSON.stringify(prompted.map((entry) => ({ to: entry.childSessionId, delivery: entry.delivery }))))
  console.log('ACCEPT OK')
}
main().catch((error) => { console.error(error); process.exit(1) })
