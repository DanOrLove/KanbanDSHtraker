const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
const question = {
  key: 'question:child-3:call-9',
  kind: 'question',
  sessionId: 'child-3',
  callId: 'call-9',
  questions: [
    { id: 'q1', question: 'Какой размер стакана?', options: [{ label: 'Большой' }, { label: 'Малый' }] },
    { id: 'q2', question: 'Добавить сироп?', options: [{ label: 'Да' }, { label: 'Нет' }], multiSelect: true },
  ],
  answer: async (batch) => { answered.push(batch) },
}
const answered = []

async function main() {
  const statusesQ = new Map(statuses)
  statusesQ.set('child-3', { running: true, pendingInteraction: question, completionUnread: false })
  props.useSessionStatus = (selector) => selector(statusesQ)

  hookCursor = 0
  hookState = []
  let tree = render(Body(props)); flushEffects()
  const rerender = () => { hookCursor = 0; tree = render(Body(props)); flushEffects() }

  const buttons = (label) => find(tree, (node) => node.props.className === 'ab-button' && node.props.children === label)
  const cardBySubject = (title) => find(tree, (node) => node.props.className === 'ab-card')
    .find((card) => text(find(card, (node) => node.props.className === 'ab-card-subject')) === title)

  const cardTitles = (columnId) => find(tree, (node) => node.props['data-column'] === columnId)
    .flatMap((column) => find(column, (node) => node.props.className === 'ab-card-subject'))
    .map((node) => text(node))

  // Stop the agent working on task-2: the card moves to the cancelled column.
  const stop = buttons('card.stop')
  if (stop.length === 0) throw new Error('no stop button on a running card')
  stop[0].props.onClick()
  await tick()
  rerender()
  if (JSON.stringify(interrupted) !== JSON.stringify(['child-1'])) throw new Error('interrupt calls: ' + JSON.stringify(interrupted))
  if (!cardTitles('cancelled').includes('Rewrite the parser')) throw new Error('task not parked: ' + JSON.stringify(cardTitles('cancelled')))
  if (cardTitles('work').includes('Rewrite the parser')) throw new Error('parked task stayed in work')
  const stored = JSON.parse(storage.get('dsh.agent-board.v1'))
  if (stored.cancelled['root-1:task-2'] === undefined) throw new Error('cancellation not stored: ' + JSON.stringify(stored.cancelled))
  if (stored.cancelled['root-1:task-2'].from !== 'work') throw new Error('wrong origin stage: ' + JSON.stringify(stored.cancelled))
  const cancelledCard = find(tree, (node) => node.props['data-column'] === 'cancelled')[0]
  if (!text(cancelledCard).includes('card.cancelledFrom')) throw new Error('card does not say where it came from')

  // Restore: back to its stage and the agent is told again.
  const restore = buttons('card.restore')
  if (restore.length === 0) throw new Error('no restore button on a cancelled card')
  restore[0].props.onClick()
  await tick()
  rerender()
  if (!cardTitles('work').includes('Rewrite the parser')) throw new Error('task did not return to work')
  if (cardTitles('cancelled').includes('Rewrite the parser')) throw new Error('task stayed cancelled')
  if (prompted.length !== 1) throw new Error('prompt calls: ' + JSON.stringify(prompted))
  if (prompted[0].childSessionId !== 'child-1') throw new Error('prompt went to ' + prompted[0].childSessionId)
  if (prompted[0].delivery !== 'steer') throw new Error('running agent should be steered: ' + prompted[0].delivery)
  if (prompted[0].content[0].type !== 'text') throw new Error('prompt content is not text')
  const afterRestore = JSON.parse(storage.get('dsh.agent-board.v1')).cancelled['root-1:task-2']
  if (afterRestore === undefined || afterRestore.restored !== true) throw new Error('restore pin missing: ' + JSON.stringify(afterRestore))
  if (afterRestore.from !== 'work') throw new Error('restore pin lost the stage: ' + JSON.stringify(afterRestore))

  // Park the same task again, then let the agent go idle before restoring it:
  // the message must be queued, and no Stop is offered for an idle owner.
  const parked = cardBySubject('Rewrite the parser')
  const parkButton = find(parked, (node) => node.props.className === 'ab-button' && node.props.children === 'card.stop')
  if (parkButton.length !== 1) throw new Error('no stop button on the reloaded work card')
  parkButton[0].props.onClick()
  await tick()
  rerender()
  if (!cardTitles('cancelled').includes('Rewrite the parser')) throw new Error('second park failed')

  const idle = new Map(statusesQ)
  idle.set('child-1', { running: false, pendingInteraction: undefined, completionUnread: false })
  props.useSessionStatus = (selector) => selector(idle)
  rerender()
  const idleCard = cardBySubject('Rewrite the parser')
  if (find(idleCard, (node) => node.props.children === 'card.stop').length !== 0) throw new Error('idle card must not offer Stop')
  const restoreIdle = find(idleCard, (node) => node.props.children === 'card.restore')
  if (restoreIdle.length !== 1) throw new Error('cancelled card lost its restore button')
  restoreIdle[0].props.onClick()
  await tick()
  rerender()
  if (prompted.length !== 2) throw new Error('second prompt missing: ' + JSON.stringify(prompted))
  if (prompted[1].delivery !== 'queue') throw new Error('idle agent should be queued: ' + prompted[1].delivery)

  // Answering the question the agent waits on.
  const decision = find(tree, (node) => node.props['data-column'] === 'decision')
  if (decision.length !== 1) throw new Error('decision column missing')
  const options = find(decision[0], (node) => node.props.className === 'ab-option')
  if (options.length !== 4) throw new Error('question options not rendered: ' + options.length)
  options[0].props.onClick()
  options[2].props.onClick()
  rerender()
  const decisionNow = find(tree, (node) => node.props['data-column'] === 'decision')
  const send = find(decisionNow[0], (node) => node.props.className === 'ab-button' && node.props.children === 'card.sendAnswer')
  if (send.length !== 1) throw new Error('send button missing')
  if (send[0].props.disabled === true) throw new Error('send should be enabled once every question has an answer')
  send[0].props.onClick()
  await tick()
  if (answered.length !== 1) throw new Error('answer not sent')
  const batch = answered[0]
  if (JSON.stringify(batch.answers.map((item) => item.id)) !== JSON.stringify(['q1', 'q2'])) throw new Error('batch ids: ' + JSON.stringify(batch))
  if (JSON.stringify(batch.answers[0].selected) !== JSON.stringify(['Большой'])) throw new Error('q1 selection: ' + JSON.stringify(batch.answers[0]))
  if (JSON.stringify(batch.answers[1].selected) !== JSON.stringify(['Да'])) throw new Error('q2 selection: ' + JSON.stringify(batch.answers[1]))

  console.log('cancelled:', JSON.stringify(cardTitles('cancelled')))
  console.log('prompted:', JSON.stringify(prompted.map((entry) => ({ to: entry.childSessionId, delivery: entry.delivery }))))
  console.log('answer batch:', JSON.stringify(batch))
  console.log('ACTIONS OK')
}
main().catch((error) => { console.error(error); process.exit(1) })
