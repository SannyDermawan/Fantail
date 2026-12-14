// Shared UI primitives: pressable with game-like feedback, animated numbers, buttons, skeletons, attribution.
import * as Haptics from 'expo-haptics'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, type ReactNode } from 'react'
import { Linking, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle, type TextStyle } from 'react-native'
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { color, font, radius, spring, type } from './theme'

export const haptic = {
  select: () => Haptics.selectionAsync().catch(() => {}),
  light: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  medium: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}),
  heavy: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}),
  success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  error: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}),
}

/** Pressable that scales to 0.96 and springs back, with a selection haptic. Every touch answers. */
export function Press({
  onPress,
  onLongPress,
  children,
  style,
  disabled,
  feedback = 'select',
  scaleTo = 0.96,
  accessibilityLabel,
}: {
  onPress?: () => void
  onLongPress?: () => void
  children: ReactNode
  style?: StyleProp<ViewStyle>
  disabled?: boolean
  feedback?: keyof typeof haptic | 'none'
  scaleTo?: number
  accessibilityLabel?: string
}) {
  const s = useSharedValue(1)
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }))
  // Outer layout (flex, size, position, margins) belongs to the Pressable so it takes part in the parent's layout;
  // the inner view keeps the visual style and the press scale.
  const { flex, flexGrow, flexShrink, flexBasis, width, minWidth, maxWidth, alignSelf, position, top, left, right, bottom, margin, marginTop, marginBottom, marginLeft, marginRight, marginHorizontal, marginVertical, zIndex, ...inner } =
    (StyleSheet.flatten(style) ?? {}) as ViewStyle
  const outer = { flex, flexGrow, flexShrink, flexBasis, width, minWidth, maxWidth, alignSelf, position, top, left, right, bottom, margin, marginTop, marginBottom, marginLeft, marginRight, marginHorizontal, marginVertical, zIndex }
  const hasWidth = width != null || flex != null || flexGrow != null || alignSelf === 'stretch'
  return (
    <Pressable
      style={outer}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPressIn={() => {
        s.value = withSpring(scaleTo, spring.press)
        if (feedback !== 'none') haptic[feedback]()
      }}
      onPressOut={() => (s.value = withSpring(1, spring.press))}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
    >
      <Animated.View style={[inner, hasWidth && { flexGrow: 1 }, a, disabled && { opacity: 0.45 }]}>{children}</Animated.View>
    </Pressable>
  )
}

export function Button({
  label,
  onPress,
  variant = 'gold',
  disabled,
  loading,
  icon,
  style,
}: {
  label: string
  onPress?: () => void
  variant?: 'gold' | 'ghost' | 'dark'
  disabled?: boolean
  loading?: boolean
  icon?: ReactNode
  style?: StyleProp<ViewStyle>
}) {
  // Game-style: a glossy face over a darker lip, dark outline, bold condensed label.
  // gold = the screen's main action (green, like the lobby's Draft); dark and ghost = blue.
  const face: [string, string, string] = variant === 'gold' ? ['#8DF29F', '#3FD164', '#22A847'] : variant === 'dark' ? ['#9BCBFF', '#4A8BFF', '#2C62E8'] : ['#6FA6F5', '#3A72D6', '#2A5DB8']
  const lip = variant === 'gold' ? '#137A32' : '#1A3FA8'
  const h = 50
  return (
    <View style={[{ height: h + 5, opacity: disabled ? 0.5 : 1 }, style]}>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h, borderRadius: 14, backgroundColor: lip, borderWidth: 2.5, borderColor: color.ink }} />
      <Press
        onPress={onPress}
        disabled={disabled || loading}
        feedback={variant === 'gold' ? 'medium' : 'select'}
        style={{ height: h, borderRadius: 14, borderWidth: 2.5, borderColor: color.ink, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 18 }}
        accessibilityLabel={label}
      >
        <LinearGradient colors={face} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
        <LinearGradient pointerEvents="none" colors={['#FFFFFF66', '#FFFFFF0A']} style={{ position: 'absolute', left: 5, right: 5, top: 3, height: h * 0.42, borderRadius: 10 }} />
        {icon}
        <Text style={{ fontFamily: font.display, fontSize: 21, color: '#FFFFFF', letterSpacing: 0.3, textShadowColor: color.ink, textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 0.1 }}>{loading ? 'Working…' : label}</Text>
      </Press>
    </View>
  )
}

const AnimatedInput = Animated.createAnimatedComponent(TextInput)

