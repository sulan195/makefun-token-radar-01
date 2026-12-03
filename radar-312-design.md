# radar-3.12 design — token-radar-01

Basis: radar-3.11 commit `a332588`. Price/model logic IDENTICAL to 3.11
(WF ×2.50 / 5F ×2.90 / LOO ×2.95; held-out log-loss 0.667, Brier 0.237).
Only presentation, labelling, and byte budget change. Panel verdicts on
3.11 were both PERBAIKI DULU — Gemini web (neutral variant) 6,5/10, win
rate 61%, est ~#1.850; AI Studio 6,0/10, win ~56%, est ~#3.000–5.500
(see `hidden_files/radar311-panel-verdicts.md`). Every item below is a
defect a panel named, verified at the pixel or against the data — except
the two items explicitly NOT done, with reasons.

## (1) 194/195 wording finished — every label now reads 194 ranked

3.11 fixed the cards but left the rest of the page on 195: the Integrity
banner ("ranks 1 to 195"), the map caption ("195 rows"), the controls
count ("195 rows shown of 195"), and the detail crumb ("Rank 1 of 195").
All four now read ranked rows only, from `DATA.ranked_size` (= 194,
`board_size` 195 minus the 1 audit row, new field on `RadarData` in
`lib/model.ts` — the board JSON/data.js itself is untouched: dTAO keeps
`rank` 7 there, the gate still sees ranks 1..195):
- Banner: "ranks 1 to 194 · 1 audit".
- Controls count: "194 rows shown of 194" unfiltered; "17 rows shown
  of 194" under the Dexs filter (17 ranked Dexs rows + the audit row).
- OppMap caption: "194 rows · median $6.0M · top-12 cutoff $18.5M"
  unfiltered; "17 rows · median $6.6M · top-12 cutoff $5.3M" under Dexs.
  Median/cutoff/y-range are computed from ranked rows only (a second
  array `rs` + counter `rn`; dots still plot every displayed row,
  audit included). Measured values, not assumed: ranked median
  $5,965,392 → $6.0M (was $6,101,286 → $6.1M over all 195); ranked
  top-12 cutoff $18,512,358 → $18.5M (the old all-rows cutoff was
  $18,530,434 → also $18.5M on screen, but a different row: b14g, not
  hyperithm); Dexs ranked 12th $5,272,450 → $5.3M.
- Detail crumb: "Rank 1 of 194" (Steakhouse), "Rank 25 of 194" (Mellow
  — 26 minus the audit row).
- Whole-field card, Total, Median, Strong: already 194 — untouched.
- README.md: "194 pre-token protocols ranked (+1 audit row)" and "194
  ranked + 1 audit, 416 already trading, 147 set aside, of 758"
  (194+1+416+147 = 758); "plus 155 more below the floor" corrected to
  154 (194 ranked = 40 watchlist + 154 below the floor).

## (2) The audit row carries no rank number anywhere

dTAO held model rank 7 while the cards said the audit row is excluded —
the contradiction both panels named. Now the display rank is a separate
layer: a module-scope `RANK` map numbers ranked rows 1..194 in board
order (`DATA.rows` is rank-ordered); the audit row has no entry.
- Board rank cell: audit → "—" (em-dash), ranked → display rank.
- Detail crumb (dTAO): "Audit row · on the watchlist" — no "Rank 7",
  no `<b>` number element.
- Detail `why-rank` h4: audit → "Why this audit figure", ranked →
  "Why this rank".
- Sandbox ranks follow the same rule: the audit row is filtered out of
  `sandboxRank` before sorting, so sandbox ranks are 1..194 too and the
  audit cell stays "—" under the sandbox.
- Badge/sub/audit-tag ("audit — already trades", "audit figure",
  "(audit)") unchanged. `board.json`/`data.js` still carry `rank: 7`
  for dTAO (gate requirement).

## (3) Implied-value column wrap fixed by shortening the Range label

