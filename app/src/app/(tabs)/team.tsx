// Live team score: hero number, rank, captain card, the other four, hourly sparkline per token.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Linking, RefreshControl, ScrollView, Text, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import { api, type LiveToken } from '../../lib/api'
import { runningEntry, useMainSeason, useMe } from '../../lib/hooks'
import { useWallet } from '../../lib/wallet'
import { Celebration } from '../../ui/celebration'
import { Countdown } from '../../ui/countdown'
import { AnimatedNumber, Attribution, Button, Chip, Press, Skeleton } from '../../ui/kit'
import { CaptainBand, TokenLogo } from '../../ui/token-card'
import { color, font, radius, signColor, type } from '../../ui/theme'

export default function Team() {
  const insets = useSafeAreaInsets()
  const { address } = useWallet()
  const me = useMe()
  const { main } = useMainSeason()
  const entries = me.data?.entries ?? []
  const [pick, setPick] = useState<string | null>(null)
  const seasonId = pick ?? runningEntry(entries)?.season ?? entries.find((e) => e.season === main?.id)?.season ?? entries[0]?.season
  const q = useQuery({
    queryKey: ['live', seasonId, address],
    queryFn: async () => {
      const r = await api.live(seasonId!, address!)
      // Before lock there is nothing to score yet.
      return { ...r, tokens: r.tokens.map((t) => ({ ...t, score: t.score ?? 0, series: t.series ?? [] })) }
    },
    enabled: !!seasonId && !!address,
    refetchInterval: 60_000,
  })
  const [celebrate, setCelebrate] = useState(false)
  const cap = q.data?.tokens.find((t) => t.captain)

  useEffect(() => {
    if (!cap || !seasonId || cap.score < 50) return
    const key = `fantail.celebrated.cap50.${seasonId}`
    AsyncStorage.getItem(key).then((v) => {
      if (!v) {
        AsyncStorage.setItem(key, '1')
        setCelebrate(true)
      }
    })
  }, [cap?.score, seasonId])

  if (!address)
    return (
      <Empty insetsTop={insets.top} title="Your team lives here" body="Connect a wallet and draft five tokens to see your live score.">
        <Button label="Go to leagues" onPress={() => router.push('/')} />
      </Empty>
    )
  if (me.isLoading) return <Loading top={insets.top} />
  if (!seasonId)
    return (
      <Empty insetsTop={insets.top} title="No squad yet" body="Draft five tokens and a captain before the season locks.">
        <Button label={main ? 'Draft your squad' : 'Go to leagues'} onPress={() => router.push(main ? `/draft/${main.id}` : '/')} />
      </Empty>
    )

  const d = q.data
  const now = Date.now() / 1000
  const before = d && now < d.season.lockTs
  const others = d?.tokens.filter((t) => !t.captain) ?? []

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch() }} tintColor={color.gold} colors={[color.gold]} progressBackgroundColor={color.surface2} />}
    >
      {entries.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 12 }}>
          {entries.map((e) => (
            <Press key={e.season} onPress={() => setPick(e.season)} style={{ paddingHorizontal: 14, height: 34, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: e.season === seasonId ? color.text : color.surface2 }}>
              <Text style={{ fontFamily: font.bodySemi, fontSize: 13, color: e.season === seasonId ? color.onGold : color.text2 }}>{e.name}</Text>
            </Press>
          ))}
        </ScrollView>
      ) : null}

      {!d ? (
        <Loading top={0} />
      ) : (
        <>
          <Text style={type.label}>{d.season.name}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 4 }}>
            <View>
              <AnimatedNumber value={d.team} signed style={{ fontFamily: font.display, fontSize: 72, lineHeight: 76, color: signColor(d.team) }} duration={900} />
              <Text style={type.label}>{before ? 'Scores start at lock' : 'Team score, % points'}</Text>
            </View>
            <View style={{ alignItems: 'flex-end', paddingBottom: 6 }}>
              <Text style={{ fontFamily: font.display, fontSize: 36, textShadowColor: color.ink, textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 0.1, color: d.zone === 'promotion' ? color.up : d.zone === 'relegation' ? color.down : color.text }}>{d.rank ? `#${d.rank}` : '–'}</Text>
              <Chip label={d.zone === 'promotion' ? 'Promotion zone' : d.zone === 'relegation' ? 'Relegation zone' : `of ${d.of}`} tone={d.zone === 'promotion' ? 'up' : d.zone === 'relegation' ? 'down' : 'neutral'} />
            </View>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
            {before ? <Countdown to={d.season.lockTs} /> : <Countdown to={d.season.endTs} prefix="Final whistle in" done="Season over" />}
            <Text style={type.micro}>{d.asOf ? `Updated hourly · ${new Date(d.asOf * 1000).toUTCString().slice(17, 22)} UTC` : 'Updated hourly'}</Text>
          </View>

          {cap ? <CaptainCard t={cap} /> : null}

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
            {others.map((t) => (
              <MiniCard key={t.address} t={t} />
            ))}
          </View>

          <Text style={[type.micro, { marginTop: 14 }]}>
            Token score = change of the 6-hour average price since lock, capped at −100 and +300. Team = (2 × captain + other four) ÷ 6.
          </Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <Button label="Duel a friend" variant="dark" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/duels', params: { season: seasonId } })} />
            {d.committed.explorer ? <Button label="On-chain lock" variant="ghost" style={{ flex: 1 }} onPress={() => Linking.openURL(d.committed.explorer!)} /> : null}
          </View>
          <Attribution />
        </>
      )}
      <Celebration open={celebrate} onClose={() => setCelebrate(false)} title={`Captain +${cap?.score.toFixed(0)}%`} subtitle={`${cap?.symbol} is flying, and it counts double.`} tone="up">
        {cap ? <TokenLogo uri={cap.image} symbol={cap.symbol} size={88} /> : null}
      </Celebration>
    </ScrollView>
  )
}

