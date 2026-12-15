// League state: seasons, managers, divisions, squads and live scores.
// Persistence is a JSON document store (store.ts). All scoring math lives in scoring.ts.

import { randomBytes } from 'node:crypto'
import { BOTS, botSquad } from './bots.js'
import { hourlyCandles, poolsMulti } from './coingecko.js'
import type { Pool, PoolToken } from './pool.js'
import {
  DIVISION_SIZE,
  HOUR,
  movements,
  rank,
  resultsHash,
  scoreToken,
  squadHash,
  teamScore,
  validateSquad,
  windowPrice,
  type Candle,
  type Squad,
} from './scoring.js'
import { get, list, put } from './store.js'

export const TIERS = [
  { tier: 1, name: 'Premier' },
  { tier: 2, name: 'Championship' },
  { tier: 3, name: 'League One' },
]
export const BOTTOM_TIER = TIERS[TIERS.length - 1].tier

export type LeagueKind = 'divisions' | 'sponsored' | 'private'

export interface Season {
  id: string // e.g. "s1"; on-chain season_id is `chainId`
  chainId: number
  kind: LeagueKind
  name: string
  category: string
  categoryLabel: string
  lockTs: number // seconds
  endTs: number
  createdAt: number
  sgtOnly: boolean
  sponsor?: { name: string; prizeLabel: string; prizeAmount: number; prizeMint?: string; vault?: string; fundTx?: string; excluded: string[] }
  onchain?: { seasonPda?: string; createTx?: string; finalizeTx?: string; resultsHash?: string; payTx?: string; winner?: string }
  finalized?: boolean
  inviteCode?: string // private leagues
}

export interface Manager {
  id: string // wallet address, or bot id
  name: string
  isBot: boolean
  tier: number
  division: number // index within tier
  sgt: boolean
  joinedAt: number
  history: { season: string; rank: number; move: 'up' | 'down' | 'stay' }[]
}

export interface SquadEntry extends Squad {
  season: string
  manager: string
  salt: string
  hash: string // hex
  committedAt: number // seconds
  tx?: string
  confirmed: boolean
  transfersUsed: number
}

export interface TokenLive {
  address: string
  symbol: string
  lockPrice: number | null
  lockLiquidity: number | null
  price: number | null
  liquidity: number | null
  score: number
  rugged: boolean
  series: [number, number][] // [hour, score] for sparkline
}

export interface LiveScores {
  season: string
  asOf: number // the window end used (last full hour)
  updatedAt: number
  tokens: Record<string, TokenLive>
}

const now = () => Math.floor(Date.now() / 1000)

export async function getSeason(id: string) {
  return get<Season>(`season:${id}`)
}
export async function getPool(seasonId: string) {
  return get<Pool>(`pool:${seasonId}`)
}
export async function listSeasons() {
  return list<Season>('season:')
}
export async function getManager(id: string) {
  return get<Manager>(`manager:${id}`)
}
export async function listManagers() {
  return list<Manager>('manager:')
}
export async function getSquad(season: string, manager: string) {
  return get<SquadEntry>(`squad:${season}:${manager}`)
}
export async function listSquads(season: string) {
  return list<SquadEntry>(`squad:${season}:`)
}
export async function getLive(season: string) {
  return get<LiveScores>(`live:${season}`)
}

export async function createSeason(s: Omit<Season, 'createdAt'>, pool: Pool) {
  const season: Season = { ...s, createdAt: now() }
  await put(`season:${season.id}`, season)
  await put(`pool:${season.id}`, pool)
  return season
}

/** A new manager starts in the bottom tier, in the first division with a free (non-bot or bot) seat. */
export async function ensureManager(id: string, name?: string): Promise<Manager> {
  const existing = await getManager(id)
  if (existing) return existing
  const humans = (await listManagers()).filter((m) => !m.isBot && m.tier === BOTTOM_TIER)
  const division = Math.floor(humans.length / DIVISION_SIZE)
  const m: Manager = {
    id,
    name: name ?? `${id.slice(0, 4)}…${id.slice(-4)}`,
    isBot: false,
    tier: BOTTOM_TIER,
    division,
    sgt: false,
    joinedAt: now(),
    history: [],
  }
  await put(`manager:${id}`, m)
  return m
}

/** Prepare a squad: validate, salt and hash. The client then signs commit_squad with this hash. */
export async function prepareSquad(seasonId: string, managerId: string, squad: Squad) {
  const season = await getSeason(seasonId)
  const pool = await getPool(seasonId)
  if (!season || !pool) throw new Error('season not found')
  if (now() >= season.lockTs) throw new Error('season is locked')
  const cost = Object.fromEntries(pool.tokens.map((t) => [t.address, t.cost]))
  const err = validateSquad(squad, cost, pool.budget)
  if (err) throw new Error(err)
  const prev = await getSquad(seasonId, managerId)
  if (prev?.confirmed) throw new Error('squad already locked on-chain')
  const salt = randomBytes(16).toString('hex')
  const hash = squadHash(seasonId, managerId, squad, salt).toString('hex')
  const entry: SquadEntry = {
    ...squad,
    season: seasonId,
    manager: managerId,
    salt,
    hash,
    committedAt: now(),
    confirmed: false,
    transfersUsed: 0,
  }
  await put(`squad:${seasonId}:${managerId}`, entry)
  return entry
}

