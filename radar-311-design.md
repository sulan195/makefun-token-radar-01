# radar-3.11 design — token-radar-01

Basis: radar-3.10 commit `b93bdbd`. Price/model logic IDENTICAL to 3.10
(WF ×2.50 / 5F ×2.90 / LOO ×2.95; held-out log-loss 0.667, Brier 0.237).
Only presentation, labelling, and byte budget change. Panel verdicts on
3.10 were AI Studio 7,2/10 PERBAIKI DULU (conf 8) and Gemini web REFUSED
(a generic refusal, not code-specific); every item below is a defect the
AI Studio panel named, verified at the pixel. See
`hidden_files/radar310-panel-verdicts.md` (cycle workspace).

## (1) 195/194 wording is consistent now

3.10 left three counts that disagreed on the same page: the Whole-field
card said "195 ranked", the Integrity banner said "ranks 1 to 195", and
the Total card said "sum of all 194 ranked rows". The board really holds
195 rows = 194 ranked protocols + 1 audit row (bittensor-dtao, rank 7),
and the totals exclude the audit row. All three now use the same
accounting — but with a deliberate split the Carbon review caught:
the two cards that describe the WHOLE FIELD use STATIC full-board
counts (`acc.ranked - aud.length` = 194, `aud.length` = 1), so they
read the same under any filter; the three cards that describe the
current view (Total, Median odds, Strong verdicts) use the filtered
counts (`nShown`, `audN`) and say so:
- Whole-field card: "194 ranked + 1 audit · 416 live · 147 aside"
  (always — it is the whole field, even under a filter).
- Integrity banner: "ranks 1 to 195 · 1 audit" — still one line
  ("sorted by value," dropped to buy bytes).
- Total / median-odds cards: "sum of 17 ranked rows shown · 1 audit
  excluded" under a Dexs filter, "sum of 194 ranked rows · 1 audit
  excluded" unfiltered.
- Strong card: "of 17 ranked rows" under Dexs (the audit row is not
  counted in the verdict totals at all — see Carbon review below).
No count is hardcoded: 194 and 1 are `board_size - aud.length` and
`aud.length`, so the wording survives any future audit-row count.

## (2) Audit subtitle moved below the table

The table caption ended "Audit rows excluded." — sitting directly above
the audit row itself in the filtered view (shot 3: dTAO, Rank 7, first
row under the caption), which read as false. The caption now ends at
"Implied = value if launched × 2y odds." and the note lives as a
footnote below the table, inside the same panel: "Audit rows listed, not
counted above." It reuses the existing `.note` class (no new
CSS, no byte cost). Measured: the footnote sits directly below the
table (top = table bottom), inside the panel horizontally, with its
own 1 px border — no extra `.panel > .note` rule needed (Carbon
minor 5, verified by probe). Render check scopes the detail page's own `.note`
via `#detail .note` — the footnote and the detail disclaimer are two
different `.note` elements on a detail page, and the 3.8 check tripped
on the ambiguity until scoped.

## (3) Cover density — seven full ranking rows

3.10 showed 6 full rows in the 1440×1200 cover; row 7 (dTAO) was
clipped at the bottom edge. 3.11 saves ~63 px above row 7's bottom:
hero h1 26→24 px, lede/facts/strip/controls padding and gaps tightened,
caption 6/4→4/2 px, thead 8→6 px, td 5→4 px. Measured: rows start at
659 px, row 7 spans 1104–1183 px ≤ 1200 — seven full rows, none
clipped, 17 px spare. Row 8 starts at the fold, ordinary scrolling.

## (4) Legend for the market-multiples bar tones

The detail "What the market pays" bars used three unexplained tones:
teal for live peers, amber for the field median, green for "This row,
fitted". The sub-caption now reads "Mcap / TVL, log scale (teal peers,
amber median, green fitted). A N-peer median is thin evidence."
Steakhouse still reads 1-peer, Mellow 2-peer.

