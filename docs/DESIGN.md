# Fantail design

Fantail should feel like a card game played on a floodlit pitch at night: you hold five cards, you pin a gold armband on one, and every hour the numbers on your cards move. It should never feel like a price table.

## Reference research status

The PRD asks for frame-by-frame analysis of owner screen recordings in `docs/design/references/`. **No recordings were in the repo on 11 Dec**, so the motion values below come from the documented interaction patterns of the reference games (card lift and snap-to-slot from deck builders, the doubling reveal from card battlers, league zones from Duolingo-style weekly leagues) rather than measured frames. When recordings arrive, measure durations from frames (frame count / fps), record them in `docs/design/references/<name>/notes.md`, and correct the tokens here. Reference material stays internal: never in the README or the app.

Fantail borrows patterns, never assets: no logos, characters, illustrations, signature colors, licensed fonts or sounds from any reference, and nothing that resembles CFL's look (CFL is a match-based purple/pink UI; Fantail is a black-and-gold season ladder).

## Principles

1. **Cards, not rows.** A token is a card with a cost gem, a face (logo + ticker), and stats on the back. Lists exist only for the league table.
2. **One gold thing per screen.** Gold marks the captain, the primary action, or a reward. If two things are gold, one of them is wrong.
3. **Numbers are alive.** Scores count up or down when they change; they never jump. Green only means up or promotion; red only means down or relegation.
4. **Every touch answers.** Press scales to 0.96 with a light haptic; release springs back. Locking a squad, a captain pick and a promotion each get a heavier, rarer response.
5. **Celebrate rarely.** Full-screen moments only for: squad locked on-chain, captain over +50%, promotion, duel won. Nothing else gets confetti-level motion.
6. **Honest data.** Attribution sits right under the data it credits. BOT managers always say BOT. Replay always says Replay.
7. **No casino.** No spinning reels, wheels, loot boxes, or flashing "win" language. Rewards are shown before they are earned.

## Tokens

### Color

| Token | Hex | Use |
|---|---|---|
| `bg` | `#000000` | App background (OLED black) |
| `surface1` | `#0B0B0C` | Pitch, sheets |
| `surface2` | `#141416` | Cards, rows |
| `surface3` | `#1C1C1F` | Raised card, pressed state, inputs |
| `line` | `#2A2A2E` | Hairlines, pitch markings (at 60% opacity) |
| `text` | `#F5F5F7` | Primary text (contrast 19.6:1 on bg) |
| `text2` | `#A1A1A8` | Secondary text (8.1:1 on bg, 6.9:1 on surface2) |
| `text3` | `#76767E` | Tertiary, disabled (4.6:1 on bg) |
| `gold` | `#FFC53D` | Brand accent: captain, primary button, rewards (12.8:1 on bg) |
| `goldDeep` | `#B8860B` | Gold gradient end, armband shadow |
| `up` | `#2FD67B` | Gains, promotion zone |
| `down` | `#FF5468` | Losses, relegation zone, rug |
| `bot` | `#7C8CFF` | BOT badge only |

Text on gold uses `#120D00`. Glow (gold or green, 24 px blur at 35%) only on: captain card, team score at a celebration, promotion banner.

### Type

- **Barlow Condensed** (OFL, Google Fonts): scores, ranks, credit costs, screen titles. Weights 600 and 800. Tabular numerals for anything that animates.
- **Barlow** (OFL): body and UI labels. Weights 400, 500, 600.

| Role | Font | Size / line | Weight |
|---|---|---|---|
| Score hero | Barlow Condensed | 64 / 64 | 800 |
| Screen title | Barlow Condensed | 32 / 36 | 800 |
| Card ticker | Barlow Condensed | 20 / 22 | 700 |
| Stat value | Barlow Condensed | 18 / 20 | 600 |
| Body | Barlow | 15 / 21 | 400 |
| Label | Barlow | 13 / 17 | 500 |
| Micro (attribution) | Barlow | 11 / 14 | 500 |

Sentence case everywhere. No all-caps labels.

### Spacing, radius, elevation

- Spacing scale (dp): 4, 8, 12, 16, 20, 24, 32, 48. Screen side padding 16.
- Radius by hierarchy: chips 8, rows 12, token cards 16, sheets 28 (top corners), buttons fully rounded (height 52).
- Elevation is light, not shadow: raised surfaces step up one surface level; a held card gets a 1 px `#FFFFFF14` top highlight and a 0 12 24 `#000` shadow.
- Tap targets: 48 dp minimum.

### Icons

Lucide-style 2 px stroke icons drawn in SVG (own set, `src/ui/icons.tsx`), 20 and 24 dp. The captain mark is a "C" armband, not a crown.

## Motion

Implemented with react-native-reanimated 4 (UI thread) and gesture-handler.

