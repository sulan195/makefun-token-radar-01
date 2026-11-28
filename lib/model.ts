// Token Radar (token-radar-01): the value model and farm plans.
//
// One sealed snapshot of the protocol universe in, one ranked board out. The board
// ranks every protocol that records no token and is not a wrapped, staked or bridged
// product of a token that already trades, by the implied value its token would carry
// if the protocol's record stayed as it is. It does not predict whether or when a
// token is issued: the implied value is this entry's own claim, never make.fun's.
//
// radar-3.2 fits every term of the value model on the snapshot's own PRICED peers --
// the protocols in the snapshot whose token already trades at a market cap of at
// least $1,000,000 -- and keeps a term only when it earns its place twice: once on
// a temporal split (fit on the older half of the peers by listing date, scored on
// the newer half, and the other way round) and once on a five-fold test (fit on four
// fifths of the peers, scored on the held fifth, by slug order). The 18 traded
// peers below $1,000,000 are dust: their caps are not a price the market pays for
// TVL, and they pulled the old fit's held-out error to a factor of x3.74; on the
// 110 priced peers the same pipeline prices unseen peers within x2.50 (temporal)
// and x2.90 (five-fold). Category offsets are partially pooled -- a category's
// median residual shrunk by n/(n+3) -- so a kind with three peers does not carry
// the same weight as one with fifteen. A term that does not beat the term-less
// model on both tests is dropped, and the dashboard prints the fitted coefficients,
// the kept and dropped terms and both held-out error factors, so a reader can check
// the model the way it was checked here. On the priced peers no candidate term
// survives both tests -- growth at full weight worsens the temporal test to x2.84
// from x2.50, age at full weight to x3.12 -- so the price is the fitted line
// (intercept 9.29, TVL slope 0.42) and the pooled category offsets alone. No
// protocol name is ever special-cased: the same fitted function scores every row.
// The term stage of the fit carries its own intercept, so a kept term's coefficient
// is its partial effect and never has to absorb the level the base line and the
// category offsets left behind; the growth term enters as ln(1 + the week's change),
// so no single week, however hot or cold, can multiply a value by an unbounded
// factor.
//
// The board also carries, for each row, the peers' own token record as odds: of the
// protocols listed as long ago as this one, the share that carry a token today. The
// odds are a separate signal beside the implied value, never multiplied into it.
// Age does not price the token -- among priced peers age carries no signal for
// market cap -- so age enters the model through the odds, where the record shows
// it matters, and the dashboard says so with the numbers.

/** One protocol entry: exactly the ten fields the sealed snapshot carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole sealed snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The candidate value terms a fit may keep or drop. */
export type TermKey = 'growth' | 'age' | 'chains';

/** One candidate term's fate: kept with its coefficient, or dropped, with the reason. */
export interface TermReport {
  term: TermKey;
  kept: boolean;
  coefficient: number | null;
}

/** One candidate term set's held-out scores, so the dashboard can print why a term was dropped with numbers. */
export interface TermTest {
  terms: TermKey[];
  walk_forward_factor: number;
  five_fold_factor: number;
}

/** How the chosen model was fitted and how it scored on data it never fitted. */
export interface FitReport {
  /** The priced peers the model was fitted on (mcap at or above the floor below). */
  peers: number;
  /** The priced peers, counted strictly (same as `peers` unless the fallback fired). */
  peers_priced: number;
  /** Traded peers below the price floor, left out of the fit. */
  peers_dust_excluded: number;
  /** The market-cap floor a traded peer must clear to price the fit, in dollars. */
  peer_mcap_floor_usd: number;
  /** The pooling constant: a category offset is shrunk by n/(n+pool_k). */
  pool_k: number;
  /** Peers carrying a listing date (the walk-forward test's field). */
  peers_dated: number;
  /** log(mcap) = intercept + tvl_slope * log(tvl) + category offset + terms level + kept terms. */
  intercept: number;
  tvl_slope: number;
  /** The term stage's own intercept: the level the kept terms are centred on. */
  terms_intercept: number;
  terms: TermReport[];
  /** Every candidate term set's held-out factors, the empty set first. */
  term_tests: TermTest[];
  /** Held-out error factors: exp of the median absolute log error, per test. */
  walk_forward_factor: number;
  five_fold_factor: number;
  /** The factor the board's ranges use: the worse of the two held-out factors. */
  range_factor: number;
  /** The term-less model's worse held-out factor, for comparison. */
  base_factor: number;
  /** The peers' median age in days, imputed where a listing date is absent. */
  median_age_days: number;
}

/** One calibrated category offset, with the peers behind it. */
export interface CategoryOffset {
  category: string;
  offset: number;
  comps: number;
}

/** The full calibration: the fit, the category offsets and the odds table. */
export interface Calibration {
  fit: FitReport;
  by_category: CategoryOffset[];
  odds: OddsTable;
}

/** One age band of the peers' token record. */
export interface OddsBand {
  label: string;
  min_days: number;
  protocols: number;
  with_token: number;
  rate: number;
}

/** The peers' token record by age band, plus the whole-field rate. */
export interface OddsTable {
  bands: OddsBand[];
  overall_rate: number;
}

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** The farm verdict's stated scenario: printed on the dashboard, never hidden. */
export const FARM_SCENARIO = {
  /** Share of the implied value assumed to reach farmers, as a fraction. */
  farmer_share: 0.01,
  /** Equal farmers the share is assumed to be split across. */
  farmer_wallets: 10_000,
};

