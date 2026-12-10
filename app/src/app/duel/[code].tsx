// One duel: two managers, same league, live head-to-head score.
import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { api } from '../../lib/api'
import { useWallet } from '../../lib/wallet'
import { AnimatedNumber, Button, Chip, haptic, Skeleton } from '../../ui/kit'
import { ScreenHeader } from '../../ui/screen-header'
import { color, font, signColor, type } from '../../ui/theme'

const short = (a: string) => (a.length > 12 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a)

export default function Duel() {
  const { code } = useLocalSearchParams<{ code: string }>()
  const wallet = useWallet()
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const q = useQuery({ queryKey: ['duel', code], queryFn: () => api.duel(code!), refetchInterval: 60_000 })
  const d = q.data

  async function accept() {
    setBusy(true)
    setErr(null)
    try {
      const me = await wallet.ensureConnected()
      await api.joinDuel(code!, me)
      haptic.success()
      q.refetch()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const a = d?.sideA
  const b = d?.sideB
  const leader = a?.score != null && b?.score != null && a.score !== b.score ? (a.score > b.score ? 'a' : 'b') : null
  const mine = wallet.address && (d?.a === wallet.address || d?.b === wallet.address)

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ScreenHeader title={`Duel ${code}`} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        {q.isLoading ? (
          <Skeleton w="100%" h={180} r={20} />
        ) : q.error ? (
          <Text style={[type.body, { color: color.text2 }]}>{(q.error as Error).message}</Text>
        ) : d ? (
          <>
            <Text style={type.label}>{d.season?.name}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Side name={a?.name ? short(a.name) : '—'} score={a?.score ?? null} lead={leader === 'a'} you={d.a === wallet.address} />
              <Side name={b ? short(b.name) : 'Waiting'} score={b?.score ?? null} lead={leader === 'b'} you={d.b === wallet.address} />
            </View>
            <Text style={[type.label, { textAlign: 'center' }]}>
              {!b ? 'Send the code to a friend. They need a locked squad in this league.' : a?.score == null || b?.score == null ? 'Scores start after lock.' : 'Live score updates every hour. Captain counts double.'}
            </Text>
            {!b && !mine ? <Button label="Accept duel" loading={busy} onPress={accept} /> : null}
            {err ? <Text style={{ fontFamily: font.bodyMedium, fontSize: 13, color: color.down }}>{err}</Text> : null}
          </>
        ) : null}
      </ScrollView>
    </View>
  )
}

function Side({ name, score, lead, you }: { name: string; score: number | null; lead: boolean; you: boolean }) {
  return (
    <View style={{ flex: 1, borderRadius: 20, padding: 16, backgroundColor: color.surface1, borderWidth: lead ? 1.5 : 1, borderColor: lead ? color.gold : '#FFFFFF0D', gap: 8, minHeight: 150 }}>
      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
        <Text style={[type.ticker, { flexShrink: 1 }]} numberOfLines={1}>
          {name}
        </Text>
        {you ? <Chip label="You" tone="gold" /> : null}
      </View>
      {score == null ? (
        <Text style={[type.hero, { fontSize: 44, color: color.text3 }]}>–</Text>
      ) : (
        <AnimatedNumber value={score} suffix="" style={[type.hero, { fontSize: 44, color: signColor(score) }]} />
      )}
      {lead ? <Text style={{ fontFamily: font.bodySemi, fontSize: 13, color: color.gold }}>Leading</Text> : null}
    </View>
  )
}
