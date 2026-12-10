import '../global.css'

import { Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold } from '@expo-google-fonts/barlow'
import {
  BarlowCondensed_600SemiBold,
  BarlowCondensed_700Bold,
  BarlowCondensed_800ExtraBold,
} from '@expo-google-fonts/barlow-condensed'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { AppIdentity, createSolanaDevnet, MobileWalletProvider } from '@wallet-ui/react-native-kit'
import { registerBackgroundTask } from '../features/notify/background'
import { color } from '../ui/theme'

SplashScreen.preventAutoHideAsync().catch(() => {})

// Writes go to devnet only. Mainnet is read on the backend (CoinGecko data, Seeker Genesis Token check).
const devnet = createSolanaDevnet()
export const identity: AppIdentity = { name: 'Fantail', uri: 'https://fantail.app', icon: 'favicon.png' }
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } })

export default function Layout() {
  const [loaded] = useFonts({
    Barlow_400Regular,
    Barlow_500Medium,
    Barlow_600SemiBold,
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
    BarlowCondensed_800ExtraBold,
  })
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {})
  }, [loaded])
  useEffect(() => {
    registerBackgroundTask().catch(() => {})
  }, [])
  if (!loaded) return <View style={{ flex: 1, backgroundColor: color.bg }} />
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: color.bg }}>
      <QueryClientProvider client={queryClient}>
        <MobileWalletProvider cluster={devnet} identity={identity}>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg }, animation: 'slide_from_right', animationDuration: 280 }} />
        </MobileWalletProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  )
}
