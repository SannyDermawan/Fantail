// Home: the game lobby. One focal point, the stadium and the Draft button; everything else stays quiet.
// Top resource bar, manager banner with the season goal, the floating stadium under a season ribbon,
// Draft and Duel, and a row of mode slots.
import { useQueryClient } from '@tanstack/react-query'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { RefreshControl, ScrollView, Text, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useMainSeason, useMe } from '../../lib/hooks'
import { useWallet } from '../../lib/wallet'
import { useNow } from '../../ui/countdown'
import { FloatingArt, GBar, GText, GameBackground, GameButton, Panel, Pill, Ribbon, Sink, TimerChip, art, g } from '../../ui/game'
import { font } from '../../ui/theme'

const TIER = ['', 'Premier', 'Championship', 'League One']
const TIER_SHORT = ['', 'Premier', 'Champ', 'League 1']

export default function Home() {
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const qc = useQueryClient()
  const { main, seasons, refetch, isRefetching, isLoading, error } = useMainSeason()
  const me = useMe()
  const wallet = useWallet()
  const now = useNow(30_000) // the timer chip ticks on its own

  const myMain = me.data?.entries.find((e) => e.season === main?.id)
  const tier = me.data?.manager?.tier ?? 3
  const cup = seasons.filter((s) => s.kind === 'sponsored').sort((a, b) => b.lockTs - a.lockTs)[0]
  const locked = main ? main.lockTs <= now : false
  const score = myMain ? `${myMain.team > 0 ? '+' : ''}${myMain.team.toFixed(1)}` : '0.0'
  const name = wallet.address ? `${wallet.address.slice(0, 4)}…${wallet.address.slice(-4)}` : 'Guest manager'
  const of = myMain?.of ?? 20
  const goal = myMain?.rank ? (of - myMain.rank + 1) / of : 0
  // The lobby fits one screen: the stadium takes the height the rest leaves.
  const heroSize = Math.max(200, Math.min(width - 30, 380, height - insets.top - insets.bottom - 560))
  const ribbonW = Math.min(width - 60, 330)

  const draft = () => {
    if (!main) return
    if (myMain) router.push('/team')
    else if (!locked) router.push(`/draft/${main.id}`)
    else router.push('/table')
  }
  const title = isLoading ? 'Loading…' : error ? 'Server offline' : main ? main.name : 'Next season soon'

  return (
    <View style={{ flex: 1 }}>
      <GameBackground />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 6, paddingBottom: 12, paddingHorizontal: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch(); qc.invalidateQueries({ queryKey: ['me'] }) }} tintColor="#fff" colors={[g.blue]} />}
      >
        {/* Resource bar */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pill icon={art.badge} value={TIER_SHORT[tier]} onPress={() => router.push('/table')} />
          <Pill icon={art.trophy} value={score} color={myMain ? (myMain.team >= 0 ? '#7CFFA4' : '#FF9AA5') : g.text} onPress={() => router.push(myMain ? '/team' : '/rules')} />
          <Pill icon={art.robot} value={cup ? cup.name : 'Cup'} onPress={() => router.push('/prizes')} />
        </View>

        {/* Manager banner with the season goal */}
        <Sink onPress={() => (wallet.address ? router.push('/me') : wallet.ensureConnected().catch(() => {}))} lip={2} style={{ marginTop: 10 }}>
          <Panel style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, paddingLeft: 7, paddingRight: 12, gap: 10 }}>
            <View style={{ width: 50, height: 50, borderRadius: 11, backgroundColor: g.navy, borderWidth: 2, borderColor: g.ink, alignItems: 'center', justifyContent: 'center' }}>
              <Image source={art.helmet} style={{ width: 44, height: 44 }} contentFit="contain" />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <GText size={19} numberOfLines={1}>{name}</GText>
                <Text style={{ fontFamily: font.bodySemi, fontSize: 12, color: g.text2 }}>{TIER[tier]}</Text>
              </View>
              <GBar value={goal} />
              <Text style={{ fontFamily: font.bodySemi, fontSize: 11.5, color: g.text2 }} numberOfLines={1}>
                {!wallet.address ? 'Tap to connect a wallet' : myMain?.rank ? `Rank ${myMain.rank} of ${of}. Top 3 move up a division.` : 'Season goal: draft 5 tokens, finish top 3'}
              </Text>
            </View>
          </Panel>
        </Sink>

        {/* Focal point: the stadium, its season ribbon and the countdown */}
        <View style={{ alignItems: 'center', marginTop: 6 }}>
          <Sink onPress={() => router.push('/table')} lip={3}>
            <FloatingArt source={art.hero} size={heroSize} />
          </Sink>
          <View style={{ marginTop: -24, alignItems: 'center' }}>
            <Ribbon title={title} width={ribbonW} />
            {main ? <View style={{ marginTop: 2 }}><TimerChip label={!locked ? 'Locks in' : 'Ends in'} to={!locked ? main.lockTs : main.endTs} done="Final whistle" /></View> : null}
          </View>
        </View>

        {/* Main actions: Draft leads, Duel follows */}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          <GameButton label={myMain ? 'My team' : locked ? 'Table' : 'Draft'} sub={myMain ? undefined : !locked ? 'Pick 5 tokens' : undefined} icon={art.swords} onPress={draft} tone="green" shine style={{ flex: 1.55 }} />
          <GameButton label="Duel" icon={art.boots} onPress={() => router.push('/duels')} tone="blue" style={{ flex: 1 }} />
        </View>

        {/* Mode slots */}
        <View style={{ flexDirection: 'row', gap: 7, marginTop: 14 }}>
          <Slot top="Real week" icon={art.camera} label="Replay" onPress={() => router.push('/replay')} />
          <Slot top={cup?.sgtOnly ? 'Seeker only' : 'Sponsored'} icon={art.robot} label="Cup" onPress={() => router.push('/prizes')} />
          <Slot top="Divisions" icon={art.scroll} label="Table" onPress={() => router.push('/table')} />
          <Slot top="How to" icon={art.book} label="Rules" onPress={() => router.push('/rules')} />
        </View>

        <Text style={{ fontFamily: font.bodyMedium, fontSize: 11, color: g.text2, textAlign: 'center', marginTop: 12 }}>
          {main
            ? `${main.humans ?? 0} ${(main.humans ?? 0) === 1 ? 'player' : 'players'} and ${Math.max(0, (main.managers ?? 0) - (main.humans ?? 0))} BOT managers this season. Data by CoinGecko and GeckoTerminal.`
            : 'Data by CoinGecko and GeckoTerminal.'}
        </Text>
      </ScrollView>
    </View>
  )
}

function Slot({ top, icon, label, onPress }: { top: string; icon: number; label: string; onPress: () => void }) {
  return (
    <Sink onPress={onPress} lip={3} style={{ flex: 1 }}>
      <Panel style={{ height: 96, alignItems: 'center', paddingBottom: 4, justifyContent: 'space-between' }}>
        <View style={{ alignSelf: 'stretch', backgroundColor: '#0A1D57', paddingVertical: 2, alignItems: 'center', borderBottomWidth: 1.5, borderBottomColor: g.ink }}>
          <Text style={{ fontFamily: font.bodySemi, fontSize: 10, color: '#C7D9FF' }} numberOfLines={1}>{top}</Text>
        </View>
        <Image source={icon} style={{ width: 44, height: 44 }} contentFit="contain" />
        <GText size={14} numberOfLines={1}>{label}</GText>
      </Panel>
    </Sink>
  )
}
