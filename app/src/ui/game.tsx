// Game-style UI kit for the home screen: blue stadium background, chunky buttons with a pressed lip,
// raised panels, resource pills and outlined display text. Art lives in assets/game/out (see scripts/design/slice_sheets.py).
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useFocusEffect } from 'expo-router'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Animated as NativeAnimated, Easing as NativeEasing, Pressable, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import Svg, { Circle, Defs, G, Line, LinearGradient as SvgLinear, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg'
import { fmtDuration, useNow } from './countdown'
import { haptic } from './kit'
import { font } from './theme'

export const g = {
  sky: '#5AA9FF',
  blue: '#2F6BFF',
  blueDeep: '#1D47C9',
  navy: '#0F2A78',
  ink: '#0F2A5E',
  panel: '#22508FF2',
  panelHi: '#2C5FA6',
  edge: '#78A3EA',
  text: '#FFFFFF',
  text2: '#D6E3FB',
  bar: '#1A4389',
  green: '#35C759',
  greenDeep: '#1C8A3A',
  orange: '#FF8A2B',
  red: '#FF4D5E',
} as const

export const art = {
  hero: require('../../assets/game/out/hero.png'),
  swords: require('../../assets/game/out/swords.png'),
  jersey: require('../../assets/game/out/jersey.png'),
  scroll: require('../../assets/game/out/scroll.png'),
  reel: require('../../assets/game/out/reel.png'),
  helmet: require('../../assets/game/out/helmet.png'),
  badge: require('../../assets/game/out/badge.png'),
  trophy: require('../../assets/game/out/trophy.png'),
  stopwatch: require('../../assets/game/out/stopwatch.png'),
  whistle: require('../../assets/game/out/whistle.png'),
  robot: require('../../assets/game/out/robot.png'),
  camera: require('../../assets/game/out/camera.png'),
  boots: require('../../assets/game/out/boots.png'),
  book: require('../../assets/game/out/book.png'),
} as const

/** Chunky display text with a hard dark drop, readable on any blue. */
export function GText({ children, size = 18, color = g.text, style, numberOfLines }: { children: ReactNode; size?: number; color?: string; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ fontFamily: font.display, fontSize: size, lineHeight: size * 1.12, color, textShadowColor: g.ink, textShadowOffset: { width: 0, height: Math.max(1.5, size / 12) }, textShadowRadius: 0.1, letterSpacing: 0.2 }, style]}
    >
      {children}
    </Text>
  )
}

/** Full-screen stadium-night background: blue gradient, mowing stripes and a soft spotlight behind the hero. */
/** Soft mid blue with a diamond tile pattern, darker towards the edges, lit behind the stadium. Static. */
export function GameBackground() {
  const { width: w, height: h } = useWindowDimensions()
  const t = 58
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={w} height={h}>
        <Defs>
          <SvgLinear id="base" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#4683DA" />
            <Stop offset="0.45" stopColor="#5895E3" />
            <Stop offset="1" stopColor="#3F7BD3" />
          </SvgLinear>
          <Pattern id="dia" width={t} height={t} patternUnits="userSpaceOnUse">
            <Path d={`M${t / 2} 0 L${t} ${t / 2} L${t / 2} ${t} L0 ${t / 2} Z`} fill="#FFFFFF" fillOpacity={0.06} stroke="#2D64BD" strokeOpacity={0.5} strokeWidth={1.5} />
          </Pattern>
          <RadialGradient id="lit" cx="50%" cy="40%" rx="70%" ry="38%">
            <Stop offset="0" stopColor="#BFDCFF" stopOpacity={0.4} />
            <Stop offset="1" stopColor="#9CC8FF" stopOpacity={0} />
          </RadialGradient>
          <SvgLinear id="edgeL" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#1D4C9C" stopOpacity={0.4} />
            <Stop offset="0.18" stopColor="#0A2260" stopOpacity={0} />
            <Stop offset="0.82" stopColor="#0A2260" stopOpacity={0} />
            <Stop offset="1" stopColor="#1D4C9C" stopOpacity={0.4} />
          </SvgLinear>
          <SvgLinear id="foot" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.6" stopColor="#0A2260" stopOpacity={0} />
            <Stop offset="1" stopColor="#1D4C9C" stopOpacity={0.45} />
          </SvgLinear>
        </Defs>
        <Rect width={w} height={h} fill="url(#base)" />
        <Rect width={w} height={h} fill="url(#dia)" />
        <Rect width={w} height={h} fill="url(#lit)" />
        <Rect width={w} height={h} fill="url(#edgeL)" />
        <Rect width={w} height={h} fill="url(#foot)" />
      </Svg>
    </View>
  )
}

