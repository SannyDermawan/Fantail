# Fantail rules

The code is the source of truth: `backend/src/scoring.ts` (pure, unit-tested) and `app/anchor/programs/fantail/src/lib.rs`.

## Free to play

No entry fee in any league. All on-chain actions run on Solana devnet. Prizes in sponsored leagues are devnet test tokens, labelled as such, funded by the sponsor before the league starts.

## Token pool

- One CoinGecko category per league (for example Solana Meme). Solana tokens only.
- A token enters the pool only if its main pool has at least **$100,000 liquidity** and is at least **3 days old**. The 100 largest tokens by market cap are left out: this is the long tail.
- Up to 40 tokens per pool. In a sponsored league the sponsor's own token is excluded.

## Squad

- Five tokens and one captain.
- Each token costs **10 to 30 credits** on a log scale of market cap. The budget is set per pool so that the five dearest tokens never fit.

## Lock

- The squad must be locked before the season starts. The app sends `commit_squad` with a SHA-256 hash of `{season, manager, tokens sorted, captain, salt}`. Commits after lock are rejected by the program.
- The program also supports one transfer per season, from 2 days after lock. The app does not offer it yet.

## Scoring

- Prices are the **mean of hourly closes over the last 6 hours** from the token's main pool (CoinGecko on-chain OHLCV). The lock price uses the 6 hours before lock.
- Token score = percent change from lock price, clamped to **-100 to +300**.
- Team score = (2 x captain + the other four) / 6, rounded to 2 decimals.
- **Rug**: if liquidity falls under $10,000 or by more than 80% since lock, or the 6-hour price is 10% or less of the lock price, the token is marked rugged and scores -100 for the rest of the season.
- Ties go to the squad that was locked earlier.

## Divisions

- Divisions of 20. Three tiers: Premier, Championship, League One. New managers start in League One.
- Top 3 are promoted, bottom 3 relegated.
- Empty seats are filled with BOT managers that follow fixed, public strategies. They are always labelled BOT and never win prizes.

## Prize leagues

- Open only to Seeker owners. The app signs a Sign In With Solana message; the backend checks the wallet holds a Seeker Genesis Token on mainnet. One SGT unlocks one wallet.
- The sponsor funds the escrow vault (a PDA owned by the program) before lock. After the end, the authority posts a results hash (`finalize`) and the program pays from the vault (`pay_prize`); it cannot pay more than was funded.

## Replay

A real past week from CoinGecko hourly candles, played back in about 60 seconds. Draft data in replay only shows what was known before that week's lock (24h volume instead of liquidity, no holder data), and rugs are triggered by price only.

## Data

Market and on-chain data provided by CoinGecko and GeckoTerminal. All calls go through the Fantail backend with caching and rate limits; the app never holds an API key.
