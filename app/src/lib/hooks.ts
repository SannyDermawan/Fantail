import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { rememberWallet } from '../features/notify/background'
import { api } from './api'
import { useWallet } from './wallet'

export function useLeagues() {
  return useQuery({ queryKey: ['leagues'], queryFn: api.leagues, refetchInterval: 60_000 })
}

export function useMe() {
  const { address } = useWallet()
  useEffect(() => {
    if (address) rememberWallet(address).catch(() => {})
  }, [address])
  return useQuery({ queryKey: ['me', address], queryFn: () => api.me(address!), enabled: !!address, refetchInterval: 60_000 })
}

/** The divisions season to draft for: the next one to lock, or the newest one if all are locked. */
export function useMainSeason() {
  const q = useLeagues()
  const seasons = q.data?.leagues ?? []
  const now = Date.now() / 1000
  const divisions = seasons.filter((s) => s.kind === 'divisions')
  const main = divisions.filter((s) => s.lockTs > now).sort((a, b) => a.lockTs - b.lockTs)[0] ?? divisions.sort((a, b) => b.lockTs - a.lockTs)[0]
  // The season being played right now (locked, not finished), for the table and live views.
  const live = divisions.filter((s) => s.lockTs <= now && now < s.endTs).sort((a, b) => b.lockTs - a.lockTs)[0]
  return { ...q, main, live, seasons, tiers: q.data?.tiers ?? [] }
}

/** The wallet's squad that is scoring right now, newest first; null before its first season locks. */
export function runningEntry<E extends { kind: string; lockTs: number; endTs: number }>(entries: E[] | undefined): E | null {
  const now = Date.now() / 1000
  return (entries ?? []).filter((e) => e.kind === 'divisions' && e.lockTs <= now && now < e.endTs).sort((a, b) => b.lockTs - a.lockTs)[0] ?? null
}
