// Division table: 20 managers, promotion zone (top 3) and relegation zone (bottom 3). Your row stays pinned.
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, RefreshControl, Text, View } from 'react-native'
import Animated, { LinearTransition } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { api, type StandingRow } from '../../lib/api'
import { useMainSeason, useMe } from '../../lib/hooks'
import { useWallet } from '../../lib/wallet'
import { Countdown } from '../../ui/countdown'
import { IconCaptain } from '../../ui/icons'
import { AnimatedNumber, Attribution, Press, Skeleton } from '../../ui/kit'
import { color, font, radius, signColor, type } from '../../ui/theme'

export default function Table() {
  const insets = useSafeAreaInsets()
  const { main: upcoming, live, tiers, seasons } = useMainSeason()
  const me = useMe()
  // Your own running season first, then the newest running one, then the next to open.
  const now = Date.now() / 1000
  const own = seasons
    .filter((s) => s.kind === 'divisions' && s.lockTs <= now && now < s.endTs && me.data?.entries.some((e) => e.season === s.id))
    .sort((a, b) => b.lockTs - a.lockTs)[0]
  const main = own ?? live ?? upcoming
  const { address } = useWallet()
  const myTier = me.data?.manager?.tier ?? 3
  const [tier, setTier] = useState<number | null>(null)
  const t = tier ?? myTier
  const q = useQuery({
    queryKey: ['standings', main?.id, t],
    queryFn: () => api.standings(main!.id, t),
    enabled: !!main,
    refetchInterval: 60_000,
  })
  const pool = useQuery({ queryKey: ['season', main?.id], queryFn: () => api.season(main!.id), enabled: !!main })
  const symbolOf = useMemo(() => new Map((pool.data?.pool.tokens ?? []).map((x) => [x.address, x.symbol])), [pool.data])
  const rows = q.data?.rows ?? []
  const mine = rows.find((r) => r.manager === address)
  const [mineVisible, setMineVisible] = useState(true)
  const onViewable = useRef(({ viewableItems }: { viewableItems: any[] }) => {
    setMineVisible(viewableItems.some((v) => (v.item as StandingRow).manager === addressRef.current))
  }).current
  const addressRef = useRef(address)
  useEffect(() => {
    addressRef.current = address
  }, [address])
  const locked = main ? Date.now() / 1000 >= main.lockTs : false
  const tierName = tiers.find((x) => x.tier === t)?.name ?? ''

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top + 8 }}>
      <View style={{ paddingHorizontal: 16 }}>
        <Text style={type.title}>{tierName}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
          <Text style={type.label}>{main?.name ?? ''}</Text>
          {main ? (locked ? <Countdown to={main.endTs} prefix="Ends in" done="Final" /> : <Countdown to={main.lockTs} prefix="Starts in" />) : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
          {tiers.map((x) => (
            <Press
              key={x.tier}
              onPress={() => setTier(x.tier)}
              style={{ paddingHorizontal: 14, height: 34, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: t === x.tier ? color.text : color.surface2 }}
            >
              <Text style={{ fontFamily: font.bodySemi, fontSize: 13, color: t === x.tier ? color.onGold : color.text2 }}>
                {x.name}
                {x.tier === myTier && me.data?.manager ? ' · you' : ''}
              </Text>
            </Press>
          ))}
        </View>
      </View>

      {q.isLoading || !main ? (
        <View style={{ padding: 16, gap: 8 }}>
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} w="100%" h={56} />
          ))}
        </View>
      ) : q.error ? (
        <Text style={[type.body, { color: color.text2, padding: 16 }]}>Couldn't load the table. Pull down to try again.</Text>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.manager}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 96 }}
          onViewableItemsChanged={onViewable}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch() }} tintColor={color.gold} colors={[color.gold]} progressBackgroundColor={color.surface2} />}
          ListHeaderComponent={
            <View style={{ flexDirection: 'row', paddingHorizontal: 12, paddingBottom: 8 }}>
              <Text style={[type.micro, { width: 34 }]}>#</Text>
              <Text style={[type.micro, { flex: 1 }]}>Manager</Text>
              <Text style={[type.micro, { width: 60 }]}>Captain</Text>
              <Text style={[type.micro, { width: 64, textAlign: 'right' }]}>Score</Text>
            </View>
          }
          renderItem={({ item, index }) => (
            <>
              {index === 0 && item.zone === 'promotion' ? <ZoneLabel text="Promotion zone" c={color.up} /> : null}
              {item.zone === 'relegation' && rows[index - 1]?.zone !== 'relegation' ? <ZoneLabel text="Relegation zone" c={color.down} /> : null}
              <Row r={item} me={item.manager === address} captain={symbolOf.get(item.captain) ?? ''} locked={locked} />
            </>
          )}
          ListEmptyComponent={<Text style={[type.body, { color: color.text2 }]}>No squads locked in this division yet.</Text>}
          ListFooterComponent={
            <View style={{ marginTop: 12 }}>
              <Text style={type.micro}>
                {locked ? `Updated hourly${q.data?.asOf ? `, as of ${new Date(q.data.asOf * 1000).toUTCString().slice(17, 22)} UTC` : ''}. ` : 'Scores start when squads lock. '}
                Ties go to the manager who locked first. BOT managers fill empty seats and can't win prizes.
              </Text>
              <Attribution />
            </View>
          }
        />
      )}

      {mine && !mineVisible ? (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 12 }}>
          <Row r={mine} me captain={symbolOf.get(mine.captain) ?? ''} locked={locked} pinned />
        </View>
      ) : null}
    </View>
  )
}