/** Gas per on-chain action, by the class of the chain the action runs on. */
export const GAS_BY_CLASS = { ethereum: 14, cheap: 1.5, other: 5 } as const;

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  model: {
    category_offset: number;
    category_comps: number;
    growth_pct: number;
    fitted_log: number;
    range_low_usd: number;
    range_high_usd: number;
    odds: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** A board row's compact form for data.js, with everything the page renders. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  range_low_usd: number;
  range_high_usd: number;
  odds: number;
  category_offset: number;
  category_comps: number;
  growth_pct: number;
  farm_cost_usd: number;
  farm_hours: number;
  farm_net_per_hour: number;
  farm_breakeven_farmers: number;
  verdict: string;
  watchlist: boolean;
}

/** A live-token protocol: it already trades, so the board shows the market's own value. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
  mcap_tvl: number | null;
}

/** A pre-token protocol the board sets aside, with the house rule that sets it aside. */
export interface SetAsideRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  reason: string;
}

/** The whole field, accounted: every snapshot protocol in exactly one class. */
export interface Accounting {
  total: number;
  ranked: number;
  live: number;
  set_aside: number;
}

/** A live-token protocol in one category, for the detail view's comparables. */
export interface CategoryCompPeer {
  slug: string;
  name: string;
  tvl_usd: number;
  mcap_usd: number;
  mcap_tvl: number | null;
}

/** What the market pays for one kind: its live-token protocols and their median multiple. */
export interface CategoryComp {
  category: string;
  peer_count: number;
  median_mcap_tvl: number | null;
  peers: CategoryCompPeer[];
}

/** Everything the dashboard needs: the board, the live set, the set-aside set, the fit. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  set_aside_size: number;
  total_implied_usd: number;
  accounting: Accounting;
  fit: FitReport;
  calibration: CategoryOffset[];
  comps: CategoryComp[];
  odds: OddsTable;
  scenario: typeof FARM_SCENARIO;
  rows: RadarRow[];
  live: LiveRow[];
  set_aside: SetAsideRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** The model's version label: the dashboard names it. */
export const MODEL_VERSION = 'radar-3.2';

/** A traded peer's market cap must clear this to price the fit: below it a cap is dust, not a price. */
export const PRICED_PEER_MIN_MCAP_USD = 1_000_000;
/** Fewer priced peers than this and the fit falls back to every traded peer, so the tests stay well-posed. */
export const PRICED_PEER_MIN_COUNT = 8;
/** A category offset is shrunk by n/(n+POOL_K): small kinds do not carry a full median. */
export const POOL_K = 3;

/** How many live-token protocols the dashboard's Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** The median of a sorted array of numbers. */
function median(sorted: number[]): number {
  if (sorted.length === 0) return NaN;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** The median of an unsorted array (the input is copied, never mutated). */
function medianOf(values: number[]): number {
  return median([...values].sort((a, b) => a - b));
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
/** A whole word wrapped, staked or staking in a name. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;
/** Categories that are a wrapped, staked or bridged product of a token that trades. */
const PRODUCT_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);
/** Exchange names a protocol name must not begin with. */
const EXCHANGE_PREFIXES = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol carries any token record at all (a cap, a gecko id or a symbol). */
export function hasTokenRecord(p: SnapshotProtocol): boolean {
  return !isPreToken(p);
}

/**
 * Why a pre-token protocol is NOT a protocol still waiting on a launch of its own,
 * under the house's own watchlist rule — or null when it is one. A wrapped, staked
 * or bridged product of a token that already trades is not a token that does not
 * exist yet: WBTC is Bitcoin on Ethereum, Binance staked ETH is ETH in Binance's
 * staking product, and neither is a protocol still waiting on a launch of its own.
 */
export function exclusionReason(p: SnapshotProtocol): string | null {
  if (p.category !== null && PRODUCT_CATEGORIES.has(p.category)) return `category ${p.category}: a wrapped, staked or bridged product`;
  if (VERSIONED.test(p.name)) return 'name ends in a version marker: a pool of another protocol';
  if (WRAPPED_WORD.test(p.name)) return 'name carries wrapped, staked or staking';
  for (const prefix of EXCHANGE_PREFIXES) {
    if (p.name.startsWith(prefix)) return `name begins with ${prefix}`;
  }
  return null;
}

/** Whether a protocol is one the board may rank: pre-token and not a product of a token that trades. */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && exclusionReason(p) === null;
}

// ---------------------------------------------------------------------------
// The fitted value model
// ---------------------------------------------------------------------------

/** A traded peer reduced to the numbers the fit reads. */
interface Peer {
  slug: string;
  category: string;
  mcap_usd: number;
  log_mcap: number;
  log_tvl: number;
  growth: number; // ln(1 + the clamped 7-day change as a fraction)
  log_chains: number; // ln(chain count, at least 1)
  listed_at: string | null;
  age_days: number | null;
}

/**
 * The growth feature: ln(1 + the 7-day change as a fraction), the change first
 * clamped to [-50%, +150%]. In log form the feature is bounded both ways -- a
 * +150% week contributes ln(2.5), a -50% week ln(0.5) -- so a fitted coefficient
 * can tilt a value but never multiply it by an extreme factor on one week's move.
 */
function growthFeature(p: SnapshotProtocol): number {
  return Math.log(1 + Math.min(150, Math.max(-50, finite(p.change_7d, 0))) / 100);
}

