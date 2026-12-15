// The draft board: a pitch with five slots, a budget bar and a hand of token cards.
// Drag a card up onto the pitch (or tap it, then "Add to squad"). Tap a filled slot to make it captain or remove it.
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from 'react'
import { Text, View, useWindowDimensions } from 'react-native'
import { FlatList, Gesture, GestureDetector, ScrollView } from 'react-native-gesture-handler'
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Circle, Line, Rect } from 'react-native-svg'
import { IconCaptain, IconPlus, IconX } from '../../ui/icons'
import { Button, Chip, Press, haptic, useShake } from '../../ui/kit'
import { Sheet } from '../../ui/sheet'
import { CaptainBand, CostGem, TokenCard, TokenLogo, riskFlags, type CardToken } from '../../ui/token-card'
import { color, fmtNum, fmtPct, fmtUsd, font, radius, spring, type } from '../../ui/theme'

export const SQUAD_SIZE = 5

type Sort = 'cost' | 'change' | 'liquidity'

export function DraftBoard({
  tokens,
  budget,
  replay,
  picks,
  captain,
  onChange,
  locked,
  pageRef,
}: {
  /** The page's scroll view: it waits for a card drag to fail before it scrolls. */
  pageRef: RefObject<ComponentRef<typeof ScrollView> | null>
  tokens: CardToken[]
  budget: number
  replay?: boolean
  picks: string[]
  captain: string | null
  onChange: (picks: string[], captain: string | null) => void
  locked?: boolean
}) {
  const { width } = useWindowDimensions()
  const [sort, setSort] = useState<Sort>('cost')
  const [detail, setDetail] = useState<CardToken | null>(null)
  const [slotMenu, setSlotMenu] = useState<string | null>(null)
  const { style: shakeStyle, shake } = useShake()
  const byAddr = useMemo(() => new Map(tokens.map((t) => [t.address, t])), [tokens])
  const spent = picks.reduce((s, a) => s + (byAddr.get(a)?.cost ?? 0), 0)
  const left = budget - spent

  const sorted = useMemo(() => {
    const arr = [...tokens]
    if (sort === 'cost') arr.sort((a, b) => b.cost - a.cost)
    if (sort === 'change') arr.sort((a, b) => (b.change7d ?? -1e9) - (a.change7d ?? -1e9))
    if (sort === 'liquidity') arr.sort((a, b) => ((replay ? b.volume24h : b.liquidity) ?? 0) - ((replay ? a.volume24h : a.liquidity) ?? 0))
    return arr
  }, [tokens, sort, replay])

  /** Cheapest possible fill for the remaining slots, so we never let a pick strand the squad. */
  const canAfford = (t: CardToken) => {
    if (picks.includes(t.address)) return true
    const remainingSlots = SQUAD_SIZE - picks.length - 1
    const cheapest = tokens
      .filter((x) => x.address !== t.address && !picks.includes(x.address))
      .map((x) => x.cost)
      .sort((a, b) => a - b)
      .slice(0, remainingSlots)
      .reduce((s, c) => s + c, 0)
    return spent + t.cost + cheapest <= budget
  }

  const add = (t: CardToken) => {
    if (locked) return false
    if (picks.includes(t.address)) return true
    if (picks.length >= SQUAD_SIZE || !canAfford(t)) {
      shake()
      return false
    }
    haptic.medium()
    onChange([...picks, t.address], captain)
    return true
  }
  const remove = (a: string) => {
    haptic.light()
    onChange(
      picks.filter((p) => p !== a),
      captain === a ? null : captain,
    )
  }
  const makeCaptain = (a: string) => {
    haptic.heavy()
    onChange(picks, a)
  }

  const cardW = Math.min(132, (width - 16 * 2 - 12 * 2) / 2.6)

  return (
    <View style={{ flex: 1 }}>
      <Pitch picks={picks} captain={captain} byAddr={byAddr} onSlot={(a) => (locked ? null : setSlotMenu(a))} />

      <Animated.View style={[{ paddingHorizontal: 16, marginTop: 14 }, shakeStyle]}>
        <BudgetBar picks={picks} byAddr={byAddr} budget={budget} />
      </Animated.View>

      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 14, alignItems: 'center' }}>
        <Text style={[type.label, { marginRight: 4 }]}>Sort</Text>
        {(['cost', 'change', 'liquidity'] as Sort[]).map((s) => (
          <Press key={s} onPress={() => setSort(s)} style={{ paddingHorizontal: 12, height: 32, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: sort === s ? color.surface3 : 'transparent', borderWidth: 1, borderColor: sort === s ? '#FFFFFF24' : color.line }}>
            <Text style={{ fontFamily: font.bodyMedium, fontSize: 13, color: sort === s ? color.text : color.text2 }}>
              {s === 'cost' ? 'Cost' : s === 'change' ? '7d' : replay ? 'Volume' : 'Liquidity'}
            </Text>
          </Press>
        ))}
      </View>

      <FlatList
        horizontal
        extraData={picks}
        data={sorted}
        keyExtractor={(t) => t.address}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8, gap: 12 }}
        renderItem={({ item }) => (
          <DraggableCard
            t={item}
            width={cardW}
            state={picks.includes(item.address) ? 'picked' : canAfford(item) ? 'default' : 'unaffordable'}
            replay={replay}
            pageRef={pageRef}
            onTap={() => setDetail(item)}
            onDropUp={() => add(item)}
          />
        )}
      />

      <Sheet open={!!detail} onClose={() => setDetail(null)}>
        {detail ? (
          <TokenDetail
            t={detail}
            replay={replay}
            picked={picks.includes(detail.address)}
            affordable={canAfford(detail)}
            full={picks.length >= SQUAD_SIZE}
            locked={locked}
            onAdd={() => add(detail) && setDetail(null)}
            onRemove={() => {
              remove(detail.address)
              setDetail(null)
            }}
          />
        ) : null}
      </Sheet>

      <Sheet open={!!slotMenu} onClose={() => setSlotMenu(null)}>
        {slotMenu ? (
          <View style={{ paddingHorizontal: 20, gap: 12 }}>
            <Text style={type.title}>{byAddr.get(slotMenu)?.symbol}</Text>
            <Text style={[type.body, { color: color.text2 }]}>Your captain scores double. Pick the one you believe in most.</Text>
            <Button
              label={captain === slotMenu ? 'Captain' : 'Make captain'}
              icon={<IconCaptain size={20} />}
              disabled={captain === slotMenu}
              onPress={() => {
                makeCaptain(slotMenu)
                setSlotMenu(null)
              }}
            />
            <Button
              label="Remove from squad"
              variant="ghost"
              onPress={() => {
                remove(slotMenu)
                setSlotMenu(null)
              }}
            />
          </View>
        ) : null}
      </Sheet>
    </View>
  )
}