function ZoneLabel({ text, c }: { text: string; c: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, marginBottom: 6 }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c }} />
      <Text style={{ fontFamily: font.bodySemi, fontSize: 12, color: c }}>{text}</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: c, opacity: 0.25 }} />
    </View>
  )
}

function Row({ r, me, captain, locked, pinned }: { r: StandingRow; me: boolean; captain: string; locked: boolean; pinned?: boolean }) {
  const zoneBg = r.zone === 'promotion' ? color.upTint : r.zone === 'relegation' ? color.downTint : color.surface2
  const zoneRule = r.zone === 'promotion' ? color.up : r.zone === 'relegation' ? color.down : 'transparent'
  return (
    <Animated.View
      layout={LinearTransition.springify().damping(18)}
      style={[
        { flexDirection: 'row', alignItems: 'center', height: 56, borderRadius: radius.row, backgroundColor: me ? color.captainBg : zoneBg, borderWidth: 2, borderColor: me ? color.gold : color.ink, marginBottom: 6, paddingRight: 12, overflow: 'hidden' },
        pinned && { shadowColor: '#000', shadowOpacity: 0.9, shadowRadius: 20, elevation: 12 },
      ]}
    >
      <View style={{ width: 3, alignSelf: 'stretch', backgroundColor: zoneRule }} />
      <Text style={{ width: 34, textAlign: 'center', fontFamily: font.display, fontSize: 18, color: r.zone === 'promotion' ? color.up : r.zone === 'relegation' ? color.down : color.text2 }}>{r.rank}</Text>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {r.isBot ? (
          <View style={{ width: 30, height: 30, borderRadius: 8, borderWidth: 1.5, borderColor: color.bot, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.displayBold, fontSize: 9, color: color.bot }}>BOT</Text>
          </View>
        ) : (
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: me ? color.gold : color.surface3, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.displayBold, fontSize: 13, color: me ? color.onGold : color.text }}>{r.name.slice(0, 1).toUpperCase()}</Text>
          </View>
        )}
        <Text numberOfLines={1} style={{ fontFamily: font.bodySemi, fontSize: 15, color: color.text, flexShrink: 1 }}>
          {me ? 'You' : r.isBot ? r.name.replace(/^BOT /, '') : r.name}
        </Text>
      </View>
      <View style={{ width: 60, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
        {locked && captain ? (
          <>
            <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: color.gold, alignItems: 'center', justifyContent: 'center' }}>
              <IconCaptain size={10} />
            </View>
            <Text numberOfLines={1} style={{ fontFamily: font.displaySemi, fontSize: 13, color: color.text2, flexShrink: 1 }}>{captain}</Text>
          </>
        ) : (
          <Text style={type.micro}>hidden</Text>
        )}
      </View>
      <AnimatedNumber value={r.score} signed decimals={2} style={{ width: 64, textAlign: 'right', fontFamily: font.displayBold, fontSize: 18, color: signColor(r.score) }} />
    </Animated.View>
  )
}
