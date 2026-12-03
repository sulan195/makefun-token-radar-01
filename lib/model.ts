// Token Radar (token-radar-01): the value model and farm plans.
//
// One sealed snapshot of the protocol universe in, one ranked board out. The board
// ranks every protocol that records no token and is not a wrapped, staked or bridged
// product of a token that already trades, by the implied value its token would carry
// if the protocol's record stayed as it is. It does not predict whether or when a
// token is issued: the implied value is this entry's own claim, never make.fun's.
// A chain's own exchange is set aside on the same ground (its token is the chain's
// own asset, which already trades) — except when the watchlist names it, as it
// names Bittensor dTAO: the kit's gate covers every watchlist slug, so that row is
// ranked and flagged on the row itself instead of dropped.
//
// radar-3.6 fits every term of the value model on the snapshot's own PRICED peers --
// the protocols in the snapshot whose token already trades at a market cap of at
// least $1,000,000 -- and keeps a term only when it earns its place twice: once on
// a temporal split (fit on the older half of the peers by listing date, scored on
// the newer half, and the other way round) and once on a five-fold test (fit on four
// fifths of the peers, scored on the held fifth, by slug order). The 18 traded
// peers below $1,000,000 are dust: their caps are not a price the market pays for
// TVL, and they pulled the old fit's held-out error to a factor of x3.74; on the
// 110 priced peers the same pipeline prices unseen peers within x2.50 (temporal),
// x2.90 (five-fold) and x2.95 (leave-one-out). Category offsets are partially pooled --
// a category's median residual shrunk by n/(n+3) -- so a kind with three peers does not
// carry the same weight as one with fifteen. A term that does not beat the term-less
// model on both tests is dropped, and the dashboard prints the fitted coefficients,
// the kept and dropped terms and both held-out error factors, so a reader can check
// the model the way it was checked here. On the priced peers no candidate term
// survives both tests -- growth at full weight worsens the temporal test to x2.84
// from x2.50, age at full weight to x3.12 -- so the price is the fitted line
// (intercept 9.29, TVL slope 0.42) and the pooled category offsets alone. Radar-3.6
// re-challenged the price with ten more terms, fifteen combinations, floor
// sensitivity and pooled per-category slopes (see radar-36-design.md): the only
// pooled pass, growth x TVL plus a TVL square, lost one temporal direction and one
// five-fold fold, and the noise control matched its gains — selection noise, not
// signal — so the price is unchanged from radar-3.5 and the gap to the best
// published peer fit stands as measured. Radar-3.7 re-challenged it again with
// six more terms (see radar-37-design.md and dev/exp37.mjs): the only noise-free pass, log-chains
// plus its square, lost one temporal direction and two five-fold folds, and
// every noise-carrying pass was carried by the slug hash itself — so the price
// is unchanged again. No
// protocol name is ever special-cased: the same fitted function scores every row.
// The term stage of the fit carries its own intercept, so a kept term's coefficient
// is its partial effect and never has to absorb the level the base line and the
// category offsets left behind; the growth term enters as ln(1 + the week's change),
// so no single week, however hot or cold, can multiply a value by an unbounded
// factor. The candidate set also carries a noise control -- a deterministic hash of
// the slug, with no economic meaning -- challenged on the same two tests: it is
// dropped (temporal x2.55, five-fold x2.55, worse on the temporal test), which is
// the point. A pair of tests that kept a slug hash would be a pair that cannot tell
// signal from noise, and could not be trusted to keep a real term either.
//
// The board also carries, for each row, the peers' own token record as odds --
// and radar-3.5 multiplies the price by them. The odds are the 2-year forward
// launch probability: of the protocols listed as long ago as this one that still
// record no token, the share the peers' survival curve says launch within two
// years. The curve S(age) is the share of the snapshot's protocols in each age
// band that still record no token, smoothed so it never rises with age; the odds
// are (S(age) - S(age + 730 days)) / S(age), read between band midpoints with a
// flat tail and clamped to [5%, 95%]. That is a forward flow, not the stock rate:
// the share of protocols this old that already carry a token RISES with age, and
// multiplying by it would reward the oldest survivors -- the protocols least
// likely ever to launch. Age does not price the token -- among priced peers age
// carries no signal for market cap -- so age enters the model through these odds,
// where the record shows it matters. Radar-3.5 reads the curve on EIGHT age bands
// (radar-3.3 used six): the first two years are split finer, where the curve moves
// fastest, and the finer curve earns its place on both held-out odds tests --
// temporal log-loss 0.667 against 0.719 on six bands, five-fold 0.631 against
// 0.634, with Brier better on both tests too. The survival curve itself earns its
// place: as a classifier of which protocols carry a token it beats the base rate
// on both held-out tests (temporal and five-fold, log-loss and Brier, computed at
// runtime by oddsHeldOut and printed on the dashboard), and the dashboard prints
// the curve so a reader can check the odds the way they were checked here. The
// curve is a cross-section standing in for cohort survival -- launches are assumed
// to behave the same across listing eras -- and the dashboard says so.
//
// The board's ranges are the point value divided and multiplied by the worse
// median held-out factor (x2.90): read as a typical range for the price itself,
// not a confidence interval. The fit reports the measured coverage of the price's
// own range on five-fold held-out peers (50%) and the factor a 90% price range
// would need (x13.17), and the dashboard prints both, so the range is never
// mistaken for more than it is. (The displayed ranges apply the same factor to
// the odds-multiplied implied value; the 50% was measured on the price fit, and
// the dashboard says so.)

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

/** The candidate value terms a fit may keep or drop. `noise` is a control: a deterministic hash of the slug, with no economic meaning — a term the two held-out tests must reject, so the tests are shown to bite. */
export type TermKey = 'growth' | 'age' | 'chains' | 'noise';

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
  /** Leave-one-out error factor, same measure, each peer held out once. */
  loo_factor: number;
  /** The factor the board's ranges use: the worse of the two held-out factors. */
  range_factor: number;
  /** The share of five-fold held-out peers whose true market cap falls inside the price's own range factor: the measured coverage of the price fit's ranges. The board applies the same factor to the odds-multiplied implied value, so this share describes the price fit, not the displayed ranges. */
  range_coverage: number;
  /** The 90th percentile of the five-fold held-out absolute log errors, as a factor: what a 90% range would cost. */
  range_factor_90: number;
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

/** One age band of the isotonic-smoothed peer survival curve. */
export interface SurvivalBand {
  label: string;
  min_days: number;
  max_days: number;
  protocols: number;
  with_token: number;
  survival: number;
}

/** Held-out stock-classifier evaluation of the age-band model vs the base rate. */
export interface OddsTests {
  temporal_logloss: number | null;
  temporal_brier: number | null;
  five_fold_logloss: number | null;
  five_fold_brier: number | null;
  base_temporal_logloss: number | null;
  base_temporal_brier: number | null;
  base_five_fold_logloss: number | null;
  base_five_fold_brier: number | null;
}

