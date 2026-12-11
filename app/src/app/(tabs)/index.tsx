// Home: the game lobby. Top resource bar, manager banner, season goal and cup cards,
// the floating stadium, Draft and Duel buttons, and a row of mode slots.
import { useQueryClient } from '@tanstack/react-query'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { RefreshControl, ScrollView, Text, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useMainSeason, useMe } from '../../lib/hooks'
import { useWallet } from '../../lib/wallet'
import { fmtDuration, useNow } from '../../ui/countdown'
import { ChunkyButton, FloatingArt, GBar, GText, GameBackground, Panel, Pill, Sink, art, g } from '../../ui/game'
import { font } from '../../ui/theme'

const TIER = ['', 'Premier', 'Championship', 'League One']
const TIER_SHORT = ['', 'Premier', 'Champ', 'League 1']

export default function Home() {
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const qc = useQueryClient()
  const { main, seasons, isLoading, error, refetch, isRefetching } = useMainSeason()
  const me = useMe()
  const wallet = useWallet()
  const now = useNow(1000)

  const myMain = me.data?.entries.find((e) => e.season === main?.id)
  const tier = me.data?.manager?.tier ?? 3
  const cup = seasons.filter((s) => s.kind === 'sponsored').sort((a, b) => b.lockTs - a.lockTs)[0]
  const locked = main ? main.lockTs <= now : false
  const clock = !main ? '–' : !locked ? fmtDuration(main.lockTs - now) : main.endTs > now ? fmtDuration(main.endTs - now) : 'Done'
  const score = myMain ? `${myMain.team > 0 ? '+' : ''}${myMain.team.toFixed(1)}` : '0.0'
  const name = wallet.address ? `${wallet.address.slice(0, 4)}…${wallet.address.slice(-4)}` : 'Guest manager'
  const of = myMain?.of ?? 20
  const goal = myMain?.rank ? (of - myMain.rank + 1) / of : 0
  // The lobby fits one screen: the stadium takes whatever height the panels leave.
  const heroSize = Math.max(200, Math.min(width - 20, 400, height - insets.top - insets.bottom - 500))

  const draft = () => {
    if (!main) return
    if (myMain) router.push('/team')
    else if (!locked) router.push(`/draft/${main.id}`)
    else router.push('/table')
  }

  return (
    <View style={{ flex: 1 }}>
      <GameBackground />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 6, paddingBottom: 10, paddingHorizontal: 10, gap: 8 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch(); qc.invalidateQueries({ queryKey: ['me'] }) }} tintColor="#fff" colors={[g.blue]} />}
      >
        {/* Resource bar */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pill icon={art.badge} value={TIER_SHORT[tier]} onPress={() => router.push('/table')} />
          <Pill icon={art.trophy} value={score} color={myMain ? (myMain.team >= 0 ? '#7CFFA4' : '#FF9AA5') : g.text} onPress={() => router.push(myMain ? '/team' : '/rules')} />
          <Pill icon={art.stopwatch} value={clock} onPress={() => router.push('/table')} />
        </View>

        {/* Manager banner */}
        <Sink onPress={() => (wallet.address ? router.push('/me') : wallet.ensureConnected().catch(() => {}))} lip={2}>
          <Panel style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingLeft: 6, paddingRight: 10, gap: 10 }}>
            <View style={{ width: 46, height: 46, borderRadius: 10, backgroundColor: g.navy, borderWidth: 2, borderColor: g.ink, alignItems: 'center', justifyContent: 'center' }}>
              <Image source={art.helmet} style={{ width: 40, height: 40 }} contentFit="contain" />
            </View>
            <View style={{ flex: 1 }}>
              <GText size={19} numberOfLines={1}>{name}</GText>
              <Text style={{ fontFamily: font.bodySemi, fontSize: 12, color: g.text2 }} numberOfLines={1}>
                {wallet.address ? `${TIER[tier]} · ${main?.categoryLabel ?? 'Solana Meme'}` : 'Tap to connect a wallet'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: g.ink, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, gap: 4 }}>
              <Image source={art.trophy} style={{ width: 22, height: 22 }} contentFit="contain" />
              <GText size={17}>{myMain?.rank ? `#${myMain.rank}` : '–'}</GText>
            </View>
          </Panel>
        </Sink>

        {/* Season goal and cup */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Sink onPress={draft} lip={2} style={{ flex: 1 }}>
            <Panel tone="bright" style={{ padding: 8, height: 74, flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              <Image source={art.scroll} style={{ width: 44, height: 44 }} contentFit="contain" />
              <View style={{ flex: 1, gap: 4 }}>
                <GText size={15}>Season goal</GText>
                <GBar value={goal} />
                <Text style={{ fontFamily: font.bodySemi, fontSize: 11, color: g.text2 }} numberOfLines={1}>
                  {myMain?.rank ? `#${myMain.rank} of ${of} · top 3 go up` : 'Draft 5 tokens'}
                </Text>
              </View>
            </Panel>
          </Sink>
          <Sink onPress={() => router.push('/prizes')} lip={2} style={{ flex: 1 }}>
            <Panel style={{ padding: 8, height: 74, flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              <View style={{ flex: 1, gap: 2 }}>
                <GText size={15} numberOfLines={1}>{cup?.name ?? 'Prize league'}</GText>
                <Text style={{ fontFamily: font.bodySemi, fontSize: 11, color: g.text2 }} numberOfLines={1}>
                  {cup ? (cup.lockTs > now ? 'Locks in' : cup.endTs > now ? 'Ends in' : 'Finished') : 'Seeker owners only'}
                </Text>
                <GText size={17} color="#9FE2FF">{cup ? (cup.lockTs > now ? fmtDuration(cup.lockTs - now) : cup.endTs > now ? fmtDuration(cup.endTs - now) : 'Done') : 'Soon'}</GText>
              </View>
              <Image source={art.trophy} style={{ width: 48, height: 48 }} contentFit="contain" />
            </Panel>
          </Sink>
        </View>

        {/* The stadium */}
        <View style={{ alignItems: 'center', marginTop: -4 }}>
          <Sink onPress={() => router.push('/table')} lip={3}>
            <FloatingArt source={art.hero} size={heroSize} />
          </Sink>
          <View style={{ marginTop: -10, backgroundColor: '#071437CC', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 4, borderWidth: 1.5, borderColor: g.edge }}>
            <GText size={16}>
              {isLoading ? 'Loading…' : error ? 'Server offline, pull to retry' : main ? `${main.name}${locked ? '' : ` · locks in ${clock}`}` : 'Next season opens soon'}
            </GText>
          </View>
        </View>

        {/* Main actions */}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 2 }}>
          <ChunkyButton label={myMain ? 'My team' : locked ? 'Table' : 'Draft'} onPress={draft} tone="green" style={{ flex: 1 }} />
          <ChunkyButton label="Duel" onPress={() => router.push('/duels')} tone="blue" style={{ flex: 1 }} />
        </View>

        {/* Mode slots */}
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Slot top="Real week" icon={art.camera} label="Replay" onPress={() => router.push('/replay')} highlight />
          <Slot top={cup?.sgtOnly ? 'Seeker only' : 'Sponsored'} icon={art.robot} label={cup?.name ?? 'Cup'} onPress={() => router.push('/prizes')} />
          <Slot top="Scan a code" icon={art.boots} label="Duels" onPress={() => router.push('/duels')} />
          <Slot top="How to" icon={art.book} label="Rules" onPress={() => router.push('/rules')} />
        </View>

        <Text style={{ fontFamily: font.bodyMedium, fontSize: 11, color: g.text2, textAlign: 'center' }}>
          {main
            ? `${main.humans ?? 0} ${(main.humans ?? 0) === 1 ? 'player' : 'players'} and ${Math.max(0, (main.managers ?? 0) - (main.humans ?? 0))} BOT managers this season. Data by CoinGecko and GeckoTerminal.`
            : 'Data by CoinGecko and GeckoTerminal.'}
        </Text>
      </ScrollView>
    </View>
  )
}

function Slot({ top, icon, label, onPress, highlight }: { top: string; icon: number; label: string; onPress: () => void; highlight?: boolean }) {
  return (
    <Sink onPress={onPress} lip={3} style={{ flex: 1 }}>
      <Panel tone={highlight ? 'bright' : 'navy'} style={{ height: 104, alignItems: 'center', paddingBottom: 5, justifyContent: 'space-between' }}>
        <View style={{ alignSelf: 'stretch', backgroundColor: highlight ? '#2F6BFF' : '#0A1D57', paddingVertical: 2, alignItems: 'center', borderBottomWidth: 1.5, borderBottomColor: g.ink }}>
          <Text style={{ fontFamily: font.bodySemi, fontSize: 10.5, color: '#E4EEFF' }} numberOfLines={1}>{top}</Text>
        </View>
        <Image source={icon} style={{ width: 50, height: 50 }} contentFit="contain" />
        <GText size={15} numberOfLines={1}>{label}</GText>
      </Panel>
    </Sink>
  )
}

export function ErrorCard({ message }: { message: string }) {
  return (
    <Panel style={{ padding: 16 }}>
      <Text style={{ fontFamily: font.body, fontSize: 15, color: g.text2 }}>{message}</Text>
    </Panel>
  )
}
