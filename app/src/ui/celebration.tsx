// Full-screen celebration for rare moments: squad locked, captain surge, promotion, duel won.
import { useEffect, type ReactNode } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg'
import { haptic } from './kit'
import { color, font } from './theme'

function Rays({ tint }: { tint: string }) {
  const paths = Array.from({ length: 12 }, (_, i) => {
    const a0 = (i * 30 * Math.PI) / 180
    const a1 = ((i * 30 + 12) * Math.PI) / 180
    return `M200 200 L${200 + 260 * Math.cos(a0)} ${200 + 260 * Math.sin(a0)} L${200 + 260 * Math.cos(a1)} ${200 + 260 * Math.sin(a1)} Z`
  })
  return (
    <Svg width={400} height={400} viewBox="0 0 400 400">
      <Defs>
        <RadialGradient id="r" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={tint} stopOpacity={0.45} />
          <Stop offset="1" stopColor={tint} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {paths.map((d, i) => (
        <Path key={i} d={d} fill="url(#r)" />
      ))}
    </Svg>
  )
}

export function Celebration({
  open,
  onClose,
  title,
  subtitle,
  tone = 'gold',
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  tone?: 'gold' | 'up'
  children?: ReactNode
}) {
  const reduced = useReducedMotion()
  const scale = useSharedValue(0.6)
  const fade = useSharedValue(0)
  const spin = useSharedValue(0)
  const tint = tone === 'gold' ? color.gold : color.up

  useEffect(() => {
    if (!open) return
    haptic.success()
    fade.value = withTiming(1, { duration: 220 })
    scale.value = reduced ? 1 : 0.6
    if (!reduced) {
      scale.value = withDelay(80, withSpring(1, { damping: 9, stiffness: 160 }))
      spin.value = 0
      spin.value = withRepeat(withTiming(360, { duration: 24000, easing: Easing.linear }), -1)
    }
  }, [open])

  const card = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }], opacity: fade.value }))
  const rays = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }], opacity: fade.value }))
  const back = useAnimatedStyle(() => ({ opacity: fade.value * 0.85 }))

  return (
    <Modal transparent visible={open} statusBarTranslucent animationType="none" onRequestClose={onClose}>
      <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close celebration">
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, back]} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          {!reduced ? (
            <Animated.View style={[{ position: 'absolute' }, rays]}>
              <Rays tint={tint} />
            </Animated.View>
          ) : null}
          <Animated.View style={[{ alignItems: 'center', paddingHorizontal: 32 }, card]}>
            {children}
            <Text style={{ fontFamily: font.display, fontSize: 40, lineHeight: 44, color: tint, textAlign: 'center', marginTop: 20 }}>{title}</Text>
            {subtitle ? (
              <Text style={{ fontFamily: font.body, fontSize: 15, lineHeight: 21, color: color.text2, textAlign: 'center', marginTop: 8, maxWidth: 300 }}>{subtitle}</Text>
            ) : null}
            <Text style={{ fontFamily: font.bodyMedium, fontSize: 13, color: color.text3, marginTop: 28 }}>Tap anywhere to continue</Text>
          </Animated.View>
        </View>
      </Pressable>
    </Modal>
  )
}
