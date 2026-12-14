import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'

process.env.FANTAIL_DB = `file:${join(mkdtempSync(join(tmpdir(), 'fantail-')), 't.db').replaceAll('\\', '/')}`
const { claim } = await import('../src/store.js')

test('a lease goes to one caller, then opens again after it expires', async () => {
  const got = await Promise.all([claim('job', 60), claim('job', 60), claim('job', 60)])
  expect(got.filter(Boolean)).toHaveLength(1)
  expect(await claim('job', 60)).toBe(false)
  await new Promise((r) => setTimeout(r, 20))
  expect(await claim('job', 0.01)).toBe(true)
})
