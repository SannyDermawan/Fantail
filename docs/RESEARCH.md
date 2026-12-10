# Research notes (11 Dec 2026)

Checked live on 11 Dec 2026 before writing code. Sources are linked per section.

## 1. Track rules (Seeker Mobile Apps)

Source: https://superteam.fun/earn/listing/long-tail-seeker-mobile-apps-with-coingecko-data and https://superteam.fun/earn/hackathon/long-tail

- Deadline 15 Dec 2026 23:59 UTC. Results 22 Dec. **94 submissions** on 11 Dec (the PRD said 66 on 8 Dec).
- Prizes: 1st $3,000 USDC + 3 Seekers + 1-yr Analyst plan; 2nd $2,000 + 2 Seekers + 1-yr Analyst; 3rd $1,250 + 1 Seeker + 1-yr Analyst; 4th and 5th 1 Seeker + 6-month Analyst. USDC and Seekers paid by Solana Mobile after KYC.
- Requirements: start from `npx solana-mobile@latest create` (templates.solanamobile.com); native Android (Expo, RN or Kotlin); no wrapped web apps; working connect + sign through MWA or Seeker Connect; CoinGecko data at the core and attributed wherever shown; key out of the APK, call through own backend, never commit a key; works on devnet or mainnet.
- Built from 1 Dec. One project, one track (mobile app goes to Seeker or Consumer, not both).
- Submit: public GitHub repo; installable APK linked from README (a GitHub release works); demo video up to 3 min that **shows the wallet flow** on a Seeker, Android device or emulator with Fake Wallet; README with setup steps, `.env.example`, "How Coingecko API is used", "How Solana Mobile is used", 2-4 screenshots/GIFs.
- Not considered: web/PWA, wallet flow that fails when judges install the APK, integrations claimed but not in code, template with a new skin, slides/mockups, leaked keys, fabricated results.
- Judging: Usefulness; CoinGecko data at work; Execution (judges install the APK and run connect + sign); Solana integration via MWA / Seeker Connect; Design and demo. Track lens: does it only make sense on a phone, does the wallet flow work. Bonus: SKR, Seeker Genesis Token, dApp Store readiness.
- Recommended setup: `npx skills add solana-mobile/solana-mobile-skills -g -y`, `npx skills add coingecko/skills -g -y`, CoinGecko MCP and Docs MCP.
- FAQ: AI tools may help, but a real person owns the entry.

## 2. Long Tail Builder Kit

Source: https://faint-thicket-5vqq.here.now/

Four reference builds, one per track, **none for the Seeker track**: wallet interface (Consumer), 24/7 market agent (AI Agents), screener with decision log (Trading), tokenized stocks on Solana (Analytics). None is a game. Fantail does not overlap any recipe. The kit repeats "a recipe with a new skin won't be considered".

## 3. Competition

GitHub search on 11 Dec: about 97 public repos matching "seeker coingecko" created since 1 Dec.

- Crowded: scan-before-you-buy, token safety score, rug alerts, long-tail radar (well over 20 repos). Fantail must not look like any of these. Token risk data appears only as card stats and anti-cheat rules.
- **Direct competitor in this track: `patrickballard/dibs`** (Expo, Seeker, "fantasy draft for long-tail Solana memecoins"). Friend vs friend or vs bot, snake draft of 5 from a daily slate of ~20 memecoins, lineup locked onchain, a 45-second replay race, a home-screen widget, result links. No money.
- Other fantasy/token games: `0xCoope/cap-duel` (Seeker, market-cap guessing game, daily duel, leaderboards, dApp Store submitted), `alangustavo/anti-bet` (PWA, no-loss savings league, not Seeker), `dev-doji/solgecko-draft` (PWA, Consumer track, weekly fantasy with tokenized stocks).
- Crypto Fantasy League (cfl.fun) exists on Seeker already (per PRD).

