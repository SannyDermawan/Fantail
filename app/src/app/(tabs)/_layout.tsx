import { Tabs } from 'expo-router'
import { router } from 'expo-router'
import { Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { IconPitch, IconPlay, IconTable, IconTrophy, IconUser } from '../../ui/icons'
import { Press } from '../../ui/kit'
import { color, font } from '../../ui/theme'

const TABS: Record<string, { label: string; icon: (c: string) => React.ReactNode }> = {
  index: { label: 'Leagues', icon: (c) => <IconTrophy size={22} c={c} /> },
  team: { label: 'My team', icon: (c) => <IconPitch size={22} c={c} /> },
  table: { label: 'Table', icon: (c) => <IconTable size={22} c={c} /> },
  replay: { label: 'Replay', icon: (c) => <IconPlay size={20} c={c} w={1.6} /> },
  me: { label: 'Me', icon: (c) => <IconUser size={22} c={c} /> },
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets()
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.bg }, animation: 'fade' }}
      tabBar={(p) => { const { state } = p as any; return (
        <View style={{ flexDirection: 'row', backgroundColor: color.bg, borderTopWidth: 1, borderTopColor: '#FFFFFF0F', paddingBottom: insets.bottom, paddingTop: 6 }}>
          {state.routes.map((r: any, i: number) => {
            const active = state.index === i
            const t = TABS[r.name]
            if (!t) return null
            const c = active ? color.gold : color.text3
            return (
              <Press key={r.key} style={{ flex: 1, alignItems: 'center', height: 52, justifyContent: 'center', gap: 3 }} onPress={() => router.navigate((r.name === "index" ? "/" : `/${r.name}`) as any)} accessibilityLabel={t.label}>
                <View style={{ height: 24, justifyContent: "center" }}>{t.icon(c)}</View>
                <Text style={{ fontFamily: font.bodyMedium, fontSize: 11, color: active ? color.text : color.text3 }}>{t.label}</Text>
              </Press>
            )
          })}
        </View>
      )}}
    >
      {Object.keys(TABS).map((name) => (
        <Tabs.Screen key={name} name={name} />
      ))}
    </Tabs>

  )
}