// ---------- Pitch ----------

const FORMATION = [
  { x: 0.27, y: 0.24 },
  { x: 0.73, y: 0.24 },
  { x: 0.5, y: 0.5 },
  { x: 0.27, y: 0.77 },
  { x: 0.73, y: 0.77 },
]

function Pitch({ picks, captain, byAddr, onSlot }: { picks: string[]; captain: string | null; byAddr: Map<string, CardToken>; onSlot: (a: string) => void }) {
  const { width } = useWindowDimensions()
  const w = width - 32
  const h = Math.round(w * 0.78)
  return (
    <View style={{ marginHorizontal: 16, height: h, borderRadius: 20, backgroundColor: '#3BB45A', overflow: 'hidden', borderWidth: 2.5, borderColor: color.ink }}>
      {/* Mown grass and chalk: the squad is picked onto a real pitch. */}
      <Svg width={w} height={h} style={{ position: 'absolute' }}>
        {Array.from({ length: 8 }, (_, i) => (i % 2 ? <Rect key={i} x={0} y={(h / 8) * i} width={w} height={h / 8} fill="#33A350" /> : null))}
        <Rect x={10} y={10} width={w - 20} height={h - 20} rx={6} stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={2} fill="none" />
        <Line x1={10} y1={h / 2} x2={w - 10} y2={h / 2} stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={2} />
        <Circle cx={w / 2} cy={h / 2} r={h * 0.19} stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={2} fill="none" />
        <Rect x={w * 0.38} y={10} width={w * 0.24} height={h * 0.12} stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={2} fill="none" />
        <Rect x={w * 0.38} y={h - 10 - h * 0.12} width={w * 0.24} height={h * 0.12} stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={2} fill="none" />
      </Svg>
      {FORMATION.map((pos, i) => {
        const a = picks[i]
        const t = a ? byAddr.get(a) : undefined
        return (
          <View key={i} style={{ position: 'absolute', left: pos.x * w - 38, top: pos.y * h - 44, width: 76, alignItems: 'center' }}>
            {t ? <FilledSlot t={t} captain={captain === t.address} onPress={() => onSlot(t.address)} /> : <EmptySlot n={i + 1} />}
          </View>
        )
      })}
    </View>
  )
}

function EmptySlot({ n }: { n: number }) {
  return (
    <View style={{ alignItems: 'center' }} accessibilityLabel={`Empty slot ${n}`}>
      <View style={{ width: 60, height: 60, borderRadius: 30, borderWidth: 2, borderStyle: 'dashed', borderColor: '#FFFFFFCC', backgroundColor: '#0F5A2A66', alignItems: 'center', justifyContent: 'center' }}>
        <IconPlus size={20} c="#FFFFFF" />
      </View>
      <Text style={[type.micro, { marginTop: 4, color: '#FFFFFF', fontFamily: font.bodySemi }]}>Slot {n}</Text>
    </View>
  )
}

