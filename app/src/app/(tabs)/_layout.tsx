import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Tabs, router } from 'expo-router'
import { useEffect } from 'react'
import { Pressable, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { GText, art, g } from '../../ui/game'
import { haptic } from '../../ui/kit'
import { color } from '../../ui/theme'

// Order is the bar's order: the lobby (Leagues) sits in the middle, like a game's battle tab.
const TABS: Record<string, { label: string; icon: number }> = {
  team: { label: 'My team', icon: art.jersey },
  table: { label: 'Table', icon: art.scroll },
  index: { label: 'Leagues', icon: art.swords },
  replay: { label: 'Replay', icon: art.reel },
  me: { label: 'Me', icon: art.helmet },
}

// The app still opens on the lobby.
export const unstable_settings = { anchor: 'index' }

// Game-style tab bar: illustrated icons; the active tab grows, rises out of the bar and shows its name.
function Tab({ label, icon, active, onPress }: { label: string; icon: number; active: boolean; onPress: () => void }) {
  const k = useSharedValue(active ? 1 : 0)
  useEffect(() => {
    k.value = withSpring(active ? 1 : 0, { damping: 14, stiffness: 220 })
  }, [active, k])
  const box = useAnimatedStyle(() => ({ flexGrow: 1 + k.value * 0.6 }))
  const img = useAnimatedStyle(() => ({ transform: [{ translateY: -k.value * 12 }, { scale: 0.86 + k.value * 0.34 }], opacity: 0.8 + k.value * 0.2 }))
  return (
    <Animated.View style={[{ flexBasis: 0 }, box]}>
      <Pressable
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: active }}
        onPress={() => {
          haptic.select()
          onPress()
        }}
        style={{ height: 64, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 4 }}
      >
        {active ? (
          <LinearGradient colors={['#5C9BFF', '#2F6BFF']} style={{ position: 'absolute', left: 2, right: 2, top: 0, bottom: 0, borderRadius: 12, borderWidth: 2, borderColor: g.ink }} />
        ) : null}
        <Animated.View style={[{ position: 'absolute', top: 8 }, img]}>
          <Image source={icon} style={{ width: 42, height: 42 }} contentFit="contain" />
        </Animated.View>
        {active ? <GText size={14}>{label}</GText> : null}
      </Pressable>
    </Animated.View>
  )
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets()
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.bg }, animation: 'fade' }}
      tabBar={(p) => {
        const { state } = p as any
        return (
          <LinearGradient colors={['#173A9A', '#0D2466']} style={{ paddingBottom: insets.bottom + 4, paddingTop: 6, paddingHorizontal: 4, borderTopWidth: 2, borderTopColor: g.ink }}>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 1.5, backgroundColor: '#FFFFFF30' }} />
            <View style={{ flexDirection: 'row', gap: 2 }}>
              {state.routes.map((r: any, i: number) => {
                const t = TABS[r.name]
                if (!t) return null
                return <Tab key={r.key} label={t.label} icon={t.icon} active={state.index === i} onPress={() => router.navigate((r.name === 'index' ? '/' : `/${r.name}`) as any)} />
              })}
            </View>
          </LinearGradient>
        )
      }}
    >
      {Object.keys(TABS).map((name) => (
        <Tabs.Screen key={name} name={name} />
      ))}
    </Tabs>
  )
}
