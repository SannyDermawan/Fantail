// Sign-In With Solana + Seeker Genesis Token check (anti-sybil gate for prize leagues).
// 1. Server issues a one-time nonce. 2. The phone signs a SIWS message through Mobile Wallet Adapter.
// 3. Server verifies the ed25519 signature, the domain and the nonce, then checks SGT ownership on mainnet,
//    and records the SGT mint so one Seeker can unlock prize leagues for one wallet only.

import { randomBytes } from 'node:crypto'
import nacl from 'tweetnacl'
import { address, createSolanaRpc, getBase58Encoder } from '@solana/kit'
import { getSeekerGenesisTokens } from '@solana-mobile/skr-genesis-token'
import { MAINNET_RPC_URL } from './chain.js'
import { del, get, put } from './store.js'
import { ensureManager } from './league.js'

export const SIWS_DOMAIN = process.env.SIWS_DOMAIN ?? 'fantail-api.vercel.app'

export async function newNonce() {
  const nonce = randomBytes(12).toString('hex')
  await put(`nonce:${nonce}`, { at: Date.now() })
  return nonce
}

const b64 = (s: string) => Uint8Array.from(Buffer.from(s, 'base64'))

export interface SiwsInput {
  address: string // base58
  signedMessage: string // base64 of the exact bytes the wallet signed
  signature: string // base64
}

export async function verifySiws(input: SiwsInput) {
  const message = Buffer.from(b64(input.signedMessage)).toString('utf8')
  const pub = getBase58Encoder().encode(input.address) as Uint8Array
  if (!nacl.sign.detached.verify(b64(input.signedMessage), b64(input.signature), pub)) throw new Error('bad signature')
  if (!message.startsWith(`${SIWS_DOMAIN} wants you to sign in`)) throw new Error('wrong domain')
  if (!message.includes(input.address)) throw new Error('address not in message')
  const nonce = /Nonce: (\w+)/.exec(message)?.[1]
  if (!nonce || !(await get(`nonce:${nonce}`))) throw new Error('unknown or used nonce')
  await del(`nonce:${nonce}`)
  return checkSgt(input.address)
}

const mainnet = createSolanaRpc(MAINNET_RPC_URL)

export async function checkSgt(wallet: string) {
  const manager = await ensureManager(wallet)
  let tokens: { mint: string }[] = []
  try {
    tokens = (await getSeekerGenesisTokens(mainnet as any, address(wallet))).map((t) => ({ mint: t.mint }))
  } catch (e) {
    return { wallet, sgt: false, reason: 'Could not reach Solana mainnet to check the Seeker Genesis Token. Try again.' }
  }
  if (tokens.length === 0) {
    return { wallet, sgt: false, reason: 'No Seeker Genesis Token in this wallet. Divisions and duels stay open; prize leagues need a Seeker.' }
  }
  // One SGT unlocks one wallet: pick the first mint not already claimed by someone else.
  for (const t of tokens) {
    const owner = await get<{ wallet: string }>(`sgt:${t.mint}`)
    if (!owner || owner.wallet === wallet) {
      await put(`sgt:${t.mint}`, { wallet, at: Date.now() })
      await put(`manager:${wallet}`, { ...manager, sgt: true })
      return { wallet, sgt: true, mint: t.mint }
    }
  }
  return { wallet, sgt: false, reason: 'This Seeker Genesis Token already unlocked another wallet.' }
}