## Carbon review (agy, gemini-4-carbon-high, one attempt, ~8 min) — 5 findings, 3 applied, 1 rejected, 1 noted

Applied (all verified against the code first, then fixed, re-tested,
re-shot):
1. [Blocker] The whole-field card used FILTERED counts (`nShown`,
   `audN`) next to static snapshot counts (`416 live`, `147 aside`) —
   under a filter hiding dTAO it would print "0 audit" and the four
   numbers would not sum to 758. Fix: static counts
   `(acc.ranked - aud.length)` / `aud.length`.
2. [Major] Same for the Integrity banner: static `ranks 1 to 195`
   paired with filtered `audN`. Fix: `aud.length`.
3. [Major] The Strong-farm-verdict totals iterated over the audit row
   too; under a what-if where dTAO's verdict flips from Skip, it
   would leak into the totals and falsify the footnote. Fix: `if
   (r.native_dex) return;` inside the verdict loop, and the "of"
   clause now reads `nShown + ' ranked rows'` (byte-neutral).
Rejected:
4. [Major] "A 280 KB per-shot cap does not fit the dossier budget."
   Premise is wrong: the cap is 280,000 decimal bytes per shot, not
   280 KiB, and the non-image dossier text is 65,514 bytes, not the
   ~107–194 KB claimed. Measured: shots 250/272/267/266 KB, dossier
   1,507,040 / 1,572,864 bytes (65,824 headroom), test-pinned. No
   change; the 240 KiB cap was not adopted.
Noted:
5. [Minor] `.note` reuse (no `.panel`-aligned padding) and the longer
   `.fact` copy wrapping. Measured, not assumed: the footnote is
   inside the panel (169–1271 px within 150–1290), directly below the
   table, with its own border — no CSS added. The "147 aside" wrap
   in the whole-field card is real but harmless: row 7 still fits with
   17 px spare, verified by measure + render check. No change.
Carbon verified clean: pricing/CV untouched (only `MODEL_VERSION`
changed), bar-tone legend static text, no remaining "195 ranked"
string once 1–3 were fixed.

## Byte budget

Dashboard 65,514 / 65,536 bytes (22 headroom). The patch adds ~166
bytes of copy and buys back ~114 by shortening copy elsewhere (lede
"forward" dropped, footer "not prices or launch predictions", scenario
"Not a promise.", survival "smoothed" dropped, "terms pass 2 tests",
"farm plans: cheapest chain", "Base ×" / "Range ×" in the model panel,
"1 audit excluded", detail notes trimmed), plus the Carbon fixes net
+30 (static-count expressions, verdict-loop guard) against −17 for
"sorted by value," and −10 for the footnote trim. Dossier 1,507,040 /
1,572,864 bytes (shots 250 / 272 / 267 / 266 KB).

## Dossier-cap discovery (3.10 carried a silent gate failure)

3.10 claimed "Dossier 1,105,225 / 1,572,864" — that figure is wrong.
Four screenshots at ~310 KB each base64 into a ~1.80 MB dossier
(measured 1,800,218 bytes on the 3.10 build), past the gate's 1.5 MiB
cap: the 3.10 build would have failed `dossier_matches` had it been
submitted. The figure was measured from a stale 3-shot `out/`; the
4-shot dossier never fit at 300–350 KB per shot (the kit guidance's
range assumes three shots). Fix: `dev/shoot-local.mjs` now steps JPEG
quality down to a 280 KB per-shot cap (ladder to q71). Re-shot (final, after
the Carbon fixes): 250 / 272 / 267 / 266 KB, dossier 1,507,040 bytes. A flat dark UI loses
nothing visible between q85 and q75. The per-shot cap is 280 KB until
the shot count changes; the dossier cap, not the kit guidance, binds.

## Model experiment — dev/exp311.mjs (NOT shipped)

