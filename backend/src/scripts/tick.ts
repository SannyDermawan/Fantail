// Runs one scoring pass now (the server also does this every TICK_MINUTES).
import 'dotenv/config'
import { runJobs } from '../jobs.js'

await runJobs(console.log)
console.log('tick done')
