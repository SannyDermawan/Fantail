// Home: the game lobby. One focal point, the stadium and the Draft button; everything else stays quiet.
// Top resource bar, manager banner with the season goal, the floating stadium under a season ribbon,
// Draft and Duel, and a row of mode slots.
import { useQueryClient } from '@tanstack/react-query'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { RefreshControl, ScrollView, Text, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { runningEntry, useMainSeason, useMe } from '../../lib/hooks'
import { useWallet } from '../../lib/wallet'
import { useNow } from '../../ui/countdown'
import { FloatingArt, GBar, GText, GameButton, ModeCard, Panel, Pill, Scarf, Sink, TimerChip, art, g } from '../../ui/game'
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
  // Score and rank come from the squad that is playing now, even while the next draft is open.
  const playing = runningEntry(me.data?.entries) ?? myMain
  const tier = me.data?.manager?.tier ?? 3
  const cup = seasons.filter((s) => s.kind === 'sponsored').sort((a, b) => b.lockTs - a.lockTs)[0]
  const locked = main ? main.lockTs <= now : false
  const score = playing ? `${playing.team > 0 ? '+' : ''}${playing.team.toFixed(1)}` : '0.0'
  const name = wallet.address ? `${wallet.address.slice(0, 4)}…${wallet.address.slice(-4)}` : 'Guest manager'
  const of = playing?.of ?? 20
  const goal = playing?.rank ? (of - playing.rank + 1) / of : 0
  // The lobby fits one screen: the stadium takes the height the rest leaves.
  const heroSize = Math.max(200, Math.min(width - 30, 380, height - insets.top - insets.bottom - 515))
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
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 6, paddingBottom: 12, paddingHorizontal: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch(); qc.invalidateQueries({ queryKey: ['me'] }) }} tintColor="#fff" colors={[g.blue]} />}
      >
        {/* Resource bar on a dark slab that runs under the status bar */}
        <View style={{ flexDirection: 'row', gap: 8, backgroundColor: g.bar, marginHorizontal: -12, marginTop: -6, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 8, borderBottomWidth: 2, borderBottomColor: g.ink }}>
          <Pill icon={art.badge} value={TIER_SHORT[tier]} onPress={() => router.push('/table')} />
          <Pill icon={art.trophy} value={score} color={playing ? (playing.team >= 0 ? '#7CFFA4' : '#FF9AA5') : g.text} onPress={() => router.push(playing ? '/team' : '/rules')} />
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
                {!wallet.address ? 'Tap to connect a wallet' : playing?.rank ? `Rank ${playing.rank} of ${of}. Top 3 move up a division.` : playing ? 'Squad set. Scores start at kick-off.' : 'Season goal: draft 5 tokens, finish top 3'}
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
            <Scarf title={title} width={ribbonW} />
            {main ? <View style={{ marginTop: 2 }}><TimerChip label={!locked ? 'Locks in' : 'Ends in'} to={!locked ? main.lockTs : main.endTs} done="Final whistle" /></View> : null}
          </View>
        </View>

        {/* Main actions: Draft leads, Duel follows */}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          <GameButton label={myMain ? 'My team' : locked ? 'Table' : 'Draft'} sub={myMain ? undefined : !locked ? 'Pick 5 tokens' : undefined} icon={art.swords} onPress={draft} tone="green" face="pitch" shine style={{ flex: 1.55 }} />
          <GameButton label="Duel" icon={art.boots} onPress={() => router.push('/duels')} tone="blue" style={{ flex: 1 }} />
        </View>

        {/* Modes as collector cards */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
          <ModeCard tone="blue" icon={art.camera} label="Replay" onPress={() => router.push('/replay')} />
          <ModeCard tone="gold" icon={art.robot} label="Cup" onPress={() => router.push('/prizes')} />
          <ModeCard tone="blue" icon={art.scroll} label="Table" onPress={() => router.push('/table')} />
          <ModeCard tone="blue" icon={art.book} label="Rules" onPress={() => router.push('/rules')} />
        </View>

      </ScrollView>
    </View>
  )
}
