// Push the latest status into the home-screen widget and cache it for the widget task handler.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { requestWidgetUpdate } from 'react-native-android-widget'
import { ScoreWidget, type WidgetData } from './score-widget'

export const WIDGET_KEY = 'fantail.widget'

export function toWidgetData(me: { entries: any[]; open: any[] }): WidgetData {
  const e = me.entries.find((x) => x.kind === 'divisions') ?? me.entries[0]
  if (!e) return { name: me.open[0]?.name ?? 'No active league', team: null, rank: null, of: null, zone: null, asOf: null, next: me.open[0] ? 'Draft before lock' : null }
  return { name: e.name, team: e.team, rank: e.rank, of: e.of, zone: e.zone, asOf: e.asOf }
}

export async function updateWidget(me: { entries: any[]; open: any[] }) {
  const d = toWidgetData(me)
  await AsyncStorage.setItem(WIDGET_KEY, JSON.stringify(d))
  await requestWidgetUpdate({ widgetName: 'Score', renderWidget: () => <ScoreWidget d={d} /> })
}
