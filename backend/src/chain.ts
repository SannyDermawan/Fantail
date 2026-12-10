// Solana (devnet) side of the backend: the league authority creates seasons, finalizes them and pays
// sponsor prizes; the backend also reads SquadCommit accounts to confirm a manager's on-chain lock.
// Instructions are encoded by hand (Anchor discriminator + borsh args) to keep the backend dependency-light.

import { createHash } from 'node:crypto'
import {
  address,
  appendTransactionMessageInstructions,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  createTransactionMessage,
  getAddressEncoder,
  getBase58Decoder,
  getBase58Encoder,
  getProgramDerivedAddress,
  getSignatureFromTransaction,
  pipe,
  sendAndConfirmTransactionFactory,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
  AccountRole,
  type Address,
  type Instruction,
  type KeyPairSigner,
} from '@solana/kit'

export const PROGRAM_ID = address(process.env.FANTAIL_PROGRAM_ID ?? 'DaUTpxayNe54yjr67qFovZLThjtdPSx2ArXc1D1hA2j6')
export const RPC_URL = process.env.SOLANA_RPC_URL ?? 'https://api.devnet.solana.com'
export const MAINNET_RPC_URL = process.env.SOLANA_MAINNET_RPC_URL ?? 'https://api.mainnet-beta.solana.com'
const SYSTEM = address('11111111111111111111111111111111')
const TOKEN = address('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')

export const rpc = createSolanaRpc(RPC_URL)
const rpcSubs = createSolanaRpcSubscriptions(RPC_URL.replace('https', 'wss').replace('http', 'ws'))
const sendAndConfirm = sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions: rpcSubs })

export const explorer = (kind: 'tx' | 'address', id: string) => `https://explorer.solana.com/${kind}/${id}?cluster=devnet`

let authority: KeyPairSigner | null = null
/** League authority from FANTAIL_AUTHORITY_SECRET (JSON byte array or base58). Never logged. */
export async function getAuthority(): Promise<KeyPairSigner | null> {
  if (authority) return authority
  const raw = process.env.FANTAIL_AUTHORITY_SECRET
  if (!raw) return null
  const bytes = raw.trim().startsWith('[') ? Uint8Array.from(JSON.parse(raw)) : getBase58Encoder().encode(raw.trim())
  authority = await createKeyPairSignerFromBytes(bytes as Uint8Array)
  return authority
}

const disc = (name: string) => createHash('sha256').update(`global:${name}`).digest().subarray(0, 8)
const u64 = (n: number | bigint) => {
  const b = Buffer.alloc(8)
  b.writeBigUInt64LE(BigInt(n))
  return b
}
const i64 = (n: number | bigint) => {
  const b = Buffer.alloc(8)
  b.writeBigInt64LE(BigInt(n))
  return b
}
const enc = getAddressEncoder()

export async function seasonPda(chainId: number): Promise<Address> {
  const [pda] = await getProgramDerivedAddress({ programAddress: PROGRAM_ID, seeds: [Buffer.from('season'), u64(chainId)] })
  return pda
}
export async function squadPda(season: Address, manager: Address): Promise<Address> {
  const [pda] = await getProgramDerivedAddress({ programAddress: PROGRAM_ID, seeds: [Buffer.from('squad'), enc.encode(season), enc.encode(manager)] })
  return pda
}
export async function vaultPda(season: Address): Promise<Address> {
  const [pda] = await getProgramDerivedAddress({ programAddress: PROGRAM_ID, seeds: [Buffer.from('vault'), enc.encode(season)] })
  return pda
}

async function send(signer: KeyPairSigner, ixs: Instruction[]): Promise<string> {
  const { value: bh } = await rpc.getLatestBlockhash().send()
  const tx = await pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(signer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(bh, m),
    (m) => appendTransactionMessageInstructions(ixs, m),
    (m) => signTransactionMessageWithSigners(m),
  )
  await sendAndConfirm(tx as any, { commitment: 'confirmed' })
  return getSignatureFromTransaction(tx)
}

