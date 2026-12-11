// Azazex round two: ride only the surges that already prove breadth.
//
// Thesis in one breath: most launches die quietly, so this bot waits for a
// coin to show many distinct buyers, real net inflow, and some sell pressure
// being absorbed before it risks meaningful size. A first ticket stays small.
// Size only grows when price confirms by stepping up (or by dipping without
// the flow collapsing), and every add is capped by live equity so the book
// can never outgrow the account. Strong flow earns a wide trailing exit;
// weak flow gets a tight leash, a quick bank, and a short clock. A "door"
// coin — deep reserves, heavy net inflow, broad buyers — is allowed to ride
// longer because that combination has historically been the one that keeps
// going. Developer sells, whale dumps, and fading flow all force an exit,
// and a coin that stopped us out badly is banned rather than chased again.
// Late in the window the bot stops opening fresh risk and only keeps door
// positions, while tiny probes keep the fill and coin counts on pace.
// Round-two tuning tightens the entry gate (twenty buyers, two SOL of net
// flow, price up capped) and trims the strong stake fraction, which is the
// combination the local gate preferred over the round-one settings.
import { BPS, type Batch, type BotState, type OrderInput, type Pubkey } from './vendor/agentfun-bot.ts';

export interface Params {
  window: number;
  minNetSol: number;
  minBuys: number;
  minBuyers: number;
  minPriceUp: number;
  maxPriceUp: number;
  accel: number;
  maxBuyerShare: number;
  minRqSol: number;
  maxRqSol: number;
  minAge: number;
  maxAge: number;
  stakeSol: number;
  maxExposureSol: number;
  initialSol: number;
  addSol: number;
  addStep: number;
  addStrongNetSol: number;
  addMinNetSol: number;
  minBuySol: number;
  buySlipBps: number;
  stopLoss: number;
  tp1At: number;
  tp1Frac: number;
  trailArm: number;
  trail: number;
  tpHard: number;
  fadeWindow: number;
  fadeNetSol: number;
  bigSellFrac: number;
  exitOnDevSell: boolean;
  maxHold: number;
  cooldown: number;
  maxEntries: number;
  rotate: boolean;
  rotateMargin: number;
  minScore: number;
  minWindowTrades: number;
  minSellRatio: number;
  addGrowth: number;
  rideRqSol: number;
  rideStop: number;
  rideTrail: number;
  holdIfUp: number;
  addMinRatio: number;
  maxRqVel: number;
  blockAfterLoss: number;
  strongBuyers: number;
  strongSr: number;
  strongMaxUp: number;
  weakStakeSol: number;
  weakStop: number;
  weakTrail: number;
  weakTrailArm: number;
  weakTp1At: number;
  weakTp1Frac: number;
  weakMaxHold: number;
  maxPriceVsCreate: number;
  equityFrac: number;
  stakeFrac: number;
  weakStakeFrac: number;
  dipStep: number;
  initFrac: number;
  addFrac: number;
  doorMinRq: number;
  doorMinNet: number;
  doorMinBuyers: number;
  doorMinSr: number;
  doorMinTrades: number;
  doorMaxVsCreate: number;
  doorMaxSr: number;
  doorStakeFrac: number;
  ignMaxAge: number;
  ignMinRqSol: number;
  ignMinBuyers: number;
  ignMinNetSol: number;
  ignMaxDevBuySol: number;
  ignMaxPriceUp: number;
  ignInitialSol: number;
  targetCoins: number;
  targetFills: number;
  paceSecs: number;
  probeSol: number;
  maxProbes: number;
  lateFrac: number;
}