/** A raised panel: navy fill, bright edge, a highlight line along the top. */
export function Panel({ children, style, tone = 'navy' }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: 'navy' | 'bright' }) {
  return (
    <View
      style={[
        { borderRadius: 14, backgroundColor: tone === 'bright' ? g.panelHi : g.panel, borderWidth: 2, borderColor: g.ink, overflow: 'hidden' },
        style,
      ]}
    >
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 2, backgroundColor: '#FFFFFF2E' }} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 12, borderWidth: 1.5, borderColor: g.edge + '88' }]} />
      {children}
    </View>
  )
}

/** Press that sinks into its lip, with a haptic tick. */
export function Sink({ onPress, children, style, lip = 5, accessibilityLabel }: { onPress?: () => void; children: ReactNode; style?: StyleProp<ViewStyle>; lip?: number; accessibilityLabel?: string }) {
  const y = useSharedValue(0)
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }))
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPressIn={() => {
        y.value = withTiming(lip - 1, { duration: 60 })
        haptic.select()
      }}
      onPressOut={() => {
        y.value = withSpring(0, { damping: 12, stiffness: 420 })
      }}
      onPress={onPress}
      style={style}
    >
      <Animated.View style={a}>{children}</Animated.View>
    </Pressable>
  )
}

/** Display text with a thick dark outline and a hard drop, the way game UIs letter their buttons. */
export function StrokeText({ children, size = 30, color = g.text, stroke = g.ink, width = 2.5, style }: { children: string; size?: number; color?: string; stroke?: string; width?: number; style?: StyleProp<TextStyle> }) {
  const base: TextStyle = { fontFamily: font.display, fontSize: size, lineHeight: size * 1.1, letterSpacing: 0.5, textAlign: 'center', includeFontPadding: false }
  const offs: [number, number][] = []
  for (let k = 0; k < 8; k++) {
    const t = (k / 8) * Math.PI * 2
    offs.push([Math.cos(t) * width, Math.sin(t) * width])
  }
  return (
    <View style={style}>
      <Text style={[base, { color: stroke, position: 'absolute', left: 0, right: 0, top: width * 1.6 }]}>{children}</Text>
      {offs.map(([x, y], i) => (
        <Text key={i} style={[base, { color: stroke, position: 'absolute', left: x, right: -x, top: y }]}>{children}</Text>
      ))}
      <Text style={[base, { color }]}>{children}</Text>
    </View>
  )
}

/** A diagonal band of light that sweeps across its parent every few seconds. */
export function Shine({ width, height, every = 3200 }: { width: number; height: number; every?: number }) {
  const t = useLoop((v) => NativeAnimated.loop(NativeAnimated.sequence([NativeAnimated.timing(v, { toValue: 1, duration: 900, easing: NativeEasing.inOut(NativeEasing.quad), useNativeDriver: true }), NativeAnimated.delay(every - 900)])))
  return (
    <NativeAnimated.View pointerEvents="none" style={{ position: 'absolute', top: -10, height: height + 20, width: width * 0.22, transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [-width * 0.4, width * 1.4] }) }, { skewX: '-22deg' }] }}>
      <LinearGradient start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} colors={['#FFFFFF00', '#FFFFFF66', '#FFFFFF00']} style={{ flex: 1 }} />
    </NativeAnimated.View>
  )
}

type Tone = 'green' | 'blue'
const TONES: Record<Tone, { top: string; mid: string; bottom: string; lip: string; rim: string }> = {
  green: { top: '#8DF29F', mid: '#3FD164', bottom: '#22A847', lip: '#137A32', rim: '#C9FFD3' },
  blue: { top: '#9BCBFF', mid: '#4A8BFF', bottom: '#2C62E8', lip: '#1A3FA8', rim: '#D6E9FF' },
}

/** The lobby's call to action: bevelled face over a deep lip, glossy cap, outlined label, optional art and light sweep. */
export function GameButton({ label, sub, icon, onPress, tone = 'green', height = 84, shine, face, style }: { label: string; sub?: string; icon?: number; onPress?: () => void; tone?: Tone; height?: number; shine?: boolean; face?: 'pitch'; style?: StyleProp<ViewStyle> }) {
  const t = TONES[tone]
  const lip = 8
  const [w, setW] = useStateW()
  return (
    <View style={[{ height: height + lip }, style]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height, borderRadius: 18, backgroundColor: t.lip, borderWidth: 3, borderColor: g.ink }} />
      <Sink onPress={onPress} lip={lip} accessibilityLabel={label}>
        <View style={{ height, borderRadius: 18, borderWidth: 3, borderColor: g.ink, overflow: 'hidden' }}>
          <LinearGradient colors={[t.top, t.mid, t.bottom]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
          {face === 'pitch' && w > 0 ? <PitchFace w={w} h={height} /> : null}
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 15, borderWidth: 2, borderColor: t.rim + '99' }]} />
          <LinearGradient pointerEvents="none" colors={['#FFFFFF70', '#FFFFFF10']} style={{ position: 'absolute', left: 6, right: 6, top: 4, height: height * 0.42, borderRadius: 14 }} />
          {shine && w > 0 ? <Shine width={w} height={height} /> : null}
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 8 }}>
            {icon ? <Image source={icon} style={{ width: height * 0.62, height: height * 0.62, marginLeft: -4 }} contentFit="contain" /> : null}
            <View>
              <StrokeText size={height * 0.4}>{label}</StrokeText>
              {sub ? <StrokeText size={12.5} width={1.6} color="#F2FFF5" style={{ marginTop: -1 }}>{sub}</StrokeText> : null}
            </View>
          </View>
        </View>
      </Sink>
    </View>
  )
}

