// Fantail scoring engine. Pure, deterministic functions only: no I/O, no clock.
// Every rule here is documented in docs/RULES.md; change both together.

import { createHash } from 'node:crypto'

export const HOUR = 3600
export const WINDOW_HOURS = 6
export const SCORE_MIN = -100
export const SCORE_MAX = 300
export const RUG_SCORE = -100
export const RUG_LIQUIDITY_DROP = 0.8 // liquidity falls by more than 80% from lock
export const RUG_LIQUIDITY_FLOOR = 10_000 // or below $10k
export const RUG_PRICE_RATIO = 0.1 // or the 6h average price falls to 10% of lock (a 90% collapse) or lower
export const SQUAD_SIZE = 5
export const CAPTAIN_WEIGHT = 2
export const CREDIT_MIN = 10
export const CREDIT_MAX = 30
export const DEFAULT_BUDGET = 100

/** One hourly candle: [startSeconds, open, high, low, close, volume] as returned by GeckoTerminal OHLCV. */
export type Candle = [number, number, number, number, number, number]

/**
 * P(t): mean of the hourly closes of the 6 candles that start in [t - 6h, t).
 * Candles with no trades are absent from the API, so the mean uses the candles present.
 * If the window is empty, fall back to the last close before t. Returns null if there is no data before t.
 * Candles at or after t are never read, so a score can never use future data.
 */
export function windowPrice(candles: Candle[], t: number, hours = WINDOW_HOURS): number | null {
  const from = t - hours * HOUR
  let sum = 0
  let n = 0
  let last: Candle | null = null
  for (const c of candles) {
    if (c[0] >= t) continue
    if (!last || c[0] > last[0]) last = c
    if (c[0] >= from) {
      sum += c[4]
      n++
    }
  }
  if (n > 0) return sum / n
  return last ? last[4] : null
}

export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
export const round2 = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100

export interface RugCheck {
  lockLiquidity: number
  liquidity: number | null // latest known liquidity of the primary pool, null if unknown (replay)
  lockPrice: number
  price: number
}

export function isRug(r: RugCheck): boolean {
  if (r.liquidity != null) {
    if (r.liquidity < RUG_LIQUIDITY_FLOOR) return true
    if (r.lockLiquidity > 0 && r.liquidity < r.lockLiquidity * (1 - RUG_LIQUIDITY_DROP)) return true
  }
  return r.lockPrice > 0 && r.price <= r.lockPrice * RUG_PRICE_RATIO
}

/** Percent change from lock to now, clamped to [-100, +300]. */
export function tokenScore(lockPrice: number, price: number): number {
  if (!(lockPrice > 0) || !Number.isFinite(price)) return 0
  return clamp((100 * (price - lockPrice)) / lockPrice, SCORE_MIN, SCORE_MAX)
}

export interface TokenResult {
  address: string
  lockPrice: number
  price: number
  rugged: boolean
  score: number
}

/** Score one token; a rug is sticky: once rugged, it stays at -100 for the season. */
export function scoreToken(
  address: string,
  lockPrice: number,
  price: number,
  check: { lockLiquidity: number; liquidity: number | null },
  alreadyRugged = false,
): TokenResult {
  const rugged = alreadyRugged || isRug({ ...check, lockPrice, price })
  return { address, lockPrice, price, rugged, score: rugged ? RUG_SCORE : tokenScore(lockPrice, price) }
}

/** team = (2 * captain + sum of the other four) / 6, rounded to 2 decimals. */
export function teamScore(tokenScores: Record<string, number>, tokens: string[], captain: string): number {
  if (tokens.length !== SQUAD_SIZE || !tokens.includes(captain)) throw new Error('invalid squad')
  let total = 0
  for (const t of tokens) total += (t === captain ? CAPTAIN_WEIGHT : 1) * (tokenScores[t] ?? 0)
  return round2(total / (SQUAD_SIZE + CAPTAIN_WEIGHT - 1))
}

export interface Ranked {
  id: string
  score: number
  committedAt: number
}

