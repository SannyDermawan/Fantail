// Local notifications driven by a background task that polls the backend (no Firebase needed).
// Android may delay background tasks (Doze, battery saver), so alerts can arrive late. See README.
// Alerts: 1 hour before lock, captain moves more than 15%, a token in your squad rugs, promotion/relegation.
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as BackgroundTask from 'expo-background-task'
import * as Notifications from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'
import { api } from '../../lib/api'
import { updateWidget } from '../widget/update'

const TASK = 'fantail-status'
const WALLET_KEY = 'fantail.wallet'
const SEEN_KEY = 'fantail.seen'

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
})

export async function rememberWallet(wallet: string) {
  await AsyncStorage.setItem(WALLET_KEY, wallet)
}

export async function askNotificationPermission() {
  const s = await Notifications.getPermissionsAsync()
  if (s.granted) return true
  const r = await Notifications.requestPermissionsAsync()
  return r.granted
}

async function notify(title: string, body: string) {
  await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null })
}

/** Compare the latest status with what we already told the user; notify only on new events. */
export async function checkAndNotify() {
  const wallet = await AsyncStorage.getItem(WALLET_KEY)
  if (!wallet) return
  const me = await api.me(wallet)
  const seen: Record<string, true> = JSON.parse((await AsyncStorage.getItem(SEEN_KEY)) ?? '{}')
  const now = Date.now() / 1000
  const once = async (key: string, title: string, body: string) => {
    if (seen[key]) return
    seen[key] = true
    await notify(title, body)
  }
  for (const o of me.open) {
    if (o.lockTs - now < 3600 && o.lockTs > now) await once(`lock:${o.season}`, 'Squads lock in under an hour', `${o.name}: pick five tokens and a captain before the whistle.`)
  }
  for (const e of me.entries) {
    const cap = e.captain.score
    if (Math.abs(cap) >= 15) {
      const band = Math.floor(Math.abs(cap) / 15) * 15
      await once(`cap:${e.season}:${cap > 0 ? '+' : '-'}${band}`, cap > 0 ? `Your captain is up ${cap.toFixed(0)}%` : `Your captain is down ${Math.abs(cap).toFixed(0)}%`, `${e.name}: captain counts double. Team score ${e.team.toFixed(2)}.`)
    }
    for (const r of e.rugged) await once(`rug:${e.season}:${r}`, 'A token in your squad rugged', `${e.name}: it scores −100 for the rest of the season.`)
  }
  const last = me.manager?.history.at(-1)
  if (last && last.move !== 'stay') await once(`move:${last.season}`, last.move === 'up' ? 'Promoted' : 'Relegated', last.move === 'up' ? `You finished #${last.rank} and move up a division.` : `You finished #${last.rank}. New week, new squad.`)
  await AsyncStorage.setItem(SEEN_KEY, JSON.stringify(seen))
  await updateWidget(me).catch(() => {})
}

TaskManager.defineTask(TASK, async () => {
  try {
    await checkAndNotify()
    return BackgroundTask.BackgroundTaskResult.Success
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed
  }
})

export async function registerBackgroundTask() {
  const status = await BackgroundTask.getStatusAsync()
  if (status !== BackgroundTask.BackgroundTaskStatus.Available) return
  if (await TaskManager.isTaskRegisteredAsync(TASK)) return
  await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 15 })
}
