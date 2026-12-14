// Me: wallet, Seeker Genesis Token status, division and season history, Pro (coming soon).
import { useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { askNotificationPermission, checkAndNotify } from '../../features/notify/background'
import { useMe } from '../../lib/hooks'
import { useWallet } from '../../lib/wallet'
import { IconChevron, IconDown, IconUp } from '../../ui/icons'
import { Button, Chip, Press } from '../../ui/kit'
import { color, font, radius, type } from '../../ui/theme'

const TIER = ['', 'Premier', 'Championship', 'League One']

export default function Me() {
  const insets = useSafeAreaInsets()
  const wallet = useWallet()
  const me = useMe()
  const qc = useQueryClient()
  const [sgtMsg, setSgtMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const m = me.data?.manager

  async function verify() {
    setBusy(true)
    setSgtMsg(null)
    try {
      const r = await wallet.verifySeeker()
      setSgtMsg(r.sgt ? 'Seeker verified. Prize leagues are open to you.' : (r.reason ?? 'No Seeker Genesis Token found.'))
      qc.invalidateQueries({ queryKey: ['me'] })
    } catch (e) {
      setSgtMsg((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.bg }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32, gap: 14 }}>
      <Text style={type.title}>Me</Text>
      {!wallet.address ? (
        <View style={{ gap: 12 }}>
          <Text style={[type.body, { color: color.text2 }]}>Connect a Solana wallet to draft, lock squads and climb divisions. Fantail is free to play and runs on devnet.</Text>
          <Button label="Connect wallet" onPress={() => wallet.ensureConnected().catch(() => {})} />
        </View>
      ) : (
        <>
          <Card>
            <Text style={type.label}>Wallet</Text>
            <Text style={[type.stat, { marginTop: 4 }]} selectable>
              {wallet.address ? `${wallet.address.slice(0, 6)}…${wallet.address.slice(-6)}` : ''}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <Chip label={m ? TIER[m.tier] : 'League One'} tone="gold" />
              <Chip label="Devnet" />
            </View>
            <Press onPress={() => wallet.disconnect()} style={{ marginTop: 12 }}>
              <Text style={{ fontFamily: font.bodyMedium, fontSize: 13, color: color.text2, textDecorationLine: 'underline' }}>Disconnect</Text>
            </Press>
          </Card>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={type.ticker}>Seeker owner</Text>
              {m?.sgt ? <Chip label="Verified" tone="up" /> : <Chip label="Not verified" />}
            </View>
            <Text style={[type.body, { color: color.text2, marginTop: 6 }]}>
              Prize leagues are for Seeker owners: one Seeker Genesis Token unlocks one wallet, so nobody can enter a prize league with a hundred accounts. Divisions, duels and replay stay open to everyone.
            </Text>
            {!m?.sgt ? <Button label="Verify my Seeker" variant="dark" loading={busy} style={{ marginTop: 12 }} onPress={verify} /> : null}
            {sgtMsg ? <Text style={{ fontFamily: font.bodyMedium, fontSize: 13, color: m?.sgt ? color.up : color.text2, marginTop: 8 }}>{sgtMsg}</Text> : null}
          </Card>

          <Card>
            <Text style={type.ticker}>Season history</Text>
            {m?.history.length ? (
              m.history
                .slice()
                .reverse()
                .map((h) => (
                  <View key={h.season} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 40 }}>
                    <Text style={type.body}>Season {h.season.replace('s', '')}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={type.stat}>#{h.rank}</Text>
                      {h.move === 'up' ? <IconUp /> : h.move === 'down' ? <IconDown /> : null}
                    </View>
                  </View>
                ))
            ) : (
              <Text style={[type.body, { color: color.text2, marginTop: 6 }]}>Your first season is under way. Finish top 3 to move up a division.</Text>
            )}
          </Card>
        </>
      )}

      <Card>
        <Text style={type.ticker}>Alerts</Text>
        <Text style={[type.body, { color: color.text2, marginTop: 6 }]}>One hour before lock, when your captain moves 15%, when a token in your squad rugs, and when you go up or down.</Text>
        <Button label="Turn on alerts" variant="dark" style={{ marginTop: 12 }} onPress={() => askNotificationPermission().then(() => checkAndNotify()).catch(() => {})} />
      </Card>

      <Press onPress={() => router.push('/pro')} style={{ borderRadius: 18, padding: 18, backgroundColor: color.surface2, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderColor: color.ink }}>
        <View style={{ flex: 1 }}>
          <Text style={type.ticker}>Fantail Pro</Text>
          <Text style={type.label}>Deeper CoinGecko stats, more private leagues. Coming soon.</Text>
        </View>
        <IconChevron />
      </Press>
      <Press onPress={() => router.push('/rules')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
        <Text style={[type.body, { color: color.text2, flex: 1 }]}>Rules and scoring</Text>
        <IconChevron />
      </Press>
    </ScrollView>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return <View style={{ borderRadius: 18, backgroundColor: color.surface1, padding: 16, borderWidth: 2, borderColor: color.ink }}>{children}</View>
}
