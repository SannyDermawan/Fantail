// BOT managers fill empty seats so a division is never empty. Deterministic and within the salary cap.
// Bots only see data available at lock time (the frozen pool snapshot). Bots can never win sponsor prizes.

import { SQUAD_SIZE, type Squad } from './scoring.js'

export interface PoolToken {
  address: string
  symbol: string
  cost: number
  change7d: number | null
  liquidity: number
  holderGrowth: number | null // holder count change over 7 days, ratio; null if unknown
}

export type BotKind = 'momentum' | 'steady' | 'contrarian' | 'budget'

export const BOTS: { kind: BotKind; name: string }[] = [
  { kind: 'momentum', name: 'BOT Momentum' },
  { kind: 'steady', name: 'BOT Steady' },
  { kind: 'contrarian', name: 'BOT Contrarian' },
  { kind: 'budget', name: 'BOT Budget' },
]

const byAddr = (a: PoolToken, b: PoolToken) => a.address.localeCompare(b.address)

function order(pool: PoolToken[], kind: BotKind): PoolToken[] {
  const p = [...pool].sort(byAddr)
  const ch = (t: PoolToken) => t.change7d ?? 0
  switch (kind) {
    case 'momentum':
      return p.sort((a, b) => ch(b) - ch(a) || byAddr(a, b))
    case 'contrarian':
      return p.sort((a, b) => ch(a) - ch(b) || byAddr(a, b))
    case 'steady':
      return p.sort((a, b) => b.liquidity - a.liquidity || byAddr(a, b))
    case 'budget':
      return p.sort((a, b) => a.cost - b.cost || byAddr(a, b))
  }
}

/** Greedy pick in strategy order; skip a token if taking it would leave no room for the cheapest fill. */
export function botSquad(pool: PoolToken[], kind: BotKind, budget: number): Squad {
  const ranked = order(pool, kind)
  const cheapest = [...pool].sort((a, b) => a.cost - b.cost || byAddr(a, b))
  const picked: PoolToken[] = []
  let spent = 0
  for (const t of ranked) {
    if (picked.length === SQUAD_SIZE) break
    const left = SQUAD_SIZE - picked.length - 1
    const others = cheapest.filter((c) => c !== t && !picked.includes(c)).slice(0, left)
    const floor = others.reduce((s, c) => s + c.cost, 0)
    if (spent + t.cost + floor <= budget) {
      picked.push(t)
      spent += t.cost
    }
  }
  if (picked.length !== SQUAD_SIZE) throw new Error('no squad fits the budget')
  let captain = picked[0]
  if (kind === 'budget') {
    captain = [...picked].sort((a, b) => (b.holderGrowth ?? -Infinity) - (a.holderGrowth ?? -Infinity) || byAddr(a, b))[0]
  }
  return { tokens: picked.map((t) => t.address), captain: captain.address }
}