/** The traded peers of a snapshot: a token with a market cap above zero on TVL above zero. */
function tradedPeers(snapshot: Snapshot): Peer[] {
  const peers: Peer[] = [];
  for (const p of snapshot.protocols) {
    if (p.mcap_usd === null || p.mcap_usd <= 0 || p.tvl_usd <= 0) continue;
    peers.push({
      slug: p.slug,
      category: p.category ?? 'Other',
      mcap_usd: p.mcap_usd,
      log_mcap: Math.log(p.mcap_usd),
      log_tvl: Math.log(p.tvl_usd),
      growth: growthFeature(p),
      log_chains: Math.log(Math.max(1, p.chains.length)),
      listed_at: p.listed_at,
      age_days: ageDays(snapshot.as_of, p.listed_at),
    });
  }
  return peers;
}

/**
 * The priced peers: traded peers whose market cap clears PRICED_PEER_MIN_MCAP_USD.
 * A token below $1,000,000 of market cap is dust -- its cap is not a price the
 * market pays for TVL, and it pulled the old fit's held-out error to a factor of
 * x3.74. Fewer than PRICED_PEER_MIN_COUNT priced peers and the fit falls back to
 * every traded peer, so the tests stay well-posed on a small snapshot.
 */
export function pricedPeers(snapshot: Snapshot): Peer[] {
  const all = tradedPeers(snapshot);
  const priced = all.filter((p) => p.mcap_usd >= PRICED_PEER_MIN_MCAP_USD);
  return priced.length >= PRICED_PEER_MIN_COUNT ? priced : all;
}

/** Solve a small dense linear system by Gaussian elimination with partial pivoting. */
function solveLinear(a: number[][], b: number[]): number[] | null {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]!]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(m[r]![col]!) > Math.abs(m[pivot]![col]!)) pivot = r;
    if (Math.abs(m[pivot]![col]!) < 1e-12) return null;
    if (pivot !== col) [m[col], m[pivot]] = [m[pivot]!, m[col]!];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = m[r]![col]! / m[col]![col]!;
      for (let c = col; c <= n; c++) m[r]![c]! -= factor * m[col]![c]!;
    }
  }
  return m.map((row, i) => row[n]! / row[i]!);
}

/** Least squares for y ~ X (X rows carry their own intercept column). Null when singular. */
function ols(x: number[][], y: number[]): number[] | null {
  const k = x[0]!.length;
  const xtx: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  const xty: number[] = new Array<number>(k).fill(0);
  for (let i = 0; i < x.length; i++) {
    for (let a = 0; a < k; a++) {
      xty[a]! += x[i]![a]! * y[i]!;
      for (let b = 0; b < k; b++) xtx[a]![b]! += x[i]![a]! * x[i]![b]!;
    }
  }
  return solveLinear(xtx, xty);
}

/** A fitted pipeline: the base line, the category offsets and the term coefficients. */
interface FittedModel {
  intercept: number;
  tvl_slope: number;
  offsets: Map<string, number>;
  offset_comps: Map<string, number>;
  coef: Partial<Record<TermKey, number>>;
  /** The term stage's own intercept (0 when no term is fitted). */
  terms_intercept: number;
  /** The training peers' median age in days: the age an unlisted record is scored at. */
  median_age_days: number;
}

/** The feature value of one candidate term for one peer-shaped record. */
function termValue(term: TermKey, r: { growth: number; age_days: number | null; log_chains: number }, medianAgeDays: number): number {
  if (term === 'growth') return r.growth;
  if (term === 'age') return Math.log(1 + (r.age_days ?? medianAgeDays) / 365.25);
  return r.log_chains;
}

const ALL_TERMS: TermKey[] = ['growth', 'age', 'chains'];

/**
 * Fit the pipeline on a training set of peers: log(mcap) on log(TVL), then a median
 * category offset per category with three or more peers, then least squares on the
 * chosen terms over what is left -- with an intercept of its own, so the terms are
 * fitted as partial effects around the level the earlier stages left, not forced
 * through the origin. The age an unlisted peer is scored at is the TRAINING peers'
 * median, computed here, so a held-out fold never lends its ages to the fit that
 * scores it. Deterministic: medians and sums only.
 */
function fitPipeline(train: Peer[], terms: TermKey[]): FittedModel {
  const trainAges = train.map((p) => p.age_days).filter((a): a is number => a !== null).sort((a, b) => a - b);
  const median_age_days = trainAges.length > 0 ? median(trainAges) : 365;
  const base = ols(
    train.map((p) => [1, p.log_tvl]),
    train.map((p) => p.log_mcap),
  ) ?? [0, 1];
  const intercept = base[0]!;
  const tvl_slope = base[1]!;
  const residuals = train.map((p) => p.log_mcap - (intercept + tvl_slope * p.log_tvl));
  const byCategory = new Map<string, number[]>();
  train.forEach((p, i) => {
    const list = byCategory.get(p.category) ?? [];
    list.push(residuals[i]!);
    byCategory.set(p.category, list);
  });
  const offsets = new Map<string, number>();
  const offset_comps = new Map<string, number>();
  for (const [category, list] of byCategory) {
    if (list.length >= 3) {
      // Partial pooling: a kind's median residual is shrunk by n/(n+POOL_K), so a
      // kind with three peers does not carry the same weight as one with fifteen.
      offsets.set(category, medianOf(list) * (list.length / (list.length + POOL_K)));
      offset_comps.set(category, list.length);
    }
  }
  const coef: Partial<Record<TermKey, number>> = {};
  let terms_intercept = 0;
  if (terms.length > 0) {
    const rest = train.map((p, i) => residuals[i]! - (offsets.get(p.category) ?? 0));
    const x = train.map((p) => [1, ...terms.map((t) => termValue(t, p, median_age_days))]);
    const beta = ols(x, rest);
    if (beta !== null) {
      terms_intercept = beta[0]!;
      terms.forEach((t, i) => (coef[t] = beta[i + 1]!));
    }
  }
  return { intercept, tvl_slope, offsets, offset_comps, coef, terms_intercept, median_age_days };
}

