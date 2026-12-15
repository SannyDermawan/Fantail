// Draft screen: build a squad of five within the salary cap, pick a captain, lock it on Solana devnet.
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useRef, useState, type ComponentRef } from 'react'
import { Linking, Text, View } from 'react-native'
import { ScrollView } from 'react-native-gesture-handler'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { DraftBoard, SQUAD_SIZE } from '../../features/draft/draft-board'
import { askNotificationPermission } from '../../features/notify/background'
import { api } from '../../lib/api'
import { useWallet } from '../../lib/wallet'
import { Celebration } from '../../ui/celebration'
import { Countdown } from '../../ui/countdown'
import { IconBack, IconLock } from '../../ui/icons'
import { Attribution, Button, Press, Skeleton } from '../../ui/kit'
import { Sheet } from '../../ui/sheet'
import { TokenLogo, type CardToken } from '../../ui/token-card'
import { color, font, type } from '../../ui/theme'

/** Wallet and network failures arrive as raw exceptions; say what to do instead. */
function lockError(m: string) {
  if (/timeout|timed out|blockhash|expired/i.test(m)) return 'The lock did not go through in time. Tap Sign and lock again, and approve it in your wallet within a minute.'
  if (/cancel|declin|reject|not signed/i.test(m)) return 'You closed the request in your wallet. Your squad is not locked yet.'
  if (/fetch|network/i.test(m)) return 'No connection. Check your internet and try again.'
  return m
}

