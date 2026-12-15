// Replay: draft from a real past week using only what was known at lock, then watch 7 days in about 60 seconds.
// Nothing here touches the real tables. Labelled "Replay" everywhere.
import { useQuery } from '@tanstack/react-query'
import * as Notifications from 'expo-notifications'
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react'
import { Text, View } from 'react-native'
import { ScrollView } from 'react-native-gesture-handler'
import Animated, { LinearTransition } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { DraftBoard, SQUAD_SIZE } from '../../features/draft/draft-board'
import { api } from '../../lib/api'
import { teamScore } from '../../lib/scoring'
import { Celebration } from '../../ui/celebration'
import { AnimatedNumber, Attribution, BotBadge, Button, Chip, haptic, Skeleton } from '../../ui/kit'
import { TokenLogo, type CardToken } from '../../ui/token-card'
import { color, font, radius, signColor, type } from '../../ui/theme'
import bundled from '../../../assets/replay.json'

type Phase = 'draft' | 'play' | 'done'
const PLAY_MS = 60_000

export default function Replay() {
  const insets = useSafeAreaInsets()
  const pageRef = useRef<ComponentRef<typeof ScrollView>>(null)
  // Prefer the server copy; fall back to the copy shipped in the APK so replay works offline.
  const q = useQuery({ queryKey: ['replay'], queryFn: api.replay, retry: 0 })
  const fallback: any = (bundled as any).empty ? null : bundled
  const r: any = q.data ?? (q.isError ? fallback : null)
  const [phase, setPhase] = useState<Phase>('draft')
  const [picks, setPicks] = useState<string[]>([])
  const [captain, setCaptain] = useState<string | null>(null)
  const [hour, setHour] = useState(0)
  const [win, setWin] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  const notified = useRef<Set<string>>(new Set())

  const tokens: CardToken[] = useMemo(
    () => (r?.tokens ?? []).map((t: any) => ({ address: t.address, symbol: t.symbol, name: t.name, image: t.image, cost: t.cost, change7d: t.change7d, volume24h: t.volume24h })),
    [r],
  )
  const sym = (a: string) => r?.tokens.find((t: any) => t.address === a)?.symbol ?? ''
  const hours: number = r?.hours.length ?? 0

  const scoresAt = (h: number) => Object.fromEntries(Object.entries(r?.scores ?? {}).map(([a, s]: any) => [a, s[Math.max(0, h - 1)] ?? 0])) as Record<string, number>
  const sc = r && phase !== 'draft' ? scoresAt(hour) : {}
  const you = phase !== 'draft' && captain ? teamScore(sc, picks, captain) : 0
  const table = useMemo(() => {
    if (!r || phase === 'draft' || !captain) return []
    const rows = [{ name: 'You', bot: false, score: you }, ...r.bots.map((b: any) => ({ name: b.name, bot: true, score: teamScore(sc, b.tokens, b.captain) }))]
    return rows.sort((a, b) => b.score - a.score)
  }, [hour, phase])

  function start() {
    if (!captain) return
    haptic.heavy()
    setPhase('play')
    setHour(0)
    notified.current = new Set()
    const step = PLAY_MS / hours
    timer.current = setInterval(() => {
      setHour((h) => {
        if (h + 1 >= hours) {
          clearInterval(timer.current!)
          setPhase('done')
          return hours
        }
        return h + 1
      })
    }, step)
  }
  useEffect(() => () => { if (timer.current) clearInterval(timer.current) }, [])

  // In-app replay notifications: captain swings and rugs, the same alerts the live league sends.
  useEffect(() => {
    if (phase !== 'play' || !captain) return
    const c = sc[captain] ?? 0
    const band = Math.floor(Math.abs(c) / 15) * 15
    const fire = (k: string, title: string, body: string) => {
      if (notified.current.has(k)) return
      notified.current.add(k)
      haptic.medium()
      Notifications.scheduleNotificationAsync({ content: { title: `Replay · ${title}`, body }, trigger: null }).catch(() => {})
    }
    if (band >= 15) fire(`cap${c > 0 ? '+' : '-'}${band}`, c > 0 ? `Your captain is up ${c.toFixed(0)}%` : `Your captain is down ${Math.abs(c).toFixed(0)}%`, `${sym(captain)} counts double.`)
    for (const a of picks) if (r.rugAt[a] != null && hour - 1 >= r.rugAt[a]) fire(`rug${a}`, `${sym(a)} rugged`, 'It scores −100 for the rest of the week.')
  }, [hour])

  useEffect(() => {
    if (phase === 'done' && table[0]?.name === 'You') setWin(true)
  }, [phase])

  if (!r)
    return (
      <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top + 16, paddingHorizontal: 16, gap: 12 }}>
        <Skeleton w={200} h={36} />
        <Skeleton w="100%" h={260} r={20} />
      </View>
    )

  const day = Math.min(7, Math.floor(hour / 24) + 1)
  return (
    <ScrollView ref={pageRef} style={{ flex: 1, backgroundColor: color.bg }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 32 }}>
      <View style={{ paddingHorizontal: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Chip label="Replay" tone="gold" />
          <Text style={type.label}>{r.week.label} · Solana Meme</Text>
        </View>
        <Text style={[type.title, { marginTop: 6 }]}>{phase === 'draft' ? 'Draft a real past week' : phase === 'play' ? `Day ${day} of 7` : 'Full time'}</Text>
        {phase === 'draft' ? (
          <Text style={[type.body, { color: color.text2, marginTop: 4 }]}>
            You only see what was known when this week locked. Then the week plays out hour by hour in about a minute, scored by the same rules as live leagues. Nothing here counts in the real table.
          </Text>
        ) : null}
      </View>

      {phase === 'draft' ? (
        <>
          <View style={{ marginTop: 14 }}>
            <DraftBoard pageRef={pageRef} tokens={tokens} budget={r.budget} replay picks={picks} captain={captain} onChange={(p, c) => (setPicks(p), setCaptain(c))} />
          </View>
          <View style={{ paddingHorizontal: 16, marginTop: 8 }}>
            <Button
              label={picks.length < SQUAD_SIZE ? `Pick ${SQUAD_SIZE - picks.length} more` : !captain ? 'Tap a player to pick a captain' : 'Kick off the replay'}
              disabled={picks.length < SQUAD_SIZE || !captain}
              onPress={start}
            />
          </View>
        </>
      ) : (
        <View style={{ paddingHorizontal: 16 }}>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: color.surface2, marginTop: 12, overflow: 'hidden' }}>
            <View style={{ width: `${(hour / hours) * 100}%`, height: 6, backgroundColor: color.gold }} />
          </View>
          <AnimatedNumber value={you} signed duration={250} style={{ fontFamily: font.display, fontSize: 72, lineHeight: 78, color: signColor(you), marginTop: 10 }} />
          <Text style={type.label}>Your team score</Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
            {picks.map((a) => {
              const t = r.tokens.find((x: any) => x.address === a)
              const s = sc[a] ?? 0
              const rugged = r.rugAt[a] != null && hour - 1 >= r.rugAt[a]
              return (
                <View key={a} style={{ width: '31.5%', backgroundColor: a === captain ? color.captainBg : color.surface2, borderRadius: 14, padding: 10, borderWidth: 1, borderColor: a === captain ? color.gold : 'transparent' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <TokenLogo uri={t.image} symbol={t.symbol} size={22} />
                    <Text style={{ fontFamily: font.displayBold, fontSize: 14, color: color.text }} numberOfLines={1}>
                      {t.symbol}
                      {a === captain ? ' ×2' : ''}
                    </Text>
                  </View>
                  <Text style={{ fontFamily: font.display, fontSize: 20, color: rugged ? color.down : signColor(s), marginTop: 4, fontVariant: ['tabular-nums'] }}>
                    {rugged ? 'Rug −100' : `${s > 0 ? '+' : ''}${s.toFixed(1)}%`}
                  </Text>
                </View>
              )
            })}
          </View>

          <Text style={[type.label, { marginTop: 18, marginBottom: 6 }]}>Replay table</Text>
          {table.map((row: any, i: number) => (
            <Animated.View key={row.name} layout={LinearTransition.springify().damping(18)} style={{ flexDirection: 'row', alignItems: 'center', height: 48, borderRadius: radius.row, backgroundColor: row.bot ? color.surface2 : color.captainBg, borderWidth: 2, borderColor: row.bot ? color.ink : color.gold, paddingHorizontal: 12, marginBottom: 6, gap: 10 }}>
              <Text style={{ width: 20, fontFamily: font.display, fontSize: 17, color: color.text2 }}>{i + 1}</Text>
              <Text style={{ flex: 1, fontFamily: font.bodySemi, fontSize: 15, color: color.text }}>{row.bot ? row.name.replace(/^BOT /, '') : row.name}</Text>
              {row.bot ? <BotBadge /> : null}
              <Text style={{ width: 70, textAlign: 'right', fontFamily: font.displayBold, fontSize: 17, color: signColor(row.score), fontVariant: ['tabular-nums'] }}>
                {row.score > 0 ? '+' : ''}
                {row.score.toFixed(2)}
              </Text>
            </Animated.View>
          ))}

          {phase === 'done' ? (
            <Button label="Draft again" variant="dark" style={{ marginTop: 12 }} onPress={() => (setPhase('draft'), setHour(0))} />
          ) : null}
        </View>
      )}
      <Attribution onchain market={false} style={{ paddingHorizontal: 16 }} />
      <Celebration open={win} onClose={() => setWin(false)} title="You beat the bots" subtitle={`Final score ${you.toFixed(2)} on a real week. Now try it for real in this week's league.`} />
    </ScrollView>
  )
}
