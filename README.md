# Fantail

Fantasy football for Solana's long tail. Draft five tokens, pick a captain, and climb the divisions. Free to play, and built so it can't be gamed.

Fantail is a native Android app for Solana Seeker, built for the Long Tail hackathon (CoinGecko x Superteam), Seeker Mobile Apps track.

[![Watch the Fantail demo video](docs/screenshots/video.jpg)](https://youtu.be/d7AtmmnxulI)

**[Watch the demo video (2:26)](https://youtu.be/d7AtmmnxulI)** · **[Download the APK](https://github.com/SannyDermawan/Fantail/releases/latest/download/fantail.apk)**

| Lobby | Draft | Replay | Prize cup |
|---|---|---|---|
| ![Lobby](docs/screenshots/home.png) | ![Draft](docs/screenshots/draft.png) | ![Replay result](docs/screenshots/replay.png) | ![Prize cup](docs/screenshots/cup.png) |

> No real money anywhere. Every on-chain action runs on Solana **devnet**, and prizes are labelled devnet test tokens. Players never pay to enter.

## How a season works

1. **Draft.** Pick five tokens from a CoinGecko category. Bigger tokens cost more, and the 100-credit budget never covers the five biggest.
2. **Captain.** One token scores double.
3. **Lock.** Your wallet signs one devnet transaction that stores a hash of the squad, so nobody can change it after the start, us included.
4. **Score.** Scores follow the tokens' price change since lock and update hourly. A token that rugs scores -100 for the rest of the season.
5. **Climb.** Divisions have 20 managers. The top three go up, the bottom three go down. BOT managers fill empty seats and are always labelled BOT.

No season to wait for? **Replay** plays a real past week in 60 seconds, scored by the same rules, and works offline. **Duels** put you head to head with a friend through a QR code.

Full rules: [docs/RULES.md](docs/RULES.md).

## Why it can't be gamed

- **Thin pools are out.** A token needs at least $100,000 of liquidity and a pool at least 3 days old.
- **One candle counts for nothing.** Every score uses the average of the last six hourly closes.
- **Rugs cost you.** A liquidity or price collapse marks the token at -100, and it stays there.
- **One Seeker, one entry.** Prize leagues check for a Seeker Genesis Token, and each one unlocks one wallet.
- **Sponsors can't pump their own token.** It is left out of their cup.

## Install

1. Download `fantail.apk` from the latest [release](https://github.com/SannyDermawan/Fantail/releases).
2. Open it on an Android phone and allow installs from this source.
3. Open Fantail. Replay and the tables work right away, without a wallet.

To lock a squad, set your wallet app to **devnet** and have a little devnet SOL in it ([faucet](https://faucet.solana.com)). Locking costs about 0.002 devnet SOL.

Phantom may warn that the app is new or can't be verified. Fantail's domain and app are linked in [`assetlinks.json`](https://fantail-api.vercel.app/.well-known/assetlinks.json), and it only ever asks for devnet transactions. Approve within a minute, because Solana transactions expire.

## How CoinGecko API is used

The app never holds an API key. It talks to the Fantail backend, which makes every CoinGecko call, caches the responses and stays under a per-minute limit.

| Endpoint | Used for | Cache |
|---|---|---|
| `/coins/markets?category=...` | Category members, market cap (card cost), 7-day change | 1 h |
| `/coins/list?include_platform=true` | CoinGecko id to Solana mint address | 24 h |
| `/onchain/networks/solana/tokens/{address}/pools` | Main pool, liquidity and pool age | 6 h |
| `/onchain/networks/solana/tokens/{address}/info` | Holders, top-10 share, mint and freeze authority | 6 h |
| `/onchain/networks/solana/pools/multi/{pools}` | Live liquidity for the rug rule, 30 pools per call | 10 min |
| `/onchain/networks/solana/pools/{pool}/ohlcv/hour` | Hourly candles: lock price, scores, replay week | 30 min |
| `/simple/price?ids=seeker` | SKR price on the prize leagues screen | 10 min |

## How Solana Mobile is used

- **Mobile Wallet Adapter** connects the wallet, signs and sends `commit_squad`, and signs the Sign In With Solana message for the Seeker check. Code: [`app/src/lib/wallet.ts`](app/src/lib/wallet.ts), [`app/src/lib/program.ts`](app/src/lib/program.ts).
- **Seeker Genesis Token** opens prize leagues. The backend verifies the signature, then looks for the token on mainnet. Code: [`backend/src/auth.ts`](backend/src/auth.ts).
- **Native Android features:** a home-screen widget with your score and rank, local alerts (one hour before lock, captain moves 15%, rugs, promotion), QR duels with the camera, and haptics.

## How Solana is used

The Anchor program `fantail` runs on devnet at [`DaUTpxayNe54yjr67qFovZLThjtdPSx2ArXc1D1hA2j6`](https://explorer.solana.com/address/DaUTpxayNe54yjr67qFovZLThjtdPSx2ArXc1D1hA2j6?cluster=devnet).

| Instruction | Who | What it does |
|---|---|---|
| `create_season` | League authority | Sets the lock and end times |
| `commit_squad` | Manager | Stores a SHA-256 hash of the squad; rejected after lock |
| `fund_prize` | Sponsor | Moves prize tokens into a vault owned by the season |
| `finalize` | League authority | Stores the hash of the final results |
| `pay_prize` | League authority | Pays from the vault, never more than was funded |
| `transfer_squad` | Manager | Allows one swap mid-season; in the program, not in the app yet |

## Business model

Players never pay to play. Fantail earns from:

- **Sponsored cups.** A project picks a CoinGecko category and funds the prize into escrow, plus a fee to run the cup. It gets a season of people studying its category, with every payout visible on Solana Explorer.
- **Fantail Pro** (planned). Deeper stats and more private leagues, never better odds.
- **Cosmetics** (planned). Card frames and pitch styles that never change a score.

## Run it yourself

You need Node 22 or newer and the Android SDK. Expo Go is not supported, because the app uses native modules.

```
cd backend
cp .env.example .env
npm install
npm run build-pool -- solana-meme-coins
npm run open-season -- --no-chain --from-file --lock-hours 24 --days 7
npm run dev
```

`--no-chain` opens a local season without a devnet transaction. Locking a squad needs an on-chain season: set `FANTAIL_AUTHORITY_SECRET` and leave that flag out.

In a second terminal:

```
cd app
npm install
EXPO_PUBLIC_API_URL=http://10.0.2.2:8787 npx expo run:android
```

`10.0.2.2` is your computer as seen from the Android emulator. Without `EXPO_PUBLIC_API_URL` the app uses the hosted backend.

The program builds in WSL with Anchor 1.2.1: `scripts/program.sh build`, `test` or `deploy`.

### Host the backend

The backend runs on Vercel with a Turso database. Put `TURSO_URL` and `TURSO_TOKEN` in `backend/.env`, then:

```
cd backend
npx vercel login
npm run deploy
npm run hosted -- src/scripts/open-season.ts --from-file --lock-hours 24 --days 7
```

Hourly scores have no scheduler to depend on: a request starts the scoring run when the last one is over ten minutes old, and missed hours are rebuilt from CoinGecko candles.

## Tests

- Backend scoring, bots, score history, job lease and app/backend parity: `cd backend && npm test`
- Anchor program on LiteSVM: `scripts/program.sh test`

## Repository

```
app/          Expo (React Native) Android app
app/anchor/   Anchor program
backend/      Hono API, scoring engine, CoinGecko client, jobs
docs/         Rules and screenshots
scripts/      Program build and deploy, icon generator
```

## Data

Data provided by [CoinGecko](https://www.coingecko.com/en/api?utm_source=fantail&utm_medium=referral). On-chain data provided by [GeckoTerminal](https://www.geckoterminal.com?utm_source=fantail&utm_medium=referral).
