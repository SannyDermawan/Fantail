<div align="center">
  <img src="docs/readme/icon.png" alt="Fantail" width="96">
  <h1>Fantail</h1>
  <p><strong>Fantasy football. The players are Solana tokens.</strong></p>
  <p>Draft five long-tail tokens, pick a captain, lock the squad with your wallet, and climb the divisions on real CoinGecko prices. A free native Android app, built for Solana Seeker.</p>
  <p>
    <a href="https://github.com/SannyDermawan/Fantail/releases/latest/download/fantail.apk"><strong>Download APK</strong></a>
    &nbsp;|&nbsp;
    <a href="https://youtu.be/d7AtmmnxulI"><strong>Demo video</strong></a>
    &nbsp;|&nbsp;
    <a href="https://explorer.solana.com/address/DaUTpxayNe54yjr67qFovZLThjtdPSx2ArXc1D1hA2j6?cluster=devnet"><strong>Program on devnet</strong></a>
    &nbsp;|&nbsp;
    <a href="#on-chain-proof"><strong>On-chain proof</strong></a>
    &nbsp;|&nbsp;
    <a href="#try-it-in-two-minutes"><strong>Try it</strong></a>
    &nbsp;|&nbsp;
    <a href="docs/RULES.md"><strong>Rules</strong></a>
    &nbsp;|&nbsp;
    <a href="https://x.com/saypotsan"><strong>X</strong></a>
  </p>
  <p>
    <img alt="Android" src="https://img.shields.io/badge/Android-native_app-3DDC84?style=for-the-badge&logo=android&logoColor=white">
    <img alt="Expo SDK 58" src="https://img.shields.io/badge/Expo_SDK_58-000020?style=for-the-badge&logo=expo&logoColor=white">
    <img alt="Solana devnet" src="https://img.shields.io/badge/Solana-devnet-9945FF?style=for-the-badge&logo=solana&logoColor=white">
    <img alt="Mobile Wallet Adapter" src="https://img.shields.io/badge/Mobile_Wallet_Adapter-14F195?style=for-the-badge&logoColor=black">
    <img alt="Anchor 1.2.1" src="https://img.shields.io/badge/Anchor_1.2.1-8_tests-2A5CAB?style=for-the-badge">
    <img alt="Backend 30 tests" src="https://img.shields.io/badge/Backend-30_tests-6E9F18?style=for-the-badge">
    <img alt="CoinGecko API" src="https://img.shields.io/badge/CoinGecko-API-8DC63F?style=for-the-badge&logoColor=white">
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white">
    <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge"></a>
  </p>
</div>

<a href="https://youtu.be/d7AtmmnxulI"><img src="docs/screenshots/video.jpg" alt="Fantasy football. The players are Solana tokens. Five token cards on a stadium pitch. Click to watch the demo video." width="100%"></a>

<img src="docs/readme/demo.gif" alt="Walkthrough recorded on a real phone: scout a token, draft five, sign the lock in Phantom, replay a real week, and the live table" width="100%">