Shot 4 (3.11) broke "held-/out" mid-word: the Range label "Range ×2.90
(50% held-out; 90% ×13.17)" was too long for the equation grid's left
column. The 90% clause is removed from that label only: "Range ×2.90
(50% held-out)". The 90% figure (×13.17) still shows in the model panel
("90% ×13.17") and in the README — nothing is lost from the dashboard.
Side effect: ~70 dashboard bytes bought back. Wrap at a space ("Line
(intercept 9.29, slope 0.42)") is normal wrapping, not a defect.

## (4) Top-12 cutoff is numeric whenever more than 12 ranked rows show

The old guard `n > 24` hid the cutoff and the amber top-12 line under
any filter with ≤24 rows — including the 17-ranked-row Dexs view, where
the caption read "top-12 cutoff —". All three guard sites in `oppMap`
now use `rn > 12`: with 17 ranked Dexs rows the caption reads
"top-12 cutoff $5.3M", the amber line is drawn, and the "amber top 12"
key stays. At ≤12 ranked rows it still reads "—" (top-12 undefined).

## (5) Above-the-fold jargon — NOT DONE

Deliberately not done. The panel claim was unverified as a deciding
factor, and every above-the-fold copy change costs headroom (6 bytes
left after this patch) and forces new test pins. The terms the panel
named ("Held-out accuracy", "terms pass 2 tests", "odds ll
0.667/0.835") are defined in the model panel directly below them. No
byte-neutral, clearly safe simplification was found. Revisit only with
a concrete replacement in hand.

## (6) Multiples validation (AI Studio — verified against the data)

- `fmtMult`: values below 0.001 now render "<0.001x" instead of
  "0.000x". CORRECTION to the attempt-1 log: no exact-zero multiple
  exists in the sealed 3.11 data — the "three mcap_tvl: 0 entries" were
  a grep false positive (`"mcap_tvl":0` also matches `0.204`, `0.169`,
  …); exact `"mcap_tvl":0[,}]` matches 0 times, the smallest live
  multiple is 0.003x. The panel's "AERO 0,00x" does not reproduce on
  this snapshot. The guard is therefore preventive, not a fix for a
  live defect — kept because it is 20 bytes and can only make a future
  zero honest.
- `marketBars`: when any bar exceeds 10x, the sub-caption adds "Bars
  cap at 10x." Saturating multiples are real market facts, not data
  errors: Bitway Earn 36.17x, Aave V2 18.956x, Rain 400.204x; the bars
  still saturate at the 10x axis and the numeric labels stay exact.
  Verified live: the note appears on a Basis Trading detail (Bitway
  Earn 36.17x) and stays off Steakhouse (max 2.975x).
- NO change to multiple values and NO change to the multiple-vs-score
  relation (JTO 4.19x score 55.2 vs AVAX 2.24x score 70.5): the
  multiple is an exogenous market fact (mcap/TVL), the score is
  implied value/odds from the fit — different quantities with no
  expected monotone relation. The panel claim is not a defect.

## What 3.12 does NOT do

No price change, no new ranking lever, no model change, no new data.
The multi-factor model campaign stays HELD (awaiting the user's
deep-check) — not part of 3.12. No new distinctive visual element was
forced in: the dashboard already carries the Opportunity Map + market
bars, and no low-risk option was found. The "relasi kelipatan-skor"
claim and the jargon claim are recorded above as assessed, not fixed.

## Byte budget

Dashboard 65,530 / 65,536 bytes (6 headroom). The patch adds ~490
bytes of logic and copy (RANK map, ranked-only map stats, audit dash,
crumb ternaries, fmtMult guard, cap flag) and buys back ~490 by
shortening copy elsewhere, all meaning-preserving: Range 90% clause
(~76), detail sub "the same number the board carries" → "as on the
board" (~20, pins updated) + its "Implied = …" sentence (~40),
equation offset ", under 3" (~13), model panel "no name is
special-cased. " (~24), strip "farm plans: cheapest chain" →
"cheapest" (~7), footer claim + byline (~54), board caption "Implied
= …" sentence (~40), market-bars peer captions (~39), live/aside
captions (~40), selects "All categories/chains/verdicts" → "All"
(~26), "term-less model" → "base model" (~5), survival sub (~7),
verdict span (~14), farm-step trims in BOTH `dashboard/app.js` and
`lib/model.ts` (identical strings, kept in sync: fresh-wallet, weekly,
hold, claim, cross-chain — ~95 in app.js), header pill, "Token
status" → "Status", aria labels, detail notes (~40). Dossier
1,513,469 / 1,572,864 bytes (shots 275 / 260 / 273 / 277 KB, each
≤280 KB cap).

## Verification

- `node dev/test.mjs`: 117 passed, 0 failed (112 baseline + 5 new
  3.12 source checks: version, ranked_size, display-rank map, controls
  count, Range 90% removal, fmtMult guard + cap note).
- `node dev/check-render-local.mjs`: 83 passed, 0 failed (74 baseline
  + 9 new 3.12 render checks: Dexs numeric cutoff, dTAO rank cell "—",
  crumbs 1/194 + 25/194 + "Audit row", Range without 90%, dTAO
  "Why this audit figure", cap note on/off).
- Full-resolution visual scan of all 4 fresh JPGs, edge to edge: no
  overflow, no clipping. Cover shows ranks 1–7 fully (dTAO's "—" row
  is row 7); Dexs view reads "17 rows · median $6.6M · top-12 cutoff
  $5.3M" with the amber top-12 line drawn; Steakhouse crumb "Rank 1
  of 194", Mellow "Rank 25 of 194"; Range labels wrap at spaces, never
  mid-word; the old "held-/out" break is gone (shorter label + space
  wrap). One harmless wrap remains: "no token on / record" under
  Upshift (shot 1) — ordinary word wrap inside a cell, not overflow.
- Held-out UNCHANGED: WF ×2.50 / 5F ×2.90 / LOO ×2.95, temporal
  log-loss 0.667 vs base 0.835, five-fold 0.631 vs 0.699, Brier 0.237
  vs 0.319. Price pins unchanged.
- Reviews this round: none by an external assistant in this slot —
  Muse verified by the test/render suites, the recomputed figures
  above, and the full-resolution scan. Panel delta (Neon web + AI
  Studio jury) is queued for the main session; submit remains the main
  session's, gated on a panel SUBMIT verdict on this exact commit +
  quota recheck + kit check 0 failures.

## Transcript hygiene

All repo edits in this round were written with the write/edit tools in
this recorded session (dashboard/app.js, lib/model.ts version bump +
ranked_size + farm-step trims, README.md, this design doc, new checks
in dev/test.mjs / dev/check-render-local.mjs). `lib/model.ts` changes
only `MODEL_VERSION` radar-3.11 → radar-3.12, the `ranked_size`
field, and the five farm-step wordings (identical in app.js, so the
dashboard's recomputed steps still match board.json exactly).
