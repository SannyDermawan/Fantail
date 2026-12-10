import { useEffect, useState } from 'react'
import { Text, type TextStyle, type StyleProp } from 'react-native'
import { color, font } from './theme'

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now() / 1000)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() / 1000), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

export function fmtDuration(s: number) {
  if (s <= 0) return '0m'
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = Math.floor(s % 60)
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m ${String(sec).padStart(2, '0')}s`
}

/** "Locks in 5h 12m". Under an hour it turns gold and ticks seconds. */
export function Countdown({ to, prefix = 'Locks in', done = 'Locked', style }: { to: number; prefix?: string; done?: string; style?: StyleProp<TextStyle> }) {
  const now = useNow(1000)
  const left = to - now
  const urgent = left > 0 && left < 3600
  return (
    <Text style={[{ fontFamily: font.displaySemi, fontSize: 16, color: urgent ? color.gold : color.text2, fontVariant: ['tabular-nums'] }, style]}>
      {left > 0 ? `${prefix} ${fmtDuration(left)}` : done}
    </Text>
  )
}
