// CoinGecko API client: the only place that talks to CoinGecko. Runs on the backend only, so the key never
// ships in the APK. Every response is cached with a TTL, and calls are throttled per minute below the plan limit.
//
// Modes (COINGECKO_PLAN):
//   pro  -> https://pro-api.coingecko.com/api/v3 with x-cg-pro-api-key (Analyst plan for the hackathon)
//   demo -> https://api.coingecko.com/api/v3 with x-cg-demo-api-key
//   none -> keyless public endpoints (development only): api.coingecko.com for coins, api.geckoterminal.com for onchain

import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net'
import { cacheGet, cacheSet } from './store.js'

// Slow links time out on Node's default 250 ms happy-eyeballs attempt; give each address 3 s.
setDefaultAutoSelectFamilyAttemptTimeout(3000)

type Plan = 'pro' | 'demo' | 'none'
const plan = (process.env.COINGECKO_PLAN as Plan) || (process.env.COINGECKO_API_KEY ? 'pro' : 'none')
const key = process.env.COINGECKO_API_KEY ?? ''

const PER_MINUTE: Record<Plan, { coins: number; onchain: number }> = {
  pro: { coins: Number(process.env.COINGECKO_MAX_PER_MINUTE ?? 400), onchain: Number(process.env.COINGECKO_MAX_PER_MINUTE ?? 400) },
  demo: { coins: 80, onchain: 80 },
  none: { coins: 5, onchain: 25 },
}

export const coingeckoPlan = plan

class Limiter {
  private stamps: number[] = []
  constructor(private perMinute: number) {}
  async take() {
    for (;;) {
      const now = Date.now()
      this.stamps = this.stamps.filter((t) => now - t < 60_000)
      if (this.stamps.length < this.perMinute) {
        this.stamps.push(now)
        return
      }
      await new Promise((r) => setTimeout(r, 60_000 - (now - this.stamps[0]) + 50))
    }
  }
}

// In pro and demo modes both kinds share one key, so they share one limiter.
const shared = new Limiter(PER_MINUTE[plan].coins)
const limiters = plan === 'none' ? { coins: new Limiter(PER_MINUTE.none.coins), onchain: new Limiter(PER_MINUTE.none.onchain) } : { coins: shared, onchain: shared }

export let callsThisProcess = 0

function urlFor(kind: 'coins' | 'onchain', path: string): { url: string; headers: Record<string, string> } {
  const headers: Record<string, string> = { accept: 'application/json' }
  if (plan === 'pro') {
    headers['x-cg-pro-api-key'] = key
    return { url: `https://pro-api.coingecko.com/api/v3${kind === 'onchain' ? '/onchain' : ''}${path}`, headers }
  }
  if (plan === 'demo') {
    headers['x-cg-demo-api-key'] = key
    return { url: `https://api.coingecko.com/api/v3${kind === 'onchain' ? '/onchain' : ''}${path}`, headers }
  }
  if (kind === 'onchain') return { url: `https://api.geckoterminal.com/api/v2${path}`, headers }
  return { url: `https://api.coingecko.com/api/v3${path}`, headers }
}

export class CoinGeckoError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

/**
 * GET with cache. `path` excludes the /onchain prefix for onchain calls, e.g. `/networks/solana/pools/{id}`.
 * ttlSeconds 0 skips the cache. Retries 429 and 5xx with backoff.
 */
export async function cg<T = any>(kind: 'coins' | 'onchain', path: string, ttlSeconds: number): Promise<T> {
  const cacheKey = `cg:${kind}:${path}`
  if (ttlSeconds > 0) {
    const hit = await cacheGet(cacheKey)
    if (hit) return JSON.parse(hit) as T
  }
  const { url, headers } = urlFor(kind, path)
  let lastErr: unknown
  for (let attempt = 0; attempt < 4; attempt++) {
    await limiters[kind].take()
    callsThisProcess++
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) })
      if (res.status === 429 || res.status >= 500) {
        lastErr = new CoinGeckoError(res.status, `CoinGecko ${res.status} on ${path}`)
        await new Promise((r) => setTimeout(r, 2000 * 2 ** attempt))
        continue
      }
      if (!res.ok) throw new CoinGeckoError(res.status, `CoinGecko ${res.status} on ${path}`)
      const body = await res.text()
      if (ttlSeconds > 0) await cacheSet(cacheKey, body, ttlSeconds)
      return JSON.parse(body) as T
    } catch (e) {
      if (e instanceof CoinGeckoError && e.status < 500 && e.status !== 429) throw e
      lastErr = e
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt))
    }
  }
  throw lastErr
}

