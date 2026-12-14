// Deploys the backend to Vercel: builds, copies the settings from backend/.env to the project, deploys.
// Before the first run: `npx vercel login`, and TURSO_URL + TURSO_TOKEN in backend/.env.
// Values go to the CLI over stdin and are never printed.
import 'dotenv/config'
import { spawnSync } from 'node:child_process'

const vercel = (args, input) => {
  const r = spawnSync(`npx vercel ${args}`, { shell: true, input, stdio: [input == null ? 'inherit' : 'pipe', 'inherit', 'inherit'] })
  if (r.status !== 0) throw new Error(`vercel ${args.split(' ')[0]} failed`)
}
const e = process.env
const settings = {
  FANTAIL_DB: e.TURSO_URL,
  FANTAIL_DB_TOKEN: e.TURSO_TOKEN,
  COINGECKO_PLAN: e.COINGECKO_PLAN,
  COINGECKO_API_KEY: e.COINGECKO_API_KEY,
  FANTAIL_AUTHORITY_SECRET: e.FANTAIL_AUTHORITY_SECRET,
  FANTAIL_PROGRAM_ID: e.FANTAIL_PROGRAM_ID,
  SOLANA_RPC_URL: e.SOLANA_RPC_URL,
  SIWS_DOMAIN: e.SIWS_DOMAIN,
}
for (const k of ['FANTAIL_DB', 'FANTAIL_DB_TOKEN', 'COINGECKO_API_KEY', 'FANTAIL_AUTHORITY_SECRET']) if (!settings[k]) throw new Error(`${k} is empty: check backend/.env`)

vercel('link --yes --project fantail-api')
for (const [k, v] of Object.entries(settings)) if (v) vercel(`env add ${k} production --force`, v)
await import('./build.mjs')
vercel('deploy --prebuilt --prod --yes')