function useStateW() {
  return useState(0)
}

/** Mowed grass with chalk lines: the Draft button is a pitch, and its art sits on the centre spot. */
function PitchFace({ w, h }: { w: number; h: number }) {
  const band = 22
  const cx = h * 0.62
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <SvgLinear id="shade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.28} />
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0} />
          <Stop offset="1" stopColor="#0B4D1C" stopOpacity={0.35} />
        </SvgLinear>
      </Defs>
      <Rect width={w} height={h} fill="#3CC75C" />
      {Array.from({ length: Math.ceil(w / band) }, (_, i) => (i % 2 ? <Rect key={i} x={i * band} width={band} height={h} fill="#33B451" /> : null))}
      <Rect width={w} height={h} fill="url(#shade)" />
      <G stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={2} fill="none">
        <Rect x={7} y={7} width={w - 14} height={h - 14} rx={8} />
        <Line x1={cx} y1={7} x2={cx} y2={h - 7} />
        <Circle cx={cx} cy={h / 2} r={h * 0.3} />
        <Path d={`M${w - 7} ${h * 0.26} H${w - 7 - h * 0.34} V${h * 0.74} H${w - 7}`} />
      </G>
      <Circle cx={cx} cy={h / 2} r={2.5} fill="#FFFFFF" fillOpacity={0.8} />
    </Svg>
  )
}

/** The season's name on a supporter's scarf: knitted stripes at the ends, tassels past them. */
export function Scarf({ title, width }: { title: string; width: number }) {
  const h = 44
  const fringe = 14
  const x0 = fringe
  const x1 = width - fringe
  const stripes = (from: number, dir: 1 | -1) =>
    [0, 1, 2, 3].map((k) => (
      <Rect key={`${from}-${k}`} x={dir === 1 ? from + k * 8 : from - (k + 1) * 8} y={4} width={8} height={h - 8} fill={k % 2 ? '#FFFFFF' : '#FFC83D'} />
    ))
  return (
    <View style={{ width, height: h + 4, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={width} height={h + 4} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgLinear id="sc" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#3D7BFF" />
            <Stop offset="1" stopColor="#1B45C4" />
          </SvgLinear>
        </Defs>
        {Array.from({ length: 7 }, (_, i) => {
          const y = 7 + i * ((h - 10) / 6)
          return (
            <G key={i}>
              <Line x1={2 + (i % 2) * 2} y1={y} x2={x0 + 2} y2={y} stroke="#FFC83D" strokeWidth={3} strokeLinecap="round" />
              <Line x1={width - 2 - (i % 2) * 2} y1={y} x2={x1 - 2} y2={y} stroke="#FFC83D" strokeWidth={3} strokeLinecap="round" />
            </G>
          )
        })}
        <Rect x={x0} y={2} width={x1 - x0} height={h} rx={6} fill="url(#sc)" stroke={g.ink} strokeWidth={3} />
        {stripes(x0 + 6, 1)}
        {stripes(x1 - 6, -1)}
        {Array.from({ length: 5 }, (_, i) => (
          <Line key={i} x1={x0 + 40} y1={8 + i * 8} x2={x1 - 40} y2={8 + i * 8} stroke="#FFFFFF" strokeOpacity={0.07} strokeWidth={2} />
        ))}
        <Rect x={x0} y={2} width={x1 - x0} height={h} rx={6} fill="none" stroke={g.ink} strokeWidth={3} />
      </Svg>
      <StrokeText size={20} width={2}>{title}</StrokeText>
    </View>
  )
}

const CARD_TONES = {
  blue: ['#6FA6F5', '#3A72D6', '#1B4296'],
  gold: ['#FFE07A', '#EFAE24', '#A66A0B'],
} as const
export type CardTone = keyof typeof CARD_TONES

/** A collector card for a game mode: its own colour, the art breaking out over the top edge. */
export function ModeCard({ label, icon, tone, onPress }: { label: string; icon: number; tone: CardTone; onPress: () => void }) {
  const [top, mid, deep] = CARD_TONES[tone]
  return (
    <Sink onPress={onPress} lip={3} style={{ flex: 1, paddingTop: 20 }} accessibilityLabel={label}>
      <View style={{ height: 92, borderRadius: 14, backgroundColor: deep, borderWidth: 2.5, borderColor: g.ink, paddingBottom: 4 }}>
        <View style={{ flex: 1, borderRadius: 11, overflow: 'hidden', justifyContent: 'flex-end' }}>
          <LinearGradient colors={[top, mid]} style={StyleSheet.absoluteFill} />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 11, borderWidth: 2, borderColor: '#FFFFFF59' }]} />
          <View pointerEvents="none" style={{ position: 'absolute', top: -20, left: '58%', width: 14, height: 140, backgroundColor: '#FFFFFF2E', transform: [{ rotate: '24deg' }] }} />
          <View style={{ backgroundColor: '#00000038', paddingVertical: 3, alignItems: 'center' }}>
            <StrokeText size={15} width={1.6}>{label}</StrokeText>
          </View>
        </View>
      </View>
      <Image source={icon} style={{ position: 'absolute', top: 0, alignSelf: 'center', width: 64, height: 64 }} contentFit="contain" />
    </Sink>
  )
}

