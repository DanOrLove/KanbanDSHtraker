hookCursor = 0
hookState = []
let tree = render(Body(props))
flushEffects()
const rerender = () => { hookCursor = 0; tree = render(Body(props)); flushEffects() }
const chipFor = (name) => find(tree, (node) => node.props.className === 'ab-chip').find((chip) => text(chip).includes(name))

// A single click edits, the second click of a double click does not toggle, and
// the double click opens that agent's conversation.
const first = chipFor('checker')
if (first === undefined) throw new Error('chip missing')
first.props.onClick({ detail: 1, currentTarget: { focus() {} } })
rerender()
if (find(tree, (node) => node.props.className === 'ab-editor').length !== 1) throw new Error('a single click must open the editor')
chipFor('checker').props.onClick({ detail: 2, currentTarget: { focus() {} } })
rerender()
const chip = chipFor('checker')
if (typeof chip.props.onDoubleClick !== 'function') throw new Error('double click handler missing')
chip.props.onDoubleClick({ preventDefault() {} })
rerender()
if (JSON.stringify(opened) !== JSON.stringify(['child-2'])) throw new Error('opened: ' + JSON.stringify(opened))
if (find(tree, (node) => node.props.className === 'ab-editor').length !== 0) throw new Error('the editor did not close')
if (!String(chip.props.title).includes('agent.openHint')) throw new Error('the chip does not advertise the double click')
console.log('dblclick opened:', JSON.stringify(opened))
console.log('DBLCLICK OK')