export async function confirmSquad(seasonId: string, managerId: string, tx: string, committedAt?: number) {
  const entry = await getSquad(seasonId, managerId)
  if (!entry) throw new Error('no prepared squad')
  entry.tx = tx
  entry.confirmed = true
  if (committedAt) entry.committedAt = committedAt
  await put(`squad:${seasonId}:${managerId}`, entry)
  return entry
}

/** Fill each division of a divisions season with labelled BOT managers up to 20 seats. */
export async function seedBots(seasonId: string) {
  const season = await getSeason(seasonId)
  const pool = await getPool(seasonId)
  if (!season || !pool) throw new Error('season not found')
  const managers = await listManagers()
  const tierDivs = new Map<string, Manager[]>()
  for (const t of TIERS) tierDivs.set(`${t.tier}:0`, [])
  for (const m of managers) {
    const k = `${m.tier}:${m.division}`
    tierDivs.set(k, [...(tierDivs.get(k) ?? []), m])
  }
  const poolTokens = pool.tokens.map((t: PoolToken) => ({
    address: t.address,
    symbol: t.symbol,
    cost: t.cost,
    change7d: t.change7d,
    liquidity: t.pool.liquidityUsd,
    holderGrowth: t.holderGrowth,
  }))
  for (const [k, members] of tierDivs) {
    const [tier, division] = k.split(':').map(Number)
    let n = members.length
    let i = 0
    while (n < DIVISION_SIZE) {
      const bot = BOTS[i % BOTS.length]
      const id = `bot-${tier}-${division}-${i}`
      const exists = members.some((m) => m.id === id)
      i++
      if (exists) continue
      const m: Manager = {
        id,
        name: `${bot.name} ${Math.ceil(i / BOTS.length)}`,
        isBot: true,
        tier,
        division,
        sgt: false,
        joinedAt: now(),
        history: [],
      }
      await put(`manager:${id}`, m)
      n++
    }
    for (const m of (await listManagers()).filter((x) => x.isBot && x.tier === tier && x.division === division)) {
      if (await getSquad(seasonId, m.id)) continue
      const kind = BOTS.find((b) => m.name.startsWith(b.name))!.kind
      const variant = Math.max(0, Number(/(\d+)$/.exec(m.name)?.[1] ?? 1) - 1)
      const sq = botSquad(poolTokens, kind, pool.budget, variant)
      const salt = 'bot'
      await put(`squad:${seasonId}:${m.id}`, {
        ...sq,
        season: seasonId,
        manager: m.id,
        salt,
        hash: squadHash(seasonId, m.id, sq, salt).toString('hex'),
        committedAt: season.createdAt,
        confirmed: true,
        transfersUsed: 0,
      } satisfies SquadEntry)
    }
  }
}

/**
 * Hourly tick for one season: one OHLCV call and one liquidity lookup per pool in the league, never per player.
 * Scores use the 6h window that ends at the last full hour.
 */
export async function tickSeason(seasonId: string, at = now()): Promise<LiveScores | null> {
  const season = await getSeason(seasonId)
  const pool = await getPool(seasonId)
  if (!season || !pool) return null
  if (at < season.lockTs) return null
  const asOf = Math.min(Math.floor(at / HOUR) * HOUR, season.endTs)
  const squads = await listSquads(seasonId)
  const used = new Set(squads.flatMap((s) => s.tokens))
  const tokens = pool.tokens.filter((t) => used.has(t.address))
  const prev = (await getLive(seasonId)) ?? { season: seasonId, asOf: 0, updatedAt: 0, tokens: {} as Record<string, TokenLive> }
  const liq = await poolsMulti(tokens.map((t) => t.pool.address)).catch(() => new Map())
  // Rounded up to 100, so seasons that overlap ask for the same candles and share the cache.
  const limit = Math.min(1000, Math.ceil((Math.ceil((asOf - season.lockTs) / HOUR) + 8) / 100) * 100)
  const candlesOf = new Map<string, Candle[]>()
  for (let i = 0; i < tokens.length; i += 8) {
    await Promise.all(
      tokens.slice(i, i + 8).map(async (t) => candlesOf.set(t.address, await hourlyCandles(t.pool.address, t.address, { limit, ttl: 1800 }).catch(() => []))),
    )
  }
  for (const t of tokens) {
    const candles = candlesOf.get(t.address) ?? []
    const p = prev.tokens[t.address]
    const lockPrice = p?.lockPrice ?? windowPrice(candles, season.lockTs)
    const lockLiquidity = p?.lockLiquidity ?? t.pool.liquidityUsd
    const price = windowPrice(candles, asOf)
    const liquidity = liq.get(t.pool.address) ? Number(liq.get(t.pool.address)!.reserve_in_usd) : (p?.liquidity ?? null)
    if (lockPrice == null || price == null) {
      prev.tokens[t.address] = { address: t.address, symbol: t.symbol, lockPrice, lockLiquidity, price, liquidity, score: 0, rugged: false, series: p?.series ?? [] }
      continue
    }
    const r = scoreToken(t.address, lockPrice, price, { lockLiquidity, liquidity }, p?.rugged ?? false)
    const series = scoreHistory(candles, lockPrice, season.lockTs, asOf, p?.series ?? [])
    series.push([asOf, Math.round(r.score * 100) / 100])
    prev.tokens[t.address] = { address: t.address, symbol: t.symbol, lockPrice, lockLiquidity, price, liquidity, score: r.score, rugged: r.rugged, series }
  }
  const live: LiveScores = { season: seasonId, asOf, updatedAt: now(), tokens: prev.tokens }
  await put(`live:${seasonId}`, live)
  return live
}

