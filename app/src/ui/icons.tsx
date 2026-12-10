// Fantail's own 2px-stroke icon set (SVG). 24dp grid.
import Svg, { Circle, Path, Polyline, Rect } from 'react-native-svg'
import { color } from './theme'

type P = { size?: number; c?: string; w?: number }
const S = ({ size = 22, children }: { size?: number; children: React.ReactNode }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {children}
  </Svg>
)
const st = (c: string, w: number) => ({ stroke: c, strokeWidth: w, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const })

export const IconPlus = ({ size, c = color.text2, w = 2 }: P) => (
  <S size={size}>
    <Path d="M12 5v14M5 12h14" {...st(c, w)} />
  </S>
)
export const IconLock = ({ size, c = color.text, w = 2 }: P) => (
  <S size={size}>
    <Rect x="4.5" y="10.5" width="15" height="10" rx="2.5" {...st(c, w)} />
    <Path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" {...st(c, w)} />
  </S>
)
export const IconCheck = ({ size, c = color.text, w = 2.4 }: P) => (
  <S size={size}>
    <Polyline points="5 12.5 10 17.5 19 7" {...st(c, w)} />
  </S>
)
export const IconX = ({ size, c = color.text2, w = 2 }: P) => (
  <S size={size}>
    <Path d="M6 6l12 12M18 6L6 18" {...st(c, w)} />
  </S>
)
export const IconChevron = ({ size, c = color.text2, w = 2 }: P) => (
  <S size={size}>
    <Polyline points="9 5 16 12 9 19" {...st(c, w)} />
  </S>
)
export const IconBack = ({ size, c = color.text, w = 2 }: P) => (
  <S size={size}>
    <Polyline points="15 5 8 12 15 19" {...st(c, w)} />
  </S>
)
export const IconUp = ({ size = 14, c = color.up, w = 2.4 }: P) => (
  <S size={size}>
    <Polyline points="6 15 12 9 18 15" {...st(c, w)} />
  </S>
)
export const IconDown = ({ size = 14, c = color.down, w = 2.4 }: P) => (
  <S size={size}>
    <Polyline points="6 9 12 15 18 9" {...st(c, w)} />
  </S>
)
export const IconTrophy = ({ size, c = color.gold, w = 2 }: P) => (
  <S size={size}>
    <Path d="M7 4h10v5a5 5 0 0 1-10 0V4z" {...st(c, w)} />
    <Path d="M7 6H4.5a2.5 2.5 0 0 0 2.5 4M17 6h2.5A2.5 2.5 0 0 1 17 10M9.5 20h5M12 14v6" {...st(c, w)} />
  </S>
)
export const IconQr = ({ size, c = color.text, w = 2 }: P) => (
  <S size={size}>
    <Rect x="4" y="4" width="6" height="6" rx="1" {...st(c, w)} />
    <Rect x="14" y="4" width="6" height="6" rx="1" {...st(c, w)} />
    <Rect x="4" y="14" width="6" height="6" rx="1" {...st(c, w)} />
    <Path d="M14 14h2v2M20 14v6h-4M14 18v2" {...st(c, w)} />
  </S>
)
export const IconClock = ({ size, c = color.text2, w = 2 }: P) => (
  <S size={size}>
    <Circle cx="12" cy="12" r="8" {...st(c, w)} />
    <Polyline points="12 8 12 12 15 14" {...st(c, w)} />
  </S>
)
export const IconInfo = ({ size, c = color.text2, w = 2 }: P) => (
  <S size={size}>
    <Circle cx="12" cy="12" r="8.5" {...st(c, w)} />
    <Path d="M12 11v5M12 8h.01" {...st(c, w)} />
  </S>
)
export const IconPlay = ({ size, c = color.onGold, w = 2 }: P) => (
  <S size={size}>
    <Path d="M8 5.5v13l10-6.5-10-6.5z" fill={c} {...st(c, w)} />
  </S>
)
export const IconPitch = ({ size, c = color.text2, w = 2 }: P) => (
  <S size={size}>
    <Rect x="4" y="3" width="16" height="18" rx="2" {...st(c, w)} />
    <Path d="M4 12h16" {...st(c, w)} />
    <Circle cx="12" cy="12" r="2.5" {...st(c, w)} />
  </S>
)
export const IconTable = ({ size, c = color.text2, w = 2 }: P) => (
  <S size={size}>
    <Path d="M5 6h14M5 12h14M5 18h14" {...st(c, w)} />
  </S>
)
export const IconUser = ({ size, c = color.text2, w = 2 }: P) => (
  <S size={size}>
    <Circle cx="12" cy="8.5" r="3.5" {...st(c, w)} />
    <Path d="M5 20a7 7 0 0 1 14 0" {...st(c, w)} />
  </S>
)
export const IconDuel = ({ size, c = color.text2, w = 2 }: P) => (
  <S size={size}>
    <Path d="M5 19l9-9M14 5l5 5M10 19l-5-5M19 19l-9-9M10 5L5 10" {...st(c, w)} />
  </S>
)
/** The captain mark: a "C" on an armband. */
export const IconCaptain = ({ size = 18, c = color.onGold }: P) => (
  <S size={size}>
    <Path d="M15.5 8.6A4.5 4.5 0 1 0 15.5 15.4" stroke={c} strokeWidth={3} strokeLinecap="round" fill="none" />
  </S>
)
