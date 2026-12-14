// Rules and scoring, in plain words. Mirrors docs/RULES.md and backend/src/scoring.ts.
import { ScrollView, Text, View } from 'react-native'
import { Attribution } from '../ui/kit'
import { ScreenHeader } from '../ui/screen-header'
import { color, type } from '../ui/theme'

const RULES: [string, string][] = [
  ['Your squad', 'Pick 5 Solana long-tail tokens inside the budget and make one of them captain. The captain scores double.'],
  ['Card cost', 'Bigger tokens cost more, from 10 to 30 credits. You cannot fill a squad with the five biggest.'],
  ['Lock', 'Your squad is locked on Solana devnet before the season starts. The squad is saved as a hash, so nobody can change it, us included.'],
  ['Scoring', 'Each token scores its price change from lock, using the average of the last 6 hourly closes so one wick cannot decide a week. Scores run from -100 to +300.'],
  ['Team score', 'Captain counts twice, the other four once, divided by 6.'],
  ['Rugs', 'A token is marked rugged when its pool liquidity falls under $10k or by more than 80% since lock, or when its price falls to 10% of the lock price or lower. A rugged token scores -100 for the rest of the season.'],
  ['One transfer', 'From day 2 to the end you can swap one token, once.'],
  ['Divisions', 'Divisions of 20. Top 3 go up, bottom 3 go down. New managers start in League One. Empty seats are filled by bots, always labelled BOT.'],
  ['Ties', 'Equal scores go to the squad that locked earlier.'],
  ['Free to play', 'No entry fee, ever. Everything on-chain runs on devnet with test tokens.'],
]

export default function Rules() {
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ScreenHeader title="Rules" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}>
        {RULES.map(([t, d]) => (
          <View key={t} style={{ borderRadius: 16, backgroundColor: color.surface1, borderWidth: 2, borderColor: color.ink, padding: 16, gap: 4 }}>
            <Text style={type.ticker}>{t}</Text>
            <Text style={[type.body, { color: color.text2 }]}>{d}</Text>
          </View>
        ))}
        <Attribution />
      </ScrollView>
    </View>
  )
}
