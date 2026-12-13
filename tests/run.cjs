// Run every suite in a child process and report one line per suite.
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

spawnSync(process.execPath, [path.resolve(__dirname, 'build.cjs')], { stdio: 'inherit' })
const suites = fs.readdirSync(__dirname).filter((name) => name.endsWith('.test.cjs')).sort()
let failed = 0
for (const suite of suites) {
  const result = spawnSync(process.execPath, [path.resolve(__dirname, suite)], { encoding: 'utf8' })
  const ok = result.status === 0
  if (!ok) failed += 1
  console.log((ok ? 'PASS ' : 'FAIL ') + suite)
  if (!ok) console.log((result.stdout + result.stderr).trim().split('\n').slice(-4).join('\n'))
}
console.log(failed === 0 ? 'all suites passed (' + suites.length + ')' : failed + ' suite(s) failed')
process.exit(failed === 0 ? 0 : 1)
