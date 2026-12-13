const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

// One agent, one completed task it owns: the card starts in Done.
const listRework = {
  byId: { 'root-1': { sessionId: 'root-1', running: true }, 'child-1': { sessionId: 'child-1', origin: 'subagent', parentSessionId: 'root-1', running: true } },
  projectionsBySession: {
    'root-1': {
      state: 'ready',
      values: {
        agentTeam: {
          enabled: true,
          tasks: [{
            id: 'task-1', revision: 3, subject: 'Bootstrap the workspace', description: '',
            status: 'completed', blockedBy: [], writeScopes: [], ownerId: 'child-1', ownerName: 'reviewer',
            ready: true, writeScopeWarnings: [],
          }],
        },
        subagentCatalog: [{ id: 'child-1', createdAt: 1, mode: 'continuable', label: 'parser work', name: 'reviewer' }],
      },
    },
    'child-1': { state: 'ready', values: { subagentCatalog: [] } },
  },
}
const statusesRework = new Map([['child-1', { running: false, pendingInteraction: undefined, completionUnread: false }]])

async function main() {
  props.useSessions = (selector) => selector(listRework)
  props.useSessionStatus = (selector) => selector(statusesRework)
  hookCursor = 0
  hookState = []
  let tree = render(Body(props)); flushEffects()
  const rerender = () => { hookCursor = 0; tree = render(Body(props)); flushEffects() }
  const column = (id) => find(tree, (node) => node.props['data-column'] === id)[0]
  const titles = (id) => find(column(id), (node) => node.props.className === 'ab-card-subject').map((node) => text(node))
  const card = (id) => find(column(id), (node) => node.props.className === 'ab-card')[0]
  const button = (label) => find(card('done'), (node) => node.props.className === 'ab-button' && node.props.children === label)

  if (!titles('done').includes('Bootstrap the workspace')) throw new Error('the completed task should start in Done: ' + JSON.stringify(titles('done')))
  const rework = button('card.rework')
  if (rework.length !== 1) throw new Error('no return-to-work button on a completed card')

  rework[0].props.onClick()
  await tick()
  rerender()

  if (JSON.stringify(interrupted) !== JSON.stringify(['child-1'])) throw new Error('the agent was not stopped: ' + JSON.stringify(interrupted))
  if (prompted.length !== 1) throw new Error('the agent was not asked to re-check')
  if (prompted[0].childSessionId !== 'child-1') throw new Error('message went to ' + prompted[0].childSessionId)
  if (prompted[0].delivery !== 'queue') throw new Error('a stopped agent must be queued: ' + prompted[0].delivery)
  if (!prompted[0].content[0].text.includes('card.reworkMessage')) throw new Error('unexpected message: ' + prompted[0].content[0].text)
  const stored = JSON.parse(storage.get('dsh.agent-board.v1'))
  const pin = stored.rework['root-1:task-1']
  if (pin === undefined) throw new Error('rework pin missing')
  if (pin.from !== 'done' || pin.revision !== 3) throw new Error('pin shape: ' + JSON.stringify(pin))

  if (!titles('work').includes('Bootstrap the workspace')) throw new Error('the task did not return to work: ' + JSON.stringify(titles('work')))
  if (titles('done').includes('Bootstrap the workspace')) throw new Error('the task stayed in Done')
  if (!text(card('work')).includes('card.reworkPending')) throw new Error('the card does not explain that it waits for the agent')

  // The agent's own next mutation retires the pin and the board follows reality.
  const bumped = JSON.parse(JSON.stringify(listRework))
  bumped.projectionsBySession['root-1'].values.agentTeam.tasks[0].revision = 4
  props.useSessions = (selector) => selector(bumped)
  rerender()
  if (!titles('done').includes('Bootstrap the workspace')) throw new Error('a touched task must follow its real stage: ' + JSON.stringify(titles('done')))
  if (titles('work').includes('Bootstrap the workspace')) throw new Error('the retired pin still holds the card in work')

  // Pins are exclusive: stopping the agent replaces the work pin with the cancelled one.
  props.useSessions = (selector) => selector(listRework)
  rerender()
  // The pin is still live for revision 3, so the card is back in work.
  if (!titles('work').includes('Bootstrap the workspace')) throw new Error('the pin did not resume: ' + JSON.stringify(titles('work')))
  // Stop is offered for a running agent, so wake it as the message would.
  props.useSessionStatus = (selector) => selector(new Map([['child-1', { running: true, pendingInteraction: undefined, completionUnread: false }]]))
  rerender()
  const stop = find(card('work'), (node) => node.props.className === 'ab-button' && node.props.children === 'card.stop')
  if (stop.length !== 1) throw new Error('no stop button after the task returned to work')
  stop[0].props.onClick()
  await tick()
  rerender()
  const afterStop = JSON.parse(storage.get('dsh.agent-board.v1'))
  if (afterStop.cancelled['root-1:task-1'] === undefined) throw new Error('cancellation not stored')
  if (afterStop.rework['root-1:task-1'] !== undefined) throw new Error('the work pin survived cancellation: ' + JSON.stringify(afterStop.rework))

  console.log('rework pin:', JSON.stringify(pin))
  console.log('prompted:', JSON.stringify(prompted.map((entry) => ({ to: entry.childSessionId, delivery: entry.delivery }))))
  console.log('REWORK OK')
}
main().catch((error) => { console.error(error); process.exit(1) })
