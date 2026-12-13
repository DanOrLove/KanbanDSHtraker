// Compose every suite from the shared harness and the scenario files.
const fs = require('node:fs')
const path = require('node:path')

const harness = fs.readFileSync(path.resolve(__dirname, 'harness.part.cjs'), 'utf8')
for (const name of fs.readdirSync(path.resolve(__dirname, 'steps')).sort()) {
  if (!name.endsWith('.steps.cjs') || name === 'bench.steps.cjs') continue
  const body = fs.readFileSync(path.resolve(__dirname, 'steps', name), 'utf8')
  fs.writeFileSync(path.resolve(__dirname, name.replace('.steps.cjs', '.test.cjs')), harness + body)
}

// The base suite keeps its own scenario file.
const bench = fs.readFileSync(path.resolve(__dirname, 'steps', 'bench.steps.cjs'), 'utf8')
fs.writeFileSync(path.resolve(__dirname, 'bench.test.cjs'), harness + bench)
console.log('suites built')
