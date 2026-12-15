// Wallet helpers on top of Mobile Wallet Adapter (wallet-ui). Connect, SIWS sign-in for the Seeker check,
// and the on-chain squad lock.
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { address } from '@solana/kit'
import { fromByteArray } from 'react-native-quick-base64'
import { api } from './api'
import { commitSquadInstruction, sendWithWallet } from './program'

export function useWallet() {
  const w = useMobileWallet()
  // Development builds only: EXPO_PUBLIC_DEV_VIEW_AS shows a wallet's screens read-only on an emulator with no wallet app.
  // Release builds ignore it (__DEV__ is false), and it never signs anything.
  const viewAs = __DEV__ ? (process.env.EXPO_PUBLIC_DEV_VIEW_AS ?? null) : null
  const addr = w.account?.address?.toString() ?? viewAs

  async function ensureConnected() {
    if (w.account) return w.account.address.toString()
    const acc = await w.connect()
    return acc.address.toString()
  }

  /** Lock a squad: backend validates and hashes it, the wallet signs commit_squad on devnet, backend checks it. */
  async function lockSquad(seasonId: string, tokens: string[], captain: string) {
    const manager = await ensureConnected()
    const prep = await api.prepareSquad(seasonId, { manager, tokens, captain })
    const tx = await sendWithWallet(w as any, (signer) => commitSquadInstruction(signer, address(prep.seasonAddress), prep.hash))
    const done = await api.confirmSquad(seasonId, { manager, tx })
    return { tx, explorer: done.explorer }
  }

  /** Sign In With Solana, then the backend checks the Seeker Genesis Token on mainnet. */
  async function verifySeeker() {
    const { nonce } = await api.nonce()
    const out = await w.signIn({
      domain: 'fantail-api.vercel.app',
      statement: 'Sign in to Fantail to unlock Seeker prize leagues. This does not move any funds.',
      uri: 'https://fantail-api.vercel.app',
      nonce,
    } as any)
    return api.verify({
      address: out.account.address.toString(),
      signedMessage: fromByteArray(out.signedMessage as Uint8Array),
      signature: fromByteArray(out.signature as Uint8Array),
    })
  }

  return { ...w, address: addr, ensureConnected, lockSquad, verifySeeker }
}
