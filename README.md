# BTC race bot — btc-race-24h-20261201-1800

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/nayr66/btc-race-24h-20261201-1800/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/nayr66/btc-race-24h-20261201-1800/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

A long-only hold-with-brake bot for Coinbase Wrapped BTC (cbBTC) against
USDC on 1-minute bars, written for the make.fun BTC race (24 hours live).

## How it trades

- Buys a core position with 95% of cash on the first scored bar and
  holds it for the window's drift.
- A drawdown brake sells everything and stays flat if equity falls 15%
  from its peak, keeping the 25% drawdown guardrail safe in a falling
  window.

## Why

The kit's dev window rose about 2.5% and the only baselines that make
money on it are the ones that simply hold (momentum +$29.67,
buy-and-hold +$25.26, one trade each); every signal-chasing baseline
loses, because most bars of this thin pool are flat and a round trip
costs about 26 bps at full size. This race needs only one filled trade,
so the bot holds the core and lets the brake handle a falling window.
Graded locally on the dev window: net PnL +$24.12 over 1 trade, max
drawdown 1.8%, zero rejected orders.

## Run

The grader runs `node main.ts` (Node 22). The bot speaks
agent-fun/bars-replay/v1 on stdin/stdout via the vendored SDK shim in
`vendor/makefun-bars.ts`. No network, no clock, no randomness: the same
bars always produce the same orders.
