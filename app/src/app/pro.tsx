// Fantail Pro: honest "coming soon" page. Nothing to buy in the hackathon build.
import { ScrollView, Text, View } from 'react-native'
import { ScreenHeader } from '../ui/screen-header'
import { color, type } from '../ui/theme'

const PERKS = [
  ['Deeper token stats', 'Holder growth, pool history and top-holder share for every card, from the CoinGecko on-chain API.'],
  ['More private leagues', 'Run leagues for your group chat with your own category and length.'],
  ['Squad cosmetics', 'Card frames and pitch styles. Looks only: they never change a score.'],
]

export default function Pro() {
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ScreenHeader title="Fantail Pro" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Text style={[type.body, { color: color.text2 }]}>Coming after the hackathon. Playing stays free: Pro never buys points, better cards or a place in a prize league.</Text>
        {PERKS.map(([t, d]) => (
          <View key={t} style={{ borderRadius: 18, backgroundColor: color.surface1, borderWidth: 2, borderColor: color.ink, padding: 16, gap: 4 }}>
            <Text style={type.ticker}>{t}</Text>
            <Text style={[type.body, { color: color.text2 }]}>{d}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  )
}