| Live on Solana devnet | Tested | Real market data |
|---|---|---|
| [Anchor program](https://explorer.solana.com/address/DaUTpxayNe54yjr67qFovZLThjtdPSx2ArXc1D1hA2j6?cluster=devnet) with nine seasons open, squads locked from a phone, and a funded prize escrow ([proof](#on-chain-proof)) | 8 program tests on LiteSVM and 30 backend tests; the full draft, lock and score flow run on a real Android phone | Every token, card cost, score and replay comes from the [CoinGecko API](#how-coingecko-api-is-used). Bots are always labelled BOT |

> **No real money.** Everything on-chain runs on devnet, prizes are labelled test tokens, and players never pay to enter.

**Deployment record:**

| Field | Value |
|---|---|
| App | [`fantail.apk`](https://github.com/SannyDermawan/Fantail/releases/latest/download/fantail.apk), v0.1.0, ARM64, package `app.fantail` |
| Program | [`DaUTpxayNe54yjr67qFovZLThjtdPSx2ArXc1D1hA2j6`](https://explorer.solana.com/address/DaUTpxayNe54yjr67qFovZLThjtdPSx2ArXc1D1hA2j6?cluster=devnet) |
| Network | Solana devnet |
| Deploy transaction | [`4uXqAUi6…DUpMm`](https://explorer.solana.com/tx/4uXqAUi6w73YjU41S4zj1D2aqoFURXxAPzWSn9qY2e8GYpUvd7upZQ75FJQLjtYHPba7pApdBsosPvjd8rRDUpMm?cluster=devnet), 11 December 2026, slot `531749184` |
| League authority | [`DiFNnv9f…4S2gxp`](https://explorer.solana.com/address/DiFNnv9fPuXC3DLhFcXgx6hS36j6w2bCdMFN1B4S2gxp?cluster=devnet) |
| Backend API | https://fantail-api.vercel.app ([health](https://fantail-api.vercel.app/api/health), [leagues](https://fantail-api.vercel.app/api/leagues)) |
| Prize token | Test USDC made for the demo cup, [`2sSVmnnB…zhXWVHeD`](https://explorer.solana.com/address/2sSVmnnB5Ku3LJdqJd4217mUkQsDxG5Kh68bzhXWVHeD?cluster=devnet) |
| Source | [`app/anchor/programs/fantail/src/lib.rs`](app/anchor/programs/fantail/src/lib.rs) |

---

## The problem

- **The only way to play is to buy.** People love spotting a small token early and being right about it. In the long tail, that means putting money in, and one rug can end it.
- **Being right leaves no record.** Anyone can claim they called a token. Nothing shows who picked it before it moved.
- **Projects pay for attention they can't measure.** A small project can buy posts, but can't tell whether anyone studied its category.

## The solution

| Problem | How Fantail handles it |
|---|---|
| Playing means buying | You draft tokens, you don't buy them. Squads are scored on real prices and entry is always free |
| Proving you picked it first | Your wallet commits a hash of the squad on Solana before the season starts. The program rejects changes after lock, ours included |
| Rugs | A token that rugs scores -100 for the rest of the season. You lose points, not money |
| Pumped prices | Every score uses the average of the last six hourly closes, so one pumped candle barely moves it |
| Thin pools | A token needs at least $100,000 of liquidity and a pool at least 3 days old to enter a league |
| Many accounts, one person | Prize cups check for a Seeker Genesis Token: one token, one wallet |
| Measurable attention | A sponsor funds a cup in its category, and can see how many people entered and what they picked |

## How it works

1. **Draft.** Pick five tokens from a CoinGecko category. Bigger tokens cost more, and the 100-credit budget never covers the five biggest. Tap a card for liquidity, holders, top-10 share and token authorities.
2. **Captain.** One token counts twice.
3. **Lock.** Mobile Wallet Adapter opens your wallet and you sign one devnet transaction that stores the squad's hash.
4. **Score.** Each token scores its price change since lock, updated every hour. Team score = (2 × captain + the other four) ÷ 6.
5. **Climb.** Divisions have 20 managers. The top three go up and the bottom three go down. BOT managers fill empty seats and leave when people join.

```mermaid
flowchart LR
  D[Draft five] -->|wallet signs commit_squad| L[Squad hash on Solana]
  L -->|season locks| S[Hourly scores]
  S -->|top 3| U[Up a division]
  S -->|bottom 3| W[Down a division]
  S -->|token rugs| R[-100 until the end]
  S -->|season ends| F[Results hash on Solana]
```

Two more ways to play:

- **Replay** runs a real past week in 60 seconds, scored by the same rules. It needs no wallet and works offline.
- **Duels** put you head to head with a friend through a QR code.

| Lobby | Draft | Replay | Prize cup |
|---|---|---|---|
| <img src="docs/screenshots/home.png" alt="Lobby with the next season, draft and duel buttons" width="100%"> | <img src="docs/screenshots/draft.png" alt="Draft pitch with a budget bar and token cards" width="100%"> | <img src="docs/screenshots/replay.png" alt="Replay result: first place with a score of +31.23" width="100%"> | <img src="docs/screenshots/cup.png" alt="AI Cup with 1,000 test USDC in escrow" width="100%"> |
| The next season to lock, and your score in the running one. | Five slots, 100 credits, real tokens. | A real week from November 2026: down 17 points on day 6, first place on day 7. | The prize sits in escrow and links to Solana Explorer. |

---

## On-chain proof

Every transaction is on Solana devnet.

**A squad locked from a phone, then a funded prize cup:**

| Action | Proof |
|---|---|
| Open Solana Meme season 2 (`create_season`) | [`XxhYKEtM…cunRT`](https://explorer.solana.com/tx/XxhYKEtMXLwA3YPUhwz13Br9wXvHX2TRdvLyWVhcYkWrKQdp2VoPKpi48kkmoc4iHrAjXvBvb41AUquYKkcunRT?cluster=devnet) |
| Lock a squad with Phantom through Mobile Wallet Adapter (`commit_squad`), shown in the demo video | [`2rvCyMM1…4WjgwN`](https://explorer.solana.com/tx/2rvCyMM1BGmjn4MWaXznpQdV2jWmCq8XQM6UnCrMkCmxhbPBkxRhg1HowxLT7rNntH8ufxTuE7RerFF7yV4WjgwN?cluster=devnet) |
| The stored squad hash | [`C1r9tqsK…PTJqnUm`](https://explorer.solana.com/address/C1r9tqsKYNBbcCarTf9jpvibnBKF8AdtVkXmSPTJqnUm?cluster=devnet) |
| Open the AI Cup (`create_season`) | [`2gWxMriL…367jH23`](https://explorer.solana.com/tx/2gWxMriLPPCWCkMiZQHeDq9mwXxNTmeJfahUDMRc7jdtkW7buuidjUxv6T3d1uAW2LENG9bVr1LdwPmcm367jH23?cluster=devnet) |
| Fund its prize, 1,000 test USDC (`fund_prize`) | [`vXuJiJYJ…GJLzrD4SV`](https://explorer.solana.com/tx/vXuJiJYJXMEAazKvRAj8snBNGLThWwJr2QnqAv2LytWVLH7GpAbqe3Bf6TLmcXL2gNQqqk2VhyyyPTGJLzrD4SV?cluster=devnet) |
| The escrow vault holding the prize | [`J7vW5cCE…dppRDBPK`](https://explorer.solana.com/address/J7vW5cCEhcbbn5Bw9KsgmaDBH4gRGqoLhWzCdppRDBPK?cluster=devnet) |

**Open seasons.** One locks every day at 21:00 UTC through 22 December 2026, so there is always a squad to draft:

| Season | Locks (UTC) | Created in |
|---|---|---|
| Solana Meme 1 | 15 Dec | [`3wz26HCC…K7m1hq`](https://explorer.solana.com/tx/3wz26HCCnYAnvm1Z17zef8ambJ5BVABQ7KkQBXt4gpisH6YiJcuQ886gdbpUpnNixBrUnXEsaTAdmT11EkK7m1hq?cluster=devnet) |
| Solana Meme 2 | 16 Dec | [`XxhYKEtM…cunRT`](https://explorer.solana.com/tx/XxhYKEtMXLwA3YPUhwz13Br9wXvHX2TRdvLyWVhcYkWrKQdp2VoPKpi48kkmoc4iHrAjXvBvb41AUquYKkcunRT?cluster=devnet) |
| Solana Meme 3 | 17 Dec | [`2U63aJg2…xjPXcaE`](https://explorer.solana.com/tx/2U63aJg29DEtoghXwk97jZbkxb6ydmQyR5RexWmeRBwv7oxVGGhBr29UHpSBp85w9eyxUo2BcuSYuATjkxjPXcaE?cluster=devnet) |
| Solana Meme 4 | 18 Dec | [`jNcVbL3q…G5Wnpn`](https://explorer.solana.com/tx/jNcVbL3q4AutQsAABdgkCAuaMYKcfB61TPwA3xKNADYWhhD2SgQANipv5wUASRspLFUMC3P2zxwGyHth4G5Wnpn?cluster=devnet) |
| Solana Meme 5 | 19 Dec | [`2NFCMDQK…Tt8Zsh`](https://explorer.solana.com/tx/2NFCMDQKs8g7CDjnhRJvMJoSFrsH8uAVSF7pUKez9LxhFKzHEYjwsfhEHMGNwoMMpkxxxF6aHMPcWfXH4RTt8Zsh?cluster=devnet) |
| Solana Meme 6 | 20 Dec | [`2Ceeaq93…D2RoMq`](https://explorer.solana.com/tx/2Ceeaq93DMVE8SxjvNVNqFEZUQZnHtJUb81pZMcDBPUb4HT1DtACaiumhcV3jiC6WRrLPLjXZTeXyeqFp5D2RoMq?cluster=devnet) |
| Solana Meme 7 | 21 Dec | [`3h5xrJWo…WAJALee`](https://explorer.solana.com/tx/3h5xrJWod3Qp83TrvWd1YBcbqSM7Dp9Xgewmmafak6xbr8gditX5sNDRM5BtvFTxxuR6GhgLZCFGzrMCgWAJALee?cluster=devnet) |
| Solana Meme 8 | 22 Dec | [`62ngkSVa…Vibjwzr`](https://explorer.solana.com/tx/62ngkSVaaTj9JzESCsBChTgEVjdjMnRCDAzEhLQGbGJEfvRqxua4FPWjDH52PaJb87TdXcn9b5aM3evmDVibjwzr?cluster=devnet) |
| AI Cup, Seeker owners only | 20 Dec | [`2gWxMriL…367jH23`](https://explorer.solana.com/tx/2gWxMriLPPCWCkMiZQHeDq9mwXxNTmeJfahUDMRc7jdtkW7buuidjUxv6T3d1uAW2LENG9bVr1LdwPmcm367jH23?cluster=devnet) |

## Try it in two minutes

1. Download [`fantail.apk`](https://github.com/SannyDermawan/Fantail/releases/latest/download/fantail.apk) on an ARM64 Android phone and allow installs from this source.
2. Open **Replay**, draft five tokens and kick off. No wallet needed.
3. To lock a real squad, set your wallet app to **devnet** and get a little devnet SOL from the [faucet](https://faucet.solana.com). In Phantom: Settings, Developer Settings, Testnet Mode.
4. Tap **Draft**, pick five tokens and a captain, then **Lock squad on Solana**. It costs about 0.002 devnet SOL.
5. Follow the score in **My team** and **Table**.

Approve the lock within a minute, because Solana transactions expire. Phantom may warn that the app is new or can't be verified. The app and its domain are linked in [`assetlinks.json`](https://fantail-api.vercel.app/.well-known/assetlinks.json), and Fantail only asks for devnet transactions.

---

## Architecture

```mermaid
flowchart LR
  subgraph Phone
    UI[Fantail app] -- Mobile Wallet Adapter --> W[(Wallet)]
  end
  UI -- HTTPS --> API[Hono API on Vercel]
  API -- cached, rate limited --> CG[(CoinGecko API)]
  API --> DB[(Turso)]
  API -- reads squads, opens and finalizes seasons --> P[Fantail program]
  W -- commit_squad --> P
  P --- V[(Prize vault)]
```

- **The program** decides whether a squad is valid: one commitment per wallet, only before lock.
- **CoinGecko** supplies the prices. The scoring code is the same for live seasons and Replay, and a test keeps the app and backend copies in step.
- **The server never holds a user's key.** It checks the on-chain hash against the squad before it counts an entry.
- **Scoring has no scheduler to depend on.** A request starts the scoring run when the last one is over ten minutes old, one run at a time, and missed hours are rebuilt from candles.

## How CoinGecko API is used

Take CoinGecko out and there is no game left. The app never holds an API key: the backend makes every call, caches the response and stays under a per-minute limit.

| Endpoint | Used for | Cache |
|---|---|---|
| `/coins/markets?category=...` | Category members, market cap (card cost), 7-day change | 1 h |
| `/coins/list?include_platform=true` | CoinGecko id to Solana mint address | 24 h |
| `/onchain/networks/solana/tokens/{address}/pools` | Main pool, liquidity and pool age | 6 h |
| `/onchain/networks/solana/tokens/{address}/info` | Holders, top-10 share, mint and freeze authority | 6 h |
| `/onchain/networks/solana/pools/multi/{pools}` | Live liquidity for the rug rule, 30 pools per call | 10 min |
| `/onchain/networks/solana/pools/{pool}/ohlcv/hour` | Hourly candles: lock price, scores, replay week | 30 min |
| `/simple/price?ids=seeker` | SKR price on the prize leagues screen | 10 min |

Code: [`backend/src/coingecko.ts`](backend/src/coingecko.ts), [`backend/src/scoring.ts`](backend/src/scoring.ts).

## How Solana Mobile is used

| Platform piece | How Fantail uses it |
|---|---|
| Mobile Wallet Adapter | Connects the wallet, then signs and sends `commit_squad`. Code: [`wallet.ts`](app/src/lib/wallet.ts), [`program.ts`](app/src/lib/program.ts) |
| Sign In With Solana | Proves who owns the wallet before the Seeker check |
| Seeker Genesis Token | Opens prize cups. The backend verifies the signature, then looks for the token on mainnet. Code: [`auth.ts`](backend/src/auth.ts) |
| Home-screen widget | Your score and rank without opening the app |
| Local alerts | One hour before lock, captain moves 15%, a token rugs, promotion or relegation |
| Camera and haptics | Duels by QR code, and feedback on drags and locks |

## Program interface

| Instruction | Who | What it does |
|---|---|---|
| `create_season(season_id, lock_ts, end_ts)` | League authority | Sets the lock and end times |
| `commit_squad(squad_hash)` | Manager | Stores a SHA-256 hash of the squad, once, before lock |
| `fund_prize(amount)` | Sponsor | Moves prize tokens into a vault owned by the season |
| `finalize(results_hash)` | League authority | Stores the hash of the final results, after the end |
| `pay_prize(amount)` | League authority | Pays from the vault, never more than was funded |
| `transfer_squad(new_hash)` | Manager | One swap mid-season; in the program, not in the app yet |

## Business model

Players never pay. Fantail earns from:

- **Sponsored cups.** A project picks a CoinGecko category and funds the prize into escrow, plus a fee to run the cup. Its own token is left out, so it can't pump it for points.
- **Fantail Pro** (planned). Deeper stats and more private leagues, never better odds.
- **Cosmetics** (planned). Card frames and pitch styles that never change a score.

## Status

| Working today | Not yet |
|---|---|
| Draft, lock, hourly scores, divisions, bots, Replay, duels, widget and alerts | Tested on a Seeker. It has been tested on one Android 12 phone |
| Seasons and a funded prize escrow on devnet | A prize cup played to the end and paid out on devnet. Payouts are covered by program tests |
| Seeker Genesis Token check in the backend | Passed with a real Genesis Token |
| One mid-season swap in the program | The same swap in the app |

There are no outside testers yet, and the AI Cup sponsor is our own demo sponsor.

---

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

### Host the backend

Put `TURSO_URL` and `TURSO_TOKEN` in `backend/.env`, then:

```
cd backend
npx vercel login
npm run deploy
npm run hosted -- src/scripts/open-season.ts --from-file --lock-hours 24 --days 7
```

### Tests

| Suite | Command |
|---|---|
| 30 backend tests: scoring, rugs, bots, division seats, score history, job lease, app and backend parity | `cd backend && npm test` |
| 8 program tests on LiteSVM: commit window, double commit, transfer window, finalize rules, prize limits | `bash scripts/program.sh test` (WSL or Linux, Anchor 1.2.1) |

## Repository

```
app/          Expo (React Native) Android app
app/anchor/   Anchor program and its tests
backend/      Hono API, scoring engine, CoinGecko client, jobs, hosting
docs/         Rules and images
scripts/      Program build and deploy, icon generator
```

## Data and license

Data provided by [CoinGecko](https://www.coingecko.com/en/api?utm_source=fantail&utm_medium=referral). On-chain data provided by [GeckoTerminal](https://www.geckoterminal.com?utm_source=fantail&utm_medium=referral).

Built for the Long Tail hackathon (CoinGecko x Superteam), Seeker Mobile Apps track. Code is under the [MIT license](LICENSE).