What Fantail must make obvious against Dibs and CFL in the first 15 seconds:
1. **Seasons with divisions**: 20-manager divisions, promotion and relegation every week, a persistent ladder. Dibs is one-off 1v1 matches.
2. **Salary cap draft** across a whole CoinGecko category (credit price per token), plus captain 2x. Dibs is a snake draft from a fixed slate.
3. **Sponsor-funded prize leagues with onchain escrow** and SGT-only entry, the business model. Dibs has none.
4. **Anti-manipulation scoring**: liquidity floor, 6-hour average price, fixed primary pool, rug penalty, capped upside, all written in Rules.

## 4. Attribution

Source: https://brand.coingecko.com/resources/attribution-guide

- Market data: "Data provided by Coingecko" / "Price data by Coingecko" / "Source: Coingecko" / "Powered by Coingecko API", logo linked to the CoinGecko API page. Pricing FAQ for paid plans: "Data provided by Coingecko" with a link to https://www.coingecko.com/en/api.
- Onchain data: "On-chain data provided by GeckoTerminal" / "Powered by GeckoTerminal", link https://www.geckoterminal.com.
- Place it close to the data; use official logos from the brand kit unmodified; do not claim partnership or endorsement; do not overload a page with attributions. Optional UTM `?utm_source=fantail&utm_medium=referral`.

## 5. CoinGecko API: PRD vs docs

Sources: https://docs.coingecko.com/reference/endpoint-overview, per-endpoint reference pages, https://www.coingecko.com/en/api/pricing, https://docs.coingecko.com/docs/errors-and-rate-limits

| Need | Endpoint | Demo? | Notes |
|---|---|---|---|
| Category list | `/coins/categories/list` | yes | 862 categories today |
| Tokens in a category | `/coins/markets?category=` | yes | per_page max 250 |
| Solana addresses | `/coins/list?include_platform=true` | yes | 6,931 coins have a Solana address |
| Primary pool + liquidity + pool age | `/onchain/networks/solana/tokens/{addr}/pools` | yes | `reserve_in_usd`, `pool_created_at`; 20 per page |
| Token security + holders | `/onchain/networks/solana/tokens/{addr}/info` | yes | `mint_authority`, `freeze_authority`, `holders.count`, `holders.distribution_percentage.top_10`, `gt_score`. Holders are **Beta** |
| Batch price + liquidity | `/onchain/simple/networks/solana/token_price/{addrs}` | yes | liquidity field is `total_reserve_in_usd`; 100 addresses per call on Analyst |
| Pool OHLCV (scoring) | `/onchain/networks/solana/pools/{pool}/ohlcv/hour` | yes | aggregate 1/4/12 for hour; limit max 1000; `before_timestamp`; max 6 months per call |
| Top holders | `.../tokens/{addr}/top_holders` | **no** (Analyst+, Beta) | max 40 on Solana |
| Holder history | `.../tokens/{addr}/holders_chart` | **no** (Analyst+, Beta) | used for BOT Budget captain rule |
| Pool screener | `/onchain/pools/megafilter` | **no** (Analyst+) | `checks` includes `no_honeypot` (PRD said not for Solana; docs do not say so, unverified) |
| Onchain categories | `/onchain/categories` | **no** (Analyst+) | GeckoTerminal categories, 50 per page |

- Auth: Demo `https://api.coingecko.com/api/v3` + `x-cg-demo-api-key`; paid `https://pro-api.coingecko.com/api/v3` + `x-cg-pro-api-key`.
- Limits: Demo 100/min, 10k/month; Basic 300/min; Analyst 500/min, 500k/month. Every request, including 4xx/5xx, counts toward the per-minute limit; only HTTP 200 uses a monthly credit (PRD said errors count; that is true for the per-minute limit only).
- Analyst access is free for registered builders until 31 Dec via https://tally.so/r/4arjxO, **form closes 12 Dec 23:59 UTC**. No key is available in this workspace yet.

## 6. Items the PRD marked "not checked"

Measured on 11 Dec with the keyless public API (rate-limited, so partial samples):

