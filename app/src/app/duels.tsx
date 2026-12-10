// Duels: challenge a friend in the same league. Show a QR code; the friend scans it with the camera.
import { useQuery } from '@tanstack/react-query'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Share, Text, View } from 'react-native'
import QRCode from 'react-native-qrcode-svg'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { api } from '../lib/api'
import { useMe } from '../lib/hooks'
import { useWallet } from '../lib/wallet'
import { IconBack, IconChevron, IconQr } from '../ui/icons'
import { Button, haptic, Press } from '../ui/kit'
import { color, font, type } from '../ui/theme'

export default function Duels() {
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ season?: string }>()
  const wallet = useWallet()
  const me = useMe()
  const season = params.season ?? me.data?.entries[0]?.season
  const [code, setCode] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [scan, setScan] = useState(false)
  const [perm, requestPerm] = useCameraPermissions()
  const mine = useQuery({ queryKey: ['duels', wallet.address], queryFn: () => api.duelsBy(wallet.address!), enabled: !!wallet.address })

  async function create() {
    setErr(null)
    try {
      if (!season || !wallet.address) throw new Error('Lock a squad in a league first, then challenge a friend.')
      const d = await api.createDuel(season, wallet.address)
      setCode(d.code)
      haptic.success()
      mine.refetch()
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, height: 52 }}>
        <Press onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Back">
          <IconBack />
        </Press>
        <Text style={{ fontFamily: font.display, fontSize: 22, color: color.text }}>Duels</Text>
      </View>
      {scan ? (
        <View style={{ flex: 1 }}>
          <CameraView
            style={{ flex: 1 }}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => {
              const m = /duel\/([A-F0-9]{8})/i.exec(data)
              if (!m) return
              setScan(false)
              haptic.success()
              router.push(`/duel/${m[1].toUpperCase()}`)
            }}
          />
          <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 16 }}>
            <Text style={[type.body, { textAlign: 'center', marginBottom: 12 }]}>Point the camera at your friend's duel code</Text>
            <Button label="Cancel" variant="dark" onPress={() => setScan(false)} />
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
          <Text style={[type.body, { color: color.text2 }]}>
            Same league, same rules, head to head. Your friend needs their own locked squad in the same league to accept.
          </Text>
          {code ? (
            <View style={{ alignItems: 'center', backgroundColor: color.surface1, borderRadius: 20, padding: 24, gap: 14 }}>
              <View style={{ padding: 14, backgroundColor: '#FFFFFF', borderRadius: 16 }}>
                <QRCode value={`fantail://duel/${code}`} size={200} backgroundColor="#FFFFFF" color="#000000" />
              </View>
              <Text style={{ fontFamily: font.display, fontSize: 28, color: color.gold, letterSpacing: 2 }}>{code}</Text>
              <Button label="Share link" variant="dark" onPress={() => Share.share({ message: `Duel me on Fantail: fantail://duel/${code}` })} />
              <Button label="Open duel" variant="ghost" onPress={() => router.push(`/duel/${code}`)} />
            </View>
          ) : (
            <Button label="Create a duel" icon={<IconQr size={20} c={color.onGold} />} onPress={create} />
          )}
          <Button
            label="Scan a friend's code"
            variant="dark"
            onPress={async () => {
              const p = perm?.granted ? perm : await requestPerm()
              if (p.granted) setScan(true)
              else setErr('Camera access is needed to scan a duel code.')
            }}
          />
          {err ? <Text style={{ fontFamily: font.bodyMedium, fontSize: 13, color: color.down }}>{err}</Text> : null}
          {mine.data?.duels.length ? (
            <View style={{ gap: 8 }}>
              <Text style={type.label}>Your duels</Text>
              {mine.data.duels.map((d) => (
                <Press key={d.code} onPress={() => router.push(`/duel/${d.code}`)} style={{ flexDirection: 'row', alignItems: 'center', height: 52, borderRadius: 12, backgroundColor: color.surface2, paddingHorizontal: 14 }}>
                  <Text style={[type.stat, { flex: 1 }]}>{d.code}</Text>
                  <Text style={type.label}>{d.b ? 'Accepted' : 'Waiting for a friend'}</Text>
                  <IconChevron />
                </Press>
              ))}
            </View>
          ) : null}
        </ScrollView>
      )}
    </View>
  )
}
