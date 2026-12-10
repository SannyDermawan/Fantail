// Builds a league's token pool from one CoinGecko category: Solana tokens outside the global top 100,
// with a primary Solana pool of at least $100k liquidity that is at least 3 days old.
// The pool is frozen when a season opens and stored with the season so scores can be audited.

import { categoryMarkets, solanaAddresses, tokenInfo, tokenPools } from './coingecko.js'
import { budgetFor, credits } from './scoring.js'

export const POOL_RULES = {
  minLiquidityUsd: Number(process.env.POOL_MIN_LIQUIDITY ?? 100_000),
  minPoolAgeDays: 3,
  maxTokens: 40,
  excludeTopRank: 100,
}

export interface PoolToken {
  address: string
  coingeckoId: string
  symbol: string
  name: string
  image: string
  priceUsd: number
  marketCap: number
  change7d: number | null
  pool: { address: string; name: string; dex: string; liquidityUsd: number; createdAt: string | null }
  holders: number | null
  top10Pct: number | null
  mintAuthority: boolean | null // true = authority still set (can mint more)
  freezeAuthority: boolean | null
  gtScore: number | null
  holderGrowth: number | null
  cost: number
}

export interface Pool {
  category: string
  builtAt: number
  rules: typeof POOL_RULES
  budget: number
  tokens: PoolToken[]
  excluded: string[] // sponsor tokens left out
}

const authoritySet = (v: string | null | undefined): boolean | null => (v == null ? null : !['no', 'none', ''].includes(String(v).toLowerCase()))

export async function buildPool(category: string, opts: { exclude?: string[]; log?: (s: string) => void } = {}): Promise<Pool> {
  const log = opts.log ?? (() => {})
  const exclude = new Set(opts.exclude ?? [])
  const [markets, sol] = await Promise.all([categoryMarkets(category), solanaAddresses()])
  const candidates = markets
    .filter((m) => sol.has(m.id) && (m.market_cap_rank == null || m.market_cap_rank > POOL_RULES.excludeTopRank) && m.market_cap > 0)
    .filter((m) => !exclude.has(sol.get(m.id)!))
    .sort((a, b) => b.market_cap - a.market_cap)
  log(`${category}: ${markets.length} in category, ${candidates.length} Solana long-tail candidates`)

  const now = Date.now()
  const picked: Omit<PoolToken, 'cost'>[] = []
  for (const m of candidates) {
    if (picked.length >= POOL_RULES.maxTokens) break
    const address = sol.get(m.id)!
    const pools = await tokenPools(address).catch(() => [])
    // Primary pool = largest liquidity among pools where this token trades.
    const best = pools
      .map((p) => ({ p, liq: Number(p.attributes.reserve_in_usd) }))
      .sort((a, b) => b.liq - a.liq)[0]
    if (!best || best.liq < POOL_RULES.minLiquidityUsd) continue
    const created = best.p.attributes.pool_created_at
    if (created && now - Date.parse(created) < POOL_RULES.minPoolAgeDays * 86400_000) continue
    const info = await tokenInfo(address)
    const top10 = info?.holders?.distribution_percentage?.top_10
    picked.push({
      address,
      coingeckoId: m.id,
      symbol: m.symbol.toUpperCase(),
      name: m.name,
      image: m.image,
      priceUsd: m.current_price,
      marketCap: m.market_cap,
      change7d: m.price_change_percentage_7d_in_currency ?? null,
      pool: {
        address: best.p.attributes.address,
        name: best.p.attributes.name,
        dex: best.p.relationships?.dex?.data?.id ?? '',
        liquidityUsd: best.liq,
        createdAt: created,
      },
      holders: info?.holders?.count ?? null,
      top10Pct: top10 != null ? Number(top10) : null,
      mintAuthority: authoritySet(info?.mint_authority),
      freezeAuthority: authoritySet(info?.freeze_authority),
      gtScore: info?.gt_score ?? null,
      holderGrowth: null,
    })
    log(`  + ${m.symbol} liq $${Math.round(best.liq).toLocaleString()}`)
  }
  if (picked.length < 10) throw new Error(`only ${picked.length} eligible tokens in ${category}`)
  const cost = credits(picked.map((t) => ({ address: t.address, marketCap: t.marketCap })))
  const tokens = picked.map((t) => ({ ...t, cost: cost[t.address] }))
  return { category, builtAt: now, rules: POOL_RULES, budget: budgetFor(cost), tokens, excluded: [...exclude] }
}
