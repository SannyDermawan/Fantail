// Runs a backend script against the hosted Turso database instead of the local file.
// Usage: npm run hosted -- src/scripts/open-season.ts --from-file --lock-hours 24
import 'dotenv/config'
import { spawnSync } from 'node:child_process'

const { TURSO_URL, TURSO_TOKEN } = process.env
if (!TURSO_URL || !TURSO_TOKEN) throw new Error('Set TURSO_URL and TURSO_TOKEN in backend/.env first')
const r = spawnSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, FANTAIL_DB: TURSO_URL, FANTAIL_DB_TOKEN: TURSO_TOKEN },
})
process.exit(r.status ?? 1)
