// Client for the Fantail backend. The app never calls CoinGecko directly and holds no API key.
import Constants from 'expo-constants'

export const API_URL: string =
  process.env.EXPO_PUBLIC_API_URL ?? (Constants.expoConfig?.extra as any)?.apiUrl ?? 'http://10.0.2.2:8787'

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body?.error ?? `Server error ${res.status}`)
  return body as T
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
  mintAuthority: boolean | null
  freezeAuthority: boolean | null
  gtScore: number | null
  cost: number
}

export interface Season {
  id: string
  chainId: number
  kind: 'divisions' | 'sponsored' | 'private'
  name: string
  category: string
  categoryLabel: string
  lockTs: number
  endTs: number
  sgtOnly: boolean
  sponsor?: { name: string; prizeLabel: string; prizeAmount: number; prizeMint?: string; vault?: string; fundTx?: string; excluded: string[] }
  onchain?: { seasonPda?: string; createTx?: string; finalizeTx?: string }
  managers?: number
  humans?: number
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

export interface LiveToken {
  address: string
  symbol: string
  name: string
  image: string
  cost: number
  captain: boolean
  lockPrice: number | null
  price: number | null
  liquidity: number | null
  score: number
  rugged: boolean
  series: [number, number][]
}

export interface Manager {
  id: string
  name: string
  isBot: boolean
  tier: number
  division: number
  sgt: boolean
  history: { season: string; rank: number; move: 'up' | 'down' | 'stay' }[]
}

export const api = {
  health: () => req<{ ok: boolean; coingecko: string; program: string }>('/api/health'),
  leagues: () => req<{ leagues: Season[]; tiers: { tier: number; name: string }[] }>('/api/leagues'),
  season: (id: string) => req<{ season: Season; pool: { budget: number; tokens: PoolToken[]; builtAt: number } }>(`/api/seasons/${id}`),
  prepareSquad: (id: string, body: { manager: string; tokens: string[]; captain: string; name?: string }) =>
    req<{ hash: string; seasonId: number; seasonAddress: string; programId: string }>(`/api/seasons/${id}/squad`, { method: 'POST', body: JSON.stringify(body) }),
  confirmSquad: (id: string, body: { manager: string; tx: string }) =>
    req<{ ok: boolean; explorer: string }>(`/api/seasons/${id}/squad/confirm`, { method: 'POST', body: JSON.stringify(body) }),
  standings: (id: string, tier?: number) =>
    req<{ rows: StandingRow[]; asOf: number | null }>(`/api/seasons/${id}/standings${tier ? `?tier=${tier}` : ''}`),
  live: (id: string, manager: string) =>
    req<{
      season: Season
      tokens: LiveToken[]
      team: number
      rank: number | null
      of: number
      zone: StandingRow['zone'] | null
      asOf: number | null
      committed: { tx?: string; explorer?: string; at: number; hash: string }
    }>(`/api/seasons/${id}/live/${manager}`),
  me: (wallet: string) =>
    req<{
      manager: Manager | null
      entries: {
        season: string
        name: string
        kind: string
        lockTs: number
        endTs: number
        team: number
        rank: number | null
        of: number
        zone: string | null
        captain: { address: string; score: number; rugged: boolean }
        rugged: string[]
        asOf: number | null
      }[]
      open: { season: string; name: string; lockTs: number }[]
    }>(`/api/me/${wallet}`),
  nonce: () => req<{ nonce: string }>('/api/auth/nonce'),
  verify: (body: { address: string; signedMessage: string; signature: string }) =>
    req<{ wallet: string; sgt: boolean; reason?: string; mint?: string }>('/api/auth/verify', { method: 'POST', body: JSON.stringify(body) }),
  createDuel: (season: string, manager: string) =>
    req<{ code: string; link: string; season: string }>('/api/duels', { method: 'POST', body: JSON.stringify({ season, manager }) }),
  joinDuel: (code: string, manager: string) => req<any>(`/api/duels/${code}/join`, { method: 'POST', body: JSON.stringify({ manager }) }),
  duel: (code: string) => req<any>(`/api/duels/${code}`),
  duelsBy: (manager: string) => req<{ duels: { code: string; season: string; a: string; b?: string }[] }>(`/api/duels/by/${manager}`),
  sponsors: () => req<any>('/api/sponsors'),
  replay: () => req<any>('/api/replay'),
}
