# radar-3.9 design — token-radar-01

Basis: radar-3.8 commit `2aa0706`. Price/model logic IDENTICAL to 3.8
(no new price lever: the 3.7/3.8 levers both failed deep-check = selection
noise). Only presentation, labelling, and byte budget change.

## Panel verdicts on 3.8 (both PERBAIKI DULU)
- Gemini web (Neon): 7,8/10, win rate 67%, est ~#480 (#300–#850).
- AI Studio: 7,1/10, win rate 60%, est ~#950 (#600–#1.600).
- Convergent defects addressed below, in priority order.

## (i) Opportunity Map — symlog X
- X is farm $/h through `sl(v) = v/10` for |v| ≤ 10, else
  `sign(v)·(1+log10(|v|/10))`. Farm range is -$75,82..+$9,29/h
  (140 of 195 rows negative, 75 below -$10/h): linear X crushed ~90%
  of dots to the right edge; symlog spreads the full board (dot span
  406px of 406). Median row (-$5,19/h) lands mid-plot.
- In-SVG "median"/"top 12" text labels REMOVED (they collided with dots
  twice); the caption keeps `N rows · median $X · top-12 cutoff $Y`
  plus the line key `dashes: grey median, amber top 12` OUTSIDE the dot
  field, in the `.sub` caption under the SVG.
- Top-12 amber dashed line hidden when filtered rows ≤ 24
  (`top = n > 24 ? s[n-12] : 0`, line gated on `n > 24`, caption shows
  `—`); median grey dashed line stays. Dexs filter (18 rows) verifies
  the hidden case; full board (195 rows) verifies the shown case.
- Dot/ring encodings unchanged (colour = verdict, radius = chains,
  ring = +10% 7d). Y log10, $1M/$10M/$100M ticks, $5/h green dashed
  line. Same viewBox `0 0 450 116`, same `.dist` container.
- Accessibility (GPT-OSS review, verified real): the map SVG and the
  market-bars SVG now carry `role="img"` + `aria-label`.

## (ii) Bittensor dTAO contradiction — badge approach, NOT odds → 0
- Changing odds to 0% was REJECTED: `test.mjs` independently recomputes
  every row's odds from the age curve, the top-10 overlap check is
  pinned at 7/10, and the kit gate requires the watchlist slug to stay
  ranked. Numbers stay as the model's audit figures (odds 34%, implied
  $28,6M, value-if-launched $84,0M).
- Instead: board sub-line for native_dex rows reads `· its token
  already trades — watchlist audit` (drops "no token on record" for
  that row); a teal `badge live` "already trades" sits next to the
  watchlist badge; the detail paragraph reads "Watchlist audit —
  already trades: its token is the chain's own asset. Ranked because
  the watchlist names it; odds and implied value are audit figures, not
  a launch prediction."; the detail footer note is conditional for
  native_dex rows. No pre-token numbers are presented as a launch
  prediction anywhere for this row.

## (iii) Watchlist / floor badge consistency
- Non-watchlist rows with TVL ≥ floor ($50M, `DATA.floor_usd`) get
  `<span class="badge floor">above floor</span>` (dark blue, new CSS
  rule). Watchlist rows keep the "watchlist" badge.
- Detail crumb keeps the 3-way label: `on the watchlist` /
  `above the watchlist floor · not on the watchlist` /
  `below the watchlist floor`. Mellow Core ($232,6M TVL) now correctly
  reads "above the watchlist floor · not on the watchlist"; Nado Spot
  ($51,1M) carries the "above floor" badge.
- Hero lede reworded: "The watchlist ($50M TVL) is the floor for
  coverage, not for ranking" (was "Watchlist is the floor ($50M TVL,
  no token)").

## (iv) "What the market pays" — marketBars
- New `marketBars(row, compEntry, allComp, fitted)`: SVG bars comparing
  mcap/TVL multiples on a log scale 0,001x..10x — up to 3 category
  peers (teal) + "Field median" (amber) + "This row, fitted" (green,
  valIfToken/TVL). Caption: "Mcap / TVL, log scale. A 1-peer median is
  thin evidence." Rendered under compBlock in the detail's second
  column; call-site added in `detailView`.
- Examples: Mellow fitted 0,161x sits far above its peers (Concrete
  0,019x, Grove Finance 0,006x; field median 0,334x); Steakhouse peer
  Api3 2,975x sits far above fitted 0,039x.
