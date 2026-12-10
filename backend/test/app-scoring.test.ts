import { describe, expect, it } from 'vitest'
import { teamScore as backend } from '../src/scoring.js'
import { teamScore as app } from '../../app/src/lib/scoring.js'

describe('app replay scoring mirrors the backend', () => {
  it('gives identical team scores', () => {
    const tokens = ['a', 'b', 'c', 'd', 'e']
    for (let i = 0; i < 200; i++) {
      const s = Object.fromEntries(tokens.map((t, j) => [t, Math.sin(i * 7 + j * 13) * 150]))
      const cap = tokens[i % 5]
      expect(app(s, tokens, cap)).toBe(backend(s, tokens, cap))
    }
  })
})