function FilledSlot({ t, captain, onPress }: { t: CardToken; captain: boolean; onPress: () => void }) {
  const reduced = useReducedMotion()
  const s = useSharedValue(reduced ? 1 : 0.4)
  const flash = useSharedValue(1)
  useEffect(() => {
    s.value = reduced ? 1 : withSpring(1, spring.snap)
    flash.value = withSequence(withTiming(1, { duration: 0 }), withTiming(0, { duration: 260 }))
  }, [])
  const pulse = useSharedValue(1)
  useEffect(() => {
    if (captain && !reduced) pulse.value = withSequence(withTiming(1.08, { duration: 140 }), withSpring(1, spring.snap))
  }, [captain])
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value * pulse.value }] }))
  const ring = useAnimatedStyle(() => ({ opacity: flash.value }))
  return (
    <Press onPress={onPress} onLongPress={onPress} accessibilityLabel={`${t.symbol}${captain ? ', captain' : ''}. Tap for options.`}>
      <Animated.View style={[{ alignItems: 'center' }, a]}>
        <View
          style={[
            { width: 60, height: 60, borderRadius: 30, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: captain ? color.gold : '#FFFFFF' },
            captain && { shadowColor: color.gold, shadowOpacity: 0.6, shadowRadius: 14, elevation: 10 },
          ]}
        >
          <TokenLogo uri={t.image} symbol={t.symbol} size={46} />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: -4, borderRadius: 34, borderWidth: 2, borderColor: color.gold }, ring]} />
          {captain ? <CaptainBand small /> : null}
          <View style={{ position: 'absolute', bottom: -8, left: -8 }}>
            <CostGem cost={t.cost} size={22} />
          </View>
        </View>
        <Text numberOfLines={1} style={{ fontFamily: font.displayBold, fontSize: 15, color: color.text, marginTop: 6 }}>
          {t.symbol}
        </Text>
      </Animated.View>
    </Press>
  )
}

// ---------- Budget ----------

function BudgetBar({ picks, byAddr, budget }: { picks: string[]; byAddr: Map<string, CardToken>; budget: number }) {
  const spent = picks.reduce((s, a) => s + (byAddr.get(a)?.cost ?? 0), 0)
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
        <Text style={type.label}>Budget</Text>
        <Text style={{ fontFamily: font.displaySemi, fontSize: 18, color: color.text, fontVariant: ['tabular-nums'] }}>
          {spent}
          <Text style={{ color: color.text3 }}> / {budget} credits</Text>
        </Text>
      </View>
      <View style={{ height: 10, borderRadius: 5, backgroundColor: color.surface2, flexDirection: 'row', overflow: 'hidden', gap: 2 }}>
        {picks.map((a, i) => (
          <BudgetSegment key={a} flex={(byAddr.get(a)?.cost ?? 0) / budget} index={i} />
        ))}
      </View>
    </View>
  )
}

function BudgetSegment({ flex, index }: { flex: number; index: number }) {
  const w = useSharedValue(0)
  useEffect(() => {
    w.value = withTiming(flex, { duration: 320 })
  }, [flex])
  const a = useAnimatedStyle(() => ({ flex: w.value }))
  const shades = ['#FFC53D', '#F2B630', '#E5A825', '#D89A1B', '#CB8C12']
  return <Animated.View style={[{ backgroundColor: shades[index % 5], borderRadius: 2 }, a]} />
}

// ---------- Hand ----------