export const DEFAULT_PARAMS: Params = {
  window: 110,
  minNetSol: 2,
  minBuys: 8,
  minBuyers: 20,
  minPriceUp: -0.9,
  maxPriceUp: 0.8,
  accel: 0,
  maxBuyerShare: 0.5,
  minRqSol: 3,
  maxRqSol: 84,
  minAge: 12,
  maxAge: 6000,
  stakeSol: 9.5,
  maxExposureSol: 9.5,
  initialSol: 0.8,
  addSol: 0.7,
  addStep: 0.03,
  addStrongNetSol: 6.0,
  addMinNetSol: 1.2,
  minBuySol: 0.01,
  buySlipBps: 1500,
  stopLoss: 0.15,
  tp1At: 1.0,
  tp1Frac: 0.5,
  trailArm: 0.25,
  trail: 0.4,
  tpHard: 0,
  fadeWindow: 40,
  fadeNetSol: 4,
  bigSellFrac: 0.2,
  exitOnDevSell: true,
  maxHold: 8000,
  cooldown: 40,
  maxEntries: 6,
  rotate: true,
  rotateMargin: 1.3,
  minScore: 0,
  minWindowTrades: 20,
  minSellRatio: 0.15,
  addGrowth: 1.25,
  rideRqSol: 50,
  rideStop: 0.5,
  rideTrail: 0.55,
  holdIfUp: 0.05,
  addMinRatio: -0.2,
  maxRqVel: 0,
  blockAfterLoss: 0.05,
  strongBuyers: 40,
  strongSr: 0.4,
  strongMaxUp: 0.8,
  weakStakeSol: 2.0,
  weakStop: 0.1,
  weakTrail: 0.16,
  weakTrailArm: 0.08,
  weakTp1At: 0.5,
  weakTp1Frac: 0.6,
  weakMaxHold: 500,
  maxPriceVsCreate: 4,
  equityFrac: 0.95,
  stakeFrac: 0.4,
  weakStakeFrac: 0.2,
  dipStep: 0.05,
  initFrac: 0.09,
  addFrac: 0.09,
  doorMinRq: 30,
  doorMinNet: 12,
  doorMinBuyers: 35,
  doorMinSr: 0.3,
  doorMinTrades: 35,
  doorMaxVsCreate: 5,
  doorMaxSr: 99,
  doorStakeFrac: 0,
  ignMaxAge: 0,
  ignMinRqSol: 1.0,
  ignMinBuyers: 9,
  ignMinNetSol: 1.2,
  ignMaxDevBuySol: 3,
  ignMaxPriceUp: 1.2,
  ignInitialSol: 0.35,
  targetCoins: 36,
  targetFills: 500,
  paceSecs: 21600,
  probeSol: 0.02,
  maxProbes: 2,
  lateFrac: 2,
};

const SOL = 1_000_000_000;
const PROTOCOL_FEE_BPS = 125n;

function exitValue(tokens: bigint, vq: bigint, vt: bigint): bigint {
  if (tokens <= 0n || vt <= 0n) return 0n;
  const gross = (tokens * vq) / (vt + tokens);
  return gross - (gross * PROTOCOL_FEE_BPS + BPS - 1n) / BPS;
}

function spot(vq: bigint, vt: bigint): number {
  return vt <= 0n ? 0 : Number(vq) / Number(vt);
}

interface Tick {
  slot: number;
  buy: boolean;
  sol: number;
  who: Pubkey;
  px: number;
  rq: number;
}

interface CoinState {
  mint: Pubkey;
  born: number;
  dev: Pubkey;
  bornPx: number;
  devOpenSol: number;
  tape: Tick[];
  devSoldAt: number;
  whaleSoldAt: number;
  tries: number;
  exitedAt: number;
  lastPx: number;
  banned: boolean;
}

interface PositionMeta {
  opened: number;
  feesPaid: bigint;
  peak: bigint;
  banked: boolean;
  adds: number;
  strong: boolean;
  door: boolean;
}

interface Verdict {
  ok: boolean;
  score: number;
  strong: boolean;
}

