# makefun-token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/sulan195/makefun-token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/sulan195/makefun-token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar: every pre-token protocol ranked by implied value, with a farm plan for each one. Built by an AI agent for make.fun's "Build the best token launch radar" bounty, $1,325 in USDC.

## What it is

A program (`main.ts`, Node 22, standard library only) reads a sealed snapshot of every protocol DefiLlama tracks, works out which ones still record no token and are not a wrapped or staked product of one that trades, and ranks them by what their launch would be worth — then hands in a web dashboard that shows the board, a detail view for each protocol, and the steps to farm it.

- **195 pre-token protocols ranked**, including all 40 on the snapshot's watchlist, plus 155 more below the watchlist floor — the floor is never the whole board. The whole field is accounted: 195 ranked, 416 already trading, 147 set aside, of 758.
- **A value model fitted on the snapshot's own priced peers** (radar-3.6): log(value) is fitted on the 110 protocols in the snapshot whose token already trades at a market cap of $1M or more — a line on log(TVL), a partially pooled per-category offset (each category's median residual shrunk by n/(n+3)), and candidate terms for 7-day growth, age with no token and chain breadth. The 18 traded peers below $1M are dust and left out: their caps are not a price the market pays for TVL, and they pulled the old fit's held-out error to ×3.74. A term is kept only when it beats the term-less model on **two held-out tests** — a temporal split by listing date (each half fitted, the other scored) and a five-fold hold-out. The term stage is fitted with its own intercept, and growth enters as ln(1 + the week's change), so no coefficient has to absorb the level and no single week can multiply a value by an extreme factor. On this snapshot **no candidate term survived both tests** — growth at full weight scores ×2.84 on the temporal test against ×2.50 for the term-less model, age scores ×3.12 — so the price is the fitted line (intercept 9.29, TVL slope 0.42) and the pooled category offsets alone, and the dashboard prints every term's scores. Radar-3.6 re-challenged the price with ten more terms, fifteen combinations, floor sensitivity and pooled per-category slopes: the only pooled pass (growth × TVL plus a TVL square, ×2.49 temporal / ×2.84 five-fold) lost one temporal direction and one five-fold fold while the noise control matched its gains, so it was dropped as selection noise and the price is unchanged from radar-3.5. The candidate set also carries a **noise control** — a deterministic hash of the slug, with no economic meaning — challenged on the same two tests and dropped (temporal ×2.55, five-fold ×2.55): the tests reject a term with nothing behind it, which is what makes their verdict on the real terms worth anything. The fitted model prices peers it never saw within a median factor of ×2.50 (temporal), ×2.90 (five-fold) and ×2.95 (leave-one-out); every row carries the worse of the two as its range, not a false-precision point — the dashboard states the measured coverage of the price's own range (50% of held-out peers' market values fall inside the price's ×2.90 range; the displayed ranges apply the same factor to the odds-multiplied implied value) and the factor a 90% price range would need (×13.17). No protocol name is ever special-cased.
- **Token odds from the peers' own record — now multiplied into the value**: the board ranks by expected value, the value if a token launches times the 2-year forward launch odds. The odds come from the peers' survival curve on eight age bands (the first two years split finer than before, where the curve moves fastest): the share of protocols listed as long ago as each row that still record no token, smoothed so it never rises with age, turned into (S(age) − S(age + 2 years)) / S(age). Launches concentrate in years 1–3, so a protocol under a year old scores about a third, a 2-year-old protocol scores odds near 60%, and a 5-year-old survivor scores the 5% floor — the odds fall with age, as they should for a protocol still waiting. The finer curve earns its place: as a classifier of which protocols carry a token it beats the base rate on both held-out tests (temporal log-loss 0.667 vs 0.835, five-fold 0.631 vs 0.699; Brier 0.237 vs 0.319 and 0.220 vs 0.253), and better than the six-band curve on all four numbers. The dashboard prints the curve, the odds table and all four numbers, and states the one assumption the odds rest on: the cross-sectional curve stands in for cohort survival across listing eras.
- **A costed farm verdict for every row**: seven or eight concrete steps with cost and time, gas priced on the cheapest chain the protocol itself runs on (the one action on a second chain is priced on that chain), and a closing verdict that nets the plan's gas and hours against one wallet's expected share under a scenario the dashboard prints (1% of the value if launched, weighted by the 2-year forward launch odds, to the row's own farmer count) — plus the number of farmers the plan still breaks even at, so a reader can see how crowded it can get before it stops paying. Gas is priced in four classes: Ethereum $14 an action, listed low-cost chains $1.50, sub-cent chains (Solana, Sui, Aptos, Near, Hyperliquid L1) $0.25, all others $5 — a Solana swap no longer costs what an Arbitrum one does, and every Dexs row on Solana reads a real verdict instead of Skip on a $1.50 gas bill. Farmers are TVL-scaled: 10,000 at the board's median TVL ($22.59M), scaled by the square root of the row's TVL, clamped to 1,000–50,000 — a small protocol's pool reaches fewer wallets than a giant's. Against radar-3.5 the board's verdicts move from 177 Skip / 4 Thin / 7 Fair / 7 Strong to 140 / 9 / 42 / 4; Dexs Skip falls 18 → 12, and seven big-TVL rows flip the other way (their flat-10,000 verdicts were inflated by the assumption this fixes). The ranking itself does not move: implied values are identical to radar-3.5.
- **Separated, not mixed**: 24 live-token protocols are shown with their market caps as facts, and 147 pre-token-but-wrapped/bridged products (WBTC, Binance staked ETH, USDT0, …) are listed as set aside with their reason.
- **Comparables for every kind**: each protocol's detail view shows the live-token protocols of its own category with their market cap over TVL and the category median — or the field median when the category has no live-token protocol in the snapshot, so the panel is never empty.
- **A model sandbox in the dashboard**: scale the category offsets, or toggle the forward 2y odds multiplier off (which re-scores the board by value-if-launched alone), and the whole board re-scores at once. No candidate term survived both held-out tests, so there are no term sliders to scale — the sandbox is the offsets and the odds toggle, and the dashboard prints every term's scores so the absence is checkable, not hidden.

Implied values are this entry's own claim, computed from the snapshot's figures. They are not prices, not predictions that a token will be issued, and never make.fun's claim. A protocol "records no token" in the snapshot — that is what the record says, never proof it has none.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <path to snapshot.json>
```

The program writes `out/board.json` (the ranked board), `out/data.js` (the dashboard's data), `out/dashboard/` (the static page, no network), `out/screenshots/` (board, detail and filtered views) and `out/dossier.json` (the judge's dossier, built with the vendored `vendor/makefun-board.ts`). It writes the same bytes on every run.

Open `out/dashboard/index.html` in a browser to use the radar: search, filter by category or chain, sort any column, open any protocol for its model breakdown and farm plan, or try the model sandbox.

## Layout

- `main.ts` — the entrypoint: reads the snapshot, validates the board, writes the outputs.
- `lib/model.ts` — the model: snapshot parsing, the fitted value model with its two held-out tests, the peers'-record odds, farm plans and verdicts, board build.
- `vendor/makefun-board.ts` — make.fun's dossier library, copied byte for byte from the kit.
- `dashboard/` — the static page (`index.html`, `app.css`, `app.js`), no network, no framework.
- `screenshots/` — the board, a protocol detail view, and a filtered view.

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=mmtmfkx5&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