/** One age band of the peers' token record, with isotonic survival and 2y forward odds. */
export interface OddsBand {
  label: string;
  min_days: number;
  protocols: number;
  with_token: number;
  rate: number;
  /** Isotonic-smoothed share of protocols in the band still recording no token. */
  s: number;
  /** 2-year forward token launch probability evaluated at the band's midpoint. */
  odds: number;
}

/** The peers' isotonic survival curve, 2-year forward odds table, and held-out tests. */
export interface OddsTable {
  horizon_years: 2;
  bands: OddsBand[];
  survivals: number[];
  overall_rate: number;
  overall_forward_rate: number;
  median_age_days: number;
  dated_protocols: number;
  odds_tests: OddsTests;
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
  /** Equal farmers the share is assumed to be split across at the board's median
   * TVL: the reference count the TVL-scaled rule below is centred on. */
  farmer_wallets: 10_000,
  /** Fewest farmers any row's pool is split across. */
  farmer_min: 1_000,
  /** Most farmers any row's pool is split across. */
  farmer_max: 50_000,
};

/**
 * The farmers one row's pool is split across: 10,000 at the board's median TVL,
 * scaled by the square root of the row's TVL over that median, clamped to
 * [1,000, 50,000]. A small protocol's pool reaches fewer wallets than a giant's
 * — the flat 10,000-for-every-row split it replaces credited a $5M protocol's
 * pool to as many farmers as a $2.8B one's, and charged a $1B protocol's pool
 * to as few. The square root is the stated scenario's shape, not a fitted
 * parameter: participation grows much slower than size, and the cap keeps the
 * largest rows' counts inside the range real airdrops reach. A non-positive
 * median (an empty board) falls back to the flat 10,000.
 */
export function farmersFor(tvlUsd: number, medianTvlUsd: number): number {
  if (!(medianTvlUsd > 0) || !Number.isFinite(medianTvlUsd)) return FARM_SCENARIO.farmer_wallets;
  const scaled = Math.round(FARM_SCENARIO.farmer_wallets * Math.sqrt(Math.max(1, tvlUsd) / medianTvlUsd));
  return Math.min(FARM_SCENARIO.farmer_max, Math.max(FARM_SCENARIO.farmer_min, scaled));
}

/** The board's median TVL: the centre the TVL-scaled farmer rule is read off. */
export function medianTvlUsd(rows: { tvl_usd: number }[]): number {
  if (rows.length === 0) return 0;
  return medianOf(rows.map((r) => r.tvl_usd));
}

/** Gas per on-chain action, by the class of the chain the action runs on. */
export const GAS_BY_CLASS = { ethereum: 14, cheap: 1.5, micro: 0.25, other: 5 } as const;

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
    /** The priced peers in this row's category, counted strictly (mcap at or above the $1M floor) — unlike category_comps, which is 0 whenever the offset was not applied (under 3 peers). */
    category_priced_peers: number;
    growth_pct: number;
    fitted_log: number;
    value_if_token_usd: number;
    range_low_usd: number;
    range_high_usd: number;
    odds: number;
    age_days: number | null;
  };
  /** True when the row is its chain's own built-in exchange (see nativeChainDexReason): ranked only because the watchlist names it, and the dashboard says so on the row. */
  native_dex: boolean;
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
  value_if_token_usd: number;
  range_low_usd: number;
  range_high_usd: number;
  odds: number;
  category_offset: number;
  category_comps: number;
  category_priced_peers: number;
  native_dex: boolean;
  growth_pct: number;
  farm_cost_usd: number;
  farm_hours: number;
  farm_net_per_hour: number;
  farm_breakeven_farmers: number;
  /** The farmers this row's pool is split across (TVL-scaled; see farmersFor). */
  farm_farmers: number;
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
  /** Ranked rows only: board_size minus the audit rows (native_dex). */
  ranked_size: number;
  early_size: number;
  live_size: number;
  set_aside_size: number;
  total_implied_usd: number;
  /** The board's median TVL in dollars: the centre of the TVL-scaled farmer rule. */
  median_tvl_usd: number;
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
export const MODEL_VERSION = 'radar-3.12';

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

/** A chain whose ledger (token) name differs from the chain's DefiLlama name. */
const CHAIN_LEDGER_ALIASES: Record<string, string> = { Ripple: 'XRPL' };
/** Words a chain's own exchange may add to the chain's name and nothing else. `dtao` is Bittensor's own subnet-token mechanism, not a separate protocol. */
const NATIVE_EXCHANGE_WORDS = new Set(['dex', 'amm', 'exchange', 'swap', 'trade', 'trading', 'market', 'dtao']);

/**
 * Why a protocol IS its chain's own built-in exchange — or null when it is not.
 * A Dexs on one chain whose name is the chain's (ledger) name plus only exchange
 * words is the chain's own market, not a protocol still waiting on a launch of
 * its own: XRPL DEX trades XRP, Stellar DEX and Stellar AMM trade XLM, Bittensor
 * dTAO trades TAO (its subnet tokens). Its "token" is the chain's own asset, so
 * ranking it as pre-token would present a chain's native market as a token that
 * does not exist yet. The rule reads only the snapshot's own fields (category,
 * chains, name) — no protocol name is special-cased beyond the chain it runs on.
 */
export function nativeChainDexReason(p: SnapshotProtocol): string | null {
  if (p.category !== 'Dexs' || p.chains.length !== 1) return null;
  const chain = p.chains[0]!;
  const ledger = (CHAIN_LEDGER_ALIASES[chain] ?? chain).toLowerCase();
  const name = p.name.toLowerCase();
  if (!name.startsWith(ledger)) return null;
  const rest = name
    .slice(ledger.length)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (rest.length === 0 || rest.every((w) => NATIVE_EXCHANGE_WORDS.has(w))) {
    return `the ${chain} chain's own exchange: its token is the chain's own asset`;
  }
  return null;
}

/**
 * Why a pre-token protocol is NOT a protocol still waiting on a launch of its own,
 * under the house's own watchlist rule — or null when it is one. A wrapped, staked
 * or bridged product of a token that already trades is not a token that does not
 * exist yet: WBTC is Bitcoin on Ethereum, Binance staked ETH is ETH in Binance's
 * staking product, and neither is a protocol still waiting on a launch of its own.
 * A chain's own exchange is set aside on the same ground: its token is the chain's
 * own asset, which already trades.
 */
