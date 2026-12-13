hookCursor = 0
hookState = []
const tree = render(Body(props))
flushEffects()

console.log('rostral:', text(find(tree, (node) => node.props.className === 'ab-agents')))
const columns = find(tree, (node) => node.props['data-column'] !== undefined)
for (const column of columns) {
  const cards = find(column, (node) => node.props.className === 'ab-card')
  console.log(
    column.props['data-column'],
    '| accent', column.props.style['--ab-accent'],
    '|', cards.map((card) => {
      const subject = text(find(card, (node) => node.props.className === 'ab-card-subject'))
      const active = card.props['data-active'] === 'true'
      return subject + (active ? ' [border ' + card.props.style['--ab-agent'] + ']' : '')
    }).join(' ; '),
  )
}

// Checks
const byCol = Object.fromEntries(columns.map((column) => [column.props['data-column'], find(column, (node) => node.props.className === 'ab-card')]))
const subjects = (column) => byCol[column].map((card) => text(find(card, (node) => node.props.className === 'ab-card-subject')))
const expect = (label, actual, wanted) => {
  const ok = JSON.stringify(actual) === JSON.stringify(wanted)
  console.log((ok ? 'ok   ' : 'FAIL ') + label + ': ' + JSON.stringify(actual))
  if (!ok) throw new Error(label + ' expected ' + JSON.stringify(wanted))
}
expect('queue', subjects('queue'), ['Inspect the diff', 'Wire the release job'])
expect('work', subjects('work'), ['Rewrite the parser'])
expect('review', subjects('review'), ['Audit the tests'])
expect('done', subjects('done'), ['Bootstrap the workspace'])
expect('decision', subjects('decision'), ['Pick the migration plan'])
const workCard = byCol.work[0]
expect('active border colour', workCard.props.style['--ab-agent'], '#EF4444')
expect('review card not active', byCol.review[0].props['data-active'] === true, false)
// The meta block keeps the agent line and the activity word as separate lines.
const workMeta = find(byCol.work[0], (node) => node.props.className === 'ab-card-meta')[0]
const metaChildren = workMeta.children.map((child) => child.props.className)
console.log('meta lines:', JSON.stringify(metaChildren))
if (metaChildren[0] !== 'ab-card-agent' || metaChildren[1] !== 'ab-card-activity') {
  throw new Error('agent name and activity must be sibling lines: ' + JSON.stringify(metaChildren))
}
expect('blocked badge on task-6', text(find(byCol.queue[1], (node) => node.props.className === 'ab-card-blocked')), 'task.blocked')
console.log('SMOKE BENCH OK')