| Motion | Spec |
|---|---|
| Press | scale 0.96, spring {damping 18, stiffness 400}; haptic `selection` |
| Card lift (drag start) | scale 1.08, rotate ±3° toward drag, shadow on, 120 ms ease-out; haptic `impactLight` |
| Snap into slot | spring {damping 14, stiffness 220, mass 0.8}, slot flashes gold border 200 ms; haptic `impactMedium` |
| Reject (over budget) | horizontal shake 3 cycles, 8 dp, 240 ms; budget bar flashes red; haptic `notificationError` |
| Captain pick | armband slides in from the left 220 ms, card pulses 1.0 → 1.06 → 1.0, number "x2" counts up; haptic `impactHeavy` |
| Number change | count from old to new over 600 ms, ease-out cubic; color tints green/red for 900 ms then settles |
| Rank change | row moves with layout transition 350 ms spring; arrow chip fades in |
| Sheet open | translateY from 100% with spring {damping 22, stiffness 260}; backdrop to 60% black in 200 ms |
| Screen push | 280 ms slide + fade, native stack |
| Skeleton | surface2 → surface3 shimmer, 1200 ms loop |
| Celebration | 1 s: dim backdrop, central card scales 0.6 → 1.0 with overshoot, gold rays rotate slowly, haptic `notificationSuccess`; tap to dismiss |

Reduce motion (system setting): no lift rotation, no shake, no rays; springs replaced by 150 ms fades; numbers update without counting. Haptics stay. Sounds: none in this build (optional sound is a Tambahan item).

## Components

- **TokenCard**: 3:4 card. Cost gem top-left (gold hexagon with credits), logo center, ticker, 7-day change chip, three stats on the face: liquidity, holders, top-10 share. Risk marks (mint authority on, freeze authority on, top-10 over 50%) as small red dots with text in the detail sheet. States: default, held, in squad (dimmed in tray), unaffordable (40% opacity, lock icon), captain (gold armband band and glow).
- **PitchSlot**: dashed outline circle on the pitch with a "+" and cost hint when empty; holds a mini card when filled. Formation 2-1-2.
- **CaptainBand**: gold diagonal band with "C" across the card's top corner.
- **BudgetBar**: credits used / budget, segmented by the five picks in pick order; turns red at overflow.
- **Countdown**: "Locks in 5h 12m"; under 1 hour turns gold and ticks seconds.
- **StandingRow**: rank, movement arrow, avatar (BOT avatars are a hollow hexagon with "BOT"), name, captain ticker, score. Promotion rows have a green left rule and tinted background `#2FD67B14`; relegation rows red `#FF546814`. Zone dividers labelled "Promotion" and "Relegation".
- **DuelCard**: two halves, your score vs theirs, the leader's half lit.
- **Celebration**: full-screen overlay, see Motion.
- **SignSheet**: bottom sheet before every wallet request that says exactly what will be signed ("Lock this squad on Solana devnet. Costs about 0.002 devnet SOL. No real money."), then hands off to the wallet.
- **Attribution**: micro text line with the CoinGecko or GeckoTerminal link, under the data block.

## Screens

The three key screens get final quality first.

### 1. Draft (Draft tim)

```
┌ Week 3 · Solana Meme        Locks in 5h 12m ┐
│ ┌──────────── pitch (surface1) ───────────┐ │
│ │    (slot)            (slot)              │ │
│ │              (slot)                      │ │
│ │    (slot)            (slot)              │ │
│ └──────────────────────────────────────────┘ │
│ Budget ███████████░░░░  72 / 100             │
│ [ sort: cost  7d  liquidity ]                │
│ ┌card┐┌card┐┌card┐  ← horizontal hand,      │
│ └────┘└────┘└────┘    swipe, drag up to pitch│
│ Data provided by CoinGecko · GeckoTerminal   │
│ [        Pick a captain / Lock squad       ] │
└──────────────────────────────────────────────┘
```

Interactions: tap a card to open its detail sheet; drag a card up onto a slot or tap "Add" in the sheet; tap a filled slot to remove or make captain; long-press a filled slot to make captain. States: loading (skeleton pitch and three skeleton cards), empty pool error ("Couldn't load this league's tokens. Pull to retry."), locked (pitch read-only, link to explorer), not connected (button says "Connect wallet to lock").

### 2. Division table (Klasemen divisi)

Header: tier name (Championship), week, your rank as a big number with movement. Table of 20 rows with promotion (top 3) and relegation (bottom 3) zones. Your row pinned when scrolled away. Pull to refresh. Tabs for the three tiers. States: loading skeleton rows, before lock ("Table starts when the squads lock in 5h"), error with retry.

### 3. Live team score (Skor live)

Hero: team score counting, "updated hourly, as of 14:00 UTC". Rank chip with zone color. Your five cards in a row with live score each; captain card larger with the band and "x2". Sparkline per token. Rugged card turns grey with a red "Rug −100" stamp. Explorer link for the on-chain lock. States: before lock (countdown), loading, no squad (CTA to draft), error.

### Other screens

Home (leagues and your entries), Replay (draft from a past week, 60-second playback with hourly ticks and notifications), Duels (create QR, scan QR, duel card), Prize leagues (sponsored cup with escrow and explorer links, SKR price, SGT gate), Rules, Profile (wallet, SGT status, season history, Pro coming soon). Each follows the same tokens and component set.