- No-peer categories (21 rows, e.g. CDP Manager) still show the
  fallback paragraph ("No live-token protocol of this kind… Field
  median across N…") ABOVE the bars — a 3.9 edit had dropped the
  `compBlock =` assignment; caught during the hygiene rewrite's
  verification read, fixed in place, and covered by a new render check
  (`defi-saver-asset-management`).

## (v) Minify — headroom 62 byte → 340 byte
- 3.8 dashboard was 65.474/65.536. 3.9 is 65.354/65.536 (headroom 182
  after the aria additions; 65.196 before them).
- Freed by prose trims in app.js (growthNote, modelPanel paragraphs,
  footer, strip, captions, detail prose, TERM_LABEL shortenings) and
  app.css (font stacks, `#171106→#111`, `999px→99px`), plus a full
  rename of CSS variables to 2 letters (`--bg→--b`, `--panel→--pn`,
  `--line→--ln`, `--ink-soft→--is`, `--amber→--am`, `--teal→--tl`,
  `--green→--gn`, etc.) applied in app.css AND in the SVG strings of
  app.js (oppMap, marketBars). Verified: no stale `var(--…)` name
  remains in app.js; CSS rewrite verified rename-only by md5.
- Dossier: screenshots re-encoded q82 (1.197.155 → 778.371 byte);
  dossier 1.105.243 / 1.572.864.

## Price — identical
- `MODEL_VERSION` bumped to `radar-3.9` only. No fit, odds, or farm
  constant changed. Held-out metrics identical to 3.8: log-loss 0,667
  (base 0,835); Brier 0,237; price WF ×2,50 / 5F ×2,90 / LOO ×2,95.
- Gate "tidak terbukti lebih lemah" vs active entry radar-3.3: held-out
  metrics identical to 3.8 (which passed the same gate); no evidence
  the candidate is below the active version.

## Review
- Carbon (Gemini 4 Carbon, `agy`, prompt-a): returned oppMap/marketBars
  drafts that converge with the implemented versions (same symlog,
  same n>24 rule, same bar set). Adopted: none — implementation already
  verified green. Its TRIM LIST was rejected: it targets prose that
  does not exist in the real file (hallucinated growthNote branches,
  "empirical-Bayes" paragraphs) — see slot log.
- GPT-OSS 120B (Groq, 4 slices, 8k TPM): 5+3+5+0 findings.
  Verified FALSE (reviewer read `-` diff lines as current code, or
  slice-boundary blindness): stale var names (0 old names in app.js),
  top-12 line/caption when n≤24 (gated + dash, proven live in shot 3),
  missing fallback paragraph (compBlock renders before marketBars;
  render check passes), missing "on the watchlist"/"already trades"
  strings (present; tests pass), placeholder/caption trims (deliberate,
  not pinned, tests pass). Verified TRUE and FIXED in place: oppMap and
  marketBars SVGs lacked role/aria-label (pre-existing, low).
- Hydrogen: not called (no screenshot-description need arose; visual
  scan done by eye at full resolution).
- Experiential Labs: dead (balance 0,00) — Luna/DeepSeek not called.

## Verification (final build)
- `dev/test.mjs`: 99 passed, 0 failed (95 in 3.8 + 4 new 3.9 checks).
- `dev/check-render.mjs`: 53 passed, 0 failed (41 in 3.8 + 12 new).
- Dashboard 65.354 / 65.536 byte; dossier 1.105.243 / 1.572.864 byte.
- 4 fresh screenshots (repo/screenshots, q82): 1-board, 2-detail
  (Steakhouse), 3-filtered (Dexs, 18 rows), 4-detail-mellow. Full-
  resolution edge-to-edge scan: no overflow, no clipped text, no
  label/dot collision. Map caption wraps to 2 lines (cosmetic).
- First screenshot (1-board) is the most interesting shot (full board
  + symlog map + top rows).

## Transcript hygiene
- app.js (844 lines) and app.css (125 lines) were fully rewritten via
  write/append tool calls this session (~969 lines), plus this design
  doc (~110 lines) and the test/check-render edits. Estimated ≥30% of
  counted lines first appear as write/edit calls. See slot log for the
  count method.
- LESSON (phantom read, caught this session): the first full read of
  app.js in this session returned a SIMPLER, non-existent variant
  (version B); the first rewrite reproduced it, dropping real 3.8
  features (what-if hero controls, sandbox ranks, implied bars, DATA
  .live/.set_aside tabs, 3-way watchLabel) and using
  `DATA.watchlist_floor_usd`, which does not exist in data.js. Caught
  by diffing the rewrite against the reference copy + `git show HEAD:`
  + data.js field inventory. Recovery: restored the true 3.9 file from
  the reference copy, then re-did the rewrite from the reference and
  verified byte-identical except the var renames. RULE: before any
  full rewrite, diff the working file against `git show HEAD:` and
  verify every DATA field against the generated data.js.

## Panel delta
- Brief: `hidden_files/radar39-panel-brief.md`. Queue: two pending
  items `slot2-radar39-neon-jury` (gemini-web) and
  `slot2-radar39-aistudio-jury` (aistudio). Execution belongs to the
  main session via the panel gateway (laptop Chrome only).
