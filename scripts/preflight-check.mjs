import fs from 'node:fs'
import path from 'node:path'

const allowLocal = process.argv.includes('--allow-local-placeholder')
const wranglerPath = path.resolve(process.cwd(), 'wrangler.jsonc')
const raw = fs.readFileSync(wranglerPath, 'utf8')

const errors = []
if (!raw.includes('"compatibility_date"')) {
  errors.push('Missing compatibility_date in wrangler.jsonc')
}
if (raw.includes('00000000-0000-0000-0000-000000000001') && !allowLocal) {
  errors.push('SEC-03: wrangler.jsonc still contains placeholder D1 database_id 00000000-0000-0000-0000-000000000001. Override with a real production D1 database_id before deploying.')
}

if (errors.length > 0) {
  console.error('PREFLIGHT FAILED:\n' + errors.map((e) => ` - ${e}`).join('\n'))
  process.exit(1)
}
console.log('PREFLIGHT PASSED: wrangler.jsonc configuration verified.')
