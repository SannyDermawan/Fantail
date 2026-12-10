# Fantail

Fantasy football for Solana's long tail. Draft five tokens, climb weekly divisions, win sponsor prizes. Free to play, and built so it can't be gamed.

Native Android app for Solana Seeker, built for the Long Tail hackathon (CoinGecko x Superteam), Seeker Mobile Apps track.

> No real money anywhere. Every on-chain action runs on Solana **devnet**; prize tokens are labelled devnet test tokens. Players never pay to enter.

## The story

Raka owns a Seeker, follows small Solana tokens, and has been rugged more than once. He wants the fun of picking tokens and beating other people without putting money on them. Sari runs marketing for a small Solana project; she pays for attention she can't measure and wants thousands of people studying her category for a week.

Fantail gives Raka a weekly league: five tokens from a CoinGecko category, a salary cap, a captain who scores double, and a division table where the top three go up and the bottom three go down. It gives Sari a sponsored cup: she funds the prize into on-chain escrow, her own token is left out of the pool, and Seeker owners spend a week researching her category.

Crypto Fantasy League showed that people enjoy fantasy with tokens. Fantail brings the season-and-divisions format to the long tail, free, and resistant to manipulation:

| | Crypto Fantasy League | Fantail |
|---|---|---|
| Format | Short matches | Weekly seasons in divisions of 20, promotion and relegation |
| Tokens | Curated list | Solana long-tail tokens by CoinGecko category, salary cap |
| Data | Own price feed | CoinGecko on-chain OHLCV averaged over 6 hours, plus liquidity and holders |
| Anti-manipulation | | Liquidity floor, averaged prices, rug penalty, Seeker-only prize leagues |
| Player money | Paid contests exist | Free. Sponsors fund prizes into escrow |

Full rules: [docs/RULES.md](docs/RULES.md). Story, video script and submit text: [docs/STORY.md](docs/STORY.md).

## Install the APK in 3 steps

1. Download `fantail.apk` from the latest [release](https://github.com/SannyDermawan/Fantail/releases).
2. Open it on the phone and allow installing from this source.
3. Open Fantail, tap **Connect wallet** and approve in your wallet (Seed Vault on Seeker, Phantom or Solflare elsewhere). Switch the wallet to devnet; locking a squad costs about 0.002 devnet SOL (free from a faucet).

## How CoinGecko API is used

All CoinGecko calls go through the Fantail backend, which caches every response in libSQL with a TTL and keeps a per-minute limiter. The app never holds an API key.

| Endpoint | Used for | Cache |
|---|---|---|
| `/coins/markets?category=...` | Category members, market cap (card cost), 7-day change | 1 h |
| `/coins/list?include_platform=true` | CoinGecko id to Solana mint address | 24 h |
| `/onchain/networks/solana/tokens/{address}/pools` | Main pool, liquidity, pool age (liquidity floor) | 6 h |
| `/onchain/networks/solana/tokens/{address}/info` | Holders, top-10 share, mint and freeze authority (risk flags) | 6 h |
| `/onchain/networks/solana/pools/multi/{pools}` | Live liquidity for the rug rule, one call per 30 pools | 10 min |
| `/onchain/networks/solana/pools/{pool}/ohlcv/hour` | Hourly candles: lock price, 6-hour average score, replay week | 30 min |
| `/simple/price?ids=seeker` | SKR price shown next to prize leagues | 10 min |

Modes: `COINGECKO_PLAN=pro` (Analyst key, `pro-api.coingecko.com`), `demo`, or `none` (keyless public endpoints for development). Attribution ("Data provided by CoinGecko", "On-chain data provided by GeckoTerminal") is shown on every screen that shows market data.

## How Solana Mobile is used

- **Mobile Wallet Adapter** (`@wallet-ui/react-native-kit`): connect, sign and send `commit_squad` to lock a squad, and Sign In With Solana for the Seeker check. On Seeker this opens Seed Vault.
- **Seeker Genesis Token**: prize leagues are open only to Seeker owners. The backend verifies the SIWS signature, then checks the wallet holds an SGT on mainnet (`@solana-mobile/skr-genesis-token`). One SGT mint unlocks one wallet, so one person can't enter with a hundred accounts.
- **Native Android**: home-screen widget with your score and rank, local notifications (lock in 1 hour, captain moves 15%, rug, promotion), QR duels with the camera, haptics on every touch. Built for the Seeker's OLED screen: true black.
- **Solana dApp Store**: the release APK is signed and ready to submit.

## How Solana is used

Anchor program `fantail` on devnet, id `DaUTpxayNe54yjr67qFovZLThjtdPSx2ArXc1D1hA2j6`:

- `create_season` (authority): lock and end times.
- `commit_squad` (manager): stores a SHA-256 hash of the squad. Rejected after lock.
- `transfer_squad` (manager): one swap, from 2 days after lock until the end.
- `fund_prize` (sponsor): moves prize tokens into a vault PDA owned by the season.
- `finalize` (authority, after the end): stores the results hash.
- `pay_prize` (authority, after finalize): pays from the vault, never more than was funded.

## For sponsors

A sponsored cup is a week of a community researching your category. You choose the CoinGecko category, fund the prize into escrow before lock, and your own token is excluded so nobody can pump it for points. Entry is free for players and limited to Seeker owners. The escrow and payouts are visible on Solana Explorer.

Business model: sponsored leagues (a fee per cup on top of the prize), Fantail Pro (deeper stats and private leagues, never better odds), and cosmetics that never change a score.

## Repository

```
app/        Expo (React Native) Android app, Anchor program in app/anchor
backend/    Node + Hono API, scoring engine, CoinGecko client, jobs
docs/       RESEARCH, DESIGN, RULES, STORY
scripts/    program build/deploy (WSL), brand icon generator
```

## Run it

Backend:

```
cd backend
cp .env.example .env        # fill in; never commit .env
npm install
npm run build-pool -- solana-meme-coins
npm run open-season -- --from-file --lock-hours 24 --days 7
npm run dev                 # http://localhost:8787
```

App (needs Android SDK; Expo Go is not supported because of native modules):

```
cd app
npm install
npx expo run:android
```

Program (WSL with Anchor 1.2.1 and Solana CLI):

```
scripts/program.sh build
scripts/program.sh test
scripts/program.sh deploy
```

## Tests

- Scoring engine and app/backend parity: `cd backend && npm test` (23 tests).
- Anchor program on LiteSVM: `scripts/program.sh test` (8 tests).

## Data

Data provided by [CoinGecko](https://www.coingecko.com/en/api?utm_source=fantail&utm_medium=referral). On-chain data provided by [GeckoTerminal](https://www.geckoterminal.com?utm_source=fantail&utm_medium=referral).
