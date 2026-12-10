// DEV ONLY. Adds a test squad for a test wallet to a season in the local dev database, skipping the on-chain lock,
// so the live screens can be checked on the emulator before the program is deployed. Refuses on any other DB.
// The squad is picked by the same rule as a bot (momentum); its score comes from real candles like everyone else's.
// Usage: FANTAIL_DB=file:data/dev.db npx tsx src/scripts/dev-squad.ts <season> <wallet>
import 'dotenv/config'
import { botSquad } from '../bots.js'
import { ensureManager, getPool, getSeason, type SquadEntry } from '../league.js'
import { squadHash } from '../scoring.js'
import { put } from '../store.js'

if (!process.env.FANTAIL_DB?.includes('dev.db')) throw new Error('dev-squad only runs against data/dev.db')
const [seasonId, wallet] = process.argv.slice(2)
const season = await getSeason(seasonId)
const pool = await getPool(seasonId)
if (!season || !pool) throw new Error('no such season')
await ensureManager(wallet, 'Tester')
const squad = botSquad(
  pool.tokens.map((t) => ({ address: t.address, symbol: t.symbol, cost: t.cost, change7d: t.change7d, liquidity: t.pool.liquidityUsd, holderGrowth: t.holderGrowth })),
  "momentum",
  pool.budget,
)
const salt = 'dev'
const entry: SquadEntry = {
  ...squad,
  season: seasonId,
  manager: wallet,
  salt,
  hash: squadHash(seasonId, wallet, squad, salt).toString('hex'),
  committedAt: season.lockTs - 3600,
  confirmed: true,
  tx: 'dev-no-chain',
  transfersUsed: 0,
}
await put(`squad:${seasonId}:${wallet}`, entry)
console.log('dev squad', squad)
