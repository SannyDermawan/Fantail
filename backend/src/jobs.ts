// Scheduled work: live scores for locked seasons; at the end, final scores, promotion/relegation and the
// results hash written on-chain.
import { finalizeOnChain, explorer } from './chain.js'
import { closeDivisions, listSeasons, standings, tickSeason } from './league.js'
import { resultsHash } from './scoring.js'
import { put } from './store.js'

export async function runJobs(log: (s: string) => void = () => {}) {
  const now = Math.floor(Date.now() / 1000)
  for (const s of await listSeasons()) {
    if (s.finalized || now < s.lockTs) continue
    const live = await tickSeason(s.id)
    if (live) log(`tick ${s.id}: ${Object.keys(live.tokens).length} tokens as of ${new Date(live.asOf * 1000).toISOString()}`)
    if (now >= s.endTs && live && live.asOf >= Math.floor(s.endTs / 3600) * 3600) {
      const hash =
        s.kind === 'divisions'
          ? await closeDivisions(s.id)
          : resultsHash((await standings(s.id)).map((r) => ({ id: r.manager, score: r.score }))).toString('hex')
      let finalizeTx: string | undefined
      try {
        finalizeTx = await finalizeOnChain(s.chainId, hash)
        log(`finalized ${s.id} on-chain: ${explorer('tx', finalizeTx)}`)
      } catch (e) {
        log(`finalize ${s.id} on-chain failed: ${(e as Error).message}`)
      }
      await put(`season:${s.id}`, { ...s, finalized: true, onchain: { ...s.onchain, finalizeTx, resultsHash: hash } })
    }
  }
}
