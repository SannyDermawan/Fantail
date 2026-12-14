// Sponsored prize leagues: a sponsor funds a devnet escrow, Seeker owners play free, the top manager is paid by the program.
import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { Linking, ScrollView, Text, View } from 'react-native'
import { api } from '../lib/api'
import { useMe } from '../lib/hooks'
import { IconLock, IconTrophy } from '../ui/icons'
import { Attribution, Button, Chip, Press, Skeleton } from '../ui/kit'
import { ScreenHeader } from '../ui/screen-header'
import { color, font, fmtUsd, type } from '../ui/theme'

export default function Prizes() {
  const q = useQuery({ queryKey: ['sponsors'], queryFn: api.sponsors })
  const me = useMe()
  const sgt = !!me.data?.manager?.sgt
  const leagues: any[] = q.data?.leagues ?? []
  const now = Date.now() / 1000

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ScreenHeader title="Prize leagues" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}>
        <Text style={[type.body, { color: color.text2 }]}>
          A project or community funds the prize up front into an escrow account owned by the Fantail program. Entry is free. Prizes here are devnet test tokens with no cash value.
        </Text>
        {q.isLoading ? <Skeleton w="100%" h={220} r={20} /> : null}
        {!q.isLoading && !leagues.length ? <Text style={[type.body, { color: color.text2 }]}>No prize league is open right now. Divisions are always on.</Text> : null}
        {leagues.map((l) => {
          const s = l.season
          const open = s.lockTs > now
          const picks = Object.entries(l.communityPicks as Record<string, number>).sort((a, b) => b[1] - a[1]).slice(0, 3)
          return (
            <View key={s.id} style={{ borderRadius: 22, backgroundColor: color.surface1, borderWidth: 2, borderColor: color.ink, padding: 18, gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <IconTrophy size={26} />
                <View style={{ flex: 1 }}>
                  <Text style={type.ticker}>{s.name}</Text>
                  <Text style={type.label}>Sponsored by {s.sponsor?.name}</Text>
                </View>
                <Chip label={open ? 'Draft open' : s.finalized ? 'Finished' : 'Live'} tone={open ? 'gold' : 'neutral'} />
              </View>
              <View style={{ backgroundColor: color.surface2, borderRadius: 16, padding: 14 }}>
                <Text style={type.label}>Prize in escrow</Text>
                <Text style={{ fontFamily: font.display, fontSize: 34, color: color.gold }}>{s.sponsor?.prizeLabel}</Text>
                <Text style={type.micro}>
                  {l.chain && l.chain.funded !== "0" ? `${(Number(l.chain.funded) / 1e6).toLocaleString("en-US")} funded, ${(Number(l.chain.paid) / 1e6).toLocaleString("en-US")} paid out, on devnet` : "Escrow not funded yet"}
                  {q.data?.skrUsd ? `  ·  SKR on mainnet today ${fmtUsd(q.data.skrUsd)} (CoinGecko)` : ''}
                </Text>
                {l.vaultExplorer ? (
                  <Press onPress={() => Linking.openURL(l.vaultExplorer)} style={{ marginTop: 8 }}>
                    <Text style={{ fontFamily: font.bodyMedium, fontSize: 13, color: color.text, textDecorationLine: 'underline' }}>Check the escrow on Solana Explorer</Text>
                  </Press>
                ) : null}
              </View>
              <Text style={type.label}>
                {l.managers} Seeker {l.managers === 1 ? 'manager' : 'managers'} entered.
                {picks.length ? ` Most picked: ${picks.map(([sym, n]) => `${sym} (${n})`).join(', ')}.` : ''}
              </Text>
              {s.sgtOnly && !sgt ? (
                <Button label="Verify Seeker to enter" variant="dark" icon={<IconLock size={18} />} onPress={() => router.push('/me')} />
              ) : open ? (
                <Button label="Draft for this cup" onPress={() => router.push(`/draft/${s.id}`)} />
              ) : null}
            </View>
          )
        })}
        <View style={{ borderRadius: 18, backgroundColor: color.surface2, borderWidth: 2, borderColor: color.ink, padding: 16, gap: 6 }}>
          <Text style={type.ticker}>Run a league for your community</Text>
          <Text style={[type.body, { color: color.text2 }]}>
            Sponsors pick the token category and fund the prize into escrow. Their own token is left out of the pool so nobody can pump it for points.
          </Text>
        </View>
        <Attribution />
      </ScrollView>
    </View>
  )
}
