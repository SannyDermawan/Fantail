// Design tokens. See docs/DESIGN.md. Change both together.
export const color = {
  // Screens are transparent: the game backdrop (soft blue, diamond tiles) is drawn once behind every screen.
  bg: 'transparent',
  base: '#4A88DD',
  bar: '#1A4389',
  ink: '#0F2A5E',
  surface1: '#22508F',
  surface2: '#2A5DA3',
  surface3: '#3369B3',
  line: '#183F7E',
  text: '#FFFFFF',
  text2: '#D6E3FB',
  text3: '#ABC1EA',
  captainBg: '#3C5C8E',
  gold: '#FFC53D',
  goldDeep: '#B8860B',
  onGold: '#120D00',
  // Brighter than on black: these sit on blue.
  up: '#5CF59A',
  down: '#FF7385',
  bot: '#C9D4FF',
  upTint: '#0E6B3CCC',
  downTint: '#8A2333CC',
  goldTint: '#7A5806CC',
} as const

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, x3: 32, x4: 48 } as const
export const radius = { chip: 8, row: 12, card: 16, sheet: 28, pill: 999 } as const

export const font = {
  display: 'BarlowCondensed_800ExtraBold',
  displayBold: 'BarlowCondensed_700Bold',
  displaySemi: 'BarlowCondensed_600SemiBold',
  body: 'Barlow_400Regular',
  bodyMedium: 'Barlow_500Medium',
  bodySemi: 'Barlow_600SemiBold',
} as const

/** A hard dark drop under display text, the way the lobby letters things. */
function drop(y: number) {
  return { textShadowColor: '#0F2A5E', textShadowOffset: { width: 0, height: y }, textShadowRadius: 0.1 }
}

export const type = {
  hero: { fontFamily: font.display, fontSize: 64, lineHeight: 66, color: color.text, fontVariant: ['tabular-nums'] as const, ...drop(4) },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.text, ...drop(2.5) },
  ticker: { fontFamily: font.displayBold, fontSize: 20, lineHeight: 22, color: color.text, ...drop(1.5) },
  stat: { fontFamily: font.displaySemi, fontSize: 18, lineHeight: 20, color: color.text, fontVariant: ['tabular-nums'] as const },
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 21, color: color.text },
  label: { fontFamily: font.bodyMedium, fontSize: 13, lineHeight: 17, color: color.text2 },
  micro: { fontFamily: font.bodyMedium, fontSize: 11, lineHeight: 14, color: color.text3 },
} as const

export const spring = {
  press: { damping: 18, stiffness: 400 },
  snap: { damping: 14, stiffness: 220, mass: 0.8 },
  sheet: { damping: 22, stiffness: 260 },
} as const

export const signColor = (n: number | null | undefined) => (n == null || n === 0 ? color.text2 : n > 0 ? color.up : color.down)
export const fmtPct = (n: number | null | undefined, digits = 1) => (n == null ? '–' : `${n > 0 ? '+' : ''}${n.toFixed(digits)}%`)
export const fmtUsd = (n: number | null | undefined) => {
  if (n == null) return '–'
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`
  if (n >= 1e3) return `$${(n / 1e3).toFixed(0)}k`
  if (n >= 1) return `$${n.toFixed(2)}`
  return `$${n.toPrecision(3)}`
}
export const fmtNum = (n: number | null | undefined) => (n == null ? '–' : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : String(n))