function Spark({ series, w, h, c }: { series: [number, number][]; w: number; h: number; c: string }) {
  if (series.length < 2) return <View style={{ height: h }} />
  const ys = series.map((s) => s[1])
  const lo = Math.min(0, ...ys)
  const hi = Math.max(0, ...ys)
  const sx = (i: number) => (i / (series.length - 1)) * w
  const sy = (v: number) => h - ((v - lo) / (hi - lo || 1)) * h
  const d = series.map((s, i) => `${i ? 'L' : 'M'}${sx(i).toFixed(1)} ${sy(s[1]).toFixed(1)}`).join(' ')
  return (
    <Svg width={w} height={h}>
      <Path d={`M0 ${sy(0)} L${w} ${sy(0)}`} stroke={color.line} strokeDasharray="3 4" />
      <Path d={d} stroke={c} strokeWidth={2} fill="none" strokeLinejoin="round" />
    </Svg>
  )
}

function CaptainCard({ t }: { t: LiveToken }) {
  const { width } = useWindowDimensions()
  const c = t.rugged ? color.text3 : signColor(t.score)
  return (
    <View style={{ marginTop: 18, borderRadius: 20, backgroundColor: color.captainBg, borderWidth: 2.5, borderColor: color.gold, padding: 16, shadowColor: color.gold, shadowOpacity: 0.35, shadowRadius: 24, elevation: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <TokenLogo uri={t.image} symbol={t.symbol} size={52} />
        <View style={{ flex: 1 }}>
          <Text style={type.ticker}>{t.symbol}</Text>
          <Text style={[type.label, { color: color.gold }]}>Captain · counts ×2</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <AnimatedNumber value={t.score} signed suffix="%" decimals={1} style={{ fontFamily: font.display, fontSize: 34, color: c }} />
          <Text style={type.micro}>×2 = {(t.score * 2).toFixed(1)}</Text>
        </View>
      </View>
      <View style={{ marginTop: 12 }}>
        <Spark series={t.series ?? []} w={width - 32 - 34} h={44} c={c} />
      </View>
      {t.rugged ? <RugStamp /> : null}
      <CaptainBand />
    </View>
  )
}

function MiniCard({ t }: { t: LiveToken }) {
  const { width } = useWindowDimensions()
  const w = (width - 32 - 10) / 2
  const c = t.rugged ? color.text3 : signColor(t.score)
  return (
    <View style={{ width: w, borderRadius: 16, backgroundColor: color.surface2, borderWidth: 2, borderColor: color.ink, padding: 12, opacity: t.rugged ? 0.7 : 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TokenLogo uri={t.image} symbol={t.symbol} size={30} />
        <Text style={[type.ticker, { fontSize: 17, flex: 1 }]} numberOfLines={1}>
          {t.symbol}
        </Text>
      </View>
      <AnimatedNumber value={t.score} signed suffix="%" decimals={1} style={{ fontFamily: font.display, fontSize: 26, color: c, marginTop: 6 }} />
      <Spark series={t.series ?? []} w={w - 24} h={26} c={c} />
      {t.rugged ? <RugStamp small /> : null}
    </View>
  )
}

function RugStamp({ small }: { small?: boolean }) {
  return (
    <View style={{ position: 'absolute', right: 10, top: small ? 10 : 70, transform: [{ rotate: '-8deg' }], borderWidth: 2, borderColor: color.down, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}>
      <Text style={{ fontFamily: font.display, fontSize: small ? 13 : 16, color: color.down }}>Rug −100</Text>
    </View>
  )
}

function Loading({ top }: { top: number }) {
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: top + 16, paddingHorizontal: 16, gap: 12 }}>
      <Skeleton w={180} h={72} />
      <Skeleton w="100%" h={140} r={20} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Skeleton w="48%" h={110} r={16} />
        <Skeleton w="48%" h={110} r={16} />
      </View>
    </View>
  )
}

function Empty({ insetsTop, title, body, children }: { insetsTop: number; title: string; body: string; children?: React.ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insetsTop + 48, paddingHorizontal: 24, gap: 12 }}>
      <Text style={type.title}>{title}</Text>
      <Text style={[type.body, { color: color.text2 }]}>{body}</Text>
      <View style={{ marginTop: 8 }}>{children}</View>
    </View>
  )
}
