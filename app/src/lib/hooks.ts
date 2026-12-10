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

/** The weekly divisions season currently open or running. */
export function useMainSeason() {
  const q = useLeagues()
  const seasons = q.data?.leagues ?? []
  const main = seasons.filter((s) => s.kind === 'divisions').sort((a, b) => b.lockTs - a.lockTs)[0]
  // The season being played right now (locked, not finished), for the table and live views.
  const now = Date.now() / 1000
  const live = seasons.filter((s) => s.kind === 'divisions' && s.lockTs <= now && now < s.endTs).sort((a, b) => b.lockTs - a.lockTs)[0]
  return { ...q, main, live, seasons, tiers: q.data?.tiers ?? [] }
}