Panel's top fix, tested and NOT shipped; price stays identical:
- Part 1 — fees/revenue, volume, points/funding: NOT TESTABLE. The
  sealed snapshot carries exactly 10 protocol fields (slug, name,
  category, chains, tvl_usd, change_7d, mcap_usd, listed_at, gecko_id,
  symbol) — none of them is a fee, revenue, volume, points or funding
  signal, and the program runs with no network on this sealed input
  (RULES.txt). This is a data absence, not selection noise: no 3.12
  candidate exists until a lawful in-snapshot source exists.
- Part 2 — category shrinkage for <3 priced peers: the 3.8 variants
  reproduce exactly (SHRINK-ALL / CLAMP / THIN9 each win five-fold and
  lose temporal — no deep-check). New variant THIN6 (n<3: n/(n+6)) is
  the first shrinkage variant to win BOTH headline tests (temporal
  ×2.459 vs ×2.501, five-fold ×2.786 vs ×2.903, LOO ×2.858 vs ×2.953)
  and the first to reach the deep-check — where it FAILS, 3/5 folds
  (folds 0 and 3 tie the base exactly: no thin-category row in those
  folds' test sets, so they cannot win). Per the standing rule it is
  selection noise and does NOT ship. It is the closest miss yet, and it
  moves the two panel-named rows the wanted way (Mellow $37.4M →
  $23.7M, ×0.63 — its Onchain Capital Allocator offset; Steakhouse
  $106.4M → $126.2M, ×1.19), which is recorded here for the
  orchestrator: whether the deep-check's 5/5-wins bar should admit
  structural ties is a standards question for the user, not a call
  this slot makes.

## Verification

- `node dev/test.mjs`: 112 passed, 0 failed (108 baseline + 4 new 3.11
  source checks, incl. the 3 Carbon-fix pins; price pins unchanged).
- `node dev/check-render-local.mjs`: 74 passed, 0 failed (65 baseline
  + 9 new 3.11 render checks, incl. cover density at 1440×1200 with 7
  full rows, the Dexs filtered view, and the static-count checks under
  a filter hiding dTAO).
- Full-resolution visual scan of all 4 fresh JPGs, edge to edge: no
  overflow, no clipping. Cover shows ranks 1–7 fully; Mellow reads
  2-peer, Steakhouse 1-peer; both detail shots carry the bar-tone
  legend; the footnote sits below the board table. Re-scanned after
  the Carbon fixes: shot 3 shows the static whole-field card (194+1
  under the Dexs filter) and "of 17 ranked rows" on the Strong card.
- Reviews this round: GPT-OSS 120B SKIPPED (Groq 429 — tokens/day
  199,580/200,000 used, retry ~52 min); Hydrogen SKIPPED (Gemini API
  429 — free-tier 20 requests/day exhausted, retry ~5h16m); both
  fall back to Muse, which verified by the test/render suites and the
  full-resolution scan above. Carbon (agy, gemini-4-carbon-high):
  DONE — 5 findings, 3 applied, 1 rejected with measured evidence,
  1 noted; see the Carbon review section above.
- Panel delta (Neon web + AI Studio jury, neutral variant for Gemini
  web) is queued for the main session; submit remains the main
  session's, gated on a panel SUBMIT verdict on this exact commit +
  quota recheck + kit check 0 failures.

## Transcript hygiene

All repo edits in this round were written with the write/edit tools in
this recorded session (dashboard/app.js, dashboard/app.css,
lib/model.ts version bump, this design doc, new checks in dev/test.mjs
/ dev/check-render-local.mjs, dev/exp311.mjs, dev/shoot-local.mjs
quality ladder). `lib/model.ts` changes only `MODEL_VERSION`
`radar-3.10` → `radar-3.11`.

## What 3.11 does NOT do

No price change, no new ranking lever, no model change, no new data.
THIN6 is documented, not shipped. The dTAO audit row stays ranked on
the board (rank 7) and in `board.json`; only the wording around it
changed.