| Category | Solana tokens outside top 100 | Sampled | Total reserve >= $100k |
|---|---|---|---|
| `solana-meme-coins` | 498 | 120 | 72 |
| `solana-ecosystem` | 223 | 30 | 22 |
| `artificial-intelligence` (filtered to Solana) | 80 | 50 | 19 |
| `depin` (filtered to Solana) | 55 | 25 | **1** |

- Only two Solana-specific categories exist: `solana-meme-coins` and `solana-ecosystem`. AI and DePIN need the general category filtered by Solana platform.
- Meme and Ecosystem easily pass the target of 25 eligible tokens. AI is borderline. **DePIN fails the $100k liquidity floor**, so the PRD's sample sponsor league "DePIN Cup" cannot use the default rules. Plan: run the sample sponsored league on an "AI" category, or keep the DePIN name with a documented lower floor. Default chosen: sample sponsored league is **"AI Cup"** on `artificial-intelligence` filtered to Solana, with the same $100k floor.
- Note: `total_reserve_in_usd` sums all pools. Eligibility uses the primary pool's `reserve_in_usd`, which will cut the counts somewhat.

## 7. Solana Mobile

Sources: https://templates.solanamobile.com, https://docs.solanamobile.com (RN quickstart, MWA, SGT, Seeker Connect, dApp Store), https://github.com/solana-mobile/solana-mobile-skills, https://github.com/solana-mobile/mobile-wallet-adapter/releases

- Templates now use **Solana Kit** by default: `expo-kit-minimal`, `expo-kit-uniwind`, `expo-kit-anchor`, `expo-kit-wallet`, `expo-kit-pinocchio`, plus web3.js variants and `kotlin-compose-minimal`. Fantail uses **`expo-kit-anchor`** (Expo + Kit + Anchor client).
- Expo apps need a development build; Expo Go does not work. Android only.
- MWA hook `useMobileWallet()` (`@wallet-ui/react-native-kit`): `connect`, `signMessages(bytes)`, `signIn` (SIWS), `sendTransactions`. Packages at MWA v2.2.1: `@solana-mobile/mobile-wallet-adapter-protocol-kit` 3.0.2, `@solana/kit` v8.
- Seeker Connect (`@solana-mobile/seeker-connect-react-native`, Expo SDK 54+): direct link to the Seeker's own wallet, built on MWA. Optional; MWA is enough to satisfy the rule.
- Fake Wallet for emulators: `npx solana-mobile@latest device install fakewallet` (seen in a competitor README; the releases page only ships the fake dApp APK).
- SGT: package `@solana-mobile/skr-genesis-token` confirmed (`hasSeekerGenesisToken(rpc, address)`, mainnet RPC). Group/metadata address `GT22s89nU4iWFkNXj1Bw6uYhJJWDRPpShHt4Bk8f99Te`. Anti-sybil: SGT held + SIWS signature + one claim per SGT mint (store used mints). This matches the PRD.
- SKR mint address: not found in the pages read; look it up on CoinGecko at build time.
- No official widget or push guidance; library choice to verify during the build (`react-native-android-widget`).

## 8. Differences from the PRD (summary)

1. Submission count is 94, not 66. A direct fantasy competitor exists in this track (Dibs) besides CFL.
2. 2nd and 3rd place also get a 1-year Analyst plan.
3. README section name is "How Solana Mobile is used"; video must show the wallet flow.
4. Builder Kit has no Seeker recipe; no overlap risk with Fantail.
5. Errors count toward the per-minute limit, not the monthly credits.
6. Liquidity field on simple price is `total_reserve_in_usd`; on pools it is `reserve_in_usd`.
7. DePIN on Solana is too thin for a $100k floor. Sample sponsor league becomes "AI Cup".
8. Templates are Solana Kit based now; use `expo-kit-anchor`.
9. Attribution wording "Data provided by Coingecko" confirmed; also onchain variant for GeckoTerminal.
