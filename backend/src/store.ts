// Storage: libSQL. A local file in development (FANTAIL_DB=file:data/fantail.db) or Turso in hosting.
// League state is kept as JSON documents keyed by prefix; the scale is small (hundreds of managers).

import { createClient, type Client } from '@libsql/client'
import { mkdirSync } from 'node:fs'

let db: Client | null = null

export function getDb(): Client {
  if (db) return db
  const url = process.env.FANTAIL_DB ?? 'file:data/fantail.db'
  if (url.startsWith('file:')) mkdirSync('data', { recursive: true })
  db = createClient({ url, authToken: process.env.FANTAIL_DB_TOKEN })
  return db
}

let ready: Promise<void> | null = null
export function init(): Promise<void> {
  ready ??= (async () => {
    const d = getDb()
    if ((process.env.FANTAIL_DB ?? 'file:').startsWith('file:')) {
      // several local processes (server, scripts) can share the file: wait instead of failing with SQLITE_BUSY
      await d.execute('PRAGMA busy_timeout = 10000')
      await d.execute('PRAGMA journal_mode = WAL')
    }
    await d.batch(
      [
        'CREATE TABLE IF NOT EXISTS docs (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated INTEGER NOT NULL)',
        'CREATE TABLE IF NOT EXISTS cache (k TEXT PRIMARY KEY, v TEXT NOT NULL, expires INTEGER NOT NULL)',
      ],
      'write',
    )
  })()
  return ready
}

export async function cacheGet(k: string): Promise<string | null> {
  await init()
  const r = await getDb().execute({ sql: 'SELECT v, expires FROM cache WHERE k = ?', args: [k] })
  const row = r.rows[0]
  if (!row || Number(row.expires) < Date.now()) return null
  return String(row.v)
}

export async function cacheSet(k: string, v: string, ttlSeconds: number) {
  await init()
  await getDb().execute({
    sql: 'INSERT INTO cache (k, v, expires) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, expires = excluded.expires',
    args: [k, v, Date.now() + ttlSeconds * 1000],
  })
}

export async function get<T>(k: string): Promise<T | null> {
  await init()
  const r = await getDb().execute({ sql: 'SELECT v FROM docs WHERE k = ?', args: [k] })
  return r.rows[0] ? (JSON.parse(String(r.rows[0].v)) as T) : null
}

export async function put<T>(k: string, v: T) {
  await init()
  await getDb().execute({
    sql: 'INSERT INTO docs (k, v, updated) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated = excluded.updated',
    args: [k, JSON.stringify(v), Date.now()],
  })
}

export async function del(k: string) {
  await init()
  await getDb().execute({ sql: 'DELETE FROM docs WHERE k = ?', args: [k] })
}

export async function list<T>(prefix: string): Promise<T[]> {
  await init()
  const r = await getDb().execute({ sql: 'SELECT v FROM docs WHERE k >= ? AND k < ? ORDER BY k', args: [prefix, prefix + '￿'] })
  return r.rows.map((row) => JSON.parse(String(row.v)) as T)
}

/** Takes a named lease for `seconds`. Atomic: of several servers asking at once, exactly one gets true. */
export async function claim(k: string, seconds: number): Promise<boolean> {
  await init()
  const now = Date.now()
  const r = await getDb().execute({
    sql: "INSERT INTO docs (k, v, updated) VALUES (?, 'null', ?) ON CONFLICT(k) DO UPDATE SET updated = excluded.updated WHERE docs.updated <= ?",
    args: [k, now, now - seconds * 1000],
  })
  return r.rowsAffected === 1
}
