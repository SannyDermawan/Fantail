// Leagues: your division season, the sponsored cup, replay and duels.
import { router } from 'expo-router'
import { RefreshControl, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useQueryClient } from '@tanstack/react-query'
import { useMainSeason, useMe } from '../../lib/hooks'
import { useWallet } from '../../lib/wallet'
import { Countdown } from '../../ui/countdown'
import { IconChevron, IconDuel, IconInfo, IconPlay, IconTrophy } from '../../ui/icons'
import { AnimatedNumber, Attribution, Button, Chip, Press, Skeleton } from '../../ui/kit'
import { color, font, radius, type } from '../../ui/theme'

export default function Leagues() {
  const insets = useSafeAreaInsets()
  const qc = useQueryClient()
  const { main, seasons, isLoading, error, refetch, isRefetching } = useMainSeason()
  const me = useMe()
  const wallet = useWallet()
  const now = Date.now() / 1000
  const myMain = me.data?.entries.find((e) => e.season === main?.id)
  const cups = seasons.filter((s) => s.kind === 'sponsored')
  const tierName = me.data?.manager ? ['', 'Premier', 'Championship', 'League One'][me.data.manager.tier] : 'League One'

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 32, paddingHorizontal: 16, gap: 16 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch(); qc.invalidateQueries({ queryKey: ["me"] }) }} tintColor={color.gold} colors={[color.gold]} progressBackgroundColor={color.surface2} />}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: font.display, fontSize: 34, color: color.text, letterSpacing: -0.5 }}>Fantail</Text>
        <Press
          onPress={() => (wallet.address ? router.push('/me') : wallet.ensureConnected().catch(() => {}))}
          style={{ height: 36, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: color.surface2, justifyContent: 'center', borderWidth: 1, borderColor: '#FFFFFF14' }}
        >
          <Text style={{ fontFamily: font.bodySemi, fontSize: 13, color: wallet.address ? color.text : color.gold }}>
            {wallet.address ? `${wallet.address.slice(0, 4)}…${wallet.address.slice(-4)}` : 'Connect wallet'}
          </Text>
        </Press>
      </View>

      {isLoading ? (
        <Skeleton w="100%" h={196} r={20} />
      ) : error ? (
        <ErrorCard message="Couldn't reach the Fantail server. Pull down to try again." />
      ) : main ? (
        <Press onPress={() => router.push(myMain ? '/team' : `/draft/${main.id}`)} scaleTo={0.98} style={{ borderRadius: 20, backgroundColor: color.surface1, padding: 20, borderWidth: 1, borderColor: '#FFFFFF10' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={type.label}>{tierName} · {main.categoryLabel}</Text>
            {main.lockTs > now ? <Countdown to={main.lockTs} /> : <Countdown to={main.endTs} prefix="Ends in" done="Final whistle" />}
          </View>
          <Text style={[type.title, { marginTop: 6 }]}>{main.name}</Text>
          {myMain ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 14 }}>
              <View>
                <AnimatedNumber value={myMain.team} signed style={{ fontFamily: font.display, fontSize: 52, lineHeight: 56, color: color.text }} />
                <Text style={type.label}>Team score</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: font.display, fontSize: 32, color: myMain.zone === 'promotion' ? color.up : myMain.zone === 'relegation' ? color.down : color.text }}>
                  {myMain.rank ? `#${myMain.rank}` : '–'}
                </Text>
                <Text style={type.label}>of {myMain.of}</Text>
              </View>
            </View>
          ) : (
            <>
              <Text style={[type.body, { color: color.text2, marginTop: 8 }]}>
                Pick five {main.categoryLabel} tokens within 100 credits and choose a captain who scores double. Top 3 of 20 go up a division, bottom 3 go down.
              </Text>
              <Button label={main.lockTs > now ? 'Draft your squad' : 'View the table'} style={{ marginTop: 16 }} onPress={() => router.push(main.lockTs > now ? `/draft/${main.id}` : '/table')} />
            </>
          )}
          <Text style={[type.micro, { marginTop: 12 }]}>
            {(() => {
              const humans = main.humans ?? 0
              const bots = Math.max(0, (main.managers ?? 0) - humans)
              const who = humans === 0 ? 'No players yet.' : `${humans} ${humans === 1 ? 'player' : 'players'} so far.`
              return `${who} ${bots} BOT managers fill the rest of the divisions.`
            })()}
          </Text>
        </Press>
      ) : (
        <ErrorCard message="No season is open right now. A new week opens every Monday." />
      )}

      {cups.map((cup) => (
        <Press key={cup.id} onPress={() => router.push('/prizes')} scaleTo={0.98} style={{ borderRadius: 20, backgroundColor: '#14110A', padding: 18, borderWidth: 1, borderColor: '#FFC53D40', flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: color.goldTint, alignItems: 'center', justifyContent: 'center' }}>
            <IconTrophy size={26} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={type.ticker}>{cup.name}</Text>
            <Text style={[type.label, { marginTop: 2 }]}>
              {cup.sponsor?.prizeLabel || 'Sponsor prize'} in escrow{cup.sgtOnly ? ' · Seeker owners' : ''}
            </Text>
          </View>
          <IconChevron />
        </Press>
      ))}

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Tile title="Replay a real week" body="Draft, then watch 7 days play out in 60 seconds." icon={<IconPlay size={20} c={color.gold} w={1.6} />} onPress={() => router.push('/replay')} />
        <Tile title="Duel a friend" body="Share a QR code. Same league, head to head." icon={<IconDuel size={22} c={color.gold} />} onPress={() => router.push('/duels')} />
      </View>

      <Press onPress={() => router.push('/rules')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
        <IconInfo />
        <Text style={[type.body, { color: color.text2, flex: 1 }]}>How scoring works and why it can't be gamed</Text>
        <IconChevron />
      </Press>
      <Attribution />
    </ScrollView>
  )
}

function Tile({ title, body, icon, onPress }: { title: string; body: string; icon: React.ReactNode; onPress: () => void }) {
  return (
    <Press onPress={onPress} scaleTo={0.97} style={{ flex: 1, flexBasis: 0, minWidth: 0, borderRadius: 18, backgroundColor: color.surface2, padding: 16, minHeight: 138 }}>
      <View style={{ height: 24, justifyContent: "center" }}>{icon}</View>
      <Text style={[type.ticker, { marginTop: 12, fontSize: 18 }]}>{title}</Text>
      <Text style={[type.label, { marginTop: 4 }]}>{body}</Text>
    </Press>
  )
}

export function ErrorCard({ message }: { message: string }) {
  return (
    <View style={{ borderRadius: 20, backgroundColor: color.surface1, padding: 20, borderWidth: 1, borderColor: '#FFFFFF10' }}>
      <Text style={[type.body, { color: color.text2 }]}>{message}</Text>
    </View>
  )
}

export { Chip }
