import { describe, expect, it } from 'vitest'
import {
  budgetFor,
  credits,
  HOUR,
  isRug,
  movements,
  rank,
  resultsHash,
  scoreToken,
  squadHash,
  teamScore,
  tokenScore,
  validateSquad,
  windowPrice,
  type Candle,
} from '../src/scoring.js'
import { botSquad, BOTS, type PoolToken } from '../src/bots.js'

const c = (h: number, close: number): Candle => [h * HOUR, close, close, close, close, 1]

describe('windowPrice (6h average close)', () => {
  const candles = [c(0, 1), c(1, 2), c(2, 3), c(3, 4), c(4, 5), c(5, 6), c(6, 100)]
  it('averages the six candles that start before t', () => {
    expect(windowPrice(candles, 6 * HOUR)).toBeCloseTo(3.5)
  })
  it('never reads a candle at or after t (no future data)', () => {
    expect(windowPrice(candles, 6 * HOUR)).toBe(windowPrice(candles.slice(0, 6), 6 * HOUR))
  })
  it('a one-hour spike moves the price by only a sixth', () => {
    const spike = [c(0, 1), c(1, 1), c(2, 1), c(3, 1), c(4, 1), c(5, 7)]
    expect(windowPrice(spike, 6 * HOUR)).toBeCloseTo(2)
  })
  it('falls back to the last close when the window is empty', () => {
    expect(windowPrice([c(0, 4)], 20 * HOUR)).toBe(4)
    expect(windowPrice([], 20 * HOUR)).toBeNull()
  })
})

describe('token score', () => {
  it('is percent change', () => expect(tokenScore(2, 3)).toBe(50))
  it('is capped at +300 and -100', () => {
    expect(tokenScore(1, 10)).toBe(300)
    expect(tokenScore(1, 0)).toBe(-100)
  })
  it('flags a rug by liquidity drop, floor, or price collapse', () => {
    expect(isRug({ lockLiquidity: 200_000, liquidity: 39_000, lockPrice: 1, price: 1 })).toBe(true)
    expect(isRug({ lockLiquidity: 200_000, liquidity: 41_000, lockPrice: 1, price: 1 })).toBe(false)
    expect(isRug({ lockLiquidity: 20_000, liquidity: 9_999, lockPrice: 1, price: 1 })).toBe(true)
    expect(isRug({ lockLiquidity: 200_000, liquidity: null, lockPrice: 1, price: 0.1 })).toBe(true)
    expect(isRug({ lockLiquidity: 200_000, liquidity: null, lockPrice: 1, price: 0.11 })).toBe(false)
  })
  it('a rug scores -100 and stays rugged', () => {
    expect(scoreToken('a', 1, 0.05, { lockLiquidity: 1e5, liquidity: null }).score).toBe(-100)
    expect(scoreToken('a', 1, 2, { lockLiquidity: 1e5, liquidity: 1e5 }, true).score).toBe(-100)
  })
})

describe('team score', () => {
  const tokens = ['a', 'b', 'c', 'd', 'e']
  it('weights the captain 2x over 6', () => {
    expect(teamScore({ a: 60, b: 0, c: 0, d: 0, e: 0 }, tokens, 'a')).toBe(20)
    expect(teamScore({ a: 10, b: 20, c: 30, d: -40, e: 5 }, tokens, 'c')).toBe(9.17)
  })
  it('rejects a captain outside the squad', () => {
    expect(() => teamScore({}, tokens, 'z')).toThrow()
  })
  it('breaks ties by earlier lock', () => {
    const r = rank([
      { id: 'late', score: 5, committedAt: 20 },
      { id: 'early', score: 5, committedAt: 10 },
      { id: 'top', score: 9, committedAt: 30 },
    ])
    expect(r.map((x) => x.id)).toEqual(['top', 'early', 'late'])
  })
})

// A realistic pool: 30 tokens spread over four orders of magnitude of market cap.
const pool = Array.from({ length: 30 }, (_, i) => ({ address: `t${String(i).padStart(2, '0')}`, marketCap: 2e6 * 1.35 ** i }))

