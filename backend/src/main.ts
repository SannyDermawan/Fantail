// Fantail backend: HTTP API + hourly scheduler (live scores, season close).
import 'dotenv/config'
import { serve } from '@hono/node-server'
import { app } from './app.js'
import { runJobs } from './jobs.js'

const port = Number(process.env.PORT ?? 8787)
serve({ fetch: app.fetch, port, hostname: '0.0.0.0' }, () => console.log(`fantail backend on :${port}`))

// Run jobs now, then a few minutes after every hour (candles for the last full hour are ready by then).
const loop = async () => {
  try {
    await runJobs(console.log)
  } catch (e) {
    console.error('jobs failed:', (e as Error).message)
  }
}
loop()
setInterval(loop, Number(process.env.TICK_MINUTES ?? 15) * 60_000)