function DraggableCard({
  t,
  width,
  state,
  replay,
  pageRef,
  onTap,
  onDropUp,
}: {
  pageRef: RefObject<ComponentRef<typeof ScrollView> | null>
  t: CardToken
  width: number
  state: 'default' | 'picked' | 'unaffordable'
  replay?: boolean
  onTap: () => void
  onDropUp: () => boolean
}) {
  const reduced = useReducedMotion()
  const x = useSharedValue(0)
  const y = useSharedValue(0)
  const lift = useSharedValue(0)
  // Gestures are built once; the latest callbacks are read through refs so a re-render never re-creates the handlers.
  const dropRef = useRef(onDropUp)
  const tapRef = useRef(onTap)
  dropRef.current = onDropUp
  tapRef.current = onTap
  const drop = useCallback(() => {
    dropRef.current()
  }, [])
  const tapped = useCallback(() => {
    haptic.select()
    tapRef.current()
  }, [])
  const gesture = useMemo(() => {
    // Up is always a drag; down scrolls the page and sideways scrolls the tray.
    const pan = Gesture.Pan()
      .activeOffsetY(-10)
      .failOffsetY(10)
      .failOffsetX([-16, 16])
      .blocksExternalGesture(pageRef as RefObject<any>)
      .onStart(() => {
        lift.value = withTiming(1, { duration: 120 })
        runOnJS(haptic.light)()
      })
      .onUpdate((e) => {
        x.value = e.translationX
        y.value = Math.min(20, e.translationY)
      })
      .onEnd((e) => {
        if (e.translationY < -110) runOnJS(drop)()
      })
      .onFinalize(() => {
        x.value = withSpring(0, spring.snap)
        y.value = withSpring(0, spring.snap)
        lift.value = withTiming(0, { duration: 160 })
      })
    const tap = Gesture.Tap()
      .maxDuration(250)
      .onEnd(() => {
        runOnJS(tapped)()
      })
    return Gesture.Exclusive(pan, tap)
  }, [])
  const a = useAnimatedStyle(() => ({
    zIndex: lift.value > 0 ? 10 : 0,
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: 1 + lift.value * 0.08 },
      { rotate: reduced ? '0deg' : `${Math.max(-3, Math.min(3, x.value / 20)) * lift.value}deg` },
    ],
    shadowOpacity: lift.value * 0.8,
    elevation: lift.value * 16,
  }))
  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[{ shadowColor: '#000', shadowRadius: 24, shadowOffset: { width: 0, height: 12 } }, a]} accessibilityRole="button" accessibilityLabel={`${t.symbol}, ${t.cost} credits`}>
        <TokenCard t={t} width={width} state={state} replay={replay} />
      </Animated.View>
    </GestureDetector>
  )
}

// ---------- Detail sheet ----------

function TokenDetail({
  t,
  replay,
  picked,
  affordable,
  full,
  locked,
  onAdd,
  onRemove,
}: {
  t: CardToken
  replay?: boolean
  picked: boolean
  affordable: boolean
  full: boolean
  locked?: boolean
  onAdd: () => void
  onRemove: () => void
}) {
  const flags = riskFlags(t)
  return (
    <View style={{ paddingHorizontal: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <TokenLogo uri={t.image} symbol={t.symbol} size={56} />
        <View style={{ flex: 1 }}>
          <Text style={type.title}>{t.symbol}</Text>
          <Text style={[type.label]} numberOfLines={1}>
            {t.name}
          </Text>
        </View>
        <CostGem cost={t.cost} size={44} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 18, rowGap: 14 }}>
        <Stat label="7-day change" value={fmtPct(t.change7d)} tone={t.change7d} />
        {replay ? <Stat label="Volume 24h before lock" value={fmtUsd(t.volume24h)} /> : <Stat label="Pool liquidity" value={fmtUsd(t.liquidity)} />}
        {replay ? null : <Stat label="Holders" value={fmtNum(t.holders)} />}
        {replay ? null : <Stat label="Top 10 wallets hold" value={t.top10Pct == null ? '–' : `${t.top10Pct.toFixed(1)}%`} />}
        {replay ? null : <Stat label="Mint authority" value={t.mintAuthority == null ? '–' : t.mintAuthority ? 'On' : 'Off'} bad={!!t.mintAuthority} />}
        {replay ? null : <Stat label="Freeze authority" value={t.freezeAuthority == null ? '–' : t.freezeAuthority ? 'On' : 'Off'} bad={!!t.freezeAuthority} />}
      </View>
      {flags.length ? (
        <View style={{ marginTop: 16, backgroundColor: color.downTint, borderRadius: radius.row, padding: 12, gap: 4 }}>
          {flags.map((f) => (
            <Text key={f} style={{ fontFamily: font.bodyMedium, fontSize: 13, color: color.down }}>
              {f}
            </Text>
          ))}
        </View>
      ) : null}
      {replay ? (
        <Text style={[type.micro, { marginTop: 12 }]}>Replay shows only what was known at lock. Liquidity and holder history are not available, so cards show volume instead.</Text>
      ) : null}
      <View style={{ marginTop: 20 }}>
        {locked ? null : picked ? (
          <Button label="Remove from squad" variant="ghost" icon={<IconX size={18} />} onPress={onRemove} />
        ) : (
          <Button
            label={full ? 'Squad is full' : affordable ? `Add to squad · ${t.cost} credits` : 'Over budget'}
            disabled={full || !affordable}
            onPress={onAdd}
          />
        )}
      </View>
    </View>
  )
}

function Stat({ label, value, tone, bad }: { label: string; value: string; tone?: number | null; bad?: boolean }) {
  const c = bad ? color.down : tone == null ? color.text : tone > 0 ? color.up : tone < 0 ? color.down : color.text
  return (
    <View style={{ width: '50%' }}>
      <Text style={{ fontFamily: font.displaySemi, fontSize: 22, color: c, fontVariant: ['tabular-nums'] }}>{value}</Text>
      <Text style={type.label}>{label}</Text>
    </View>
  )
}

export { Chip }
