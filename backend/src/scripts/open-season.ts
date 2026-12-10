// Opens a league season: freezes the token pool, creates the Season account on devnet, seeds BOT managers.
// Usage: npm run open-season -- --kind divisions --category solana-meme-coins --lock-hours 24 --days 7
//        npm run open-season -- --kind sponsored --category artificial-intelligence --name "AI Cup" --sponsor "..." --sgt
import 'dotenv/config'
import { existsSync, readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { createSeasonOnChain, explorer } from '../chain.js'
import { createSeason, listSeasons, seedBots, type LeagueKind } from '../league.js'
import { buildPool, type Pool } from '../pool.js'

const { values: a } = parseArgs({
  options: {
    kind: { type: 'string', default: 'divisions' },
    category: { type: 'string', default: 'solana-meme-coins' },
    label: { type: 'string' },
    name: { type: 'string' },
    'lock-hours': { type: 'string', default: '24' },
    days: { type: 'string', default: '7' },
    sponsor: { type: 'string' },
    prize: { type: 'string' },
    exclude: { type: 'string' },
    sgt: { type: 'boolean', default: false },
    'from-file': { type: 'boolean', default: false },
    'no-chain': { type: 'boolean', default: false },
  },
})

const kind = a.kind as LeagueKind
const exclude = a.exclude ? a.exclude.split(',') : []
const file = `data/pools/${a.category}.json`
const pool: Pool = a['from-file'] && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : await buildPool(a.category!, { exclude, log: console.log })
pool.tokens = pool.tokens.filter((t) => !exclude.includes(t.address))
const seasons = await listSeasons()
const n = seasons.length + 1
const now = Math.floor(Date.now() / 1000)
const lockTs = Math.ceil((now + Number(a['lock-hours']) * 3600) / 3600) * 3600
const endTs = lockTs + Math.round(Number(a.days) * 86400)
const chainId = Number(`${Math.floor(Date.now() / 1000)}`.slice(-9)) // unique u64 per season
let onchain: { seasonPda?: string; createTx?: string } = {}
if (!a['no-chain']) {
  const r = await createSeasonOnChain(chainId, lockTs, endTs)
  onchain = { seasonPda: r.season, createTx: r.tx }
  console.log('season on devnet:', explorer('tx', r.tx))
}
const label = a.label ?? (a.category === 'solana-meme-coins' ? 'Solana Meme' : a.category === 'artificial-intelligence' ? 'AI' : a.category!)
const season = await createSeason(
  {
    id: `s${n}`,
    chainId,
    kind,
    name: a.name ?? `${label} week ${n}`,
    category: a.category!,
    categoryLabel: label,
    lockTs,
    endTs,
    sgtOnly: a.sgt!,
    sponsor: a.sponsor ? { name: a.sponsor, prizeLabel: a.prize ?? '', prizeAmount: 0, excluded: exclude } : undefined,
    onchain,
  },
  pool,
)
if (kind === 'divisions') await seedBots(season.id)
console.log(`opened ${season.id} "${season.name}" lock ${new Date(lockTs * 1000).toISOString()} end ${new Date(endTs * 1000).toISOString()}, ${pool.tokens.length} tokens, budget ${pool.budget}`)
