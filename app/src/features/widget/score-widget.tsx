// Home-screen widget: live team score and division rank. Rendered by react-native-android-widget.
'use no memo'
import { FlexWidget, TextWidget } from 'react-native-android-widget'

export interface WidgetData {
  name: string
  team: number | null
  rank: number | null
  of: number | null
  zone: string | null
  asOf: number | null
  next?: string | null
}

export function ScoreWidget({ d }: { d: WidgetData | null }) {
  const team = d?.team
  const tone = team == null ? '#A1A1A8' : team > 0 ? '#2FD67B' : team < 0 ? '#FF5468' : '#F5F5F7'
  const zone = d?.zone === 'promotion' ? 'Promotion zone' : d?.zone === 'relegation' ? 'Relegation zone' : d?.rank ? 'Safe' : ''
  const zoneColor = d?.zone === 'promotion' ? '#2FD67B' : d?.zone === 'relegation' ? '#FF5468' : '#A1A1A8'
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: '#0B0B0C', borderRadius: 24, padding: 16, flexDirection: 'column', justifyContent: 'space-between' }}
    >
      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', width: 'match_parent' }}>
        <TextWidget text="Fantail" style={{ fontSize: 14, color: '#FFC53D', fontWeight: '700' }} />
        <TextWidget text={d?.rank ? `#${d.rank} of ${d.of}` : ''} style={{ fontSize: 14, color: '#F5F5F7', fontWeight: '600' }} />
      </FlexWidget>
      <TextWidget
        text={team == null ? (d?.next ?? 'Draft a squad') : `${team > 0 ? '+' : ''}${team.toFixed(2)}`}
        style={{ fontSize: team == null ? 18 : 40, color: tone, fontWeight: '800' }}
      />
      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', width: 'match_parent' }}>
        <TextWidget text={d?.name ?? 'No active league'} style={{ fontSize: 12, color: '#A1A1A8' }} maxLines={1} />
        <TextWidget text={zone} style={{ fontSize: 12, color: zoneColor, fontWeight: '600' }} />
      </FlexWidget>
    </FlexWidget>
  )
}