/** A small timer chip: stopwatch art and a live countdown. Only this chip re-renders every second. */
export function TimerChip({ label, to, done }: { label: string; to: number; done: string }) {
  const now = useNow(1000)
  const left = to - now
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#163A7AE6', borderRadius: 12, borderWidth: 2, borderColor: g.ink, paddingLeft: 4, paddingRight: 12, height: 32, gap: 4 }}>
      <Image source={art.stopwatch} style={{ width: 30, height: 30, marginTop: -4 }} contentFit="contain" />
      {left > 0 ? (
        <>
          <Text style={{ fontFamily: font.bodySemi, fontSize: 12, color: g.text2 }}>{label}</Text>
          <GText size={17} color="#9FE2FF">{fmtDuration(left)}</GText>
        </>
      ) : (
        <GText size={15}>{done}</GText>
      )}
    </View>
  )
}

/** Top-bar resource pill: an icon that overlaps the left end, then a value. */
export function Pill({ icon, value, color = g.text, onPress, badge }: { icon: number; value: string; color?: string; onPress?: () => void; badge?: string }) {
  return (
    <Sink onPress={onPress} lip={2} style={{ flex: 1 }}>
      <View style={{ height: 34, justifyContent: 'center' }}>
        <View style={{ marginLeft: 16, height: 28, borderRadius: 9, backgroundColor: '#163A7AE6', borderWidth: 2, borderColor: g.ink, justifyContent: 'center', paddingLeft: 24, paddingRight: 6 }}>
          <GText size={value.length > 6 ? 15 : 17} color={color} numberOfLines={1}>{value}</GText>
        </View>
        <Image source={icon} style={{ position: 'absolute', left: 0, width: 38, height: 38 }} contentFit="contain" />
        {badge ? (
          <View style={{ position: 'absolute', left: 9, top: 7, width: 20, alignItems: 'center' }}>
            <GText size={13}>{badge}</GText>
          </View>
        ) : null}
      </View>
    </Sink>
  )
}

/** The hero art floats gently over its spotlight. */
export function FloatingArt({ source, size }: { source: number; size: number }) {
  const t = useLoop((v) => {
    const move = (toValue: number) => NativeAnimated.timing(v, { toValue, duration: 1800, easing: NativeEasing.inOut(NativeEasing.sin), useNativeDriver: true })
    return NativeAnimated.loop(NativeAnimated.sequence([move(1), move(0)]))
  })
  return (
    <NativeAnimated.View style={{ width: size, height: size, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -7] }) }] }}>
      <Image source={source} style={{ width: size, height: size }} contentFit="contain" />
    </NativeAnimated.View>
  )
}

/** Runs a native-driver loop only while its screen is in front, so other tabs cost nothing. */
function useLoop(make: (v: NativeAnimated.Value) => NativeAnimated.CompositeAnimation) {
  const v = useRef(new NativeAnimated.Value(0)).current
  useFocusEffect(
    useCallback(() => {
      const run = make(v)
      run.start()
      return () => {
        run.stop()
        v.setValue(0)
      }
    }, []),
  )
  return v
}

/** A thin progress bar in the game style. */
export function GBar({ value, color = g.green }: { value: number; color?: string }) {
  const v = Math.max(0, Math.min(1, value))
  return (
    <View style={{ height: 12, borderRadius: 6, backgroundColor: g.ink, padding: 2 }}>
      <View style={{ width: `${v * 100}%`, flex: 1, borderRadius: 4, backgroundColor: color }}>
        <View style={{ height: 3, margin: 1, borderRadius: 2, backgroundColor: '#FFFFFF55' }} />
      </View>
    </View>
  )
}