export async function createSeasonOnChain(chainId: number, lockTs: number, endTs: number) {
  const auth = await getAuthority()
  if (!auth) throw new Error('FANTAIL_AUTHORITY_SECRET not set')
  const season = await seasonPda(chainId)
  const data = Buffer.concat([disc('create_season'), u64(chainId), i64(lockTs), i64(endTs)])
  const tx = await send(auth, [
    {
      programAddress: PROGRAM_ID,
      accounts: [
        { address: auth.address, role: AccountRole.WRITABLE_SIGNER, signer: auth } as any,
        { address: season, role: AccountRole.WRITABLE },
        { address: SYSTEM, role: AccountRole.READONLY },
      ],
      data,
    },
  ])
  return { season, tx }
}

export async function finalizeOnChain(chainId: number, resultsHashHex: string) {
  const auth = await getAuthority()
  if (!auth) throw new Error('FANTAIL_AUTHORITY_SECRET not set')
  const season = await seasonPda(chainId)
  const data = Buffer.concat([disc('finalize'), Buffer.from(resultsHashHex, 'hex')])
  return send(auth, [
    {
      programAddress: PROGRAM_ID,
      accounts: [
        { address: auth.address, role: AccountRole.READONLY_SIGNER, signer: auth } as any,
        { address: season, role: AccountRole.WRITABLE },
      ],
      data,
    },
  ])
}

export async function payPrizeOnChain(chainId: number, winnerToken: Address, amount: bigint) {
  const auth = await getAuthority()
  if (!auth) throw new Error('FANTAIL_AUTHORITY_SECRET not set')
  const season = await seasonPda(chainId)
  const data = Buffer.concat([disc('pay_prize'), u64(amount)])
  return send(auth, [
    {
      programAddress: PROGRAM_ID,
      accounts: [
        { address: auth.address, role: AccountRole.READONLY_SIGNER, signer: auth } as any,
        { address: season, role: AccountRole.WRITABLE },
        { address: await vaultPda(season), role: AccountRole.WRITABLE },
        { address: winnerToken, role: AccountRole.WRITABLE },
        { address: TOKEN, role: AccountRole.READONLY },
      ],
      data,
    },
  ])
}

/** Read a SquadCommit account; returns the committed hash (hex) and time, or null if absent. */
export async function readSquadCommit(chainId: number, manager: string): Promise<{ hash: string; committedAt: number; transfersUsed: number } | null> {
  const season = await seasonPda(chainId)
  const pda = await squadPda(season, address(manager))
  const acc = await rpc.getAccountInfo(pda, { encoding: 'base64', commitment: 'confirmed' }).send()
  if (!acc.value) return null
  const data = Buffer.from(acc.value.data[0], 'base64')
  // 8 discriminator + 32 season + 32 manager + 32 hash + 8 committed_at + 1 transfers_used + 1 bump
  return {
    hash: data.subarray(72, 104).toString('hex'),
    committedAt: Number(data.readBigInt64LE(104)),
    transfersUsed: data[112],
  }
}

/** Read a Season account (funded / paid / finalized) for the prize screen. */
export async function readSeason(chainId: number) {
  const pda = await seasonPda(chainId)
  const acc = await rpc.getAccountInfo(pda, { encoding: 'base64', commitment: 'confirmed' }).send()
  if (!acc.value) return null
  const d = Buffer.from(acc.value.data[0], 'base64')
  const b58 = getBase58Decoder()
  // 8 disc, 8 id, 32 authority, 32 sponsor, 32 prize_mint, 8 lock, 8 end, 32 hash, 1 finalized, 8 funded, 8 paid, 4 squads, 1 bump
  let o = 8 + 8
  const authority = b58.decode(d.subarray(o, (o += 32)))
  const sponsor = b58.decode(d.subarray(o, (o += 32)))
  const prizeMint = b58.decode(d.subarray(o, (o += 32)))
  const lockTs = Number(d.readBigInt64LE(o)); o += 8
  const endTs = Number(d.readBigInt64LE(o)); o += 8
  const resultsHash = d.subarray(o, (o += 32)).toString('hex')
  const finalized = d[o] === 1; o += 1
  const funded = d.readBigUInt64LE(o).toString(); o += 8
  const paid = d.readBigUInt64LE(o).toString(); o += 8
  const squads = d.readUInt32LE(o)
  return { pda, authority, sponsor, prizeMint, lockTs, endTs, resultsHash, finalized, funded, paid, squads }
}
