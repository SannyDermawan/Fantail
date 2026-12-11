// Game-style UI kit for the home screen: blue stadium background, chunky buttons with a pressed lip,
// raised panels, resource pills and outlined display text. Art lives in assets/game/out (see scripts/design/slice_sheets.py).
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'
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

/** Big chunky call-to-action: colored face on a darker lip. */
export function ChunkyButton({ label, sub, onPress, tone = 'green', style, height = 74 }: { label: string; sub?: string; onPress?: () => void; tone?: 'green' | 'blue'; style?: StyleProp<ViewStyle>; height?: number }) {
  const face = tone === 'green' ? ['#6BE38A', g.green] : ['#7DBBFF', g.blue]
  const lipC = tone === 'green' ? g.greenDeep : g.blueDeep
  const lip = 6
  return (
    <View style={[{ height: height + lip }, style]}>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height, borderRadius: 16, backgroundColor: lipC, borderWidth: 2.5, borderColor: g.ink }} />
      <Sink onPress={onPress} lip={lip} accessibilityLabel={label}>
        <LinearGradient colors={face as [string, string]} style={{ height, borderRadius: 16, borderWidth: 2.5, borderColor: g.ink, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <View pointerEvents="none" style={{ position: 'absolute', left: 8, right: 8, top: 5, height: height * 0.34, borderRadius: 12, backgroundColor: '#FFFFFF38' }} />
          <GText size={30}>{label}</GText>
          {sub ? <GText size={13} color="#EAF6FF" style={{ marginTop: -2 }}>{sub}</GText> : null}
        </LinearGradient>
      </Sink>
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
      <Animated.View style={a}>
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
