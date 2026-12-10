// Team score, mirrored from backend/src/scoring.ts (the backend is the source of truth for every real league).
// Used on the phone only for Replay playback. backend/test/app-scoring.test.ts checks both stay identical.
export const SQUAD_SIZE = 5
export const CAPTAIN_WEIGHT = 2
export const round2 = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100

/** team = (2 * captain + sum of the other four) / 6, rounded to 2 decimals. */
export function teamScore(tokenScores: Record<string, number>, tokens: string[], captain: string): number {
  if (tokens.length !== SQUAD_SIZE || !tokens.includes(captain)) throw new Error('invalid squad')
  let total = 0
  for (const t of tokens) total += (t === captain ? CAPTAIN_WEIGHT : 1) * (tokenScores[t] ?? 0)
  return round2(total / (SQUAD_SIZE + CAPTAIN_WEIGHT - 1))
}