/** Predict log(mcap) for one peer-shaped record under a fitted model. */
function predictLog(model: FittedModel, r: { category: string; log_tvl: number; growth: number; age_days: number | null; log_chains: number }): number {
  let y = model.intercept + model.tvl_slope * r.log_tvl + (model.offsets.get(r.category) ?? 0) + model.terms_intercept;
  for (const t of ALL_TERMS) {
    const c = model.coef[t];
    if (c !== undefined) y += c * termValue(t, r, model.median_age_days);
  }
  return y;
}

/** The median absolute log error of a fitted model on a held-out set. */
function heldOutError(model: FittedModel, test: Peer[]): number {
  if (test.length === 0) return NaN;
  return medianOf(test.map((p) => Math.abs(p.log_mcap - predictLog(model, p))));
}

/**
 * Temporal-split error: fit on the older half of the dated peers, score the newer
 * half; fit on the newer half, score the older. Both directions, one median -- a
 * two-way temporal split, named as what it is.
 */
function temporalSplitError(peers: Peer[], terms: TermKey[]): number {
  const dated = peers
    .filter((p) => p.listed_at !== null)
    .sort((a, b) => (a.listed_at! < b.listed_at! ? -1 : a.listed_at! > b.listed_at! ? 1 : a.slug < b.slug ? -1 : 1));
  if (dated.length < 8) return NaN;
  const half = Math.floor(dated.length / 2);
  const older = dated.slice(0, half);
  const newer = dated.slice(half);
  const m1 = fitPipeline(older, terms);
  const m2 = fitPipeline(newer, terms);
  const errors = [
    ...newer.map((p) => Math.abs(p.log_mcap - predictLog(m1, p))),
    ...older.map((p) => Math.abs(p.log_mcap - predictLog(m2, p))),
  ];
  return medianOf(errors);
}

/** Five-fold error: folds by slug order, each fifth held out once, one median. */
function fiveFoldError(peers: Peer[], terms: TermKey[]): number {
  const sorted = [...peers].sort((a, b) => (a.slug < b.slug ? -1 : 1));
  if (sorted.length < 10) return NaN;
  const errors: number[] = [];
  for (let fold = 0; fold < 5; fold++) {
    const test = sorted.filter((_, i) => i % 5 === fold);
    const train = sorted.filter((_, i) => i % 5 !== fold);
    const model = fitPipeline(train, terms);
    errors.push(...test.map((p) => Math.abs(p.log_mcap - predictLog(model, p))));
  }
  return errors.length > 0 ? medianOf(errors) : NaN;
}

/**
 * Choose the term set: every subset is scored on both held-out tests, and a subset
 * qualifies only when it beats the term-less model on both. Among the qualifiers
 * the winner is the one whose worse test error is smallest; ties go to fewer terms.
 * Every subset's scores are returned as term_tests, so the dashboard can print why
 * a term was dropped with numbers instead of a claim.
 */
function chooseTerms(peers: Peer[]): { terms: TermKey[]; wf: number; cv: number; base_wf: number; base_cv: number; term_tests: TermTest[] } {
  const subsets: TermKey[][] = [[], ['growth'], ['age'], ['chains'], ['growth', 'age'], ['growth', 'chains'], ['age', 'chains'], ['growth', 'age', 'chains']];
  const scored = subsets.map((terms) => ({ terms, wf: temporalSplitError(peers, terms), cv: fiveFoldError(peers, terms) }));
  const base = scored[0]!;
  let best = base;
  for (const s of scored.slice(1)) {
    if (!(s.wf < base.wf - 0.005 && s.cv < base.cv - 0.005)) continue;
    const worse = Math.max(s.wf, s.cv);
    const bestWorse = Math.max(best.wf, best.cv);
    if (best === base || worse < bestWorse - 1e-9 || (Math.abs(worse - bestWorse) <= 1e-9 && s.terms.length < best.terms.length)) best = s;
  }
  return {
    terms: best.terms,
    wf: best.wf,
    cv: best.cv,
    base_wf: base.wf,
    base_cv: base.cv,
    term_tests: scored.map((s) => ({ terms: s.terms, walk_forward_factor: Math.exp(s.wf), five_fold_factor: Math.exp(s.cv) })),
  };
}

/**
 * Fit radar-3 on the snapshot: choose the terms by the two held-out tests, refit on
 * every priced peer, and report the fit with both error factors.
 */
