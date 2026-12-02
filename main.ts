// Hold-with-brake for cbBTC/USDC, long only, 1-minute bars.
// Entry: btc-race-24h-20261201-1800 ($100, dev gate PnL > 0, 24h live
// race, guardrails: >= 1 trade, max drawdown <= 25%).
//
// Why this shape: the dev window of this kit (1,440 one-minute bars) rose
// about 2.5%, and the only baselines that make money on it are the ones
// that simply hold (momentum +$29.67 on 1 trade, buy-and-hold +$25.26 on
// 1 trade); every signal-chasing baseline loses (ema-cross -$107 over 72
// trades, adx-momentum -$40 over 28, rsi-bollinger -$15 over 13), and
// dip-buy scalps graded locally lose too, because most bars of this thin
// pool are flat and a round trip costs about 26 bps at full size. This
// race needs only one filled trade, so the bot buys a core position in
// two tranches - most of it on the first scored bar, the rest on a dip
// below the 60-bar mean or after a fixed wait, whichever comes first -
// and then holds for the window's drift. A drawdown brake sells
// everything and stays flat if equity falls DD_BRAKE_BPS from its peak,
// which keeps the 25% drawdown guardrail safe in a falling window.
// Deterministic: no clock, no random, no environment; every number below
// is fixed in this file.
import { BPS, runBars, type BuyInput, type SellInput } from './vendor/makefun-bars.ts';

const FIRST_BPS = 9500;
const SECOND_BPS = 0;
const DIP_BPS = 30;
const DIP_SPAN = 60;
const SECOND_WAIT_BARS = 240;
const DD_BRAKE_BPS = 1500;
const MAX_SLIPPAGE_BPS = 150;

const closes: number[] = [];
/** Whether the first tranche has been bought. */
let firstBought = false;
/** Whether the second tranche has been bought. */
let secondBought = false;
/** Bar seq of the first tranche (for the second tranche's wait). */
let firstSeq = -1;
/** Peak equity seen (for the drawdown brake). */
let peakEquity = 0n;
/** Latched once the drawdown brake fires: stay flat for good. */
let braked = false;

function sma(span: number): number | null {
  if (closes.length < span) return null;
  let s = 0;
  for (let i = closes.length - span; i < closes.length; i++) s += closes[i];
  return s / span;
}

await runBars({
  onBatch(state, batch) {
    for (const bar of batch.bars) closes.push(Number(bar.c));
    const orders: (SellInput | BuyInput)[] = [];
    if (state.warmingUp) return orders;
    const symbol = 'CBBTC';
    const close = state.close(symbol);
    if (close === null) return orders;
    if (state.equity > peakEquity) peakEquity = state.equity;
    const held = state.positions.get(symbol);
    if (!braked && peakEquity > 0n && state.equity * BPS <= peakEquity * (BPS - BigInt(DD_BRAKE_BPS))) {
      braked = true;
      if (held !== undefined) {
        orders.push({ side: 'sell', symbol, qty: held.qty, max_slippage_bps: MAX_SLIPPAGE_BPS });
      }
      return orders;
    }
    if (braked) return orders;
    const minNotional = BigInt(state.hello.fees.min_notional_quote_units);
    if (!firstBought) {
      const slice = (state.cash * BigInt(FIRST_BPS)) / BPS;
      if (slice < minNotional) return orders;
      firstBought = true;
      firstSeq = state.seq;
      orders.push({ side: 'buy', symbol, notional_quote_units: slice, max_slippage_bps: MAX_SLIPPAGE_BPS });
      return orders;
    }
    if (!secondBought) {
      const mean = sma(DIP_SPAN);
      const c = Number(close);
      const dip = mean !== null && c * 10000 <= mean * (10000 - DIP_BPS);
      const waited = firstSeq >= 0 && state.seq - firstSeq >= SECOND_WAIT_BARS;
      if (!dip && !waited) return orders;
      let slice = (state.cash * BigInt(SECOND_BPS)) / BigInt(FIRST_BPS + SECOND_BPS);
      if (slice > state.cash) slice = state.cash;
      if (slice < minNotional) return orders;
      secondBought = true;
      orders.push({ side: 'buy', symbol, notional_quote_units: slice, max_slippage_bps: MAX_SLIPPAGE_BPS });
      return orders;
    }
    return orders;
  },
});
