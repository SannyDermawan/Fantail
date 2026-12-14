// Back button + title for stacked (non-tab) screens.
import { router } from 'expo-router'
import { Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { IconBack } from './icons'
import { Press } from './kit'
import { color, font } from './theme'

export function ScreenHeader({ title }: { title: string }) {
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, height: 52 + insets.top, paddingTop: insets.top, backgroundColor: color.bar, borderBottomWidth: 2, borderBottomColor: color.ink }}>
      <Press onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Back">
        <IconBack />
      </Press>
      <Text style={{ fontFamily: font.display, fontSize: 22, color: color.text }}>{title}</Text>
    </View>
  )
}
