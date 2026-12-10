import { describe, expect, it } from 'vitest'
import { botSquad, type PoolToken } from '../src/bots.js'

const pool: PoolToken[] = Array.from({ length: 30 }, (_, i) => ({
  address: `T${String(i).padStart(2, '0')}`,
  symbol: `T${i}`,
  cost: 10 + (i % 21),
  change7d: (i * 37) % 50 - 20,
  liquidity: 100_000 + i * 10_000,
  holderGrowth: null,
}))

describe('bot variants', () => {
  it('variant 0 is the pure strategy and is deterministic', () => {
    expect(botSquad(pool, 'momentum', 100)).toEqual(botSquad(pool, 'momentum', 100, 0))
  })
  it('five seats of one strategy get different squads, all within budget', () => {
    const cost = Object.fromEntries(pool.map((t) => [t.address, t.cost]))
    const squads = [0, 1, 2, 3, 4].map((v) => botSquad(pool, 'momentum', 100, v))
    const keys = new Set(squads.map((s) => [...s.tokens].sort().join(',') + '|' + s.captain))
    expect(keys.size).toBe(5)
    for (const s of squads) expect(s.tokens.reduce((a, t) => a + cost[t], 0)).toBeLessThanOrEqual(100)
  })
})
