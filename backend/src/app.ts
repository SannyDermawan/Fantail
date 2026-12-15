// HTTP API for the Fantail app. No CoinGecko key ever leaves this server: the app only talks to these routes.

import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { newNonce, verifySiws, checkSgt } from './auth.js'
import { explorer, PROGRAM_ID, readSeason, readSquadCommit, seasonPda } from './chain.js'
import { coingeckoPlan, simplePrice } from './coingecko.js'
import {
  confirmSquad,
  ensureManager,
  getLive,
  getManager,
  getPool,
  getSeason,
  getSquad,
  listSeasons,
  listSquads,
  prepareSquad,
  scoreSquad,
  standings,
  TIERS,
} from './league.js'
import { get, list, put } from './store.js'

export const ATTRIBUTION = {
  market: { text: 'Data provided by CoinGecko', url: 'https://www.coingecko.com/en/api?utm_source=fantail&utm_medium=referral' },
  onchain: { text: 'On-chain data provided by GeckoTerminal', url: 'https://www.geckoterminal.com?utm_source=fantail&utm_medium=referral' },
}

export const app = new Hono()
app.use('*', cors())
app.onError((err, c) => c.json({ error: err.message }, 400))

const nowS = () => Math.floor(Date.now() / 1000)

app.get('/api/health', (c) => c.json({ ok: true, coingecko: coingeckoPlan, program: PROGRAM_ID, time: nowS() }))

/** All open leagues: the weekly divisions season, sponsored cups, with lock/end times. */
app.get('/api/leagues', async (c) => {
  const seasons = (await listSeasons()).filter((s) => s.kind !== 'private' && !s.finalized)
  const out = []
  for (const s of seasons) {
    const squads = (await listSquads(s.id)).filter((q) => q.confirmed)
    out.push({ ...s, managers: squads.length, humans: squads.filter((q) => !q.manager.startsWith('bot-')).length })
  }
  return c.json({ leagues: out, tiers: TIERS, attribution: ATTRIBUTION })
})

app.get('/api/seasons/:id', async (c) => {
  const season = await getSeason(c.req.param('id'))
  if (!season) return c.json({ error: 'not found' }, 404)
  const pool = await getPool(season.id)
  return c.json({ season, pool, attribution: ATTRIBUTION, explorer: season.onchain?.createTx ? explorer('tx', season.onchain.createTx) : null })
})

/** Step 1 of locking a squad: validate against the salary cap and return the hash to commit on-chain. */
app.post('/api/seasons/:id/squad', async (c) => {
  const { manager, tokens, captain, name } = await c.req.json<any>()
  const season = await getSeason(c.req.param('id'))
  if (!season) return c.json({ error: 'not found' }, 404)
  const m = await ensureManager(manager, name)
  if (season.sgtOnly && !m.sgt) return c.json({ error: 'This prize league is for Seeker owners. Verify your Seeker Genesis Token first.' }, 403)
  const entry = await prepareSquad(season.id, manager, { tokens, captain })
  const seasonAddress = await seasonPda(season.chainId)
  return c.json({ hash: entry.hash, seasonId: season.chainId, seasonAddress, programId: PROGRAM_ID })
})

/** Step 2: after the wallet signed commit_squad, check the on-chain account holds the same hash. */
app.post('/api/seasons/:id/squad/confirm', async (c) => {
  const { manager, tx } = await c.req.json<any>()
  const season = await getSeason(c.req.param('id'))
  if (!season) return c.json({ error: 'not found' }, 404)
  const entry = await getSquad(season.id, manager)
  if (!entry) return c.json({ error: 'no prepared squad' }, 400)
  let onchain = null
  for (let i = 0; i < 5 && !onchain; i++) {
    onchain = await readSquadCommit(season.chainId, manager)
    if (!onchain) await new Promise((r) => setTimeout(r, 1500))
  }
  if (!onchain) return c.json({ error: 'squad commitment not found on devnet yet' }, 409)
  if (onchain.hash !== entry.hash) return c.json({ error: 'on-chain hash does not match the prepared squad' }, 409)
  const saved = await confirmSquad(season.id, manager, tx, onchain.committedAt)
  return c.json({ ok: true, squad: { ...saved, salt: undefined }, explorer: explorer('tx', tx) })
})

app.get('/api/seasons/:id/standings', async (c) => {
  const id = c.req.param('id')
  const tier = c.req.query('tier') ? Number(c.req.query('tier')) : undefined
  const rows = await standings(id, tier, Number(c.req.query('division') ?? 0))
  const live = await getLive(id)
  return c.json({ rows, asOf: live?.asOf ?? null, updatedAt: live?.updatedAt ?? null, attribution: ATTRIBUTION })
})

/** A manager's live team: per-token scores, captain, team score, rank. */
app.get('/api/seasons/:id/live/:manager', async (c) => {
  const { id, manager } = c.req.param()
  const season = await getSeason(id)
  const entry = await getSquad(id, manager)
  if (!season || !entry) return c.json({ error: 'no squad' }, 404)
  const live = await getLive(id)
  const pool = await getPool(id)
  const m = await getManager(manager)
  const rows = await standings(id, season.kind === 'divisions' ? m?.tier : undefined, m?.division ?? 0)
  const me = rows.find((r) => r.manager === manager)
  const tokens = entry.tokens.map((t) => {
    const p = pool?.tokens.find((x) => x.address === t)
    const l = live?.tokens[t]
    return { address: t, symbol: p?.symbol, name: p?.name, image: p?.image, cost: p?.cost, captain: t === entry.captain, lockPrice: null, price: null, liquidity: null, score: 0, rugged: false, series: [], ...l }
  })
  return c.json({
    season,
    tokens,
    team: scoreSquad(entry, live),
    // No ranking before the first score: everyone is level at lock.
    rank: live ? (me?.rank ?? null) : null,
    of: rows.length,
    zone: live ? (me?.zone ?? null) : null,
    asOf: live?.asOf ?? null,
    committed: { tx: entry.tx, explorer: entry.tx ? explorer('tx', entry.tx) : null, at: entry.committedAt, hash: entry.hash },
    attribution: ATTRIBUTION,
  })
})

