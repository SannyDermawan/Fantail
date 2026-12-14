// TokenCard: a token as a collectible card. Cost gem top-left, logo, ticker, 7d chip, three stats.
import { Image } from 'expo-image'
import { Text, View } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'
import { IconCaptain, IconLock } from './icons'
import { color, fmtNum, fmtPct, fmtUsd, font, radius, signColor } from './theme'

export interface CardToken {
  address: string
  symbol: string
  name?: string
  image?: string
  cost: number
  change7d?: number | null
  liquidity?: number | null
  holders?: number | null
  top10Pct?: number | null
  mintAuthority?: boolean | null
  freezeAuthority?: boolean | null
  volume24h?: number | null
}

export function riskFlags(t: CardToken) {
  const flags: string[] = []
  if (t.mintAuthority) flags.push('Mint authority is on: supply can grow')
  if (t.freezeAuthority) flags.push('Freeze authority is on: wallets can be frozen')
  if (t.top10Pct != null && t.top10Pct > 50) flags.push(`Top 10 wallets hold ${t.top10Pct.toFixed(0)}%`)
  return flags
}

/** Gold hexagon gem showing the credit cost (the deck-builder elixir drop, made our own). */
export function CostGem({ cost, size = 30, muted }: { cost: number; size?: number; muted?: boolean }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 30 30" style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="gem" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={muted ? '#3A3A40' : '#FFD873'} />
            <Stop offset="1" stopColor={muted ? '#232327' : color.goldDeep} />
          </LinearGradient>
        </Defs>
        <Path d="M15 1.5l11.7 6.75v13.5L15 28.5 3.3 21.75V8.25z" fill="url(#gem)" stroke={muted ? '#4A4A50' : '#FFE7A3'} strokeWidth={1} />
      </Svg>
      <Text style={{ fontFamily: font.display, fontSize: size * 0.5, color: muted ? color.text2 : color.onGold, fontVariant: ['tabular-nums'] }}>{cost}</Text>
    </View>
  )
}

export function TokenLogo({ uri, size = 44, symbol }: { uri?: string; size?: number; symbol: string }) {
  return uri ? (
    <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color.surface3 }} contentFit="cover" transition={150} />
  ) : (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color.surface3, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.displayBold, color: color.text2, fontSize: size * 0.36 }}>{symbol.slice(0, 2)}</Text>
    </View>
  )
}

/** Gold armband across the top-right corner of a card. */
export function CaptainBand({ small }: { small?: boolean }) {
  const s = small ? 22 : 28
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: -6, right: -6, width: s, height: s, borderRadius: s / 2, backgroundColor: color.gold, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: color.bar }}
    >
      <IconCaptain size={small ? 14 : 18} />
    </View>
  )
}

export function TokenCard({
  t,
  width = 132,
  state = 'default',
  captain,
  replay,
}: {
  t: CardToken
  width?: number
  state?: 'default' | 'picked' | 'unaffordable'
  captain?: boolean
  replay?: boolean
}) {
  const h = Math.round(width * 1.6)
  const flags = riskFlags(t)
  const dim = state !== 'default'
  return (
    <View
      style={{
        width,
        height: h,
        borderRadius: radius.card,
        backgroundColor: captain ? color.captainBg : color.surface2,
        borderWidth: 2,
        borderColor: captain ? color.gold : color.ink,
        padding: 10,
        opacity: dim ? 0.42 : 1,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <CostGem cost={t.cost} muted={state === 'unaffordable'} />
        {state === 'unaffordable' ? <IconLock size={16} c={color.text3} /> : null}
        {flags.length ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color.down, marginTop: 4 }} accessibilityLabel={`${flags.length} risk flags`} /> : null}
      </View>
      <View style={{ alignItems: 'center', marginTop: 2 }}>
        <TokenLogo uri={t.image} symbol={t.symbol} size={width * 0.34} />
        <Text numberOfLines={1} style={{ fontFamily: font.displayBold, fontSize: 20, color: color.text, marginTop: 6 }}>
          {t.symbol}
        </Text>
        <Text style={{ fontFamily: font.displaySemi, fontSize: 15, color: signColor(t.change7d ?? 0), fontVariant: ['tabular-nums'] }}>
          {fmtPct(t.change7d)} <Text style={{ color: color.text3, fontFamily: font.bodyMedium, fontSize: 11 }}>7d</Text>
        </Text>
      </View>
      <View style={{ flex: 1 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#FFFFFF0D', paddingTop: 6 }}>
        {replay ? (
          <Stat label="Vol 24h" value={fmtUsd(t.volume24h)} />
        ) : (
          <>
            <Stat label="Liq" value={fmtUsd(t.liquidity)} />
            <Stat label="Holders" value={fmtNum(t.holders)} right />
          </>
        )}
      </View>
      {captain ? <CaptainBand /> : null}
    </View>
  )
}

function Stat({ label, value, right }: { label: string; value: string; right?: boolean }) {
  return (
    <View style={{ alignItems: right ? 'flex-end' : 'flex-start' }}>
      <Text style={{ fontFamily: font.displaySemi, fontSize: 14, color: color.text, fontVariant: ['tabular-nums'] }}>{value}</Text>
      <Text style={{ fontFamily: font.bodyMedium, fontSize: 10, color: color.text3 }}>{label}</Text>
    </View>
  )
}
