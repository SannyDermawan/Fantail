// Fantail program instructions built by hand (Anchor discriminator + args), signed and sent through
// Mobile Wallet Adapter. The wallet is the only signer and the fee payer.
import {
  AccountRole,
  address,
  appendTransactionMessageInstruction,
  assertIsTransactionMessageWithSingleSendingSigner,
  createTransactionMessage,
  getAddressEncoder,
  getBase58Decoder,
  getProgramDerivedAddress,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signAndSendTransactionMessageWithSigners,
  signature,
  type Address,
  type Instruction,
  type TransactionSigner,
} from '@solana/kit'
import {
  createRecentSignatureConfirmationPromiseFactory,
  getTimeoutPromise,
  waitForRecentTransactionConfirmationUntilTimeout,
} from '@solana/transaction-confirmation'
import { AppState } from 'react-native'

export const PROGRAM_ID = address('DaUTpxayNe54yjr67qFovZLThjtdPSx2ArXc1D1hA2j6')
const SYSTEM = address('11111111111111111111111111111111')
const COMMIT_SQUAD = Uint8Array.from([172, 175, 182, 215, 206, 90, 205, 62])

const hexToBytes = (hex: string) => Uint8Array.from(hex.match(/../g)!.map((b) => parseInt(b, 16)))

export async function squadPda(season: Address, manager: Address) {
  const enc = getAddressEncoder()
  const [pda] = await getProgramDerivedAddress({
    programAddress: PROGRAM_ID,
    seeds: [new TextEncoder().encode('squad'), enc.encode(season), enc.encode(manager)],
  })
  return pda
}

export async function commitSquadInstruction(manager: TransactionSigner, season: Address, hashHex: string): Promise<Instruction> {
  const data = new Uint8Array(8 + 32)
  data.set(COMMIT_SQUAD, 0)
  data.set(hexToBytes(hashHex), 8)
  return {
    programAddress: PROGRAM_ID,
    accounts: [
      { address: manager.address, role: AccountRole.WRITABLE_SIGNER, signer: manager } as any,
      { address: season, role: AccountRole.WRITABLE },
      { address: await squadPda(season, manager.address), role: AccountRole.WRITABLE },
      { address: SYSTEM, role: AccountRole.READONLY },
    ],
    data,
  }
}

/** Sign and send one instruction through MWA and wait for confirmation. Mirrors the template's helper. */
export async function sendWithWallet(
  wallet: { client: any; getTransactionSigner: (a: Address, slot: bigint) => TransactionSigner; account: { address: Address } },
  build: (signer: TransactionSigner) => Promise<Instruction>,
) {
  const {
    context: { slot },
    value: latestBlockhash,
  } = await wallet.client.rpc.getLatestBlockhash().send()
  const signer = wallet.getTransactionSigner(wallet.account.address, slot)
  const ix = await build(signer)
  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(signer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, m),
    (m) => appendTransactionMessageInstruction(ix, m),
  )
  assertIsTransactionMessageWithSingleSendingSigner(message)
  const sig = signature(getBase58Decoder().decode(await signAndSendTransactionMessageWithSigners(message)))
  // Android blocks network access while the wallet is in front, so wait until this app is back.
  if (AppState.currentState !== 'active') {
    await new Promise<void>((resolve) => {
      const sub = AppState.addEventListener('change', (s) => {
        if (s === 'active') {
          sub.remove()
          resolve()
        }
      })
    })
  }
  await waitForRecentTransactionConfirmationUntilTimeout({
    commitment: 'confirmed',
    getRecentSignatureConfirmationPromise: createRecentSignatureConfirmationPromiseFactory(wallet.client),
    getTimeoutPromise,
    signature: sig,
  })
  return sig as string
}