/**
 * Hourly score points from lock to asOf (exclusive), rebuilt from the candles already fetched,
 * so a sparkline has a full history even if the server missed ticks. Historical points use the
 * price rule for rugs only (past liquidity is not known); a rug stays sticky from that hour on.
 * Hours with no candle data keep any point stored earlier.
 */
export function scoreHistory(candles: Candle[], lockPrice: number, lockTs: number, asOf: number, stored: [number, number][]): [number, number][] {
  const known = new Map(stored)
  const out: [number, number][] = []
  let rugged = false
  for (let h = lockTs + HOUR; h < asOf; h += HOUR) {
    const price = windowPrice(candles, h)
    if (price == null) {
      const old = known.get(h)
      if (old != null) out.push([h, old])
      continue
    }
    const r = scoreToken('', lockPrice, price, { lockLiquidity: 0, liquidity: null }, rugged)
    rugged = r.rugged
    out.push([h, Math.round(r.score * 100) / 100])
  }
  return out.slice(-199)
}

export interface StandingRow {
  manager: string
  name: string
  isBot: boolean
  score: number
  rank: number
  zone: 'promotion' | 'relegation' | 'safe'
  committedAt: number
  captain: string
}

export function scoreSquad(entry: SquadEntry, live: LiveScores | null): number {
  const scores = Object.fromEntries(entry.tokens.map((t) => [t, live?.tokens[t]?.score ?? 0]))
  return teamScore(scores, entry.tokens, entry.captain)
}

/** A division has 20 seats: people always sit, BOT managers only fill what is left. */
export function seat<T extends { id: string; m: { isBot: boolean } }>(rows: T[]): T[] {
  const people = rows.filter((r) => !r.m.isBot)
  const bots = rows.filter((r) => r.m.isBot).sort((a, b) => (a.id < b.id ? -1 : 1))
  return [...people, ...bots.slice(0, Math.max(0, DIVISION_SIZE - people.length))]
}

export async function standings(seasonId: string, tier?: number, division = 0): Promise<StandingRow[]> {
  const season = await getSeason(seasonId)
  if (!season) return []
  const live = await getLive(seasonId)
  const squads = (await listSquads(seasonId)).filter((s) => s.confirmed)
  const managers = new Map((await listManagers()).map((m) => [m.id, m]))
  const rows = squads
    .map((s) => ({ s, m: managers.get(s.manager) }))
    .filter(({ m }) => m && (season.kind !== 'divisions' || tier == null || (m.tier === tier && m.division === division)))
    .map(({ s, m }) => ({ id: s.manager, score: scoreSquad(s, live), committedAt: s.committedAt, m: m!, s }))
  const ranked = rank(season.kind === 'divisions' && tier != null ? seat(rows) : rows)
  const moves = season.kind === 'divisions' && tier != null ? movements(ranked.map((r) => r.id), tier, 1, BOTTOM_TIER) : {}
  return ranked.map((r, i) => ({
    manager: r.id,
    name: r.m.name,
    isBot: r.m.isBot,
    score: r.score,
    rank: i + 1,
    zone: moves[r.id] === 'up' ? 'promotion' : moves[r.id] === 'down' ? 'relegation' : 'safe',
    committedAt: r.committedAt,
    // Picks stay private until lock so rivals can't copy them.
    captain: Math.floor(Date.now() / 1000) >= season.lockTs ? r.s.captain : '',
  }))
}

/** End of a divisions season: apply promotion and relegation, record history, return the results hash. */
export async function closeDivisions(seasonId: string) {
  const all: { id: string; score: number }[] = []
  for (const t of TIERS) {
    const rows = await standings(seasonId, t.tier, 0)
    all.push(...rows.map((r) => ({ id: r.manager, score: r.score })))
    for (const r of rows) {
      const m = await getManager(r.manager)
      if (!m) continue
      const move = r.zone === 'promotion' ? 'up' : r.zone === 'relegation' ? 'down' : 'stay'
      m.history.push({ season: seasonId, rank: r.rank, move })
      if (move === 'up') m.tier -= 1
      if (move === 'down') m.tier += 1
      await put(`manager:${m.id}`, m)
    }
  }
  return resultsHash(all).toString('hex')
}