export function calibrate(snapshot: Snapshot): Calibration {
  const allTraded = tradedPeers(snapshot);
  const strictPriced = allTraded.filter((p) => p.mcap_usd >= PRICED_PEER_MIN_MCAP_USD);
  const usedFallback = strictPriced.length < PRICED_PEER_MIN_COUNT;
  const peers = usedFallback ? allTraded : strictPriced;
  if (peers.length === 0) throw new Error('no traded peers in snapshot: cannot fit the value model');
  const dated = peers.filter((p) => p.listed_at !== null).length;
  const choice = chooseTerms(peers);
  const model = fitPipeline(peers, choice.terms);
  const wfFactor = Math.exp(choice.wf);
  const cvFactor = Math.exp(choice.cv);
  const fit: FitReport = {
    peers: peers.length,
    peers_priced: strictPriced.length,
    peers_dust_excluded: usedFallback ? 0 : allTraded.length - strictPriced.length,
    peer_mcap_floor_usd: PRICED_PEER_MIN_MCAP_USD,
    pool_k: POOL_K,
    peers_dated: dated,
    intercept: model.intercept,
    tvl_slope: model.tvl_slope,
    terms_intercept: model.terms_intercept,
    terms: ALL_TERMS.map((t) => ({
      term: t,
      kept: model.coef[t] !== undefined,
      coefficient: model.coef[t] !== undefined ? model.coef[t]! : null,
    })),
    term_tests: choice.term_tests,
    walk_forward_factor: wfFactor,
    five_fold_factor: cvFactor,
    range_factor: Math.max(wfFactor, cvFactor),
    base_factor: Math.max(Math.exp(choice.base_wf), Math.exp(choice.base_cv)),
    median_age_days: model.median_age_days,
  };
  const by_category: CategoryOffset[] = [...model.offsets.entries()]
    .map(([category, offset]) => ({ category, offset, comps: model.offset_comps.get(category) ?? 0 }))
    .sort((a, b) => (a.category < b.category ? -1 : 1));
  return { fit, by_category, odds: oddsTable(snapshot) };
}

/** The category offset one category scores at, and the peers behind it. */
export function offsetFor(category: string | null, calibration: Calibration): { offset: number; comps: number } {
  const hit = calibration.by_category.find((c) => c.category === (category ?? 'Other'));
  return hit !== undefined ? { offset: hit.offset, comps: hit.comps } : { offset: 0, comps: 0 };
}

// ---------------------------------------------------------------------------
// The peers' token record, as odds
// ---------------------------------------------------------------------------

/** The age bands of the odds table, in days. */
const ODDS_BANDS: { label: string; min_days: number; max_days: number }[] = [
  { label: 'under 6 months', min_days: 0, max_days: 183 },
  { label: '6 months to 1 year', min_days: 183, max_days: 365 },
  { label: '1 to 2 years', min_days: 365, max_days: 730 },
  { label: '2 to 3 years', min_days: 730, max_days: 1095 },
  { label: '3 to 5 years', min_days: 1095, max_days: 1825 },
  { label: '5 years or more', min_days: 1825, max_days: Number.POSITIVE_INFINITY },
];

/**
 * The peers' token record: for every age band, the share of the snapshot's
 * protocols in the band that carry a token today. A cross-section, stated as one:
 * it says what the record shows for protocols listed as long ago as each band,
 * never what any one protocol will do.
 */
export function oddsTable(snapshot: Snapshot): OddsTable {
  const bands: OddsBand[] = ODDS_BANDS.map((b) => {
    let protocols = 0;
    let withToken = 0;
    for (const p of snapshot.protocols) {
      const age = ageDays(snapshot.as_of, p.listed_at);
      if (age === null || age < b.min_days || age >= b.max_days) continue;
      protocols++;
      if (hasTokenRecord(p)) withToken++;
    }
    return { label: b.label, min_days: b.min_days, protocols, with_token: withToken, rate: protocols > 0 ? withToken / protocols : 0 };
  });
  const total = snapshot.protocols.length;
  const withToken = snapshot.protocols.filter(hasTokenRecord).length;
  return { bands, overall_rate: total > 0 ? withToken / total : 0 };
}

/**
 * One protocol's odds: its age band's rate, blended half and half with its
 * category's rate when the category carries twenty or more protocols.
 */
export function oddsFor(p: SnapshotProtocol, snapshot: Snapshot, table: OddsTable): number {
  const age = ageDays(snapshot.as_of, p.listed_at);
  let rate = table.overall_rate;
  if (age !== null) {
    const band = table.bands.find((b, i) => age >= b.min_days && (i === table.bands.length - 1 || age < table.bands[i + 1]!.min_days));
    if (band !== undefined && band.protocols > 0) rate = band.rate;
  }
  if (p.category !== null) {
    const inCategory = snapshot.protocols.filter((q) => q.category === p.category);
    if (inCategory.length >= 20) {
      const catRate = inCategory.filter(hasTokenRecord).length / inCategory.length;
      rate = (rate + catRate) / 2;
    }
  }
  return Math.min(0.99, Math.max(0.01, rate));
}

// ---------------------------------------------------------------------------
// Scoring, farm plans and the board
// ---------------------------------------------------------------------------