describe('credits and budget', () => {
  const cost = credits(pool)
  const budget = budgetFor(cost)
  it('maps the largest to 30 and the smallest to 10', () => {
    expect(cost.t29).toBe(30)
    expect(cost.t00).toBe(10)
    expect(Math.min(...Object.values(cost))).toBe(10)
  })
  it('never lets the five dearest tokens fit together', () => {
    const dearest = Object.entries(cost).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([a]) => a)
    expect(validateSquad({ tokens: dearest, captain: dearest[0] }, cost, budget)).toMatch(/over budget/)
  })
  it('the property holds for a flat pool too', () => {
    const flat = Array.from({ length: 25 }, (_, i) => ({ address: `f${i}`, marketCap: 1e7 + i }))
    const fc = credits(flat)
    const fb = budgetFor(fc)
    const sorted = Object.values(fc).sort((a, b) => b - a)
    expect(sorted.slice(0, 5).reduce((a, b) => a + b)).toBeGreaterThan(fb)
    expect(sorted.slice(-5).reduce((a, b) => a + b)).toBeLessThanOrEqual(fb)
  })
  it('validates squad shape', () => {
    expect(validateSquad({ tokens: ['t00', 't01', 't02', 't03'], captain: 't00' }, cost, budget)).toMatch(/exactly/)
    expect(validateSquad({ tokens: ['t00', 't00', 't02', 't03', 't04'], captain: 't00' }, cost, budget)).toMatch(/different/)
    expect(validateSquad({ tokens: ['t00', 't01', 't02', 't03', 't04'], captain: 't09' }, cost, budget)).toMatch(/captain/)
    expect(validateSquad({ tokens: ['t00', 't01', 't02', 't03', 't04'], captain: 't04' }, cost, budget)).toBeNull()
  })
})

describe('commitment hash', () => {
  it('ignores token order and changes with the salt', () => {
    const a = squadHash('s1', 'm', { tokens: ['a', 'b', 'c', 'd', 'e'], captain: 'a' }, 'salt')
    const b = squadHash('s1', 'm', { tokens: ['e', 'd', 'c', 'b', 'a'], captain: 'a' }, 'salt')
    const d = squadHash('s1', 'm', { tokens: ['a', 'b', 'c', 'd', 'e'], captain: 'a' }, 'other')
    expect(a.equals(b)).toBe(true)
    expect(a.equals(d)).toBe(false)
    expect(a.length).toBe(32)
    expect(resultsHash([{ id: 'x', score: 1 }]).length).toBe(32)
  })
})

describe('divisions', () => {
  const ids = Array.from({ length: 20 }, (_, i) => `m${i}`)
  it('promotes top 3 and relegates bottom 3 in a middle tier', () => {
    const m = movements(ids, 2, 1, 3)
    expect(ids.filter((i) => m[i] === 'up')).toEqual(['m0', 'm1', 'm2'])
    expect(ids.filter((i) => m[i] === 'down')).toEqual(['m17', 'm18', 'm19'])
  })
  it('nobody goes up from Premier or down from the bottom tier', () => {
    expect(Object.values(movements(ids, 1, 1, 3)).includes('up')).toBe(false)
    expect(Object.values(movements(ids, 3, 1, 3)).includes('down')).toBe(false)
  })
})

describe('bots', () => {
  const cost = credits(pool)
  const budget = budgetFor(cost)
  const tokens: PoolToken[] = pool.map((p, i) => ({
    address: p.address,
    symbol: p.address,
    cost: cost[p.address],
    change7d: ((i * 37) % 50) - 25,
    liquidity: 1e5 * (1 + ((i * 13) % 17)),
    holderGrowth: ((i * 7) % 11) / 100,
  }))
  for (const bot of BOTS) {
    it(`${bot.name} picks a legal squad deterministically`, () => {
      const s = botSquad(tokens, bot.kind, budget)
      expect(validateSquad(s, cost, budget)).toBeNull()
      expect(botSquad([...tokens].reverse(), bot.kind, budget)).toEqual(s)
    })
  }
})