// ---------- typed helpers ----------

export interface Market {
  id: string
  symbol: string
  name: string
  image: string
  current_price: number
  market_cap: number
  market_cap_rank: number | null
  fully_diluted_valuation: number | null
  price_change_percentage_7d_in_currency?: number | null
}

export async function categoryMarkets(category: string, pages = 2): Promise<Market[]> {
  const out: Market[] = []
  for (let p = 1; p <= pages; p++) {
    const rows = await cg<Market[]>(
      'coins',
      `/coins/markets?vs_currency=usd&category=${encodeURIComponent(category)}&per_page=250&page=${p}&price_change_percentage=7d`,
      3600,
    )
    out.push(...rows)
    if (rows.length < 250) break
  }
  return out
}

/** CoinGecko id -> Solana mint address, from /coins/list?include_platform=true (cached a day). */
export async function solanaAddresses(): Promise<Map<string, string>> {
  const list = await cg<{ id: string; platforms?: Record<string, string> }[]>('coins', '/coins/list?include_platform=true', 86400)
  return new Map(list.filter((c) => c.platforms?.solana).map((c) => [c.id, c.platforms!.solana]))
}

export interface PoolAttrs {
  address: string
  name: string
  reserve_in_usd: string
  pool_created_at: string | null
  base_token_price_usd: string
  volume_usd?: { h24?: string }
}

/** Top pools for a token, sorted by volume + liquidity (API default). */
export async function tokenPools(address: string): Promise<{ id: string; attributes: PoolAttrs; relationships?: any }[]> {
  const j = await cg('onchain', `/networks/solana/tokens/${address}/pools?include=dex`, 6 * 3600)
  return j.data ?? []
}

export interface TokenInfo {
  mint_authority: string | null
  freeze_authority: string | null
  holders?: { count?: number; distribution_percentage?: Record<string, string | number> }
  gt_score?: number | null
  image_url?: string
}

export async function tokenInfo(address: string): Promise<TokenInfo | null> {
  try {
    const j = await cg('onchain', `/networks/solana/tokens/${address}/info`, 6 * 3600)
    return j.data?.attributes ?? null
  } catch {
    return null
  }
}

/** Current liquidity for up to 30 pools in one call (pools/multi). */
export async function poolsMulti(addresses: string[], ttl = 600): Promise<Map<string, PoolAttrs>> {
  const out = new Map<string, PoolAttrs>()
  for (let i = 0; i < addresses.length; i += 30) {
    const chunk = addresses.slice(i, i + 30)
    const j = await cg('onchain', `/networks/solana/pools/multi/${chunk.join(',')}`, ttl)
    for (const p of j.data ?? []) out.set(p.attributes.address, p.attributes)
  }
  return out
}

/** Hourly candles for a pool in USD of the given token, oldest first. */
export async function hourlyCandles(
  pool: string,
  token: string,
  opts: { before?: number; limit?: number; ttl?: number } = {},
): Promise<[number, number, number, number, number, number][]> {
  const q = new URLSearchParams({ aggregate: '1', limit: String(opts.limit ?? 200), currency: 'usd', token })
  if (opts.before) q.set('before_timestamp', String(opts.before))
  const j = await cg('onchain', `/networks/solana/pools/${pool}/ohlcv/hour?${q}`, opts.ttl ?? 1800)
  const list = (j.data?.attributes?.ohlcv_list ?? []) as [number, number, number, number, number, number][]
  return [...list].sort((a, b) => a[0] - b[0])
}

export async function simplePrice(ids: string[]): Promise<Record<string, { usd: number }>> {
  return cg('coins', `/simple/price?ids=${ids.join(',')}&vs_currencies=usd`, 600)
}