/** Everything the home screen, widget and background notifications need for one wallet. */
app.get('/api/me/:wallet', async (c) => {
  const wallet = c.req.param('wallet')
  const m = await getManager(wallet)
  const seasons = (await listSeasons()).filter((s) => !s.finalized)
  const entries = []
  for (const s of seasons) {
    const sq = await getSquad(s.id, wallet)
    if (!sq?.confirmed) continue
    const live = await getLive(s.id)
    const rows = await standings(s.id, s.kind === 'divisions' ? m?.tier : undefined, m?.division ?? 0)
    const me = rows.find((r) => r.manager === wallet)
    const cap = live?.tokens[sq.captain]
    entries.push({
      season: s.id,
      name: s.name,
      kind: s.kind,
      lockTs: s.lockTs,
      endTs: s.endTs,
      team: scoreSquad(sq, live),
      rank: live ? (me?.rank ?? null) : null,
      of: rows.length,
      zone: live ? (me?.zone ?? null) : null,
      captain: { address: sq.captain, score: cap?.score ?? 0, rugged: cap?.rugged ?? false },
      rugged: sq.tokens.filter((t) => live?.tokens[t]?.rugged),
      asOf: live?.asOf ?? null,
    })
  }
  const open = seasons.filter((s) => s.lockTs > nowS() && s.kind !== 'private').map((s) => ({ season: s.id, name: s.name, lockTs: s.lockTs }))
  return c.json({ manager: m, entries, open })
})

// ---- Seeker Genesis Token gate ----
app.get('/api/auth/nonce', async (c) => c.json({ nonce: await newNonce() }))
app.post('/api/auth/verify', async (c) => c.json(await verifySiws(await c.req.json<any>())))
app.get('/api/sgt/:wallet', async (c) => c.json(await checkSgt(c.req.param('wallet'))))

// ---- Friend duels over QR / deep link ----
interface Duel {
  code: string
  season: string
  a: string
  b?: string
  createdAt: number
}
app.post('/api/duels', async (c) => {
  const { season, manager } = await c.req.json<any>()
  if (!(await getSquad(season, manager))?.confirmed) return c.json({ error: 'lock your squad in this league first' }, 400)
  const code = randomBytes(4).toString('hex').toUpperCase()
  const duel: Duel = { code, season, a: manager, createdAt: nowS() }
  await put(`duel:${code}`, duel)
  return c.json({ ...duel, link: `fantail://duel/${code}` })
})
app.post('/api/duels/:code/join', async (c) => {
  const { manager } = await c.req.json<any>()
  const duel = await get<Duel>(`duel:${c.req.param('code')}`)
  if (!duel) return c.json({ error: 'duel not found' }, 404)
  if (duel.a === manager) return c.json({ error: 'you created this duel; send it to a friend' }, 400)
  if (duel.b && duel.b !== manager) return c.json({ error: 'duel already has two managers' }, 400)
  duel.b = manager
  await put(`duel:${duel.code}`, duel)
  return c.json(duel)
})
app.get('/api/duels/:code', async (c) => {
  const duel = await get<Duel>(`duel:${c.req.param('code')}`)
  if (!duel) return c.json({ error: 'duel not found' }, 404)
  const live = await getLive(duel.season)
  const side = async (id?: string) => {
    if (!id) return null
    const sq = await getSquad(duel.season, id)
    const m = await getManager(id)
    return { manager: id, name: m?.name ?? id, score: sq?.confirmed ? scoreSquad(sq, live) : null, locked: !!sq?.confirmed }
  }
  return c.json({ ...duel, sideA: await side(duel.a), sideB: await side(duel.b), season: await getSeason(duel.season) })
})
app.get('/api/duels/by/:manager', async (c) => {
  const id = c.req.param('manager')
  return c.json({ duels: (await list<Duel>('duel:')).filter((d) => d.a === id || d.b === id) })
})

// ---- Sponsored prize leagues ----
app.get('/api/sponsors', async (c) => {
  const out = []
  for (const s of (await listSeasons()).filter((x) => x.kind === 'sponsored')) {
    const chain = await readSeason(s.chainId).catch(() => null)
    const squads = await listSquads(s.id)
    const picks: Record<string, number> = {}
    for (const q of squads.filter((x) => x.confirmed && !x.manager.startsWith('bot-'))) for (const t of q.tokens) picks[t] = (picks[t] ?? 0) + 1
    out.push({
      season: s,
      chain,
      vaultExplorer: s.sponsor?.vault ? explorer('address', s.sponsor.vault) : null,
      fundExplorer: s.sponsor?.fundTx ? explorer('tx', s.sponsor.fundTx) : null,
      managers: squads.filter((x) => x.confirmed && !x.manager.startsWith('bot-')).length,
      communityPicks: picks,
    })
  }
  let skr: number | null = null
  try {
    skr = (await simplePrice(['seeker']))?.seeker?.usd ?? null
  } catch {}
  return c.json({ leagues: out, skrUsd: skr, attribution: ATTRIBUTION })
})

// ---- Replay (a real past week, played back in about 60 seconds) ----
app.get('/api/replay', (c) => {
  const f = 'data/replay.json'
  if (!existsSync(f)) return c.json({ error: 'replay not built' }, 404)
  return c.body(readFileSync(f, 'utf8'), 200, { 'content-type': 'application/json' })
})
