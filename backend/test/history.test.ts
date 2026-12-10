import { describe, expect, it } from 'vitest'
import { scoreHistory } from '../src/league.js'
import { HOUR, type Candle } from '../src/scoring.js'

const lock = 1_000 * HOUR
// One candle per hour; the close moves from 1.0 up to 2.0 and then crashes to 0.05.
const closes = [1, 1, 1, 1, 1, 1, 1.5, 2, 2, 2, 2, 2, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05]
const candles: Candle[] = closes.map((c, i) => [lock - 5 * HOUR + i * HOUR, c, c, c, c, 0])

describe('scoreHistory', () => {
  it('rebuilds one point per hour between lock and asOf', () => {
    const asOf = lock + 6 * HOUR
    const s = scoreHistory(candles, 1, lock, asOf, [])
    expect(s.map(([h]) => (h - lock) / HOUR)).toEqual([1, 2, 3, 4, 5])
    expect(s[0][1]).toBe(0)
    expect(s[4][1]).toBeGreaterThan(0)
  })

  it('makes a price rug sticky from the hour it happens', () => {
    const s = scoreHistory(candles, 1, lock, lock + 15 * HOUR, [])
    const firstRug = s.findIndex(([, v]) => v === -100)
    expect(firstRug).toBeGreaterThan(0)
    expect(s.slice(firstRug).every(([, v]) => v === -100)).toBe(true)
  })

  it('keeps stored points for hours with no candles', () => {
    const s = scoreHistory([], 1, lock, lock + 3 * HOUR, [[lock + HOUR, 4.2]])
    expect(s).toEqual([[lock + HOUR, 4.2]])
  })
})