/** Highest score first; ties go to the manager who locked earlier, then by id for full determinism. */
export function rank<T extends Ranked>(rows: T[]): T[] {
  return [...rows].sort((a, b) => b.score - a.score || a.committedAt - b.committedAt || a.id.localeCompare(b.id))
}

// ---------- Credits (salary cap) ----------

export interface PricedToken {
  address: string
  marketCap: number
}

/**
 * Credit cost from relative market cap on a log scale: the largest costs 30, the smallest 10,
 * everything else linear in ln(market cap) between them, rounded to whole credits.
 */
export function credits(tokens: PricedToken[]): Record<string, number> {
  const logs = tokens.map((t) => Math.log(Math.max(t.marketCap, 1)))
  const lo = Math.min(...logs)
  const hi = Math.max(...logs)
  const out: Record<string, number> = {}
  tokens.forEach((t, i) => {
    const f = hi > lo ? (logs[i] - lo) / (hi - lo) : 0.5
    out[t.address] = Math.round(CREDIT_MIN + f * (CREDIT_MAX - CREDIT_MIN))
  })
  return out
}

/**
 * Budget is 100 credits, lowered if needed so the five dearest tokens never fit together,
 * and never below the five cheapest so a squad is always possible.
 */
export function budgetFor(cost: Record<string, number>): number {
  const sorted = Object.values(cost).sort((a, b) => a - b)
  if (sorted.length < SQUAD_SIZE) throw new Error('pool too small')
  const cheapest = sorted.slice(0, SQUAD_SIZE).reduce((a, b) => a + b, 0)
  const dearest = sorted.slice(-SQUAD_SIZE).reduce((a, b) => a + b, 0)
  return Math.max(cheapest, Math.min(DEFAULT_BUDGET, dearest - 1))
}

export interface Squad {
  tokens: string[]
  captain: string
}

export function validateSquad(squad: Squad, cost: Record<string, number>, budget: number): string | null {
  const { tokens, captain } = squad
  if (tokens.length !== SQUAD_SIZE) return `pick exactly ${SQUAD_SIZE} tokens`
  if (new Set(tokens).size !== SQUAD_SIZE) return 'tokens must be different'
  for (const t of tokens) if (cost[t] == null) return `token ${t} is not in this league`
  if (!tokens.includes(captain)) return 'captain must be one of your five'
  const spent = tokens.reduce((s, t) => s + cost[t], 0)
  if (spent > budget) return `over budget: ${spent} of ${budget} credits`
  return null
}

// ---------- Commitment hash ----------

/** sha256 over canonical JSON {season, manager, tokens (sorted), captain, salt}; keys in fixed order. */
export function squadHash(season: string, manager: string, squad: Squad, salt: string): Buffer {
  const canonical = JSON.stringify({
    season,
    manager,
    tokens: [...squad.tokens].sort(),
    captain: squad.captain,
    salt,
  })
  return createHash('sha256').update(canonical).digest()
}

/** Hash of final results, written on-chain at finalize: sha256 of canonical JSON of [id, score] in rank order. */
export function resultsHash(rows: { id: string; score: number }[]): Buffer {
  return createHash('sha256')
    .update(JSON.stringify(rows.map((r) => [r.id, r.score])))
    .digest()
}

// ---------- Divisions ----------

export const DIVISION_SIZE = 20
export const PROMOTE = 3
export const RELEGATE = 3

export type Movement = 'up' | 'down' | 'stay'

/** Top 3 go up (except from the top tier), bottom 3 go down (except from the bottom tier). */
export function movements(rankedIds: string[], tier: number, topTier: number, bottomTier: number): Record<string, Movement> {
  const out: Record<string, Movement> = {}
  rankedIds.forEach((id, i) => {
    if (i < PROMOTE && tier !== topTier) out[id] = 'up'
    else if (i >= rankedIds.length - RELEGATE && tier !== bottomTier && rankedIds.length > PROMOTE + RELEGATE) out[id] = 'down'
    else out[id] = 'stay'
  })
  return out
}
