// Bundles the API into Vercel's Build Output format (.vercel/output): one Node function and its replay file.
import { build } from 'esbuild'
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'

const out = '.vercel/output'
const fn = `${out}/functions/index.func`
rmSync(out, { recursive: true, force: true })
mkdirSync(`${fn}/data`, { recursive: true })
await build({
  entryPoints: ['src/hosted.ts'],
  outfile: `${fn}/index.mjs`,
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  // Turso is reached over HTTP; the native SQLite binding is only for local files.
  alias: { '@libsql/client': '@libsql/client/web' },
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  logLevel: 'warning',
})
cpSync('data/replay.json', `${fn}/data/replay.json`)
// Static files: the link between this domain and the Android app, so wallets can verify Fantail, and its icon.
cpSync('hosting/static', `${out}/static`, { recursive: true })
// sin1 sits next to the Turso database in Singapore.
writeFileSync(`${fn}/.vc-config.json`, JSON.stringify({ runtime: 'nodejs22.x', handler: 'index.mjs', launcherType: 'Nodejs', shouldAddHelpers: false, maxDuration: 60, regions: ['sin1'] }))
writeFileSync(
  `${out}/config.json`,
  JSON.stringify({ version: 3, routes: [{ handle: 'filesystem' }, { src: '/.*', dest: '/index' }], crons: [{ path: '/api/health', schedule: '10 9 * * *' }] }),
)
console.log('built', out)
