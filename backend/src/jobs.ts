// Scheduled work: live scores for locked seasons; at the end, final scores, promotion/relegation, the results hash
// written on-chain, and for sponsored seasons the escrow prize paid to the top human manager.
import { address } from '@solana/kit'
import { ensureTokenAccount, explorer, finalizeOnChain, payPrizeOnChain } from './chain.js'
import { closeDivisions, listSeasons, standings, tickSeason, type Season } from './league.js'
import { resultsHash } from './scoring.js'
import { put } from './store.js'

export async function runJobs(log: (s: string) => void = () => {}) {
  const now = Math.floor(Date.now() / 1000)
  for (const s of await listSeasons()) {
    if (s.finalized || now < s.lockTs) continue
    const live = await tickSeason(s.id)
    if (live) log(`tick ${s.id}: ${Object.keys(live.tokens).length} tokens as of ${new Date(live.asOf * 1000).toISOString()}`)
    if (now >= s.endTs && live && live.asOf >= Math.floor(s.endTs / 3600) * 3600) await finish(s, log)
  }
}

async function finish(s: Season, log: (s: string) => void) {
  const hash =
    s.onchain?.resultsHash ??
    (s.kind === 'divisions'
      ? await closeDivisions(s.id)
      : resultsHash((await standings(s.id)).map((r) => ({ id: r.manager, score: r.score }))).toString('hex'))
  const onchain = { ...s.onchain, resultsHash: hash }
  // Seasons created without the chain (local development) finish off-chain.
  if (!s.onchain?.seasonPda) {
    await put(`season:${s.id}`, { ...s, finalized: true, onchain })
    return
  }
  try {
    if (!onchain.finalizeTx) {
      onchain.finalizeTx = await finalizeOnChain(s.chainId, hash)
      log(`finalized ${s.id} on-chain: ${explorer('tx', onchain.finalizeTx)}`)
    }
    if (s.kind === 'sponsored' && s.sponsor?.prizeMint && s.sponsor.prizeAmount && !onchain.payTx) {
      const winner = (await standings(s.id)).find((r) => !r.isBot)
      if (winner) {
        const units = BigInt(s.sponsor.prizeAmount) * 10n ** 6n
        const ata = await ensureTokenAccount(address(winner.manager), address(s.sponsor.prizeMint))
        onchain.payTx = await payPrizeOnChain(s.chainId, ata, units)
        onchain.winner = winner.manager
        log(`paid ${s.id} prize to ${winner.manager}: ${explorer('tx', onchain.payTx)}`)
      }
    }
    await put(`season:${s.id}`, { ...s, finalized: true, onchain })
  } catch (e) {
    // keep what succeeded; the next run retries the rest
    await put(`season:${s.id}`, { ...s, onchain })
    log(`finish ${s.id} on-chain failed, will retry: ${(e as Error).message}`)
  }
}
