# radar-3.10 design — token-radar-01

Basis: radar-3.9 commit `f3c6c52`. Price/model logic IDENTICAL to 3.9
(WF ×2.50 / 5F ×2.90 / LOO ×2.95; held-out log-loss 0.667, Brier 0.237).
Only presentation, labelling, and byte budget change. Panel verdicts on
3.9 were both PERBAIKI DULU — Neon 7.8/10, AI Studio 6.9/10 — and every
item below is a defect both panels named, verified at the pixel.

## (1) Dynamic peer-count caption

The market-bars caption hardcoded "A 1-peer median is thin evidence."
while the Mellow table plainly lists 2 peers (Concrete, Grove Finance).
The caption is now computed from `compEntry.peer_count`: 0 peers →
"No live-token peer in this category."; 1–2 → "A N-peer median is thin
evidence."; ≥3 → "N live peers in this category." Mellow now reads
2-peer, Steakhouse still reads 1-peer (its one peer is Api3), both
checked in `check-render` and in `test.mjs`.

## (2) dTAO out of the totals + audit-marked cells

bittensor-dtao is the only audit row: its token already trades, so its
$28.6M implied value is an audit figure, not a launch prediction — but
3.9 summed it into TOTAL IMPLIED VALUE ($1.60B) and the median odds.
3.10 excludes it from both: total $1.57B ("sum of all 194 ranked rows ·
1 audit row excluded"), median odds 45% (was 44% with dTAO in), with the
same exclusion note under filtering ("sum of 17 ranked rows shown · 1
audit row excluded" on the Dexs filter). The board row is audit-marked
in place (no separate list — one row does not justify one): implied cell
carries an "audit figure" tag, odds cell reads "34% (audit)", and the
watchlist badge is now neutral grey `.badge.audit` ("audit — already
trades") instead of the green/teal `live` badge, which read as a
positive signal. The detail equation relabels the total "Implied value
(audit)" and Why-this-rank gains "Audit figure, not a launch
prediction." The lede paragraph no longer says "fitted on N priced
peers".

## (3) Cover density — six full ranking rows

3.9 showed only 3 full rows in the 1440×1200 cover (row 4 cut at the
fold, Gauntlet mid-row). 3.10 saves ~276px above the table: hero h1
31→26px, lede/facts padding and gaps tightened, controls 158→152px,
board caption shortened to one line ("Pre-token protocols. Range =
point ÷/× ×2.90 (50% held-out). Implied = value if launched × 2y odds.
Audit rows excluded.") with padding 10/6→6/4, thead/td padding 10→6px
then td 6→5px, panel margin 16→12, and the name sub-line inline
(`.name.sub` display inline, badge margin-left) so each row is ~79px
instead of ~99px. Measured: rows start at 720px, row 6 bottom 1176px
≤ 1200 — six full rows, none clipped. The row-7 start at the fold is
ordinary scrolling, not a defect.

## (4) Opportunity map — $0/h tick, symlog label, dot legend, stale key

- A $0/h breakeven tick + label is drawn when the filtered range spans
  zero (board min -$75.82/h, max +$9.29/h, so $0/h is interior): a
  dotted vertical line at the symlog zero with a ">$0/h<" label.
- The X axis now says what it is: the caption's second line reads
  "X: farm $/h (symlog, linear ±$10/h) · dots: grey Skip, slate Thin,
  amber Fair, green Strong · radius = chains · ring = +10% 7d · dashes:
  grey median, amber top 12" — symlog label plus a dot-colour legend.
- The "amber top 12" key is conditional: when the top-12 line is
  hidden (filtered rows ≤ 24) the caption drops that key ("dashes: grey
  median" only) instead of describing a line that is not drawn. Full
  board keeps the key; Dexs filter (18 rows) verifies the dropped case.

## (5) Log-bar axis ticks

The market-multiples SVG now draws five ticks under the bars —
0.001x / 0.01x / 0.1x / 1x / 10x — with clean labels (not the
three-decimal `fmtMult` form, which rendered "0.010x"). Tick x-positions
reuse the bars' log mapping `(log10(t)+3)*50 + 104`, so a bar's length
can be read against the axis instead of guessed.

## (6) No internal jargon on the surface

"board.json" is gone from the surface (detail model paragraph now ends
"the same number the board carries."). The same pass shortened the
verdict sentence, the growth/age/noise note, the odds strip ("odds ll
X/Y, 5f Z/W"), and several detail labels — all copy, no logic.

## Byte budget

Dashboard 65,457 / 65,536 bytes (79 headroom). Trim round 2 factored
`readHash`/`writeHash` loops and a `sel()` helper; the remaining trims
shortened copy only. Dossier 1,105,225 / 1,572,864 bytes. Screenshots
re-shot fresh from this build: 1-board 307 KB, 2-detail 322 KB,
3-filtered 301 KB, 4-detail-mellow 339 KB (each ≤ 350 KB).

## Verification

- `node dev/test.mjs`: 108 passed, 0 failed (99 baseline + 9 new 3.10
  source checks; price pins unchanged).
- `node dev/check-render-local.mjs`: 65 passed, 0 failed (53 baseline
  + 12 new 3.10 render checks, incl. cover density at 1440×1200).
  Note: `check-render.mjs` itself cannot launch here — the
  `/opt/meta-chromium` Hatch WebGL policy file in /tmp does not survive
  restarts; the local variant is a byte-identical copy except for the
  headless-shell launch line (re-synced this round).
- Full-resolution visual scan of all 4 fresh JPGs, edge to edge: no
  overflow, no clipping. Mellow reads 2-peer; dTAO audit badge is
  neutral grey; Dexs caption drops the amber key.
- `check-render-local.mjs` was stale before this round (missing the
  3.7–3.10 checks and the post-3.9 "the same number the board carries"
  string); it is now re-synced from `check-render.mjs`.

## Transcript hygiene

Full rewrites of `dashboard/app.js` and `dashboard/app.css` plus new
checks in `dev/test.mjs` / `dev/check-render-local.mjs` were written
with the write tool in recorded sessions, well above the kit's 30%
write-first bar. `lib/model.ts` changes only `MODEL_VERSION`
`radar-3.9` → `radar-3.10`.

## What 3.10 does NOT do

No price change, no new ranking lever, no model change, no new data.
The dTAO exclusion is presentation only: the row stays ranked on the
board (rank 7) and in `board.json`; only the totals, the median odds,
and the cell/badge labelling change. Panel delta (Neon web + AI Studio)
is queued for the main session; submit remains the main session's,
gated on a panel SUBMIT verdict on this exact commit + quota recheck +
kit check 0 failures.
