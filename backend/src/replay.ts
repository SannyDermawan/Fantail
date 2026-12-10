// Replay: one real past week, scored hour by hour with the same engine as live leagues.
// Draft data is limited to what was known at lock time. Liquidity and holder history are not available from
// the API, so replay cards show 24h volume before lock instead of liquidity, and replay rugs use the price
// trigger only (6h average at or below 10% of the lock price). See docs/RULES.md.

import { budgetFor, credits, HOUR, scoreToken, windowPrice, type Candle } from './scoring.js'
import { botSquad, BOTS } from './bots.js'

export interface ReplayToken {
  address: string
  symbol: string
  name: string
  image: string
  pool: string
  lockPrice: number
  change7d: number | null // before lock
  volume24h: number // USD, 24h before lock
  marketCap: number // circulating supply x lock price
  cost: number
}

export interface Replay {
  week: { lockTs: number; endTs: number; label: string }
  category: string
  budget: number
  tokens: ReplayToken[]
  hours: number[] // hour timestamps, lock+1h .. end
  scores: Record<string, number[]> // token -> score per hour (same index as hours)
  rugAt: Record<string, number | null> // token -> first rugged hour index
  bots: { name: string; tokens: string[]; captain: string }[]
  candles: Record<string, Candle[]> // raw data, so scores can be re-derived and audited
  builtAt: number
}

export interface RawToken {
  address: string
  symbol: string
  name: string
  image: string
  pool: string
  supply: number // circulating supply (current; supply rarely changes for these tokens)
  candles: Candle[]
}

export const REPLAY_RULES = { minVolume24h: 50_000, minHistoryHours: 72, maxTokens: 36 }

export function buildReplay(raw: RawToken[], lockTs: number, endTs: number, category: string, label: string): Replay {
  const eligible: ReplayToken[] = []
  for (const r of raw) {
    const before = r.candles.filter((c) => c[0] < lockTs)
    if (!before.length || lockTs - before[0][0] < REPLAY_RULES.minHistoryHours * HOUR) continue
    const vol = before.filter((c) => c[0] >= lockTs - 24 * HOUR).reduce((s, c) => s + c[5], 0)
    if (vol < REPLAY_RULES.minVolume24h) continue
    const lockPrice = windowPrice(r.candles, lockTs)
    const weekAgo = windowPrice(r.candles, lockTs - 7 * 24 * HOUR)
    if (!lockPrice) continue
    eligible.push({
      address: r.address,
      symbol: r.symbol,
      name: r.name,
      image: r.image,
      pool: r.pool,
      lockPrice,
      change7d: weekAgo ? Math.round((10000 * (lockPrice - weekAgo)) / weekAgo) / 100 : null,
      volume24h: Math.round(vol),
      marketCap: r.supply * lockPrice,
      cost: 0,
    })
  }
  eligible.sort((a, b) => b.marketCap - a.marketCap)
  const tokens = eligible.slice(0, REPLAY_RULES.maxTokens)
  const cost = credits(tokens.map((t) => ({ address: t.address, marketCap: t.marketCap })))
  for (const t of tokens) t.cost = cost[t.address]
  const budget = budgetFor(cost)

  const hours: number[] = []
  for (let h = lockTs + HOUR; h <= endTs; h += HOUR) hours.push(h)
  const scores: Record<string, number[]> = {}
  const rugAt: Record<string, number | null> = {}
  const candles: Record<string, Candle[]> = {}
  for (const t of tokens) {
    const c = raw.find((r) => r.address === t.address)!.candles.filter((x) => x[0] >= lockTs - 8 * 24 * HOUR && x[0] < endTs)
    candles[t.address] = c
    let rugged = false
    rugAt[t.address] = null
    scores[t.address] = hours.map((h, i) => {
      const p = windowPrice(c, h) ?? t.lockPrice
      const r = scoreToken(t.address, t.lockPrice, p, { lockLiquidity: 0, liquidity: null }, rugged)
      if (r.rugged && !rugged) rugAt[t.address] = i
      rugged = r.rugged
      return Math.round(r.score * 100) / 100
    })
  }
  const botPool = tokens.map((t) => ({ address: t.address, symbol: t.symbol, cost: t.cost, change7d: t.change7d, liquidity: t.volume24h, holderGrowth: null }))
  const bots = BOTS.map((b) => ({ name: b.name, ...botSquad(botPool, b.kind, budget) }))
  return { week: { lockTs, endTs, label }, category, budget, tokens, hours, scores, rugAt, bots, candles, builtAt: Date.now() }
}