/** A number that counts from its old value to its new one, tinting green or red while it moves. */
export function AnimatedNumber({
  value,
  decimals = 2,
  suffix = '',
  signed = false,
  style,
  duration = 600,
}: {
  value: number
  decimals?: number
  suffix?: string
  signed?: boolean
  style?: StyleProp<TextStyle>
  duration?: number
}) {
  const reduced = useReducedMotion()
  const v = useSharedValue(value)
  const tint = useSharedValue(0) // -1 red, 0 none, 1 green
  useEffect(() => {
    const dir = value > v.value ? 1 : value < v.value ? -1 : 0
    if (reduced) {
      v.value = value
      return
    }
    v.value = withTiming(value, { duration, easing: Easing.out(Easing.cubic) })
    if (dir !== 0) tint.value = withSequence(withTiming(dir, { duration: 120 }), withTiming(0, { duration: 900 }))
  }, [value])
  const base = StyleSheet.flatten(style) ?? {}
  const restColor = (base.color as string) ?? color.text
  const props = useAnimatedProps(() => {
    const n = v.value
    const s = `${signed && n > 0 ? '+' : ''}${n.toFixed(decimals)}${suffix}`
    return { text: s, defaultValue: s } as any
  })
  const colorStyle = useAnimatedStyle(() => ({
    color: interpolateColor(tint.value, [-1, 0, 1], [color.down, restColor, color.up]),
  }))
  return (
    <AnimatedInput
      editable={false}
      underlineColorAndroid="transparent"
      animatedProps={props}
      style={[{ padding: 0, margin: 0 }, style, colorStyle]}
      accessibilityLabel={`${value.toFixed(decimals)}${suffix}`}
    />
  )
}

export function Skeleton({ w, h, r = radius.row, style }: { w: number | `${number}%`; h: number; r?: number; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion()
  const t = useSharedValue(0)
  useEffect(() => {
    if (!reduced) t.value = withRepeat(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.quad) }), -1, true)
  }, [])
  const a = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(t.value, [0, 1], [color.surface2, color.surface3]) }))
  return <Animated.View style={[{ width: w, height: h, borderRadius: r }, a, style]} />
}

export function Attribution({ onchain = true, market = true, style }: { onchain?: boolean; market?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, paddingVertical: 8 }, style]}>
      {market ? (
        <Text style={type.micro} onPress={() => Linking.openURL('https://www.coingecko.com/en/api?utm_source=fantail&utm_medium=referral')}>
          Data provided by <Text style={{ textDecorationLine: 'underline', color: color.text2 }}>CoinGecko</Text>
          {onchain ? '.' : ''}
        </Text>
      ) : null}
      {onchain ? (
        <Text style={type.micro} onPress={() => Linking.openURL('https://www.geckoterminal.com?utm_source=fantail&utm_medium=referral')}>
          On-chain data provided by <Text style={{ textDecorationLine: 'underline', color: color.text2 }}>GeckoTerminal</Text>
        </Text>
      ) : null}
    </View>
  )
}

export function BotBadge() {
  return (
    <View style={{ borderWidth: 1, borderColor: color.bot, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 }}>
      <Text style={{ fontFamily: font.displayBold, fontSize: 11, color: color.bot, letterSpacing: 0.5 }}>BOT</Text>
    </View>
  )
}

export function Chip({ label, tone = 'neutral', style }: { label: string; tone?: 'neutral' | 'up' | 'down' | 'gold'; style?: StyleProp<ViewStyle> }) {
  const c = tone === 'up' ? '#8CFFBE' : tone === 'down' ? '#FFC2CA' : tone === 'gold' ? '#FFD86B' : color.text2
  const bg = tone === 'up' ? color.upTint : tone === 'down' ? color.downTint : tone === 'gold' ? color.goldTint : color.surface3
  return (
    <View style={[{ backgroundColor: bg, borderRadius: radius.chip, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' }, style]}>
      <Text style={{ fontFamily: font.displaySemi, fontSize: 14, color: c, fontVariant: ['tabular-nums'] }}>{label}</Text>
    </View>
  )
}

/** Horizontal shake for rejected actions (over budget). Returns a style and a trigger. */
export function useShake() {
  const reduced = useReducedMotion()
  const x = useSharedValue(0)
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }))
  const shake = () => {
    haptic.error()
    if (reduced) return
    x.value = withSequence(
      ...[8, -8, 6, -6, 3, 0].map((d) => withTiming(d, { duration: 40 })),
    )
  }
  return { style, shake }
}
