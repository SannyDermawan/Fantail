# Fantail story

Kept current as features land. Numbers in "Season 0" are real and only filled in when they exist.

## One line

Fantail is fantasy football for Solana's long tail: draft five tokens, climb weekly divisions, and win sponsor prizes. Free to play, and built so it can't be gamed.

## Who it is for

**Raka, 24, Jakarta, Seeker owner.** Follows small Solana tokens and has been rugged more than once. Wants the thrill of picking tokens without putting money on them, and wants to beat other people at it.

**Sari, marketing at a small Solana project.** Pays KOLs for attention and cannot measure what she gets. Wants thousands of people studying her category for a week.

## How Fantail differs from Crypto Fantasy League

CFL showed that people enjoy fantasy with tokens. Fantail takes the season-and-divisions format to the long tail, free, and hard to manipulate.

| | Crypto Fantasy League | Fantail |
|---|---|---|
| Format | Short matches against other players | Weekly seasons in divisions of 20, top 3 promoted, bottom 3 relegated |
| Tokens | CFL's curated list | Only Solana long-tail tokens, by CoinGecko category, with a salary cap |
| Data | CFL's price feed | CoinGecko: 6-hour average of pool OHLCV, plus liquidity and holders |
| Anti-manipulation | | Liquidity floor, averaged prices, rug penalty, Seeker-only prize leagues (one SGT, one wallet) |
| Player money | Paid contests exist | Free. Prizes are funded by sponsors and held in on-chain escrow |

## What is built (11 Dec)

- Draft screen: CoinGecko category pool, token cards (price, liquidity, holders, top-10 share, risk flags), salary cap, captain. Drag a card up to the pitch.
- Lock: squad hash committed on Solana devnet through Mobile Wallet Adapter (`commit_squad`). One transfer from day 2.
- Divisions: 20 per division, BOT managers fill empty seats and are always labelled BOT.
- Live team: hourly scores from CoinGecko on-chain OHLCV, captain x2, rug stamp, captain +50% celebration.
- Replay: a real past week from CoinGecko candles, played back in 60 seconds against BOTs. Works offline from a bundled file.
- Duels by QR code, prize leagues with escrow, Seeker Genesis Token check via Sign In With Solana, local alerts, home-screen widget.
- Anchor program with 8 LiteSVM tests (commit, lock, transfer window, finalize, escrow fund and pay).

## Video script (3 minutes)

| Time | Scene | Voice-over |
|---|---|---|
| 0:00 | Division table | "Fantasy football, but your players are Solana's long-tail tokens. Free to play. Can't be gamed." |
| 0:15 | Draft | "Pick five tokens from a CoinGecko category. Every card shows price, liquidity, holders and risk flags. Bigger tokens cost more, so you can't just buy the top five. Choose a captain: it scores double." |
| 0:50 | Lock | "Lock the squad with your wallet. Only a hash goes on-chain, on devnet, so nobody can change it after the start, us included." (show explorer) |
| 1:10 | Replay | "Here's a real week from last month, played in 60 seconds. My captain drops 18 percent. One token rugs: minus 100, locked in." Show widget. |
| 1:45 | Anti-manipulation | "Thin pools can't be picked. Scores use a 6-hour average, so a one-candle pump counts for nothing. Prize leagues are only for Seeker owners: one Genesis Token, one wallet." |
| 2:15 | Sponsor | "A project funds a cup. The prize sits in escrow you can check on the explorer, and the sponsor's own token is left out of the pool. Sponsors pay for a week of attention; players never pay." |
| 2:45 | Close | Real tester numbers. "Top three go up. See you in the Premier." |

## Submit description (max 150 words)

Fantail is a fantasy league for Solana's long-tail tokens, built as a native Android app for Seeker. Draft five tokens from a CoinGecko category under a salary cap, pick a captain, and lock the squad on Solana devnet with Mobile Wallet Adapter. Weekly seasons run in divisions of 20: top three promoted, bottom three relegated. Scores come from CoinGecko on-chain OHLCV averaged over six hours, so a one-candle pump does not count; tokens that lose their liquidity are marked rugged at -100. A replay mode plays a real past week in 60 seconds. Prize leagues are funded by sponsors into on-chain escrow and are open only to Seeker owners, one Genesis Token per wallet. Playing is always free. Everything on-chain runs on devnet with labelled test tokens.

## Season 0 (real numbers only)

Not started yet. Testers: none yet.