/** The fitted prediction and the range for one protocol. */
export function impliedValue(
  protocol: SnapshotProtocol,
  snapshot: Snapshot,
  calibration: Calibration,
): {
  implied: number;
  rangeLow: number;
  rangeHigh: number;
  categoryOffset: number;
  categoryComps: number;
  growthPct: number;
  fittedLog: number;
  odds: number;
  age: number | null;
} {
  const peers = pricedPeers(snapshot);
  const model = fitPipeline(peers, calibration.fit.terms.filter((t) => t.kept).map((t) => t.term));
  const age = ageDays(snapshot.as_of, protocol.listed_at);
  const record = {
    category: protocol.category ?? 'Other',
    log_tvl: Math.log(Math.max(1, protocol.tvl_usd)),
    growth: growthFeature(protocol),
    age_days: age,
    log_chains: Math.log(Math.max(1, protocol.chains.length)),
  };
  const fittedLog = predictLog(model, record);
  const implied = Math.min(100_000_000_000_000, Math.max(1, Math.round(Math.exp(fittedLog))));
  const f = calibration.fit.range_factor;
  const { offset, comps } = offsetFor(protocol.category, calibration);
  return {
    implied,
    rangeLow: Math.max(1, Math.round(implied / f)),
    rangeHigh: Math.min(100_000_000_000_000, Math.round(implied * f)),
    categoryOffset: offset,
    categoryComps: comps,
    growthPct: Math.min(150, Math.max(-50, finite(protocol.change_7d, 0))),
    fittedLog,
    odds: oddsFor(protocol, snapshot, calibration.odds),
    age,
  };
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, calibration: Calibration): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug it names is ranked, even one the snapshot
  // no longer carries (it cannot, but the board's coverage is the gate's row and is
  // never gambled on a missing record).
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: every other rankable pre-token protocol, below the floor or
  // left out of the list. The floor is never the whole board.
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isRankable(p)) chosen.set(p.slug, p);
  }

  const scored = [...chosen.values()].map((p) => ({ p, v: impliedValue(p, snapshot, calibration) }));
  scored.sort((a, b) => b.v.implied - a.v.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token' as const,
    age_days: s.v.age,
    implied_value_usd: s.v.implied,
    model: {
      category_offset: s.v.categoryOffset,
      category_comps: s.v.categoryComps,
      growth_pct: s.v.growthPct,
      fitted_log: s.v.fittedLog,
      range_low_usd: s.v.rangeLow,
      range_high_usd: s.v.rangeHigh,
      odds: s.v.odds,
      age_days: s.v.age,
    },
    farm_steps: farmSteps(s.p, s.v.age, farmVerdict(s.p, s.v.implied, s.v.odds, s.v.age)).map(stepText),
  }));
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** Chains whose gas is priced like Ethereum mainnet's. */
const ETHEREUM_CLASS = new Set(['Ethereum']);
/** Chains whose gas is priced at the cheap class's rate. */
const CHEAP_CLASS = new Set([
  'Base', 'Arbitrum', 'Optimism', 'Polygon', 'BSC', 'Binance', 'Avalanche', 'Solana', 'zkSync Era', 'Linea', 'Scroll',
  'Mantle', 'Blast', 'Mode', 'Ink', 'Unichain', 'Soneium', 'Taiko', 'BOB', 'Corn', 'Katana', 'Monad', 'Arc',
  'Robinhood Chain', 'Fantom', 'Gnosis', 'Celo', 'Near', 'Sui', 'Aptos', 'Starknet', 'Manta', 'Fraxtal', 'World Chain',
]);

/** The gas class of a chain name, and its per-action price under the stated table. */
export function gasFor(chain: string): { cls: keyof typeof GAS_BY_CLASS; usd: number } {
  if (ETHEREUM_CLASS.has(chain)) return { cls: 'ethereum', usd: GAS_BY_CLASS.ethereum };
  if (CHEAP_CLASS.has(chain)) return { cls: 'cheap', usd: GAS_BY_CLASS.cheap };
  return { cls: 'other', usd: GAS_BY_CLASS.other };
}

/**
 * The chain a plan runs on: the cheapest-gas chain the protocol itself runs on,
 * first-listed on a tie. A farmer chooses the venue; the plan prices the venue
 * they would choose, and the dashboard states the rule.
 */
