hookCursor = 0
hookState = []
let tree = render(Body(props))
flushEffects()
const rerender = () => { hookCursor = 0; tree = render(Body(props)); flushEffects() }
const titles = (tree, id) => find(find(tree, (node) => node.props['data-column'] === id)[0], (node) => node.props.className === 'ab-card-subject')
  .map((node) => text(node))

// An owner the client never reported keeps its task out of Review.
props.useSessionStatus = (selector) => selector(new Map([['child-1', {}]]))
props.useSessions = (selector) => selector({ ...list, byId: { 'root-1': {} } })
rerender()
console.log('unknown-owner work:', JSON.stringify(titles(tree, 'work')), 'review:', JSON.stringify(titles(tree, 'review')))
if (!titles(tree, 'work').includes('Rewrite the parser')) throw new Error('an unreported owner should stay in work')
if (titles(tree, 'review').includes('Rewrite the parser')) throw new Error('an unreported owner must not be called in review')
console.log('UNKNOWN OK')
