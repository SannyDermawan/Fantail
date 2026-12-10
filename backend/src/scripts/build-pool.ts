// Usage: npm run build-pool -- <category> [excludeAddress,...]
// Builds and saves a token pool snapshot to data/pools/<category>.json.
import 'dotenv/config'
import { mkdirSync, writeFileSync } from 'node:fs'
import { buildPool } from '../pool.js'

const [category = 'solana-meme-coins', exclude = ''] = process.argv.slice(2)
const pool = await buildPool(category, { exclude: exclude ? exclude.split(',') : [], log: console.log })
mkdirSync('data/pools', { recursive: true })
writeFileSync(`data/pools/${category}.json`, JSON.stringify(pool, null, 2))
console.log(`saved ${pool.tokens.length} tokens, budget ${pool.budget}`)
