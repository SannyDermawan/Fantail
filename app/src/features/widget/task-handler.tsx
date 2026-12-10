import AsyncStorage from '@react-native-async-storage/async-storage'
import type { WidgetTaskHandlerProps } from 'react-native-android-widget'
import { ScoreWidget } from './score-widget'
import { WIDGET_KEY } from './update'

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  const raw = await AsyncStorage.getItem(WIDGET_KEY)
  const d = raw ? JSON.parse(raw) : null
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      props.renderWidget(<ScoreWidget d={d} />)
      break
    default:
      break
  }
}