export function farmChain(p: SnapshotProtocol): string {
  let best = chainOf(p);
  let bestGas = gasFor(best).usd;
  for (const chain of p.chains) {
    const g = gasFor(chain).usd;
    if (g < bestGas) {
      best = chain;
      bestGas = g;
    }
  }
  return best;
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's main action, in words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and keep the position open.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in its app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedge.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one market position on ${name}.`;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the shares.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield asset on ${chain} and hold it.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy.`;
  if (c.includes('payment') || c.includes('card')) return `Spend $${capital} through ${name} on ${chain} for a purchase you would make anyway.`;
  if (c.includes('governance') || c.includes('incentive')) return `Lock $${capital} of voting power in ${name} on ${chain} and vote on one proposal.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** A second, chain-specific action so the plan is not one move repeated. */
function secondActionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  const half = Math.max(10, Math.round(capital / 2));
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Swap $${half} between the pool's two assets on ${name} on ${chain} so the position is not a single deposit.`;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Borrow $${half} against the supplied collateral on ${name} on ${chain}, then repay it within the week.`;
  if (c.includes('bridge')) return `Bridge $${half} back through ${name} to the chain you started on, so the round trip is on record.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Close the hedge on ${name} after a day and open a fresh one, so the account shows repeated use.`;
  if (c.includes('staking') || c.includes('restak')) return `Restake the receipt token ${name} issues on ${chain} once, if the protocol offers it.`;
  return `Use $${half} of the position in a second feature of ${name} on ${chain}, such as a swap or a vote.`;
}

/** The second chain a cross-chain step runs on: the first chain that is not the plan's cheapest. */
function secondChain(p: SnapshotProtocol, main: string): string | null {
  if (p.chains.length < 3) return null;
  return p.chains.find((c) => c !== main) ?? p.chains[1]!;
}

/** A cross-chain step for a protocol that runs on three or more chains. */
function multiChainStep(p: SnapshotProtocol, main: string): string | null {
  const second = secondChain(p, main);
  if (second === null) return null;
  const gas = gasFor(second);
  return `Repeat one qualifying action on ${second}, where ${p.name} also runs, so the wallet is active on two of its ${p.chains.length} chains (about $${gas.usd} of gas there).`;
}

/** A plan's arithmetic: its true cost (gas; the capital comes back), its hours, its verdict. */
export interface FarmVerdict {
  capital_usd: number;
  cost_usd: number;
  hours: number;
  weeks: number;
  ev_per_wallet_usd: number;
  net_per_hour: number;
  /** The most farmers the printed scenario can reach before the plan stops breaking even. */
  breakeven_farmers: number;
  verdict: 'Strong' | 'Fair' | 'Thin' | 'Skip';
}

/**
 * Cost and verdict for one protocol's plan, under the scenario the dashboard
 * prints: the plan's gas — each action priced on the chain it runs on — over the
 * hold, the hours its own steps state, and what one wallet's expected share is
 * worth per hour when FARM_SCENARIO's share of the implied value reaches
 * FARM_SCENARIO's wallets, weighted by the peers'-record odds. A scenario,
 * stated — not a promise.
 */
export function farmVerdict(p: SnapshotProtocol, implied: number, odds: number, age: number | null): FarmVerdict {
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const weeks = Math.max(1, Math.ceil(hold / 7));
  const chain = farmChain(p);
  const gas = gasFor(chain).usd;
  // The cost is the plan's own steps: three actions on the cheapest chain, one
  // action a week for the hold, and — for protocols on three or more chains — one
  // action on a second chain, priced on that chain, not the cheapest.
  const second = secondChain(p, chain);
  const crossGas = second === null ? 0 : gasFor(second).usd;
  const cost = Math.round((gas * (3 + weeks) + crossGas) * 100) / 100;
  // The hours are the steps' own times: 5 + 15 + 10 minutes to start, 10 minutes
  // a week for the hold, 10 minutes for the cross-chain action when there is one,
  // 10 minutes to check the claim page. The hold's days are waiting, not work.
  const minutes = 40 + 10 * weeks + (second === null ? 0 : 10);
  const hours = Math.round((minutes / 60) * 100) / 100;
  const ev = (odds * implied * FARM_SCENARIO.farmer_share) / FARM_SCENARIO.farmer_wallets;
  const net = (ev - cost) / hours;
  // Break-even: the most farmers the printed scenario can reach before the plan's
  // gas costs more than one wallet's expected share. Zero when the share does not
  // cover the gas even for a single farmer.
  const expectedPool = odds * implied * FARM_SCENARIO.farmer_share;
  const breakeven = cost > 0 && Number.isFinite(expectedPool) && expectedPool >= cost ? Math.floor(expectedPool / cost) : 0;
  const verdict = net >= 5 ? 'Strong' : net >= 1 ? 'Fair' : net > 0 ? 'Thin' : 'Skip';
  return { capital_usd: capital, cost_usd: cost, hours, weeks, ev_per_wallet_usd: Math.round(ev * 100) / 100, net_per_hour: Math.round(net * 100) / 100, breakeven_farmers: breakeven, verdict };
}

/**
 * A protocol's farm plan: seven or eight steps, each an action with a cost and a time, the
 * gas priced on the protocol's own chain, and a closing verdict step that carries
 * the plan's arithmetic. Derived from the protocol's own record (category, chains,
 * TVL, age), never from a hand-written list of names.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null, v: FarmVerdict): FarmStep[] {
  const chain = farmChain(p);
  const capital = v.capital_usd;
  const hold = holdDaysFor(age);
  const gas = gasFor(chain);
  const steps: FarmStep[] = [
    {
      text: `Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.`,
      cost: `under $${gas.usd} of gas for the first transaction on ${chain}`,
      time: '5 minutes',
    },
    {
      text: actionFor(p, capital, chain),
      cost: `$${capital} of capital and about $${gas.usd} of gas on ${chain}`,
      time: '15 minutes to set up',
    },
    {
      text: secondActionFor(p, capital, chain),
      cost: `about $${gas.usd} of gas on ${chain}`,
      time: '10 minutes',
    },
  ];
  const multi = multiChainStep(p, chain);
  if (multi !== null) {
    const second = secondChain(p, chain)!;
    steps.push({ text: multi, cost: `about $${gasFor(second).usd} of gas`, time: '10 minutes' });
  }
  steps.push(
    {
      text: `Make one qualifying action each week, such as a deposit, a borrow, a swap or a vote.`,
      cost: `about $${gas.usd} of gas a week on ${chain}`,
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text:
        `Verdict ${v.verdict}: the plan costs about $${v.cost_usd} of gas over ${v.weeks} weeks and ${v.hours} hours of work; ` +
        `under the printed scenario (1% of the implied value to 10,000 farmers, weighted by the peers'-record odds) one wallet's share is about $${v.ev_per_wallet_usd}, ` +
        `which is $${v.net_per_hour} an hour after gas. Write the wallet, the dates and every transaction in a farm log either way.`,
      cost: `$${v.cost_usd} of gas in total`,
      time: `${v.hours} hours in total`,
    },
  );
  return steps;
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
      mcap_tvl: p.mcap_usd !== null && p.tvl_usd > 0 ? Math.round((p.mcap_usd / p.tvl_usd) * 100) / 100 : null,
    }));
}

/**
 * What the market pays for each kind on the board: the live-token protocols of
 * that category, strongest first, with their market cap over TVL, and the
 * category's median multiple. A category with no live-token protocol in the
 * snapshot gets no entry -- the dashboard falls back to the field median in the
 * 'ALL' entry, so the detail view's comparables panel is never empty. Live here
 * means the same as in liveRows: a token record, not a CEX token, on a positive
 * market cap.
 */
export function categoryComps(snapshot: Snapshot, board: BoardRow[]): CategoryComp[] {
  const rankedCategories = new Set<string>();
  for (const r of board) rankedCategories.add(r.category ?? 'Other');
  const liveAll = snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX' && p.mcap_usd !== null && p.mcap_usd > 0)
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  const byCategory = new Map<string, SnapshotProtocol[]>();
  for (const p of liveAll) {
    const key = p.category ?? 'Other';
    const list = byCategory.get(key) ?? [];
    list.push(p);
    byCategory.set(key, list);
  }
  const multiple = (p: SnapshotProtocol): number | null =>
    p.tvl_usd > 0 && p.mcap_usd !== null ? Math.round((p.mcap_usd / p.tvl_usd) * 1000) / 1000 : null;
  const medianMultiple = (list: SnapshotProtocol[]): number | null => {
    const multiples = list.map(multiple).filter((m): m is number => m !== null);
    return multiples.length > 0 ? Math.round(medianOf(multiples) * 1000) / 1000 : null;
  };
  const out: CategoryComp[] = [];
  for (const category of [...rankedCategories].sort()) {
    const list = byCategory.get(category);
    if (list === undefined || list.length === 0) continue;
    out.push({
      category,
      peer_count: list.length,
      median_mcap_tvl: medianMultiple(list),
      peers: list.slice(0, 3).map((p) => ({ slug: p.slug, name: p.name, tvl_usd: p.tvl_usd, mcap_usd: p.mcap_usd!, mcap_tvl: multiple(p) })),
    });
  }
  out.push({ category: 'ALL', peer_count: liveAll.length, median_mcap_tvl: medianMultiple(liveAll), peers: [] });
  return out;
}

/** The pre-token protocols the board sets aside, strongest first, with their reason. */
export function setAsideRows(snapshot: Snapshot): SetAsideRow[] {
  return snapshot.protocols
    .filter((p) => isPreToken(p) && exclusionReason(p) !== null)
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : 1))
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      reason: exclusionReason(p)!,
    }));
}

/** A board row's compact form for data.js, with everything the page renders. */
export function radarRow(row: BoardRow, watchlist: Set<string>): RadarRow {
  const proto: SnapshotProtocol = {
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    gecko_id: row.gecko_id,
    symbol: row.symbol,
  };
  const v = farmVerdict(proto, row.implied_value_usd, row.model.odds, row.age_days);
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    range_low_usd: row.model.range_low_usd,
    range_high_usd: row.model.range_high_usd,
    odds: row.model.odds,
    category_offset: row.model.category_offset,
    category_comps: row.model.category_comps,
    growth_pct: row.model.growth_pct,
    farm_cost_usd: v.cost_usd,
    farm_hours: v.hours,
    farm_net_per_hour: v.net_per_hour,
    farm_breakeven_farmers: v.breakeven_farmers,
    verdict: v.verdict,
    watchlist: watchlist.has(row.slug),
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot): { board: BoardRow[]; radar: RadarData } {
  const calibration = calibrate(snapshot);
  const board = buildBoard(snapshot, calibration);
  const live = liveRows(snapshot);
  const setAside = setAsideRows(snapshot);
  const watchlist = new Set(snapshot.watchlist);
  const early = board.filter((r) => !watchlist.has(r.slug)).length;
  const totalImplied = board.reduce((n, r) => n + r.implied_value_usd, 0);
  const liveCount = snapshot.protocols.filter((p) => hasTokenRecord(p)).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    set_aside_size: setAside.length,
    total_implied_usd: totalImplied,
    accounting: {
      total: snapshot.protocols.length,
      ranked: board.length,
      live: liveCount,
      set_aside: setAside.length,
    },
    fit: calibration.fit,
    calibration: calibration.by_category,
    comps: categoryComps(snapshot, board),
    odds: calibration.odds,
    scenario: FARM_SCENARIO,
    rows: board.map((r) => radarRow(r, watchlist)),
    live,
    set_aside: setAside,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not an object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const seen = new Set<string>();
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || p.slug.length === 0 || typeof p.name !== 'string' || p.name.length === 0) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug or a name`);
    }
    if (typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd) || p.tvl_usd < 0) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a usable TVL`);
    }
    if (seen.has(p.slug)) throw new SnapshotError(`snapshot.json repeats the slug ${p.slug}`);
    seen.add(p.slug);
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  if (board.length < 100 || board.length > 4000) return `the board holds ${board.length} rows, outside the gate's 100..4000`;
  const slugs = new Set(board.map((r) => r.slug));
  if (slugs.size !== board.length) return 'the board repeats a slug';
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) {
      const trimmed = s.trim();
      if (trimmed.length < 20 || trimmed.length > 600) return `${r.slug} has a farm step of ${trimmed.length} characters`;
    }
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0 || r.implied_value_usd > 100_000_000_000_000) return `${r.slug} has implied value ${r.implied_value_usd}`;
    if (typeof r.name !== 'string' || r.name.length === 0) return `${r.slug} has no name`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
