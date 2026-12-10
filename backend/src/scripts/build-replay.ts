// Fetches ~40 days of hourly candles for Solana meme tokens once, then picks the most demo-worthy past week
// (a big gainer and a rug) and writes data/replay.json. Usage: npm run build-replay -- [category] [maxCandidates]
import 'dotenv/config'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { categoryMarkets, hourlyCandles, solanaAddresses, tokenPools } from '../coingecko.js'
import { buildReplay, type RawToken } from '../replay.js'
import { HOUR } from '../scoring.js'

const [category = 'solana-meme-coins', maxArg = '220'] = process.argv.slice(2)
mkdirSync('data', { recursive: true })
const rawFile = `data/replay-raw-${category}.json`
let raw: RawToken[] = existsSync(rawFile) ? JSON.parse(readFileSync(rawFile, 'utf8')) : []
const done = new Set(raw.map((r) => r.address))

const markets = await categoryMarkets(category)
const sol = await solanaAddresses()
const cands = markets.filter((m) => sol.has(m.id) && (m.market_cap_rank == null || m.market_cap_rank > 100)).slice(0, Number(maxArg))
console.log(`${cands.length} candidates, ${done.size} already fetched`)
const now = Math.floor(Date.now() / 1000)
for (const m of cands) {
  const address = sol.get(m.id)!
  if (done.has(address)) continue
  try {
    const pools = await tokenPools(address)
    const best = pools.sort((a, b) => Number(b.attributes.reserve_in_usd) - Number(a.attributes.reserve_in_usd))[0]
    if (!best) continue
    const candles = await hourlyCandles(best.attributes.address, address, { limit: 1000, before: now, ttl: 86400 })
    raw.push({
      address,
      symbol: m.symbol.toUpperCase(),
      name: m.name,
      image: m.image,
      pool: best.attributes.address,
      supply: m.current_price > 0 ? m.market_cap / m.current_price : 0,
      candles,
    })
    if (raw.length % 10 === 0) {
      writeFileSync(rawFile, JSON.stringify(raw))
      console.log(`fetched ${raw.length}`)
    }
  } catch (e) {
    console.log(`skip ${m.symbol}: ${(e as Error).message}`)
  }
}
writeFileSync(rawFile, JSON.stringify(raw))

// Try every Monday 00:00 UTC week fully inside the data (needs 10 days of history before lock).
const monday = (t: number) => {
  const d = new Date(t * 1000)
  d.setUTCHours(0, 0, 0, 0)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return Math.floor(d.getTime() / 1000)
}
const latestEnd = monday(now)
let best: { score: number; replay: ReturnType<typeof buildReplay> } | null = null
for (let lock = latestEnd - 7 * 86400; lock >= latestEnd - 4 * 7 * 86400; lock -= 7 * 86400) {
  const end = lock + 7 * 86400
  const label = `${new Date(lock * 1000).toISOString().slice(0, 10)} to ${new Date(end * 1000).toISOString().slice(0, 10)}`
  let r
  try {
    r = buildReplay(raw, lock, end, category, label)
  } catch (e) {
    console.log(label, (e as Error).message)
    continue
  }
  const finals = r.tokens.map((t) => r.scores[t.address].at(-1)!)
  const top = Math.max(...finals)
  const rugs = Object.values(r.rugAt).filter((x) => x != null).length
  const interest = Math.min(top, 300) + (rugs > 0 ? 150 : 0) + Math.min(r.tokens.length, 30)
  console.log(`${label}: ${r.tokens.length} tokens, best ${top.toFixed(1)}%, rugs ${rugs}, interest ${interest.toFixed(0)}`)
  if (!best || interest > best.score) best = { score: interest, replay: r }
}
if (!best) throw new Error('no usable week')
writeFileSync('data/replay.json', JSON.stringify(best.replay))
// The app bundles the same file as an offline fallback.
if (existsSync('../app/assets')) writeFileSync('../app/assets/replay.json', JSON.stringify(best.replay))
console.log(`chosen week ${best.replay.week.label} (${HOUR}s steps, ${best.replay.hours.length} hours)`)
