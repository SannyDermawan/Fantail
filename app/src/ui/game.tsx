// Game-style UI kit for the home screen: blue stadium background, chunky buttons with a pressed lip,
// raised panels, resource pills and outlined display text. Art lives in assets/game/out (see scripts/design/slice_sheets.py).
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import Svg, { Defs, LinearGradient as SvgLinear, Path, RadialGradient, Rect, Stop } from 'react-native-svg'
import { fmtDuration, useNow } from './countdown'
import { haptic } from './kit'
import { font } from './theme'

export const g = {
  sky: '#5AA9FF',
  blue: '#2F6BFF',
  blueDeep: '#1D47C9',
  navy: '#0F2A78',
  ink: '#071437',
  panel: '#12307F',
  panelHi: '#1B3E9A',
  edge: '#4F86F5',
  text: '#FFFFFF',
  text2: '#BCD3FF',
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
export function GameBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#1E5BE0', '#1846B8', '#0F2E86']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>
        {Array.from({ length: 8 }).map((_, i) => (
          <View key={i} style={{ flex: 1, backgroundColor: i % 2 ? '#FFFFFF07' : 'transparent' }} />
        ))}
      </View>
      <Svg style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="spot" cx="50%" cy="44%" rx="60%" ry="34%">
            <Stop offset="0" stopColor="#8EC5FF" stopOpacity="0.55" />
            <Stop offset="1" stopColor="#8EC5FF" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#spot)" />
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
  const x = useSharedValue(-width)
  useEffect(() => {
    x.value = withRepeat(withSequence(withTiming(-width, { duration: 0 }), withTiming(width * 1.4, { duration: 900, easing: Easing.inOut(Easing.quad) }), withTiming(width * 1.4, { duration: every - 900 })), -1)
  }, [x, width, every])
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { skewX: '-22deg' }] }))
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -10, height: height + 20, width: width * 0.22 }, a]}>
      <LinearGradient start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} colors={['#FFFFFF00', '#FFFFFF66', '#FFFFFF00']} style={{ flex: 1 }} />
    </Animated.View>
  )
}

type Tone = 'green' | 'blue'
const TONES: Record<Tone, { top: string; mid: string; bottom: string; lip: string; rim: string }> = {
  green: { top: '#8DF29F', mid: '#3FD164', bottom: '#22A847', lip: '#137A32', rim: '#C9FFD3' },
  blue: { top: '#9BCBFF', mid: '#4A8BFF', bottom: '#2C62E8', lip: '#1A3FA8', rim: '#D6E9FF' },
}

/** The lobby's call to action: bevelled face over a deep lip, glossy cap, outlined label, optional art and light sweep. */
export function GameButton({ label, sub, icon, onPress, tone = 'green', height = 84, shine, style }: { label: string; sub?: string; icon?: number; onPress?: () => void; tone?: Tone; height?: number; shine?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = TONES[tone]
  const lip = 8
  const [w, setW] = useStateW()
  return (
    <View style={[{ height: height + lip }, style]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height, borderRadius: 18, backgroundColor: t.lip, borderWidth: 3, borderColor: g.ink }} />
      <Sink onPress={onPress} lip={lip} accessibilityLabel={label}>
        <View style={{ height, borderRadius: 18, borderWidth: 3, borderColor: g.ink, overflow: 'hidden' }}>
          <LinearGradient colors={[t.top, t.mid, t.bottom]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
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

/** A ribbon banner with folded tails that names the season under the stadium. */
export function Ribbon({ title, width }: { title: string; width: number }) {
  const h = 46
  const tail = 26
  const body = width - tail * 1.2
  return (
    <View style={{ width, height: h + 8, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={width} height={h + 8} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgLinear id="rb" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#3F7BFF" />
            <Stop offset="1" stopColor="#1C46C2" />
          </SvgLinear>
        </Defs>
        {/* tails, behind */}
        <Path d={`M2 14 L${tail + 6} 14 L${tail + 6} ${h + 6} L2 ${h + 6} L12 ${10 + h / 2} Z`} fill="#122F86" stroke={g.ink} strokeWidth={2.5} strokeLinejoin="round" />
        <Path d={`M${width - 2} 14 L${width - tail - 6} 14 L${width - tail - 6} ${h + 6} L${width - 2} ${h + 6} L${width - 12} ${10 + h / 2} Z`} fill="#122F86" stroke={g.ink} strokeWidth={2.5} strokeLinejoin="round" />
        {/* body */}
        <Rect x={(width - body) / 2} y={2} width={body} height={h} rx={9} fill="url(#rb)" stroke={g.ink} strokeWidth={3} />
        <Rect x={(width - body) / 2 + 5} y={6} width={body - 10} height={h * 0.38} rx={6} fill="#FFFFFF" opacity={0.22} />
        <Rect x={(width - body) / 2 + 3} y={5} width={body - 6} height={h - 6} rx={7} fill="none" stroke="#A9CCFF" strokeWidth={1.5} opacity={0.7} />
      </Svg>
      <View style={{ marginTop: -6 }}>
        <StrokeText size={21} width={2}>{title}</StrokeText>
      </View>
    </View>
  )
}

/** A small timer chip: stopwatch art and a live countdown. Only this chip re-renders every second. */
export function TimerChip({ label, to, done }: { label: string; to: number; done: string }) {
  const now = useNow(1000)
  const left = to - now
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#071437E6', borderRadius: 12, borderWidth: 2, borderColor: g.ink, paddingLeft: 4, paddingRight: 12, height: 32, gap: 4 }}>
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
        <View style={{ marginLeft: 16, height: 28, borderRadius: 9, backgroundColor: '#0A1D57DD', borderWidth: 2, borderColor: g.ink, justifyContent: 'center', paddingLeft: 24, paddingRight: 8 }}>
          <GText size={17} color={color} numberOfLines={1}>{value}</GText>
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
  const y = useSharedValue(0)
  useEffect(() => {
    y.value = withRepeat(withSequence(withTiming(-7, { duration: 1800, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) })), -1)
  }, [y])
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }))
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Kept as one GPU texture while it moves, so the float costs a transform, not a redraw. */}
      <Animated.View style={a} renderToHardwareTextureAndroid shouldRasterizeIOS>
        <Image source={source} style={{ width: size, height: size }} contentFit="contain" />
      </Animated.View>
    </View>
  )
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