export default function Draft() {
  const { season: id } = useLocalSearchParams<{ season: string }>()
  const insets = useSafeAreaInsets()
  const pageRef = useRef<ComponentRef<typeof ScrollView>>(null)
  const qc = useQueryClient()
  const wallet = useWallet()
  const q = useQuery({ queryKey: ['season', id], queryFn: () => api.season(id!) })
  const [picks, setPicks] = useState<string[]>([])
  const [captain, setCaptain] = useState<string | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [done, setDone] = useState<{ explorer: string } | null>(null)

  const tokens: CardToken[] = useMemo(
    () =>
      (q.data?.pool.tokens ?? []).map((t) => ({
        address: t.address,
        symbol: t.symbol,
        name: t.name,
        image: t.image,
        cost: t.cost,
        change7d: t.change7d,
        liquidity: t.pool.liquidityUsd,
        holders: t.holders,
        top10Pct: t.top10Pct,
        mintAuthority: t.mintAuthority,
        freezeAuthority: t.freezeAuthority,
      })),
    [q.data],
  )
  const season = q.data?.season
  const locked = season ? Date.now() / 1000 >= season.lockTs : false
  const ready = picks.length === SQUAD_SIZE && !!captain

  const cta = !season
    ? ''
    : locked
      ? 'This season is locked'
      : picks.length < SQUAD_SIZE
        ? `Pick ${SQUAD_SIZE - picks.length} more`
        : !captain
          ? 'Tap a player to pick a captain'
          : wallet.address
            ? 'Lock squad on Solana'
            : 'Connect wallet to lock'

  async function lock() {
    if (!season || !captain) return
    setBusy(true)
    setErr(null)
    try {
      const r = await wallet.lockSquad(season.id, picks, captain)
      setConfirm(false)
      setDone({ explorer: r.explorer })
      qc.invalidateQueries({ queryKey: ['me'] })
      qc.invalidateQueries({ queryKey: ['leagues'] })
      askNotificationPermission().catch(() => {})
    } catch (e) {
      setErr(lockError((e as Error).message))
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, height: 52 }}>
        <Press onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Back">
          <IconBack />
        </Press>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: font.display, fontSize: 22, color: color.text }} numberOfLines={1}>
            {season?.name ?? 'Draft'}
          </Text>
        </View>
        {season ? <Countdown to={season.lockTs} style={{ marginRight: 8 }} /> : null}
      </View>

      {q.isLoading ? (
        <View style={{ padding: 16, gap: 14 }}>
          <Skeleton w="100%" h={260} r={20} />
          <Skeleton w="100%" h={24} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Skeleton w={130} h={176} r={16} />
            <Skeleton w={130} h={176} r={16} />
            <Skeleton w={130} h={176} r={16} />
          </View>
        </View>
      ) : q.error ? (
        <View style={{ padding: 16, gap: 12 }}>
          <Text style={[type.body, { color: color.text2 }]}>Couldn't load this league's tokens. Check your connection and try again.</Text>
          <Button label="Try again" variant="dark" onPress={() => q.refetch()} />
        </View>
      ) : (
        <ScrollView ref={pageRef} contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
          <DraftBoard pageRef={pageRef} tokens={tokens} budget={q.data!.pool.budget} picks={picks} captain={captain} locked={locked} onChange={(p, c) => (setPicks(p), setCaptain(c))} />
          <Text style={[type.label, { paddingHorizontal: 16, marginTop: 4 }]}>Drag a card up to add it. Tap a player on the pitch to make them captain.</Text>
          <Attribution style={{ paddingHorizontal: 16 }} />
        </ScrollView>
      )}

      {season ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12, paddingBottom: insets.bottom + 12, backgroundColor: color.bar, borderTopWidth: 2, borderTopColor: color.ink }}>
          <Button
            label={cta}
            disabled={locked || !ready}
            icon={ready && !locked ? <IconLock size={18} c="#FFFFFF" /> : undefined}
            onPress={() => (wallet.address ? setConfirm(true) : wallet.ensureConnected().then(() => setConfirm(true)).catch((e) => setErr(e.message)))}
          />
          {err && !confirm ? <Text style={{ fontFamily: font.bodyMedium, fontSize: 13, color: color.down, marginTop: 8, textAlign: 'center' }}>{err}</Text> : null}
        </View>
      ) : null}

      <Sheet open={confirm} onClose={() => !busy && setConfirm(false)}>
        <View style={{ paddingHorizontal: 20, gap: 14 }}>
          <Text style={type.title}>Lock this squad</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {picks.map((a) => {
              const t = tokens.find((x) => x.address === a)!
              return (
                <View key={a} style={{ alignItems: 'center', flex: 1 }}>
                  <TokenLogo uri={t.image} symbol={t.symbol} size={40} />
                  <Text style={{ fontFamily: font.displayBold, fontSize: 13, color: a === captain ? color.gold : color.text, marginTop: 4 }} numberOfLines={1}>
                    {t.symbol}
                    {a === captain ? ' ×2' : ''}
                  </Text>
                </View>
              )
            })}
          </View>
          <Text style={[type.body, { color: color.text2 }]}>
            Your wallet will sign one transaction on Solana devnet that stores a fingerprint of this squad. Rivals can't see your captain until the season locks. It costs about 0.002 devnet SOL. No real money.
          </Text>
          {err ? <Text style={{ fontFamily: font.bodyMedium, fontSize: 13, color: color.down }}>{err}</Text> : null}
          <Button label="Sign and lock" loading={busy} onPress={lock} />
          <Button label="Not yet" variant="ghost" disabled={busy} onPress={() => setConfirm(false)} />
        </View>
      </Sheet>

      <Celebration
        open={!!done}
        onClose={() => {
          setDone(null)
          router.replace('/team')
        }}
        title="Squad locked"
        subtitle="Your squad is committed on Solana devnet. Scores update every hour once the season locks."
      >
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {picks.map((a) => {
            const t = tokens.find((x) => x.address === a)
            return t ? <TokenLogo key={a} uri={t.image} symbol={t.symbol} size={a === captain ? 64 : 48} /> : null
          })}
        </View>
        {done ? (
          <Text onPress={() => Linking.openURL(done.explorer)} style={{ fontFamily: font.bodySemi, fontSize: 14, color: color.gold, marginTop: 16, textDecorationLine: 'underline' }}>
            View on Solana Explorer
          </Text>
        ) : null}
      </Celebration>
    </View>
  )
}
