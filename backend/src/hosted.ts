// Serverless entry (Vercel). There is no long-running process here, so the hourly jobs run lazily:
// a request starts them in the background when the last run is old enough. A daily cron hit keeps
// seasons finishing even if nobody opens the app. Scores are rebuilt from candles, so gaps heal.
import { getRequestListener } from '@hono/node-server'
import { waitUntil } from '@vercel/functions'
import { app } from './app.js'
import { runJobs } from './jobs.js'
import { claim } from './store.js'

const EVERY = 600 // seconds; longer than the function's time limit, so two runs never overlap
let checkedAt = 0

async function maybeRunJobs() {
  if (Date.now() - checkedAt < 60_000) return
  checkedAt = Date.now()
  try {
    if (await claim('job:tick', EVERY)) await runJobs(console.log)
  } catch (e) {
    console.error('jobs failed:', (e as Error).message)
  }
}

export default getRequestListener((req) => {
  waitUntil(maybeRunJobs())
  return app.fetch(req)
})
