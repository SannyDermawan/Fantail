import { expect, test } from 'vitest'
import { seat } from '../src/league.js'

const row = (id: string, isBot: boolean) => ({ id, m: { isBot } })
const bots = Array.from({ length: 20 }, (_, i) => row(`bot-${String(i).padStart(2, '0')}`, true))

test('people push bots out of a 20-seat division', () => {
  const rows = seat([...bots, row('a', false), row('b', false)])
  expect(rows).toHaveLength(20)
  expect(rows.filter((r) => !r.m.isBot).map((r) => r.id)).toEqual(['a', 'b'])
  expect(seat([...bots])).toHaveLength(20)
})
