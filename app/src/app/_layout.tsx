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
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AppIdentity, createSolanaDevnet, MobileWalletProvider } from '@wallet-ui/react-native-kit'
import { registerBackgroundTask } from '../features/notify/background'
import { GameBackground } from '../ui/game'
import { color } from '../ui/theme'

SplashScreen.preventAutoHideAsync().catch(() => {})

// Writes go to devnet only. Mainnet is read on the backend (CoinGecko data, Seeker Genesis Token check).
const devnet = createSolanaDevnet()
export const identity: AppIdentity = { name: 'Fantail', uri: 'https://fantail-api.vercel.app', icon: 'favicon.png' }
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } })

// A solid strip behind the status bar, so scrolled content never runs under the clock and icons.
function StatusScrim() {
  const { top } = useSafeAreaInsets()
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top, backgroundColor: color.bar }} />
}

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
  if (!loaded) return <View style={{ flex: 1, backgroundColor: color.base }} />
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: color.base }}>
      <QueryClientProvider client={queryClient}>
        <MobileWalletProvider cluster={devnet} identity={identity}>
          <StatusBar style="light" />
          <Stack
            screenLayout={({ children }) => (
              <View style={{ flex: 1 }}>
                <GameBackground />
                {children}
              </View>
            )}
            screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.base }, animation: 'slide_from_right', animationDuration: 280 }}
          />
          <StatusScrim />
        </MobileWalletProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  )
}
