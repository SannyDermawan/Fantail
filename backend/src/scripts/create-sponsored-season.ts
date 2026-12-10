// Funds the prize escrow of a sponsored season on devnet with a labelled test token.
// For the demo the league authority plays the sponsor: it creates a test mint ("USDC-dev"), mints the prize to itself
// and calls fund_prize, which moves it into the season's vault PDA. No real money is involved.
// Usage: npm run create-sponsored-season -- --season s3 --amount 1000 [--decimals 6] [--label "1,000 test USDC (devnet)"]
import 'dotenv/config'
import { parseArgs } from 'node:util'
import { createTestMint, explorer, fundPrizeOnChain, getAuthority } from '../chain.js'
import { getSeason, type Season } from '../league.js'
import { put } from '../store.js'

const { values: a } = parseArgs({
  options: {
    season: { type: 'string' },
    amount: { type: 'string', default: '1000' },
    decimals: { type: 'string', default: '6' },
    label: { type: 'string' },
  },
})
const season = await getSeason(a.season ?? '')
if (!season || season.kind !== 'sponsored') throw new Error('pass --season <id> of a sponsored season')
const auth = await getAuthority()
if (!auth) throw new Error('FANTAIL_AUTHORITY_SECRET not set')
const decimals = Number(a.decimals)
const units = BigInt(a.amount!) * 10n ** BigInt(decimals)

const m = await createTestMint(auth, decimals, units)
console.log('test mint', m.mint, explorer('tx', m.tx))
const f = await fundPrizeOnChain(auth, season.chainId, m.mint, m.ata, units)
console.log('funded vault', f.vault, explorer('tx', f.tx))

const updated: Season = {
  ...season,
  sponsor: {
    ...(season.sponsor ?? { name: 'Sponsor', excluded: [], prizeLabel: '' }),
    prizeLabel: a.label ?? season.sponsor?.prizeLabel ?? `${Number(a.amount).toLocaleString('en-US')} test USDC (devnet)`,
    prizeAmount: Number(a.amount),
    prizeMint: m.mint,
    vault: f.vault,
    fundTx: f.tx,
  },
}
await put(`season:${season.id}`, updated)
console.log(`season ${season.id} prize escrow funded`)