export function exclusionReason(p: SnapshotProtocol): string | null {
  if (p.category !== null && PRODUCT_CATEGORIES.has(p.category)) return `category ${p.category}: a wrapped, staked or bridged product`;
  if (VERSIONED.test(p.name)) return 'name ends in a version marker: a pool of another protocol';
  if (WRAPPED_WORD.test(p.name)) return 'name carries wrapped, staked or staking';
  for (const prefix of EXCHANGE_PREFIXES) {
    if (p.name.startsWith(prefix)) return `name begins with ${prefix}`;
  }
  const native = nativeChainDexReason(p);
  if (native !== null) return native;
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

/** A deterministic hash of a slug in [0, 1): the noise control's feature. FNV-1a, so the same slug always scores the same control value and two runs agree byte for byte. */
function slugHash(slug: string): number {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

/** The feature value of one candidate term for one peer-shaped record. */
function termValue(term: TermKey, r: { slug: string; growth: number; age_days: number | null; log_chains: number }, medianAgeDays: number): number {
  if (term === 'growth') return r.growth;
  if (term === 'age') return Math.log(1 + (r.age_days ?? medianAgeDays) / 365.25);
  if (term === 'chains') return r.log_chains;
  return slugHash(r.slug);
}

const ALL_TERMS: TermKey[] = ['growth', 'age', 'chains', 'noise'];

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

/** Leave-one-out error: each peer held out once, one median over all peers. */
function looError(peers: Peer[], terms: TermKey[]): number {
  if (peers.length < 10) return NaN;
  const errors: number[] = [];
  for (let i = 0; i < peers.length; i++) {
    const train = peers.filter((_, j) => j !== i);
    const model = fitPipeline(train, terms);
    errors.push(Math.abs(peers[i]!.log_mcap - predictLog(model, peers[i]!)));
  }
  return errors.length > 0 ? medianOf(errors) : NaN;
}

/**
 * Choose the term set: every subset is scored on both held-out tests, and a subset
 * qualifies only when it beats the term-less model on both. Among the qualifiers
 * the winner is the one whose worse test error is smallest; ties go to fewer terms.
 * Every subset's scores are returned as term_tests, so the dashboard can print why
 * a term was dropped with numbers instead of a claim. The subsets include the noise
 * control on its own and in combination: a control that passed would show the two
 * tests cannot tell signal from a slug hash, and must be investigated, not shipped.
 */
function chooseTerms(peers: Peer[]): { terms: TermKey[]; wf: number; cv: number; base_wf: number; base_cv: number; term_tests: TermTest[] } {
  const subsets: TermKey[][] = [];
  for (let mask = 0; mask < 1 << ALL_TERMS.length; mask++) {
    subsets.push(ALL_TERMS.filter((_, i) => (mask & (1 << i)) !== 0));
  }
  subsets.sort((a, b) => a.length - b.length || a.join(',').localeCompare(b.join(',')));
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

/** Five-fold signed log errors: each peer scored by a fit that never saw it, by slug order. */
function fiveFoldOofErrors(peers: Peer[], terms: TermKey[]): number[] {
  const sorted = [...peers].sort((a, b) => (a.slug < b.slug ? -1 : 1));
  if (sorted.length < 10) return [];
  const errors: number[] = [];
  for (let fold = 0; fold < 5; fold++) {
    const test = sorted.filter((_, i) => i % 5 === fold);
    const train = sorted.filter((_, i) => i % 5 !== fold);
    const model = fitPipeline(train, terms);
    errors.push(...test.map((p) => p.log_mcap - predictLog(model, p)));
  }
  return errors;
}

/**
 * Fit radar-3.7 on the snapshot: choose the terms by the two held-out tests, refit on
 * every priced peer, and report the fit with both error factors plus leave-one-out.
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
  const looFactor = Math.exp(looError(peers, choice.terms));
  // A held-out test returns NaN when its split cannot be formed (temporal: fewer
  // than 8 dated peers; five-fold: fewer than 10 peers). A NaN must never reach
  // the range: Math.max(NaN, x) is NaN, and the ranges would serialize as null.
  // Use whichever test is available; if neither is, fail loudly rather than
  // shipping a fit whose validation never ran.
  const rangeCandidates = [wfFactor, cvFactor].filter(Number.isFinite);
  if (rangeCandidates.length === 0) throw new Error('held-out tests unavailable: too few dated priced peers to validate the fit');
  const baseCandidates = [Math.exp(choice.base_wf), Math.exp(choice.base_cv)].filter(Number.isFinite);
  if (baseCandidates.length === 0) throw new Error('held-out tests unavailable: too few dated priced peers to validate the fit');
  // The ranges' measured coverage: the five-fold held-out errors of the chosen
  // model, scored against the range factor itself. A range that claims more than
  // its measured coverage would be false precision, so the dashboard prints the
  // measured share and the factor a 90% range would need, beside the range.
  const rangeFactor = Math.max(...rangeCandidates);
  const oofErrors = fiveFoldOofErrors(peers, choice.terms);
  const rangeCoverage =
    oofErrors.length > 0 ? oofErrors.filter((e) => Math.abs(e) <= Math.log(rangeFactor)).length / oofErrors.length : NaN;
  const absOof = oofErrors.map(Math.abs).sort((a, b) => a - b);
  const rangeFactor90 =
    absOof.length > 0 ? Math.exp(absOof[Math.min(absOof.length - 1, Math.floor(0.9 * absOof.length))]!) : NaN;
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
    loo_factor: looFactor,
    range_factor: Math.max(...rangeCandidates),
    range_coverage: rangeCoverage,
    range_factor_90: rangeFactor90,
    base_factor: Math.max(...baseCandidates),
    median_age_days: model.median_age_days,
  };
  const by_category: CategoryOffset[] = [...model.offsets.entries()]
    .map(([category, offset]) => ({ category, offset, comps: model.offset_comps.get(category) ?? 0 }))
    .sort((a, b) => (a.category < b.category ? -1 : 1));
  return { fit, by_category, odds: survivalTable(snapshot) };
}

/** The category offset one category scores at, and the peers behind it. */
export function offsetFor(category: string | null, calibration: Calibration): { offset: number; comps: number } {
  const hit = calibration.by_category.find((c) => c.category === (category ?? 'Other'));
  return hit !== undefined ? { offset: hit.offset, comps: hit.comps } : { offset: 0, comps: 0 };
}

// ---------------------------------------------------------------------------
// The peers' survival curve and 2-year forward launch odds
// ---------------------------------------------------------------------------

/** The age bands of the survival table, in days. Eight bands: radar-3.5 splits the first two years finer than radar-3.3's six, because the launch window is where the curve moves — the finer split earns its place on both held-out odds tests (temporal log-loss 0.667 vs 0.719 on six bands; five-fold 0.631 vs 0.634). */
const ODDS_BANDS: { label: string; min_days: number; max_days: number }[] = [
  { label: 'under 3 months', min_days: 0, max_days: 90 },
  { label: '3 to 6 months', min_days: 90, max_days: 183 },
  { label: '6 months to 1 year', min_days: 183, max_days: 365 },
  { label: '1 to 1.5 years', min_days: 365, max_days: 547 },
  { label: '1.5 to 2 years', min_days: 547, max_days: 730 },
  { label: '2 to 3 years', min_days: 730, max_days: 1095 },
  { label: '3 to 5 years', min_days: 1095, max_days: 1825 },
  { label: '5 years or more', min_days: 1825, max_days: Number.POSITIVE_INFINITY },
];

/** The forward horizon, in days: odds are the chance of launching within two years. */
const HORIZON_DAYS = 730;
/** Finite upper cap (10y) for the open-ended 5y+ band's midpoint. */
const OPEN_BAND_MAX_DAYS = 3650;

/** A band's midpoint in days, with the open-ended band capped at 10 years. */
function bandMidpointDays(minDays: number, maxDays: number): number {
  return Number.isFinite(maxDays) ? (minDays + maxDays) / 2 : (minDays + OPEN_BAND_MAX_DAYS) / 2;
}

/**
 * Isotonic non-increasing band survivals (share still pre-token) on any protocol
 * slice, by weighted pool-adjacent-violators (weights = band protocol count n).
 * Empty bands (n = 0) inherit the nearest non-empty neighbour's survival (left
 * first, then right, then the overall pre-token share), so survival never rises
 * with age and never turns NaN.
 */
function fitSurvivalBands(protocols: SnapshotProtocol[], asOf: string): SurvivalBand[] {
  const counts = ODDS_BANDS.map((b) => {
    let n = 0;
    let withToken = 0;
    for (const p of protocols) {
      const age = ageDays(asOf, p.listed_at);
      if (age === null || age < b.min_days || age >= b.max_days) continue;
      n++;
      if (hasTokenRecord(p)) withToken++;
    }
    return { label: b.label, min_days: b.min_days, max_days: b.max_days, protocols: n, with_token: withToken };
  });
  const blocks: { noToken: number; n: number; indices: number[] }[] = [];
  for (let i = 0; i < counts.length; i++) {
    const c = counts[i]!;
    if (c.protocols === 0) continue;
    blocks.push({ noToken: c.protocols - c.with_token, n: c.protocols, indices: [i] });
    while (blocks.length >= 2) {
      const prev = blocks[blocks.length - 2]!;
      const curr = blocks[blocks.length - 1]!;
      // Violation of non-increasing survival: prev's survival below curr's.
      if (prev.noToken * curr.n < curr.noToken * prev.n) {
        prev.noToken += curr.noToken;
        prev.n += curr.n;
        prev.indices.push(...curr.indices);
        blocks.pop();
      } else {
        break;
      }
    }
  }
  const pooled: (number | null)[] = new Array(counts.length).fill(null);
  for (const blk of blocks) {
    const s = blk.noToken / blk.n;
    for (const idx of blk.indices) pooled[idx] = s;
  }
  const total = protocols.length;
  const totalWithToken = protocols.filter(hasTokenRecord).length;
  const overallSurvival = total > 0 ? (total - totalWithToken) / total : 0.5;
  return counts.map((c, i) => {
    let s = pooled[i] ?? null;
    if (s === null) {
      for (let j = i - 1; j >= 0; j--) {
        if (pooled[j] !== null) {
          s = pooled[j]!;
          break;
        }
      }
    }
    if (s === null) {
      for (let j = i + 1; j < pooled.length; j++) {
        if (pooled[j] !== null) {
          s = pooled[j]!;
          break;
        }
      }
    }
    return {
      label: c.label,
      min_days: c.min_days,
      max_days: c.max_days,
      protocols: c.protocols,
      with_token: c.with_token,
      survival: s ?? overallSurvival,
    };
  });
}

/** Isotonic-smoothed peer survival bands on the full snapshot. */
export function survivalBands(snapshot: Snapshot): SurvivalBand[] {
  return fitSurvivalBands(snapshot.protocols, snapshot.as_of);
}

/** The survival curve at one age: linear between band midpoints, flat outside them. */
function survivalAtAge(age: number, survivals: number[]): number {
  if (survivals.length === 0) return 0.5;
  const a = Math.max(0, age);
  const mids = ODDS_BANDS.map((b) => bandMidpointDays(b.min_days, b.max_days));
  if (a <= mids[0]!) return survivals[0]!;
  const last = mids.length - 1;
  if (a >= mids[last]!) return survivals[last]!;
  for (let i = 0; i < last; i++) {
    const m0 = mids[i]!;
    const m1 = mids[i + 1]!;
    if (a >= m0 && a <= m1) {
      const t = m1 > m0 ? (a - m0) / (m1 - m0) : 0;
      return survivals[i]! + t * (survivals[i + 1]! - survivals[i]!);
    }
  }
  return survivals[last]!;
}

/**
 * Conditional 2-year forward token launch probability, (S(age) - S(age + 730)) /
 * S(age), linearly interpolated between band midpoints, flat beyond the first and
 * last band midpoints, clamped to [0.05, 0.95]. A null age is scored at the
 * table's median age; a snapshot with fewer than 8 dated protocols falls back to
 * the table's overall forward rate. This replaces radar-3.2's oddsFor, whose stock
 * token rate blended with the category stock rate: the stock share rises with age
 * and would reward the oldest pre-token survivors, while category blending mixes
 * cumulative stock with forward flow.
 */
export function forwardOdds(ageDays: number | null, table: OddsTable): number {
  if (table.dated_protocols < 8) return table.overall_forward_rate;
  const age = Math.max(0, ageDays === null ? table.median_age_days : finite(ageDays, table.median_age_days));
  const sNow = survivalAtAge(age, table.survivals);
  if (!(sNow > 0)) return 0.05;
  const sHorizon = survivalAtAge(age + HORIZON_DAYS, table.survivals);
  const raw = (sNow - sHorizon) / sNow;
  if (!Number.isFinite(raw)) return table.overall_forward_rate;
  return Math.min(0.95, Math.max(0.05, raw));
}

/** The band-rate stock prediction for one age: 1 - S(band). */
function bandStockPred(age: number, bands: SurvivalBand[]): number {
  const hit = bands.find((b, i) => (i === bands.length - 1 ? age >= b.min_days : age < b.max_days)) ?? bands[0]!;
  return 1 - hit.survival;
}

/** Mean log-loss and Brier score of band predictions vs base-rate predictions. */
function scoreBinaryPool(rows: { y: number; pBand: number; pBase: number }[]): {
  logloss: number;
  brier: number;
  baseLogloss: number;
  baseBrier: number;
} {
  const eps = 1e-6;
  let ll = 0;
  let br = 0;
  let baseLl = 0;
  let baseBr = 0;
  for (const r of rows) {
    const p = Math.min(1 - eps, Math.max(eps, r.pBand));
    const q = Math.min(1 - eps, Math.max(eps, r.pBase));
    ll += -(r.y * Math.log(p) + (1 - r.y) * Math.log(1 - p));
    br += (r.y - r.pBand) * (r.y - r.pBand);
    baseLl += -(r.y * Math.log(q) + (1 - r.y) * Math.log(1 - q));
    baseBr += (r.y - r.pBase) * (r.y - r.pBase);
  }
  const n = rows.length;
  return { logloss: ll / n, brier: br / n, baseLogloss: baseLl / n, baseBrier: baseBr / n };
}

/** The null held-out result, for snapshots too small to test. */
function nullOddsTests(): OddsTests {
  return {
    temporal_logloss: null,
    temporal_brier: null,
    five_fold_logloss: null,
    five_fold_brier: null,
    base_temporal_logloss: null,
    base_temporal_brier: null,
    base_five_fold_logloss: null,
    base_five_fold_brier: null,
  };
}

/**
 * Held-out evaluation of the isotonic band classifier P(has token | band) =
 * 1 - S(band), fitted on train only, vs the train base rate, on both: (1) a
 * two-way temporal split by listing age (fit the older half, score the newer, and
 * the other way round, pooled); (2) five-fold by slug order (each contiguous fifth
 * held out once, pooled). The survival curve earns its place only when it beats
 * the base rate on both tests.
 */
export function oddsHeldOut(snapshot: Snapshot): OddsTests {
  const dated = snapshot.protocols
    .map((p) => ({ p, age: ageDays(snapshot.as_of, p.listed_at), y: hasTokenRecord(p) ? 1 : 0 }))
    .filter((x): x is { p: SnapshotProtocol; age: number; y: number } => x.age !== null);
  if (dated.length < 8) return nullOddsTests();
  // Two-way temporal split: older half (larger age) vs newer half, slug tie-break.
  const byAge = [...dated].sort((a, b) => b.age - a.age || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  const mid = Math.floor(byAge.length / 2);
  const older = byAge.slice(0, mid);
  const newer = byAge.slice(mid);
  const temporalPool: { y: number; pBand: number; pBase: number }[] = [];
  for (const [train, test] of [
    [older, newer],
    [newer, older],
  ] as const) {
    const trainBands = fitSurvivalBands(train.map((x) => x.p), snapshot.as_of);
    const baseRate = train.reduce((acc, x) => acc + x.y, 0) / train.length;
    for (const item of test) {
      temporalPool.push({ y: item.y, pBand: bandStockPred(item.age, trainBands), pBase: baseRate });
    }
  }
  const temporal = scoreBinaryPool(temporalPool);
  // Five-fold by slug order: each contiguous fifth held out once, pooled.
  const bySlugOrder = [...dated].sort((a, b) => (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  const n = bySlugOrder.length;
  const foldPool: { y: number; pBand: number; pBase: number }[] = [];
  for (let k = 0; k < 5; k++) {
    const start = Math.floor((k * n) / 5);
    const end = Math.floor(((k + 1) * n) / 5);
    if (end <= start) continue;
    const test = bySlugOrder.slice(start, end);
    const train = [...bySlugOrder.slice(0, start), ...bySlugOrder.slice(end)];
    const trainBands = fitSurvivalBands(train.map((x) => x.p), snapshot.as_of);
    const baseRate = train.reduce((acc, x) => acc + x.y, 0) / train.length;
    for (const item of test) {
      foldPool.push({ y: item.y, pBand: bandStockPred(item.age, trainBands), pBase: baseRate });
    }
  }
  const fiveFold = scoreBinaryPool(foldPool);
  return {
    temporal_logloss: temporal.logloss,
    temporal_brier: temporal.brier,
    five_fold_logloss: fiveFold.logloss,
    five_fold_brier: fiveFold.brier,
    base_temporal_logloss: temporal.baseLogloss,
    base_temporal_brier: temporal.baseBrier,
    base_five_fold_logloss: fiveFold.baseLogloss,
    base_five_fold_brier: fiveFold.baseBrier,
  };
}

/**
 * The isotonic survival and 2-year forward odds table, plus the held-out
 * classifier metrics. The median age is the field's own (all dated protocols),
 * so a protocol with no listing date is scored at the field's middle age.
 */
export function survivalTable(snapshot: Snapshot): OddsTable {
  const sBands = survivalBands(snapshot);
  const survivals = sBands.map((b) => b.survival);
  const datedAges = snapshot.protocols
    .map((p) => ageDays(snapshot.as_of, p.listed_at))
    .filter((a): a is number => a !== null)
    .sort((a, b) => a - b);
  const datedCount = datedAges.length;
  const medAge =
    datedCount === 0
      ? HORIZON_DAYS
      : datedCount % 2 === 1
        ? datedAges[(datedCount - 1) / 2]!
        : (datedAges[datedCount / 2 - 1]! + datedAges[datedCount / 2]!) / 2;
  const total = snapshot.protocols.length;
  const withToken = snapshot.protocols.filter(hasTokenRecord).length;
  const overallRate = total > 0 ? withToken / total : 0;
  // Constant-hazard 2y forward rate, only a fallback when dated_protocols < 8.
  const overallSurvival = 1 - overallRate;
  const rawOverallForward =
    overallSurvival <= 0 ? 0.95 : overallSurvival >= 1 ? 0.05 : 1 - Math.pow(overallSurvival, HORIZON_DAYS / Math.max(365, medAge));
  const overallForwardRate = Math.min(0.95, Math.max(0.05, rawOverallForward));
  const baseTable: OddsTable = {
    horizon_years: 2,
    bands: [],
    survivals,
    overall_rate: overallRate,
    overall_forward_rate: overallForwardRate,
    median_age_days: medAge,
    dated_protocols: datedCount,
    odds_tests: oddsHeldOut(snapshot),
  };
  baseTable.bands = sBands.map((b) => ({
    label: b.label,
    min_days: b.min_days,
    protocols: b.protocols,
    with_token: b.with_token,
    rate: b.protocols > 0 ? b.with_token / b.protocols : 0,
    s: b.survival,
    odds: forwardOdds(bandMidpointDays(b.min_days, b.max_days), baseTable),
  }));
  return baseTable;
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
  value_if_token_usd: number;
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
  const value_if_token_usd = Math.min(100_000_000_000_000, Math.max(1, Math.round(Math.exp(fittedLog))));
  // The odds multiply the if-launched value: the board ranks by expected value.
  const odds = forwardOdds(age, calibration.odds);
  const implied = Math.min(100_000_000_000_000, Math.max(1, Math.round(value_if_token_usd * odds)));
  const f = calibration.fit.range_factor;
  const { offset, comps } = offsetFor(protocol.category, calibration);
  return {
    implied,
    value_if_token_usd,
    rangeLow: Math.min(implied, Math.max(1, Math.round(implied / f))),
    rangeHigh: Math.max(implied, Math.min(100_000_000_000_000, Math.round(implied * f))),
    categoryOffset: offset,
    categoryComps: comps,
    growthPct: Math.min(150, Math.max(-50, finite(protocol.change_7d, 0))),
    fittedLog,
    odds,
    age,
  };
}

/** Priced peers per category, counted strictly (mcap at or above the $1M floor): the count the detail view prints, unlike the pooled offset's comps, which is 0 whenever the offset was not applied. */
/**
 * Strict priced-peer counts per category (mcap >= $1M, no fallback): the
 * number the detail view prints. Counted directly from the traded peers, not
 * through pricedPeers(), whose fit-level fallback to all traded peers would
 * let dust caps into a count that claims to be strict.
 */
export function pricedPeerCounts(snapshot: Snapshot): Map<string, number> {
  const counts = new Map<string, number>();
  for (const p of tradedPeers(snapshot)) {
    if (p.mcap_usd < PRICED_PEER_MIN_MCAP_USD) continue;
    const key = p.category;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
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
  // The farmer rule is centred on the board's own median TVL, so the median is
  // read off the ranked rows before any verdict is computed.
  const medianTvl = medianTvlUsd(scored.map((s) => s.p));
  // A watchlist slug is ranked even when it matches the native-exchange rule:
  // the kit's gate covers every watchlist slug, so the row is flagged instead of
  // dropped (see native_dex), while the same kind outside the watchlist is set aside.
  const pricedCounts = pricedPeerCounts(snapshot);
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
      category_priced_peers: pricedCounts.get(s.p.category ?? 'Other') ?? 0,
      growth_pct: s.v.growthPct,
      fitted_log: s.v.fittedLog,
      value_if_token_usd: s.v.value_if_token_usd,
      range_low_usd: s.v.rangeLow,
      range_high_usd: s.v.rangeHigh,
      odds: s.v.odds,
      age_days: s.v.age,
    },
    native_dex: nativeChainDexReason(s.p) !== null,
    farm_steps: farmSteps(s.p, s.v.age, farmVerdict(s.p, s.v.value_if_token_usd, s.v.odds, s.v.age, medianTvl)).map(stepText),
  }));
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
/** Money in farm-plan prose: whole dollars plain ($14, $5), cents with two decimals ($1.50, $0.25) — radar-3.8: "$1.5" read as a typo by both 3.7 panels. */
function fmtMoney(n: number): string {
  const r = Math.round(n * 100) / 100;
  return Number.isInteger(r) ? String(r) : r.toFixed(2);
}

/** Net per hour, signed like the dashboard's fmtPerHour: -$16.41/h, never $-16.41. */
function fmtPerHour(n: number): string {
  return (n < 0 ? '-' : '') + '$' + Math.abs(n).toFixed(2) + '/h';
}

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
  'Base', 'Arbitrum', 'Optimism', 'Polygon', 'BSC', 'Binance', 'Avalanche', 'zkSync Era', 'Linea', 'Scroll',
  'Mantle', 'Blast', 'Mode', 'Ink', 'Unichain', 'Soneium', 'Taiko', 'BOB', 'Corn', 'Katana', 'Monad', 'Arc',
  'Robinhood Chain', 'Fantom', 'Gnosis', 'Celo', 'Starknet', 'Manta', 'Fraxtal', 'World Chain',
]);
/**
 * Chains whose gas is priced at the micro class's rate: sub-cent-fee chains, where
 * one action costs cents, not dollars — Solana, Sui, Aptos and Near are non-EVM
 * chains whose transactions settle for a fraction of a cent, and Hyperliquid L1
 * prices its gas the same way. $0.25 an action is a conservative upper bound
 * (5–250x the documented fee), not the fee itself, and it covers priority fees
 * and multi-transaction actions. These four non-EVM names sat in the cheap class
 * at $1.50 in radar-3.5, which charged a Solana swap the same as an Arbitrum one
 * and left every Dexs row on Solana reading Skip; Hyperliquid L1 sat in `other`
 * at $5. A chain not listed here stays at the conservative `other` rate — Tempo,
 * RISE, Canton, Ronin and Proton are not claimed cheap without evidence.
 */
const MICRO_CLASS = new Set(['Solana', 'Sui', 'Aptos', 'Near', 'Hyperliquid L1']);

/**
 * Chains one EVM wallet can actually span: Ethereum plus the cheap EVM chains.
 * Starknet sits in the cheap gas class but runs Cairo, not the EVM, so it is
 * out; every chain outside this set — the sub-cent chains, and the $5 `other`
 * class, whose VM is unproven — counts as non-EVM. A cross-chain step is
 * skipped rather than claimed on a wallet that cannot span the two VMs
 * (radar-3.6b: Neon + AI Studio both flagged a Solana→Base "one wallet"
 * step as unexecutable — Ed25519 vs secp256k1, no bridge, no Base funds).
 */
const EVM_CHAINS = new Set([...CHEAP_CLASS, 'Ethereum'].filter((c) => c !== 'Starknet'));
function isEvmChain(chain: string): boolean {
  return EVM_CHAINS.has(chain);
}

/** The gas class of a chain name, and its per-action price under the stated table. */
export function gasFor(chain: string): { cls: keyof typeof GAS_BY_CLASS; usd: number } {
  if (ETHEREUM_CLASS.has(chain)) return { cls: 'ethereum', usd: GAS_BY_CLASS.ethereum };
  if (MICRO_CLASS.has(chain)) return { cls: 'micro', usd: GAS_BY_CLASS.micro };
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

/** One category kind per protocol, shared by the plan's actions: a curator is never told to swap or vote, and a vault's second move is a second vault. `@C` = capital, `@H` = half of it, `@N` = name, `@X` = chain. */
function catKind(p: SnapshotProtocol): string {
  const c = (p.category ?? '').toLowerCase();
  if (/dex|yield|leveraged farm/.test(c)) return 'dex';
  if (/lend|cdp|collateral/.test(c)) return 'lend';
  if (/bridge/.test(c)) return 'bridge';
  if (/staking|restak/.test(c)) return 'stake';
  if (/perpetual|derivative/.test(c)) return 'perp';
  if (/prediction/.test(c)) return 'pred';
  if (/curator|allocator/.test(c)) return 'cur';
  if (/stable/.test(c)) return 'stable';
  if (/rwa/.test(c)) return 'rwa';
  if (/insurance/.test(c)) return 'insure';
  if (/payment|card/.test(c)) return 'pay';
  if (/governance|incentive/.test(c)) return 'gov';
  return '';
}

function fillAct(template: string, p: SnapshotProtocol, capital: number, chain: string): string {
  const half = Math.max(10, Math.round(capital / 2));
  return template.split('@C').join(`$${capital}`).split('@H').join(`$${half}`).split('@N').join(p.name).split('@X').join(chain);
}

/** The category's main action, in words a farmer can follow. */
const ACT1: Record<string, string> = {
  dex: "Provide @C of liquidity to @N's main pool on @X and keep the position open.",
  lend: 'Supply @C of USDC to @N on @X and keep the position open.',
  bridge: 'Bridge @C of USDC to @X through @N and use the bridged funds in its app.',
  stake: "Stake @C of the chain's staking asset through @N and keep the receipt.",
  perp: 'Deposit @C of USDC as margin on @N and open one small hedge.',
  pred: 'Fund @C and place one market position on @N.',
  cur: 'Deposit @H into a @N vault on @X and keep the shares.',
  stable: 'Mint or deposit @C of the stable asset through @N on @X.',
  rwa: "Mint @C of the protocol's yield asset on @X and hold it.",
  insure: 'Buy @C of cover from @N on @X and keep the policy.',
  pay: 'Spend @C through @N on @X for a purchase you would make anyway.',
  gov: 'Lock @C of voting power in @N on @X and vote on one proposal.',
};

/** A second, chain-specific action so the plan is not one move repeated. */
const ACT2: Record<string, string> = {
  dex: "Swap @H between the pool's two assets on @N on @X so the position is not a single deposit.",
  lend: 'Borrow @H against the supplied collateral on @N on @X, then repay it within the week.',
  bridge: 'Bridge @H back through @N to the chain you started on, so the round trip is on record.',
  stake: 'Restake the receipt token @N issues on @X once, if the protocol offers it.',
  perp: 'Close the hedge on @N after a day and open a fresh one, so the account shows repeated use.',
  pred: 'Settle one market position on @N and open a fresh one, so the account shows repeated use.',
  cur: 'Allocate the remaining @H to a second @N vault on @X and keep the shares.',
  stable: "Move @H of the stable asset into @N's savings feature on @X.",
  rwa: 'Redeem @H of the yield asset and mint it again on @X, so the account shows repeated use.',
  insure: 'Buy @H more cover from @N on @X for a second period.',
  pay: 'Spend @H more through @N on @X for a second purchase you would make anyway.',
  gov: 'Vote with @H of voting power on a second @N proposal on @X.',
};

function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const template = ACT1[catKind(p)];
  return template !== undefined ? fillAct(template, p, capital, chain) : `Deposit $${capital} of USDC into ${p.name} on ${chain} and keep the position open.`;
}

function secondActionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const template = ACT2[catKind(p)];
  return template !== undefined
    ? fillAct(template, p, capital, chain)
    : `Use $${Math.max(10, Math.round(capital / 2))} of the position in a second feature of ${p.name} on ${chain}.`;
}

/** The second chain a cross-chain step runs on: the first EVM chain that is not the plan's cheapest. A non-EVM chain is never the second chain — one wallet cannot span VMs. */
function secondChain(p: SnapshotProtocol, main: string): string | null {
  if (p.chains.length < 3) return null;
  return p.chains.find((c) => c !== main && isEvmChain(c)) ?? null;
}

/**
 * Whether the plan earns a cross-chain step, and on which chain: only when the
 * plan's cheapest chain is itself EVM (a non-EVM cheapest chain earns no second
 * chain at all — the step is skipped, not faked), the second chain is EVM, and
 * the second chain's action costs no more than all the rest of the plan's gas
 * combined. A hop that costs more than the whole rest of the plan — one $14
 * Ethereum action inside a $12 plan on Base — is not worth its "active on two
 * chains" line, and the plan's claim to run on its cheapest chain would be false
 * in the only way that matters: where the money goes.
 */
function crossChain(p: SnapshotProtocol, main: string, gasUsd: number, weeks: number): { chain: string; gas_usd: number } | null {
  if (!isEvmChain(main)) return null;
  const second = secondChain(p, main);
  if (second === null) return null;
  const crossGas = gasFor(second).usd;
  if (crossGas > gasUsd * (3 + weeks)) return null;
  return { chain: second, gas_usd: crossGas };
}

/** A cross-chain step for a protocol that runs on three or more chains. */
function multiChainStep(p: SnapshotProtocol, main: string, gasUsd: number, weeks: number): string | null {
  const cross = crossChain(p, main, gasUsd, weeks);
  if (cross === null) return null;
  return `Repeat one qualifying action on ${cross.chain}, where ${p.name} also runs, to be active on two of its ${p.chains.length} chains (about $${fmtMoney(cross.gas_usd)} gas there).`;
}

/** A plan's arithmetic: its true cost (gas; the capital comes back), its hours, its verdict. */
export interface FarmVerdict {
  capital_usd: number;
  cost_usd: number;
  hours: number;
  weeks: number;
  /** The farmers this row's pool is split across (TVL-scaled; see farmersFor). */
  farmers: number;
  ev_per_wallet_usd: number;
  net_per_hour: number;
  /** The most farmers the printed scenario can reach before the plan stops breaking even. */
  breakeven_farmers: number;
  verdict: 'Strong' | 'Fair' | 'Thin' | 'Skip';
  /** The second chain the cross-chain step runs on, or null when the plan stays on its cheapest chain. */
  cross_chain: string | null;
  /** The gas of that one cross-chain action, or 0 when there is none. */
  cross_gas_usd: number;
}

/**
 * Cost and verdict for one protocol's plan, under the scenario the dashboard
 * prints: the plan's gas — each action priced on the chain it runs on — over the
 * hold, the hours its own steps state, and what one wallet's expected share is
 * worth per hour when FARM_SCENARIO's share of the implied value reaches the
 * row's own farmer count (farmersFor: 10,000 at the board's median TVL, scaled
 * by the square root of the row's TVL, clamped to 1,000–50,000 — a small
 * protocol's pool reaches fewer wallets than a giant's). The value passed in is
 * the value if a token launches; the odds weight it exactly once here, so the
 * expected pool is the board's implied value times the farmer share. A scenario,
 * stated — not a promise.
 */
export function farmVerdict(p: SnapshotProtocol, valueIfTokenUsd: number, odds: number, age: number | null, medianTvlUsd = 0): FarmVerdict {
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const weeks = Math.max(1, Math.ceil(hold / 7));
  const chain = farmChain(p);
  const gas = gasFor(chain).usd;
  // The cost is the plan's own steps: three actions on the cheapest chain, one
  // action a week for the hold, and — for protocols on three or more chains — one
  // action on a second EVM chain, priced on that chain, not the cheapest, and only
  // when it does not cost more than the rest of the plan's gas combined and the
  // cheapest chain is itself EVM (a non-EVM cheapest chain earns no second chain).
  const cross = crossChain(p, chain, gas, weeks);
  const crossGas = cross === null ? 0 : cross.gas_usd;
  const cost = Math.round((gas * (3 + weeks) + crossGas) * 100) / 100;
  // The hours are the steps' own times: 5 + 15 + 10 minutes to start, 10 minutes
  // a week for the hold, 10 minutes for the cross-chain action when there is one,
  // 10 minutes to check the claim page. The hold's days are waiting, not work.
  const minutes = 40 + 10 * weeks + (cross === null ? 0 : 10);
  const hours = Math.round((minutes / 60) * 100) / 100;
  const farmers = farmersFor(p.tvl_usd, medianTvlUsd);
  const ev = (odds * valueIfTokenUsd * FARM_SCENARIO.farmer_share) / farmers;
  const net = (ev - cost) / hours;
  // Break-even: the most farmers the printed scenario can reach before the plan's
  // gas costs more than one wallet's expected share. Zero when the share does not
  // cover the gas even for a single farmer.
  const expectedPool = odds * valueIfTokenUsd * FARM_SCENARIO.farmer_share;
  const breakeven = cost > 0 && Number.isFinite(expectedPool) && expectedPool >= cost ? Math.floor(expectedPool / cost) : 0;
  const verdict = net >= 5 ? 'Strong' : net >= 1 ? 'Fair' : net > 0 ? 'Thin' : 'Skip';
  return { capital_usd: capital, cost_usd: cost, hours, weeks, farmers, ev_per_wallet_usd: Math.round(ev * 100) / 100, net_per_hour: Math.round(net * 100) / 100, breakeven_farmers: breakeven, verdict, cross_chain: cross === null ? null : cross.chain, cross_gas_usd: crossGas };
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
  // What each deposit step actually puts to work: a curator's first move deposits
  // only half the position (@H) into one vault and the second move allocates the
  // remaining half to a second vault, so each of those two steps costs half the
  // capital — never the whole position twice (radar-3.6c: both panels caught
  // "Deposit $75 ... Cost: $150 of capital" on Steakhouse). Every other kind's
  // first move deposits the whole capital, and its second move only re-uses
  // capital already deployed, so only its first step carries a capital cost.
  const kind = catKind(p);
  const half = Math.max(10, Math.round(capital / 2));
  const firstDeposit = kind === 'cur' ? half : capital;
  const steps: FarmStep[] = [
    {
      text: `Use a fresh wallet holding only your farming funds, and keep its seed phrase offline.`,
      cost: `under $${fmtMoney(gas.usd)} of gas for the first transaction on ${chain}`,
      time: '5 minutes',
    },
    {
      text: actionFor(p, capital, chain),
      cost: `$${firstDeposit} of capital and about $${fmtMoney(gas.usd)} of gas on ${chain}`,
      time: '15 minutes to set up',
    },
    {
      text: secondActionFor(p, capital, chain),
      cost:
        kind === 'cur'
          ? `$${half} of capital and about $${fmtMoney(gas.usd)} of gas on ${chain}`
          : `about $${fmtMoney(gas.usd)} of gas on ${chain}`,
      time: '10 minutes',
    },
  ];
  const multi = multiChainStep(p, chain, gas.usd, v.weeks);
  if (multi !== null) {
    steps.push({ text: multi, cost: `about $${fmtMoney(v.cross_gas_usd)} of gas`, time: '10 minutes' });
  }
  steps.push(
    {
      text: `Repeat one qualifying action weekly on ${chain}, in the same kind as the main move.`,
      cost: `about $${fmtMoney(gas.usd)} of gas a week on ${chain}`,
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days, spanning more than one snapshot.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Before withdrawing, claim only from the link the protocol itself publishes.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text:
        `Verdict ${v.verdict}: $${fmtMoney(v.cost_usd)} gas over ${v.weeks} weeks` +
        (v.cross_chain === null
          ? ''
          : ` ($${fmtMoney(Math.round(gas.usd * (3 + v.weeks) * 100) / 100)} on ${chain} + $${fmtMoney(v.cross_gas_usd)} on ${v.cross_chain})`) +
        ` and ${v.hours} hours; across ${v.farmers.toLocaleString('en-US')} farmers, one wallet's share is ~$${fmtMoney(v.ev_per_wallet_usd)} (${fmtPerHour(v.net_per_hour)} after gas).`,
      cost: `$${fmtMoney(v.cost_usd)} of gas in total`,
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
 * category's median multiple. Only priced peers count (mcap at or above the $1M
 * floor — the same population the fit is fitted on): a dust cap below $1M is not
 * a price the market pays, so it must not stand beside the fit's own peers. A
 * category with no priced protocol in the snapshot gets no entry -- the dashboard
 * falls back to the field median in the 'ALL' entry, so the detail view's
 * comparables panel is never empty. Live here means the same as in liveRows: a
 * token record, not a CEX token, on a positive market cap.
 */
export function categoryComps(snapshot: Snapshot, board: BoardRow[]): CategoryComp[] {
  const rankedCategories = new Set<string>();
  for (const r of board) rankedCategories.add(r.category ?? 'Other');
  const liveAll = snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX' && p.mcap_usd !== null && p.mcap_usd >= PRICED_PEER_MIN_MCAP_USD)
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

/** The pre-token protocols the board sets aside, strongest first, with their reason. A protocol the board ranks (the watchlist names it, so the gate covers it) is never set aside as well: the accounting counts every protocol exactly once. */
export function setAsideRows(snapshot: Snapshot, board: BoardRow[] = []): SetAsideRow[] {
  const ranked = new Set(board.map((r) => r.slug));
  return snapshot.protocols
    .filter((p) => isPreToken(p) && exclusionReason(p) !== null && !ranked.has(p.slug) && !snapshot.watchlist.includes(p.slug))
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
export function radarRow(row: BoardRow, watchlist: Set<string>, medianTvlUsd = 0): RadarRow {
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
  const v = farmVerdict(proto, row.model.value_if_token_usd, row.model.odds, row.age_days, medianTvlUsd);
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
    value_if_token_usd: row.model.value_if_token_usd,
    range_low_usd: row.model.range_low_usd,
    range_high_usd: row.model.range_high_usd,
    odds: row.model.odds,
    category_offset: row.model.category_offset,
    category_comps: row.model.category_comps,
    category_priced_peers: row.model.category_priced_peers,
    native_dex: row.native_dex,
    growth_pct: row.model.growth_pct,
    farm_cost_usd: v.cost_usd,
    farm_hours: v.hours,
    farm_net_per_hour: v.net_per_hour,
    farm_breakeven_farmers: v.breakeven_farmers,
    farm_farmers: v.farmers,
    verdict: v.verdict,
    watchlist: watchlist.has(row.slug),
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot): { board: BoardRow[]; radar: RadarData } {
  const calibration = calibrate(snapshot);
  const board = buildBoard(snapshot, calibration);
  const live = liveRows(snapshot);
  const setAside = setAsideRows(snapshot, board);
  const watchlist = new Set(snapshot.watchlist);
  const early = board.filter((r) => !watchlist.has(r.slug)).length;
  const totalImplied = board.reduce((n, r) => n + r.implied_value_usd, 0);
  const medianTvl = medianTvlUsd(board);
  const liveCount = snapshot.protocols.filter((p) => hasTokenRecord(p)).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    ranked_size: board.filter((r) => !r.native_dex).length,
    early_size: early,
    live_size: live.length,
    set_aside_size: setAside.length,
    total_implied_usd: totalImplied,
    median_tvl_usd: medianTvl,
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
    rows: board.map((r) => radarRow(r, watchlist, medianTvl)),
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