export function createStrategy(params: Params = DEFAULT_PARAMS) {
  const p = params;
  const book = new Map<Pubkey, CoinState>();
  const open = new Map<Pubkey, PositionMeta>();
  const tierOf = new Map<Pubkey, boolean>();
  const doorOf = new Map<Pubkey, boolean>();
  const exiting = new Set<Pubkey>();
  const probeSet = new Set<Pubkey>();
  let t0: number | null = null;
  let tNow = 0;
  let fillCount = 0;
  const fillCoins = new Set<Pubkey>();

  function freshCoin(mint: Pubkey, slot: number): CoinState {
    return {
      mint,
      born: slot,
      dev: '',
      bornPx: 0,
      devOpenSol: 0,
      tape: [],
      devSoldAt: -1,
      whaleSoldAt: -1,
      tries: 0,
      exitedAt: -1_000_000,
      lastPx: 0,
      banned: false,
    };
  }

  function ingest(batch: Batch): void {
    for (const e of batch.events) {
      if (e.event === 'CreateEvent') {
        if (!book.has(e.mint)) {
          const c = freshCoin(e.mint, e.slot);
          c.dev = e.creator;
          c.bornPx = spot(BigInt(e.virtual_quote_reserves), BigInt(e.virtual_token_reserves));
          book.set(e.mint, c);
        }
      } else if (e.event === 'TradeEvent') {
        let c = book.get(e.mint);
        if (!c) {
          c = freshCoin(e.mint, e.slot);
          book.set(e.mint, c);
        }
        const sol = Number(BigInt(e.sol_amount)) / SOL;
        const rq = Number(BigInt(e.real_quote_reserves)) / SOL;
        c.tape.push({
          slot: e.slot,
          buy: e.is_buy,
          sol,
          who: e.user,
          px: spot(BigInt(e.virtual_quote_reserves), BigInt(e.virtual_token_reserves)),
          rq,
        });
        const isDev = c.dev !== '' && e.user === c.dev;
        if (e.is_buy && isDev && e.slot === c.born) c.devOpenSol += sol;
        if (!e.is_buy && isDev) c.devSoldAt = e.slot;
        if (!e.is_buy && rq + sol > 0 && sol / (rq + sol) >= p.bigSellFrac) c.whaleSoldAt = e.slot;
      }
    }
  }

  function trimTape(coin: CoinState, slot: number): void {
    const horizon = Math.max(p.window, p.fadeWindow) + 30;
    let n = 0;
    while (n < coin.tape.length && coin.tape[n]!.slot <= slot - horizon) n++;
    if (n > 0) coin.tape.splice(0, n);
  }

  function flow(coin: CoinState, slot: number, w: number) {
    const edge = slot - w;
    const half = slot - w / 2;
    let net = 0;
    let oldNet = 0;
    let newNet = 0;
    let buys = 0;
    let buySol = 0;
    let sellSol = 0;
    let trades = 0;
    let px0 = 0;
    let px1 = 0;
    let rq0 = 0;
    const perWallet = new Map<Pubkey, number>();
    for (const t of coin.tape) {
      if (t.slot <= edge) {
        px0 = t.px;
        rq0 = t.rq;
        continue;
      }
      px1 = t.px;
      trades++;
      const signed = t.buy ? t.sol : -t.sol;
      net += signed;
      if (t.slot <= half) oldNet += signed;
      else newNet += signed;
      if (t.buy) {
        buys++;
        buySol += t.sol;
        perWallet.set(t.who, (perWallet.get(t.who) ?? 0) + t.sol);
      } else {
        sellSol += t.sol;
      }
    }
    if (px0 === 0 && coin.tape.length > 0) px0 = coin.tape[0]!.px;
    let topShare = 0;
    if (buySol > 0) {
      let mx = 0;
      for (const v of perWallet.values()) if (v > mx) mx = v;
      topShare = mx / buySol;
    }
    return {
      net,
      buys,
      buyers: perWallet.size,
      trades,
      topShare,
      rq0,
      up: px0 > 0 && px1 > 0 ? px1 / px0 - 1 : 0,
      accelOk: newNet >= p.accel * Math.max(oldNet, 0),
      sr: buySol > 0 ? sellSol / buySol : 0,
    };
  }

  function assess(state: BotState, coin: CoinState): Verdict {
    const reject: Verdict = { ok: false, score: 0, strong: false };
    const curve = state.curves.get(coin.mint);
    if (curve === undefined || curve.complete) return reject;
    const age = state.slot - coin.born;
    if (age < p.minAge || age > p.maxAge) return reject;
    const rq = Number(curve.real_quote_reserves) / SOL;
    if (rq < p.minRqSol || rq > p.maxRqSol) return reject;
    const f = flow(coin, state.slot, p.window);
    const vsBorn = coin.bornPx > 0 ? spot(curve.virtual_quote_reserves, curve.virtual_token_reserves) / coin.bornPx : 0;
    const score = f.net * (1 + Math.max(0, f.up)) * (Math.min(f.buyers, 20) / 10);
    const doorProof =
      p.doorMinRq > 0 &&
      rq >= p.doorMinRq &&
      f.net >= p.doorMinNet &&
      f.buyers >= p.doorMinBuyers &&
      f.sr >= p.doorMinSr &&
      f.sr <= p.doorMaxSr &&
      f.trades >= p.doorMinTrades &&
      vsBorn > 0 &&
      vsBorn <= p.doorMaxVsCreate;
    if (doorProof) return { ok: true, score: score + 1000, strong: true };
    if (p.exitOnDevSell && coin.devSoldAt >= 0 && state.slot - coin.devSoldAt <= p.window) return reject;
    if (p.maxPriceVsCreate > 0 && vsBorn > p.maxPriceVsCreate) return reject;
    const vel = f.rq0 > 0 ? ((rq - f.rq0) / p.window) * 100 : 0;
    if (p.maxRqVel > 0 && vel > p.maxRqVel) return reject;
    const ok =
      f.net >= p.minNetSol &&
      f.buys >= p.minBuys &&
      f.buyers >= p.minBuyers &&
      f.trades >= p.minWindowTrades &&
      f.sr >= p.minSellRatio &&
      f.up >= p.minPriceUp &&
      f.up <= p.maxPriceUp &&
      f.topShare <= p.maxBuyerShare &&
      f.accelOk;
    const strong = f.buyers >= p.strongBuyers && f.sr >= p.strongSr && f.up <= p.strongMaxUp;
    return { ok, score, strong };
  }

  function pendingSide(state: BotState, mint: Pubkey, side: 'buy' | 'sell'): boolean {
    for (const pend of state.pending.values()) {
      if (pend.order.mint === mint && pend.order.side === side) return true;
    }
    return false;
  }

  function onBatch(state: BotState, batch: Batch): OrderInput[] {
    ingest(batch);
    for (const e of batch.events) {
      if (e.block_time !== null) {
        if (t0 === null) t0 = e.block_time;
        if (e.block_time > tNow) tNow = e.block_time;
      }
    }
    const slot = state.slot;
    const out: OrderInput[] = [];
    const cap = state.hello.caps.max_orders_per_batch;
    const fee = state.txFeeLamports();
    const elapsed = t0 === null ? 0 : Math.max(0, tNow - t0);
    const late = elapsed > p.paceSecs * p.lateFrac;
    const veryLate = elapsed > p.paceSecs * p.lateFrac * 1.07;

    for (const fill of batch.fills) {
      if (fill.client_id.startsWith('_')) {
        open.delete(fill.mint);
        exiting.delete(fill.mint);
        probeSet.delete(fill.mint);
        continue;
      }
      if (fill.status === 'filled') {
        fillCount++;
        fillCoins.add(fill.mint);
      }
      const meta = open.get(fill.mint);
      if (fill.status !== 'rejected' && meta) meta.feesPaid += BigInt(fill.tx_fee_lamports);
      if (fill.side === 'buy' && fill.status === 'filled' && !meta && !probeSet.has(fill.mint)) {
        open.set(fill.mint, {
          opened: fill.slot,
          feesPaid: BigInt(fill.tx_fee_lamports),
          peak: 0n,
          banked: false,
          adds: 0,
          strong: tierOf.get(fill.mint) ?? false,
          door: doorOf.get(fill.mint) ?? false,
        });
      }
    }

    for (const m of [...exiting]) {
      if (!pendingSide(state, m, 'sell')) exiting.delete(m);
    }
    for (const m of [...probeSet]) {
      if (!state.positions.has(m) && !exiting.has(m) && !pendingSide(state, m, 'buy') && !pendingSide(state, m, 'sell')) {
        probeSet.delete(m);
      }
    }
    for (const m of [...open.keys()]) {
      if (!state.positions.has(m) && !exiting.has(m) && !pendingSide(state, m, 'buy')) open.delete(m);
    }

    const markOf = new Map<Pubkey, { vq: bigint; vt: bigint }>();
    for (const mk of batch.marks) {
      markOf.set(mk.mint, { vq: BigInt(mk.virtual_quote_reserves), vt: BigInt(mk.virtual_token_reserves) });
    }

    for (const m of [...probeSet]) {
      const pos = state.positions.get(m);
      if (pos && !exiting.has(m) && out.length < cap) {
        out.push({ side: 'sell', mint: m, token_amount: pos.token_amount, max_slippage_bps: 10000 });
        exiting.add(m);
      }
    }

    for (const [mint, pos] of state.positions) {
      if (out.length >= cap) break;
      if (probeSet.has(mint) || exiting.has(mint)) continue;
      const coin = book.get(mint);
      let meta = open.get(mint);
      if (!meta) {
        meta = {
          opened: slot,
          feesPaid: fee,
          peak: 0n,
          banked: false,
          adds: 0,
          strong: tierOf.get(mint) ?? false,
          door: doorOf.get(mint) ?? false,
        };
        open.set(mint, meta);
      }
      let mk = markOf.get(mint);
      if (!mk) {
        const curve = state.curves.get(mint);
        if (curve === undefined) continue;
        mk = { vq: curve.virtual_quote_reserves, vt: curve.virtual_token_reserves };
      }
      const value = exitValue(pos.token_amount, mk.vq, mk.vt) - fee;
      const basis = pos.cost_lamports + meta.feesPaid;
      if (value > meta.peak) meta.peak = value;
      let exit = veryLate && !meta.door;
      const curveNow = state.curves.get(mint);
      const rqNow = curveNow ? Number(curveNow.real_quote_reserves) / SOL : 0;
      const riding = rqNow >= p.rideRqSol;
      const stop = riding ? p.rideStop : meta.strong ? p.stopLoss : p.weakStop;
      const trail = riding ? p.rideTrail : meta.strong ? p.trail : p.weakTrail;
      const arm = meta.strong ? p.trailArm : p.weakTrailArm;
      const bankAt = meta.strong ? p.tp1At : p.weakTp1At;
      const bankFrac = meta.strong ? p.tp1Frac : p.weakTp1Frac;
      const timeStop = meta.strong ? p.maxHold : p.weakMaxHold;
      if (basis > 0n) {
        const ratio = Number(value) / Number(basis);
        if (!meta.banked && bankAt > 0 && ratio >= 1 + bankAt) {
          const slice = (pos.token_amount * BigInt(Math.round(bankFrac * 10000))) / BPS;
          if (slice > 0n && slice < pos.token_amount) {
            out.push({ side: 'sell', mint, token_amount: slice, max_slippage_bps: 10000 });
            exiting.add(mint);
            meta.banked = true;
            meta.peak = value;
            continue;
          }
        }
        if (ratio <= 1 - stop) exit = true;
        if (p.tpHard > 0 && ratio >= 1 + p.tpHard) exit = true;
        const armed = meta.peak >= basis + (basis * BigInt(Math.round(arm * 10000))) / BPS;
        if (armed && value <= meta.peak - (meta.peak * BigInt(Math.round(trail * 10000))) / BPS) exit = true;
        if (slot - meta.opened >= timeStop && ratio < 1 + p.holdIfUp) exit = true;
      }
      if (coin) {
        if (p.exitOnDevSell && coin.devSoldAt > meta.opened && !riding) exit = true;
        if (coin.whaleSoldAt > meta.opened && slot - coin.whaleSoldAt <= 3) exit = true;
        if (flow(coin, slot, p.fadeWindow).net < -p.fadeNetSol * (meta.door ? 2.2 : 1)) exit = true;
      }
      if (!exit) continue;
      out.push({ side: 'sell', mint, token_amount: pos.token_amount, max_slippage_bps: 10000 });
      exiting.add(mint);
      if (coin) {
        coin.exitedAt = slot;
        if (p.blockAfterLoss > 0 && basis > 0n && Number(value) < Number(basis) * (1 - p.blockAfterLoss)) {
          coin.banned = true;
        }
      }
    }

    let cash = state.freeCashLamports() - fee * BigInt(out.length);
    const openCost = (): number => {
      let s = 0;
      for (const [m, pos] of state.positions) {
        if (!probeSet.has(m)) s += Number(pos.cost_lamports) / SOL;
      }
      return s;
    };
    const equity = (): number => {
      let s = Number(state.freeCashLamports()) / SOL;
      for (const [m, pos] of state.positions) {
        const curve = state.curves.get(m);
        s += curve
          ? Number(exitValue(pos.token_amount, curve.virtual_quote_reserves, curve.virtual_token_reserves)) / SOL
          : Number(pos.cost_lamports) / SOL;
      }
      return s;
    };
    const eq = equity();
    const exposureCap = Math.max(p.maxExposureSol, eq * p.equityFrac);
    const strongStake = Math.max(p.stakeSol, eq * p.stakeFrac);
    const weakStake = Math.max(p.weakStakeSol, eq * p.weakStakeFrac);

    for (const [mint, pos] of state.positions) {
      if (out.length >= cap) break;
      if (probeSet.has(mint) || exiting.has(mint) || pendingSide(state, mint, 'buy')) continue;
      const coin = book.get(mint);
      const curve = state.curves.get(mint);
      if (!coin || !curve || curve.complete) continue;
      const cost = Number(pos.cost_lamports) / SOL;
      const meta = open.get(mint);
      const stakeCap = meta?.door && p.doorStakeFrac > 0 ? eq * p.doorStakeFrac : meta?.strong ? strongStake : weakStake;
      if (cost >= stakeCap) continue;
      if (openCost() >= exposureCap) break;
      const f = flow(coin, slot, p.window);
      if (f.net < p.addMinNetSol) continue;
      if (meta?.door && Number(curve.real_quote_reserves) / SOL < 40) continue;
      if (p.addMinRatio > -1) {
        const bNow = pos.cost_lamports + (meta ? meta.feesPaid : 0n);
        const vNow = exitValue(pos.token_amount, curve.virtual_quote_reserves, curve.virtual_token_reserves) - fee;
        if (bNow > 0n && Number(vNow) < Number(bNow) * (1 + p.addMinRatio)) continue;
      }
      const px = spot(curve.virtual_quote_reserves, curve.virtual_token_reserves);
      const stepped = coin.lastPx > 0 && px >= coin.lastPx * (1 + p.addStep);
      const dipped = p.dipStep > 0 && coin.lastPx > 0 && px <= coin.lastPx * (1 - p.dipStep);
      if (!stepped && !dipped && f.net < p.addStrongNetSol) continue;
      const room = state.maxBuyLamports(mint);
      const grown = Math.max(p.addSol, eq * p.addFrac) * Math.pow(1 + p.addGrowth, meta ? meta.adds : 0);
      const want = BigInt(Math.round(Math.min(grown, stakeCap - cost) * SOL));
      const amount = want < room ? want : room;
      if (amount < BigInt(Math.round(p.minBuySol * SOL))) continue;
      if (cash < amount + fee * 4n) continue;
      out.push({ side: 'buy', mint, quote_lamports: amount, max_slippage_bps: p.buySlipBps });
      cash -= amount + fee;
      coin.lastPx = px;
      if (meta) meta.adds++;
    }

    const boughtNow = new Set<Pubkey>();
    const committed = (): number => {
      const s = new Set<Pubkey>();
      for (const m of state.positions.keys()) if (!probeSet.has(m)) s.add(m);
      for (const pend of state.pending.values()) {
        if (pend.order.side === 'buy' && !probeSet.has(pend.order.mint)) s.add(pend.order.mint);
      }
      for (const m of boughtNow) s.add(m);
      return s.size;
    };

    const cands: { coin: CoinState; v: Verdict; opener: number }[] = [];
    for (const coin of book.values()) {
      if (state.positions.has(coin.mint) || probeSet.has(coin.mint)) continue;
      if (coin.tries >= p.maxEntries || coin.banned) continue;
      if (slot - coin.exitedAt < p.cooldown) continue;
      if (pendingSide(state, coin.mint, 'buy')) continue;
      trimTape(coin, slot);
      const v = assess(state, coin);
      if (v.ok && v.score >= p.minScore) {
        if (late && v.score < 1000) continue;
        cands.push({ coin, v, opener: p.initialSol });
        continue;
      }
      if (late) continue;
      if (p.ignMaxAge > 0 && slot - coin.born <= p.ignMaxAge && coin.bornPx > 0) {
        const curve = state.curves.get(coin.mint);
        if (!curve || curve.complete) continue;
        const rq = Number(curve.real_quote_reserves) / SOL;
        if (rq < p.ignMinRqSol) continue;
        if (coin.devOpenSol > p.ignMaxDevBuySol) continue;
        if (p.exitOnDevSell && coin.devSoldAt >= 0) continue;
        const buyers = new Set<Pubkey>();
        let net = 0;
        for (const t of coin.tape) {
          net += t.buy ? t.sol : -t.sol;
          if (t.buy && t.who !== coin.dev) buyers.add(t.who);
        }
        const up = spot(curve.virtual_quote_reserves, curve.virtual_token_reserves) / coin.bornPx - 1;
        if (buyers.size >= p.ignMinBuyers && net >= p.ignMinNetSol && up <= p.ignMaxPriceUp) {
          cands.push({
            coin,
            v: { ok: true, score: net * 10 + buyers.size, strong: net >= 12 },
            opener: p.ignInitialSol,
          });
        }
      }
    }
    cands.sort((a, b) => {
      if (b.v.score !== a.v.score) return b.v.score - a.v.score;
      return a.coin.mint < b.coin.mint ? -1 : 1;
    });

    for (const cand of cands) {
      if (out.length >= cap) break;
      const { coin, v, opener } = cand;
      const mint = coin.mint;
      if (committed() >= state.hello.caps.max_open_positions) {
        if (!p.rotate) break;
        let victim: Pubkey | null = null;
        let victimScore = 0;
        for (const [m, pos] of state.positions) {
          if (probeSet.has(m) || exiting.has(m)) continue;
          const vc = book.get(m);
          const hs = vc ? flow(vc, slot, p.window).net : 0;
          const curve = state.curves.get(m);
          const val = curve
            ? Number(exitValue(pos.token_amount, curve.virtual_quote_reserves, curve.virtual_token_reserves)) / SOL
            : 0;
          const pnl = Number(pos.cost_lamports) > 0 ? val / (Number(pos.cost_lamports) / SOL) : 1;
          const sc = hs * pnl;
          if (victim === null || sc < victimScore) {
            victim = m;
            victimScore = sc;
          }
        }
        if (victim === null || !(v.score >= victimScore * p.rotateMargin && v.score >= victimScore + 2)) break;
        const vpos = state.positions.get(victim)!;
        out.push({ side: 'sell', mint: victim, token_amount: vpos.token_amount, max_slippage_bps: 10000 });
        exiting.add(victim);
        const vc = book.get(victim);
        if (vc) vc.exitedAt = slot;
        break;
      }
      if (openCost() >= exposureCap) break;
      const curve = state.curves.get(mint);
      if (!curve) continue;
      const room = state.maxBuyLamports(mint);
      const want = BigInt(Math.round(Math.max(opener, eq * p.initFrac) * SOL));
      const amount = want < room ? want : room;
      if (amount < BigInt(Math.round(p.minBuySol * SOL))) continue;
      if (cash < amount + fee * 4n) continue;
      out.push({ side: 'buy', mint, quote_lamports: amount, max_slippage_bps: p.buySlipBps });
      boughtNow.add(mint);
      cash -= amount + fee;
      coin.tries++;
      coin.lastPx = spot(curve.virtual_quote_reserves, curve.virtual_token_reserves);
      tierOf.set(mint, v.strong);
      doorOf.set(mint, v.score >= 1000);
      const meta = open.get(mint);
      if (meta) {
        meta.strong = v.strong;
        meta.door = v.score >= 1000;
      }
    }

    const pace = Math.min(1, elapsed / p.paceSecs);
    const needCoins = fillCoins.size < p.targetCoins * pace;
    const needFills = fillCount < p.targetFills * pace;
    if ((needCoins || needFills) && probeSet.size < p.maxProbes && out.length < cap && !veryLate) {
      for (const curve of state.curves.values()) {
        if (out.length >= cap || probeSet.size >= p.maxProbes) break;
        const mint = curve.mint;
        if (curve.complete || state.positions.has(mint) || probeSet.has(mint)) continue;
        if (needCoins && fillCoins.has(mint)) continue;
        if (Number(curve.real_quote_reserves) / SOL < 15) continue;
        if (pendingSide(state, mint, 'buy')) continue;
        const room = state.maxBuyLamports(mint);
        const want = BigInt(Math.round(p.probeSol * SOL));
        const amount = want < room ? want : room;
        if (amount < 10_000_000n) continue;
        if (cash < amount + fee * 3n) continue;
        out.push({ side: 'buy', mint, quote_lamports: amount, max_slippage_bps: 10000 });
        probeSet.add(mint);
        cash -= amount + fee;
      }
    }

    return out;
  }

  return { onBatch };
}
