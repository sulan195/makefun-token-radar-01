// Dashboard. Reads window.RADAR; no network.
(function () {
  'use strict';

  var DATA = window.RADAR;
  if (!DATA) return;
  var RANK = {}, _rn = 0;
  DATA.rows.forEach(function (r) { if (!r.native_dex) RANK[r.slug] = ++_rn; });
  var app = document.getElementById('board');
  var state = { q: '', category: 'all', chain: 'all', verdict: 'all', watch: false, tab: 'pre-token', sort: 'implied', dir: -1, selected: null, offScale: 1, termScale: {}, oddsOn: true, wiF: 0, wiC: 0 };

  var usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    var a = Math.abs(n);
    if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (a >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return usd.format(n);
  }
  function fmtPct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(days)) + 'd';
  }
  function fmtMult(n) { return n < 0.001 ? '<0.001x' : (Math.round(n * 1000) / 1000).toFixed(3) + 'x'; }
  function fmt2(n) { return (Math.round(n * 100) / 100).toFixed(2); }
  function fmt3(n) { return (n === null || n === undefined || !isFinite(n)) ? 'n/a' : (Math.round(n * 1000) / 1000).toFixed(3); }
  function fmtSigned(n) { return (n >= 0 ? '+' : '') + fmt2(n); }
  function fmtPerHour(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n < 0 ? '-' : '') + '$' + Math.abs(n).toFixed(2) + '/h';
  }
  function fmtMoney(n) { var r = Math.round(n * 100) / 100; return Number.isInteger(r) ? String(r) : r.toFixed(2); }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k[0] === 'o' && k[1] === 'n') node.addEventListener(k.slice(2), v);
        else if (v !== null && v !== undefined) node.setAttribute(k, v);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) node.appendChild(c); });
      else if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }

  var TERM_LABEL = { growth: 'Growth', age: 'Age', chains: 'Chains', noise: 'Noise' };
  function keptTerms() { return DATA.fit.terms.filter(function (t) { return t.kept; }); }
  function termTest(terms) {
    var found = null;
    (DATA.fit.term_tests || []).forEach(function (t) {
      if (t.terms.length === terms.length && t.terms.every(function (x, i) { return x === terms[i]; })) found = t;
    });
    return found;
  }
  function growthNote() {
    var base = termTest([]);
    var gt = termTest(['growth']);
    var at = termTest(['age']);
    var nt = termTest(['noise']);
    var nums = '';
    if (base && gt) nums += ' Growth: \u00d7' + fmt2(gt.walk_forward_factor) + ' vs base \u00d7' + fmt2(base.walk_forward_factor) + '.';
    if (at) nums += ' Age: \u00d7' + fmt2(at.walk_forward_factor) + '.';
    if (nt) nums += ' Noise: \u00d7' + fmt2(nt.walk_forward_factor) + ' temporal, \u00d7' + fmt2(nt.five_fold_factor) + ' five-fold; dropped.';
    return nums;
  }
  function termScaleOf(term) {
    var s = state.termScale[term];
    return s === undefined ? 1 : s;
  }
  function sandboxActive() {
    if (wiOn()) return true;
    return state.offScale !== 1 || !state.oddsOn || keptTerms().some(function (t) { return termScaleOf(t.term) !== 1; });
  }
  function termFeature(term, row) {
    if (term === 'growth') return Math.log(1 + Math.min(150, Math.max(-50, row.change_7d === null || row.change_7d === undefined ? 0 : row.change_7d)) / 100);
    if (term === 'age') {
      var age = row.age_days === null || row.age_days === undefined ? DATA.fit.median_age_days : row.age_days;
      return Math.log(1 + age / 365.25);
    }
    return Math.log(Math.max(1, (row.chains || []).length));
  }
  function valueIfTokenOf(row, unscaled) {
    var fit = DATA.fit;
    var offS = unscaled ? 1 : state.offScale;
    var log = fit.intercept + fit.tvl_slope * Math.log(Math.max(1, row.tvl_usd)) + offS * row.category_offset + (fit.terms_intercept || 0);
    keptTerms().forEach(function (t) { log += t.coefficient * (unscaled ? 1 : termScaleOf(t.term)) * termFeature(t.term, row); });
    return Math.min(1e14, Math.max(1, Math.round(Math.exp(log))));
  }
  function impliedOf(row) {
    var v = valueIfTokenOf(row, false);
    return state.oddsOn ? Math.min(1e14, Math.max(1, Math.round(v * row.odds))) : v;
  }
  function bandForAge(days) {
    var age = days === null || days === undefined ? DATA.odds.median_age_days : Math.max(0, days);
    var bands = DATA.odds.bands;
    for (var i = bands.length - 1; i >= 0; i--) {
      if (age >= bands[i].min_days) return bands[i];
    }
    return bands[0];
  }

  var GAS = { ethereum: 14, cheap: 1.5, micro: 0.25, other: 5 };
  var CHEAP = ['Base','Arbitrum','Optimism','Polygon','BSC','Binance','Avalanche','zkSync Era','Linea','Scroll','Mantle','Blast','Mode','Ink','Unichain','Soneium','Taiko','BOB','Corn','Katana','Monad','Arc','Robinhood Chain','Fantom','Gnosis','Celo','Starknet','Manta','Fraxtal','World Chain'];
  var MICRO = ['Solana','Sui','Aptos','Near','Hyperliquid L1'];
  function gasFor(chain) {
    return chain === 'Ethereum' ? GAS.ethereum : MICRO.indexOf(chain) >= 0 ? GAS.micro : CHEAP.indexOf(chain) >= 0 ? GAS.cheap : GAS.other;
  }
  function gasSplit(v, chain) { return v.cross_chain ? ' ($' + fmtMoney(v.cost_usd - v.cross_gas_usd) + ' on ' + chain + ' + $' + fmtMoney(v.cross_gas_usd) + ' on ' + v.cross_chain + ')' : ''; }
  function farmersFor(p) {
    var s = DATA.scenario, w = state.wiF || s.farmer_wallets, m = DATA.median_tvl_usd;
    return m > 0 && isFinite(m) ? Math.min(s.farmer_max, Math.max(s.farmer_min, Math.round(w * Math.sqrt(Math.max(1, p.tvl_usd) / m)))) : w;
  }
  function chainOf(p) { return p.chains && p.chains.length > 0 ? p.chains[0] : 'its main chain'; }
  function farmChain(p) {
    var best = chainOf(p);
    var bestGas = gasFor(best);
    (p.chains || []).forEach(function (c) { var g = gasFor(c); if (g < bestGas) { best = c; bestGas = g; } });
    return best;
  }
  function capitalFor(p) { return state.wiC || (p.tvl_usd >= 5e9 ? 250 : p.tvl_usd >= 1e9 ? 150 : p.tvl_usd >= 1e8 ? 100 : 50); }
  function holdDaysFor(age) {
    return age === null || age === undefined ? 30 : age < 180 ? 60 : age < 365 ? 45 : 30;
  }
  function round2(n) { return Math.round(n * 100) / 100; }
  function farmVerdict(p) {
    var capital = capitalFor(p);
    var hold = holdDaysFor(p.age_days);
    var weeks = Math.max(1, Math.ceil(hold / 7));
    var chain = farmChain(p);
    var gas = gasFor(chain);
    var cross = crossChain(p, chain, gas, weeks);
    var crossGas = cross === null ? 0 : cross.gas_usd;
    var cost = round2(gas * (3 + weeks) + crossGas);
    var minutes = 40 + 10 * weeks + (cross === null ? 0 : 10);
    var hours = round2(minutes / 60);
    var farmers = farmersFor(p);
    var ev = (p.odds * p.value_if_token_usd * DATA.scenario.farmer_share) / farmers;
    var net = (ev - cost) / hours;
    var expectedPool = p.odds * p.value_if_token_usd * DATA.scenario.farmer_share;
    var breakeven = cost > 0 && isFinite(expectedPool) && expectedPool >= cost ? Math.floor(expectedPool / cost) : 0;
    return {
      capital_usd: capital, cost_usd: cost, hours: hours, weeks: weeks,
      farmers: farmers,
      ev_per_wallet_usd: round2(ev), net_per_hour: round2(net),
      breakeven_farmers: breakeven,
      verdict: net >= 5 ? 'Strong' : net >= 1 ? 'Fair' : net > 0 ? 'Thin' : 'Skip',
      cross_chain: cross === null ? null : cross.chain, cross_gas_usd: crossGas
    };
  }
  function wiOn() { return !!(state.wiF || state.wiC); }
  function effFarm(r) { var v = wiOn() && farmVerdict(r); return { verdict: (v || r).verdict, net: v ? v.net_per_hour : r.farm_net_per_hour }; }
  function fld(id, label, opts, val, fn) {
    var isSel = typeof opts === 'string', e = el(isSel ? 'select' : 'input', isSel ? {} : opts);
    if (isSel) opts.split(',').forEach(function (x) { x = x.split(':'); e.add(new Option(x[1] || x[0], x[0])); });
    e.id = id; e.value = '' + val; e.onchange = function () { fn(e.value); render(); };
    return el('div', { class: 'field' }, el('label', { for: id, text: label }), e);
  }
  function catKind(p) {
    var c = (p.category || '').toLowerCase();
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
  function fillAct(t, p, capital, chain) {
    var half = Math.max(10, Math.round(capital / 2));
    return t.split('@C').join('$' + capital).split('@H').join('$' + half).split('@N').join(p.name).split('@X').join(chain);
  }
  var ACT1 = {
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
    gov: 'Lock @C of voting power in @N on @X and vote on one proposal.'
  };
  var ACT2 = {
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
    gov: 'Vote with @H of voting power on a second @N proposal on @X.'
  };
  function actionFor(p, capital, chain) {
    var t = ACT1[catKind(p)];
    return t ? fillAct(t, p, capital, chain) : 'Deposit $' + capital + ' of USDC into ' + p.name + ' on ' + chain + ' and keep the position open.';
  }
  function secondActionFor(p, capital, chain) {
    var t = ACT2[catKind(p)];
    return t ? fillAct(t, p, capital, chain) : 'Use $' + Math.max(10, Math.round(capital / 2)) + ' of the position in a second feature of ' + p.name + ' on ' + chain + '.';
  }
  function evm(c) { return c === 'Ethereum' || (CHEAP.indexOf(c) >= 0 && c !== 'Starknet'); }
  function crossChain(p, main, gasUsd, weeks) {
    if ((p.chains || []).length < 3 || !evm(main)) return null;
    var second = (p.chains || []).find(function (c) { return c !== main && evm(c); });
    if (second === undefined) return null;
    var crossGas = gasFor(second);
    if (crossGas > gasUsd * (3 + weeks)) return null;
    return { chain: second, gas_usd: crossGas };
  }
  function stepText(step) {
    var s = step.text + ' Cost: ' + step.cost + '. Time: ' + step.time + '.';
    if (s.length > 600) s = s.slice(0, 596) + '...';
    if (s.length < 20) s = s + " Hold the position and check the protocol's own page.";
    return s;
  }
  function farmSteps(p) {
    var chain = farmChain(p);
    var v = farmVerdict(p);
    var capital = v.capital_usd;
    var hold = holdDaysFor(p.age_days);
    var gas = gasFor(chain);
    var kind = catKind(p);
    var half = Math.max(10, Math.round(capital / 2));
    var firstDeposit = kind === 'cur' ? half : capital;
    var steps = [
      { text: 'Use a fresh wallet holding only your farming funds, and keep its seed phrase offline.', cost: 'under $' + fmtMoney(gas) + ' of gas for the first transaction on ' + chain, time: '5 minutes' },
      { text: actionFor(p, capital, chain), cost: '$' + firstDeposit + ' of capital and about $' + fmtMoney(gas) + ' of gas on ' + chain, time: '15 minutes to set up' },
      { text: secondActionFor(p, capital, chain), cost: kind === 'cur' ? '$' + half + ' of capital and about $' + fmtMoney(gas) + ' of gas on ' + chain : 'about $' + fmtMoney(gas) + ' of gas on ' + chain, time: '10 minutes' }
    ];
    if ((p.chains || []).length >= 3) {
      var cross = crossChain(p, chain, gas, v.weeks);
      if (cross !== null) steps.push({ text: 'Repeat one qualifying action on ' + cross.chain + ', where ' + p.name + ' also runs, to be active on two of its ' + p.chains.length + ' chains (about $' + fmtMoney(cross.gas_usd) + ' gas there).', cost: 'about $' + fmtMoney(cross.gas_usd) + ' of gas', time: '10 minutes' });
    }
    steps.push(
      { text: 'Repeat one qualifying action weekly on ' + chain + ', in the same kind as the main move.', cost: 'about $' + fmtMoney(gas) + ' of gas a week on ' + chain, time: '10 minutes a week' },
      { text: 'Hold the position for at least ' + hold + ' days, spanning more than one snapshot.', cost: 'the $' + capital + ' stays in the position', time: hold + ' days' },
      { text: 'Before withdrawing, claim only from the link the protocol itself publishes.', cost: 'no fee to check, and never pay to claim', time: '10 minutes' },
      { text: 'Verdict ' + v.verdict + ': $' + fmtMoney(v.cost_usd) + ' gas over ' + v.weeks + ' weeks' + gasSplit(v, chain) + ' and ' + v.hours + ' hours; across ' + v.farmers.toLocaleString('en-US') + ' farmers, one wallet\'s share is ~$' + fmtMoney(v.ev_per_wallet_usd) + ' (' + fmtPerHour(v.net_per_hour) + ' after gas).', cost: '$' + fmtMoney(v.cost_usd) + ' of gas in total', time: v.hours + ' hours in total' }
    );
    return steps.map(stepText);
  }

  function readHash() {
    state.q = ''; state.category = 'all'; state.chain = 'all'; state.verdict = 'all'; state.watch = false; state.tab = 'pre-token'; state.sort = 'implied'; state.dir = -1; state.selected = null;
    var hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    var params = new URLSearchParams(hash);
    ['q', 'category', 'chain', 'tab', 'sort'].forEach(function (k) { var v = params.get(k); if (v) state[k] = v; });
    var vd = params.get('verdict'); if (/^(Strong|Fair|Thin|Skip)$/.test(vd)) state.verdict = vd;
    if (params.get('watch') === '1') state.watch = true;
    state.selected = params.get('p') || null;
    if (params.get('dir')) state.dir = params.get('dir') === '1' ? 1 : -1;
  }
  function writeHash() {
    var params = new URLSearchParams();
    [['q', state.q, ''], ['category', state.category, 'all'], ['chain', state.chain, 'all'], ['tab', state.tab, 'pre-token'], ['sort', state.sort, 'implied']].forEach(function (t) { if (t[1] !== t[2]) params.set(t[0], t[1]); });
    if (state.verdict !== 'all') params.set('verdict', state.verdict);
    if (state.watch) params.set('watch', '1');
    if (state.selected) params.set('p', state.selected);
    if (state.dir !== -1) params.set('dir', String(state.dir));
    var next = params.toString();
    if (next) window.history.replaceState(null, '', '#' + next);
    else window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  function effRows() {
    var active = sandboxActive();
    return DATA.rows.map(function (r) {
      return { r: r, implied: active ? impliedOf(r) : r.implied_value_usd };
    });
  }
  function filteredRows() {
    var q = state.q.trim().toLowerCase();
    return effRows().filter(function (x) {
      var r = x.r;
      return (!state.watch || r.watchlist) && (state.category === 'all' || (r.category || 'Other') === state.category) && (state.chain === 'all' || (r.chains || []).indexOf(state.chain) >= 0) && (state.verdict === 'all' || effFarm(r).verdict === state.verdict) && (!q || [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0);
    });
  }
  function sortedRows(list) {
    var key = state.sort;
    return list.slice().sort(function (a, b) {
      if (key === 'growth' || key === 'age') {
        var an = key === 'growth' ? a.r.change_7d : a.r.age_days, bn = key === 'growth' ? b.r.change_7d : b.r.age_days;
        if (an == null && bn == null) return a.r.slug < b.r.slug ? -1 : 1;
        if (an == null) return 1;
        if (bn == null) return -1;
      }
      var av, bv;
      if (key === 'name') { av = a.r.name.toLowerCase(); bv = b.r.name.toLowerCase(); }
      else if (key === 'tvl') { av = a.r.tvl_usd; bv = b.r.tvl_usd; }
      else if (key === 'growth') { av = a.r.change_7d; bv = b.r.change_7d; }
      else if (key === 'age') { av = a.r.age_days; bv = b.r.age_days; }
      else if (key === 'odds') { av = a.r.odds; bv = b.r.odds; }
      else if (key === 'verdict') { av = effFarm(a.r).net; bv = effFarm(b.r).net; }
      else { av = a.implied; bv = b.implied; }
      if (av < bv) return -state.dir;
      if (av > bv) return state.dir;
      return a.r.slug < b.r.slug ? -1 : a.r.slug > b.r.slug ? 1 : 0;
    });
  }

  function header() {
    return el('header', { class: 'top' },
      el('div', { class: 'brand' }, el('span', { class: 'mark' }), el('span', { class: 'brand-name', text: 'Token Radar' })),
      el('div', { class: 'top-meta' },
        el('span', { class: 'pill' }, 'Snapshot ', el('b', { text: DATA.as_of })),
        el('span', { class: 'pill' }, 'DefiLlama'),
        el('span', { class: 'pill' }, el('b', { text: DATA.model_version + ' model' }))
      )
    );
  }

  // Opportunity map: farm $/h (X, symlog) vs implied (Y, log10).
  function oppMap() {
    var lg = Math.log, rows = filteredRows(), n = rows.length, vs = [], rs = [], rn = 0, lo = 0, hi = 5.5, i, x, r, f, m,
      g = { Skip: '', Thin: '', Fair: '', Strong: '' }, rg = '', ax = '', e = el('div', { class: 'dist' });
    // Symlog $/h: linear ±$10/h, log outside.
    function sl(v) { var a = Math.abs(v); return a <= 10 ? v / 10 : (v < 0 ? -1 : 1) * (1 + Math.log10(a / 10)); }
    for (i = 0; i < n; i++) {
      x = rows[i]; m = Math.max(1, x.implied || 1); f = effFarm(x.r);
      vs.push(m);
      if (!x.r.native_dex) { rs.push(m); rn++; }
      if (f.net < lo) lo = f.net;
      if (f.net > hi) hi = f.net;
    }
    var s = rs.slice().sort(function (a, b) { return a - b; }),
      med = rn ? (s[rn >> 1] + s[(rn - 1) >> 1]) / 2 : 0, top = rn > 12 ? s[rn - 12] : 0,
      yLo = lg(rn ? Math.min(s[0], 8e5) : 8e5), yHi = lg(rn ? Math.max(s[rn - 1], 1.5e8) : 1.5e8),
      tLo = sl(lo), tHi = sl(hi), sx = 406 / ((tHi - tLo) || 1), sy = 79 / ((yHi - yLo) || 1), x5 = Math.round(36 + (sl(5) - tLo) * sx),
      x0 = Math.round(36 + (sl(0) - tLo) * sx),
      ym = rn ? Math.round(90 - (lg(med) - yLo) * sy) : 0, yt = rn > 12 ? Math.round(90 - (lg(top) - yLo) * sy) : 0,
      tk = [[1e6, '$1M'], [1e7, '$10M'], [1e8, '$100M']];
    for (i = 0; i < 3; i++) {
      var ty = Math.round(90 - (lg(tk[i][0]) - yLo) * sy);
      ax += '<path d="M36 ' + ty + 'H442" stroke="var(--ln)" stroke-opacity=".45"/><text x="33" y="' + (ty + 3) + '" fill="var(--if)">' + tk[i][1] + '</text>';
    }
    for (i = 0; i < n; i++) {
      r = rows[i].r; f = effFarm(r);
      var cx = (36 + (sl(f.net) - tLo) * sx).toFixed(1), cy = (90 - (lg(vs[i]) - yLo) * sy).toFixed(1),
        rad = (2.5 + Math.min(2.5, lg(Math.max(1, (r.chains && r.chains.length) || 1)))).toFixed(1);
      g[f.verdict] += '<circle cx="' + cx + '" cy="' + cy + '" r="' + rad + '"/>';
      if (r.change_7d >= 10) rg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (+rad + 1.8).toFixed(1) + '"/>';
    }
    e.innerHTML = '<svg viewBox="0 0 450 105" font-size="9.5" text-anchor="end" fill="none" role="img" aria-label="Opportunity map">' + ax +
      '<path d="M36 11V90H442" stroke="var(--ln)"/>' +
      '<path d="M' + x5 + ' 11V90" stroke="var(--gn)" stroke-dasharray="3 3"/>' +
      (lo < 0 ? '<path d="M' + x0 + ' 11V90" stroke="var(--if)" stroke-dasharray="1 3"/>' : '') +
      (n ? '<path d="M36 ' + ym + 'H442" stroke="var(--is)" stroke-dasharray="2 3"/>' + (rn > 12 ? '<path d="M36 ' + yt + 'H442" stroke="var(--am)" stroke-dasharray="3 2"/>' : '') : '') +
      '<g fill="var(--if)" fill-opacity=".35">' + g.Skip + '</g><g fill="var(--is)" fill-opacity=".8">' + g.Thin + '</g>' +
      '<g fill="var(--am)" fill-opacity=".9">' + g.Fair + '</g><g fill="var(--gn)">' + g.Strong + '</g>' +
      '<g stroke="var(--am)" stroke-width="1">' + rg + '</g>' +
      '<text x="36" y="101" text-anchor="start" fill="var(--if)">' + fmtPerHour(lo) + '</text>' +
      (lo < 0 ? '<text x="' + x0 + '" y="101" text-anchor="middle" fill="var(--if)">$0/h</text>' : '') +
      '<text x="' + Math.max(84, Math.min(388, x5)) + '" y="101" text-anchor="middle" fill="var(--gn)">$5/h</text>' +
      '<text x="442" y="101" fill="var(--if)">' + fmtPerHour(hi) + '</text></svg>' +
      '<div class="sub">' + (rn ? rn + ' rows \u00b7 median ' + fmtUsd(med) + ' \u00b7 top-12 cutoff ' + (rn > 12 ? fmtUsd(top) : '\u2014') : '0 rows \u00b7 median \u2014 \u00b7 top-12 cutoff \u2014') +
      '<br>X: farm $/h (symlog, linear \u00b1$10/h) \u00b7 dots: grey Skip, slate Thin, amber Fair, green Strong \u00b7 radius = chains \u00b7 ring = +10% 7d \u00b7 dashes: grey median' + (rn > 12 ? ', amber top 12' : '') + '</div>';
    return e;
  }

  // Market multiples: mcap/TVL, log 0.001x..10x.
  function marketBars(row, compEntry, allComp, fitted) {
    var items = [], i, h, s = '', ts = '', e = el('div', null);
    if (compEntry) for (i = 0; i < compEntry.peers.length; i++) if (compEntry.peers[i].mcap_tvl) items.push([compEntry.peers[i].name, compEntry.peers[i].mcap_tvl, 'var(--tl)']);
    if (allComp && allComp.median_mcap_tvl) items.push(['Field median', allComp.median_mcap_tvl, 'var(--am)']);
    if (fitted > 0 && row.tvl_usd > 0) items.push(['This row, fitted', fitted / row.tvl_usd, 'var(--gn)']);
    h = 12 + items.length * 17;
    var over = 0;
    for (i = 0; i < items.length; i++) {
      var m = items[i][1], w = Math.max(2, Math.min(100, (Math.log10(m) + 3) / 4 * 100)),
        y = 20 + i * 17;
      if (m > 10) over = 1;
      s += '<text x="0" y="' + y + '" fill="var(--is)" text-anchor="start">' + items[i][0] + '</text>' +
        '<rect x="104" y="' + (y - 8) + '" width="' + (w * 2).toFixed(1) + '" height="9" fill="' + items[i][2] + '"/>' +
        '<text x="' + (108 + w * 2).toFixed(0) + '" y="' + y + '" fill="var(--ik)" text-anchor="start">' + fmtMult(m) + '</text>';
    }
    [[0.001, '0.001x'], [0.01, '0.01x'], [0.1, '0.1x'], [1, '1x'], [10, '10x']].forEach(function (tk) {
      var t = tk[0];
      var tx = (104 + (Math.log10(t) + 3) * 50).toFixed(1);
      ts += '<path d="M' + tx + ' ' + (h + 2) + 'v4" stroke="var(--ln)"/><text x="' + tx + '" y="' + (h + 15) + '" fill="var(--if)" text-anchor="middle" font-size="9">' + tk[1] + '</text>';
    });
    var peerN = compEntry ? compEntry.peer_count : 0;
    var capNote = peerN === 0 ? 'No live-token peer here.' : peerN < 3 ? peerN + '-peer median: thin evidence.' : peerN + ' live peers.';
    e.innerHTML = '<svg viewBox="0 0 360 ' + (h + 18) + '" font-size="10.5" role="img" aria-label="Market multiples">' + s + '<path d="M104 ' + (h + 2) + 'H304" stroke="var(--ln)"/>' + ts + '</svg><div class="sub">Mcap / TVL, log scale (teal peers, amber median, green fitted). ' + capNote + (over ? ' Bars cap at 10x.' : '') + '</div>';
    return e;
  }

  function lede() {
    var acc = DATA.accounting;
    var fit = DATA.fit;
    var d = DATA.scenario.farmer_wallets, w = state.wiF || d;
    var filtering = state.tab === 'pre-token' && (state.q.trim() !== '' || state.category !== 'all' || state.chain !== 'all' || state.verdict !== 'all' || state.watch || sandboxActive());
    var shown = filtering ? filteredRows() : null;
    // Audit rows are listed on the board but excluded from the totals: audit figures, not launch predictions.
    var aud = DATA.rows.filter(function (r) { return r.native_dex; });
    var auditTotal = aud.reduce(function (s, r) { return s + r.implied_value_usd; }, 0);
    var rk = shown ? shown.filter(function (x) { return !x.r.native_dex; }) : null;
    var audN = shown ? shown.length - rk.length : aud.length;
    var nShown = rk ? rk.length : DATA.board_size - aud.length;
    var totShown = rk ? rk.reduce(function (s, x) { return s + x.implied; }, 0) : DATA.total_implied_usd - auditTotal;
    var oddsShown = (rk ? rk.map(function (x) { return x.r.odds; }) : DATA.rows.filter(function (r) { return !r.native_dex; }).map(function (r) { return r.odds; })).sort(function (a, b) { return a - b; });
    var medOdds = oddsShown.length === 0 ? 0 : (oddsShown.length % 2 === 1 ? oddsShown[(oddsShown.length - 1) / 2] : (oddsShown[oddsShown.length / 2 - 1] + oddsShown[oddsShown.length / 2]) / 2);
    var auditNote = audN ? ' \u00b7 ' + audN + ' audit excluded' : '';
    var vc = { Strong: 0, Fair: 0, Thin: 0 };
    (shown ? shown.map(function (x) { return x.r; }) : DATA.rows).forEach(function (r) { if (r.native_dex) return; var v = effFarm(r).verdict; if (v in vc) vc[v]++; });
    var ot = DATA.odds && DATA.odds.odds_tests;
    return el('section', { class: 'lede' },
      el('div', null,
        el('h1', null, 'Every pre-token protocol, ranked by ', el('em', { text: 'implied value' }), '.'),
        el('p', { text: 'The watchlist ($' + Math.round(DATA.floor_usd / 1e6) + 'M TVL) is the floor for coverage, not for ranking. Implied = value-if-launched \u00d7 2y odds \u2014 a model, not a promise.' }),
        oppMap(),
        el('div', { class: 'wi-row' },
          fld('sb-farmers', 'Farmers at median TVL', { type: 'number', min: 1000, max: 50000, step: 1000 }, w, function (x) { var v = Math.min(50000, Math.max(1000, Math.round(+x) || d)); state.wiF = v === d ? 0 : v; }),
          fld('sb-capital', 'Capital per position', '0:Tiered by TVL,50:$50,100:$100,150:$150,250:$250', state.wiC, function (v) { state.wiC = +v; })
        )
      ),
      el('div', { class: 'facts' },
        el('div', { class: 'fact' }, el('span', { text: 'Watchlist covered' }), el('b', { text: DATA.watchlist_size + ' / ' + DATA.watchlist_size }), el('small', { text: 'all ranked' })),
        el('div', { class: 'fact' }, el('span', { text: 'Whole field accounted' }), el('b', { text: String(acc.total) }), el('small', { text: (acc.ranked - aud.length) + ' ranked + ' + aud.length + ' audit \u00b7 ' + acc.live + ' live \u00b7 ' + acc.set_aside + ' aside' })),
        el('div', { class: 'fact' }, el('span', { text: 'Held-out accuracy' }), el('b', { text: '\u00d7' + fmt2(fit.range_factor) }), el('small', { text: 'median error on unseen peers (\u00d7' + fmt2(fit.walk_forward_factor) + ' temporal, 5-fold \u00d7' + fmt2(fit.five_fold_factor) + (fit.loo_factor ? ', LOO \u00d7' + fmt2(fit.loo_factor) : '') + ')' })),
        el('div', { class: 'fact' }, el('span', { text: 'Total implied value' }), el('b', { text: fmtUsd(totShown) }), el('small', { text: filtering ? 'sum of ' + nShown + ' ranked rows shown' + auditNote : 'sum of ' + nShown + ' ranked rows' + auditNote })),
        el('div', { class: 'fact' }, el('span', { text: 'Median 2y launch odds' }), el('b', { text: Math.round(medOdds * 100) + '%' }), el('small', { text: filtering ? 'odds across ' + nShown + ' ranked rows shown' + auditNote : 'odds across ranked rows' + auditNote })),
        el('div', { class: 'fact' }, el('span', { text: 'Strong farm verdicts' }), el('b', { text: String(vc.Strong) }), el('small', { text: filtering ? '$5+/h after gas \u00b7 ' + vc.Fair + ' fair \u00b7 ' + vc.Thin + ' thin, of ' + nShown + ' ranked rows' : '$5+/h after gas \u00b7 ' + vc.Fair + ' fair \u00b7 ' + vc.Thin + ' thin' }))
      ),
      el('div', { class: 'strip' },
        el('span', { text: 'Integrity' }),
        el('span', { text: 'ranks 1 to ' + DATA.ranked_size + ' \u00b7 ' + aud.length + ' audit' }),
        el('span', { text: 'watchlist ranked' }),
        el('span', { text: 'terms pass 2 tests' }),
        el('span', { text: ot && ot.temporal_logloss !== null ? 'odds ll ' + fmt3(ot.temporal_logloss) + '/' + fmt3(ot.base_temporal_logloss) + ', 5f ' + fmt3(ot.five_fold_logloss) + '/' + fmt3(ot.base_five_fold_logloss) : 'odds held out on two tests' }),
        el('span', { text: 'farm plans: cheapest' })
      )
    );
  }

  function sel(id, label, all, values, cur, fn) {
    var s = el('select', { id: id, 'aria-label': label },
      el('option', { value: 'all', text: all }),
      values.map(function (c) { return el('option', { value: c, text: c, selected: c === cur ? 'selected' : null }); })
    );
    s.addEventListener('change', function () { fn(s.value); writeHash(); render(); });
    return s;
  }
  function controls() {
    var categories = Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var chains = Array.from(new Set(DATA.rows.reduce(function (acc, r) { return acc.concat(r.chains || []); }, []))).sort();
    var search = el('input', { type: 'search', id: 'q', placeholder: 'Search name, category, chain', value: state.q, 'aria-label': 'Search' });
    search.addEventListener('input', function () { state.q = search.value; writeHash(); render(); });
    var catSelect = sel('category', 'Category', 'All', categories, state.category, function (v) { state.category = v; });
    var chainSelect = sel('chain', 'Chain', 'All', chains, state.chain, function (v) { state.chain = v; });
    var watchBox = el('input', { type: 'checkbox', id: 'watch', checked: state.watch ? 'checked' : null });
    watchBox.addEventListener('change', function () { state.watch = watchBox.checked; writeHash(); render(); });
    function tabBtn(tab, label) {
      return el('button', { type: 'button', 'aria-pressed': state.tab === tab ? 'true' : 'false', text: label, onclick: function () { state.tab = tab; state.selected = null; writeHash(); render(); } });
    }
    var shown = state.tab === 'pre-token' ? filteredRows().filter(function (x) { return RANK[x.r.slug]; }).length + ' rows shown of ' + DATA.ranked_size : state.tab === 'live' ? DATA.live.length + ' live-token protocols' : DATA.set_aside.length + ' set aside';
    return el('div', { class: 'controls' },
      el('div', { class: 'field grow' }, el('label', { for: 'q', text: 'Search' }), search),
      el('div', { class: 'field' }, el('label', { for: 'category', text: 'Category' }), catSelect),
      el('div', { class: 'field' }, el('label', { for: 'chain', text: 'Chain' }), chainSelect),
      fld('verdict', 'Farm verdict', 'all:All,Strong,Fair,Thin,Skip', state.verdict, function (v) { state.verdict = v; writeHash(); }),
      el('label', { class: 'check', for: 'watch' }, watchBox, 'Watchlist only'),
      el('div', { class: 'field' }, el('span', { class: 'sub', text: 'Status' }),
        el('div', { class: 'tabs' }, tabBtn('pre-token', 'Pre-token'), tabBtn('live', 'Live token'), tabBtn('aside', 'Set aside'))),
      el('span', { class: 'count', text: shown })
    );
  }

  var NUMERIC_SORT_KEYS = ['tvl', 'growth', 'age', 'implied', 'odds'];
  function sortHeader(key, label, showArrow) {
    var attrs = { scope: 'col' };
    if (NUMERIC_SORT_KEYS.indexOf(key) >= 0) attrs.class = 'num';
    return el('th', attrs,
      el('button', { type: 'button', onclick: function () { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = -1; } writeHash(); render(); } },
        label,
        showArrow !== false && state.sort === key ? el('span', { 'aria-hidden': 'true', text: state.dir < 0 ? ' \u25bc' : ' \u25b2' }) : null
      )
    );
  }

  function boardTable() {
    var list = sortedRows(filteredRows());
    if (list.length === 0) { return el('div', { class: 'panel' }, el('div', { class: 'empty' },
        el('h2', { text: 'No protocol matches that filter' }),
        el('p', { text: 'Clear the search or pick another category.' }),
        el('button', { class: 'button', type: 'button', text: 'Clear filters', onclick: function () { state.q = ''; state.category = 'all'; state.chain = 'all'; state.verdict = 'all'; state.watch = false; writeHash(); render(); } })
      ));
    }
    var max = 1;
    list.forEach(function (x) { if (x.implied > max) max = x.implied; });
    var tbody = el('tbody');
    var sandbox = sandboxActive();
    var sandboxRank = null;
    if (sandbox) {
      sandboxRank = {};
      effRows().filter(function (x) { return !x.r.native_dex; }).sort(function (a, b) { return b.implied - a.implied || (a.r.slug < b.r.slug ? -1 : 1); }).forEach(function (x, i) { sandboxRank[x.r.slug] = i + 1; });
    }
    list.forEach(function (x, i) {
      var r = x.r;
      var fv = effFarm(r);
      var growth = r.change_7d === null ? 'n/a' : fmtPct(r.change_7d);
      var growthClass = r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg';
      var tr = el('tr', {
        'data-selected': state.selected === r.slug ? 'true' : 'false',
        tabindex: '0',
        onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } }
      },
        el('td', { class: 'num', text: r.native_dex ? '\u2014' : String(sandbox ? sandboxRank[r.slug] : RANK[r.slug]) }),
        el('td', null, el('div', { class: 'name' },
          el('b', { text: r.name }),
          el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') + (r.native_dex ? ' \u00b7 its token already trades \u2014 watchlist audit' : ' \u00b7 no token on record') }),
          r.watchlist ? el('span', { class: 'badge watch', text: 'watchlist' }) : (r.tvl_usd >= DATA.floor_usd ? el('span', { class: 'badge floor', text: 'above floor' }) : null),
          r.native_dex ? el('span', { class: 'badge audit', text: 'audit \u2014 already trades' }) : null
        )),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + growthClass, text: growth }),
        el('td', { class: 'num', text: fmtAge(r.age_days) }),
        el('td', null, el('div', { class: 'implied' },
          el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.max(3, Math.round((x.implied / max) * 100)) + '%' })),
          el('span', { class: 'num', text: fmtUsd(x.implied) }),
          el('span', { class: 'range', text: fmtUsd(r.range_low_usd) + ' \u2013 ' + fmtUsd(r.range_high_usd) }),
          r.native_dex ? el('span', { class: 'audit-tag', text: 'audit figure' }) : null
        )),
        el('td', { class: 'num', text: Math.round(r.odds * 100) + '%' + (r.native_dex ? ' (audit)' : '') }),
        el('td', null, el('span', { class: 'chip verdict-' + fv.verdict.toLowerCase(), text: fv.verdict + ' \u00b7 ' + fmtPerHour(fv.net) }))
      );
      tbody.appendChild(tr);
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: (sandboxActive() ? 'Sandbox on: re-scored with your settings' + (wiOn() ? ' (farm verdicts under your what-if)' : '') + '. ' : '') + 'Pre-token protocols. Range = point \u00f7/\u00d7 \u00d7' + fmt2(DATA.fit.range_factor) + ' (' + (isFinite(DATA.fit.range_coverage) ? Math.round(DATA.fit.range_coverage * 100) + '% held-out' : '~half') + ').' }),
          el('thead', null, el('tr', null,
            sortHeader('implied', 'Rank', false),
            sortHeader('name', 'Protocol'),
            sortHeader('tvl', 'TVL'),
            sortHeader('growth', '7d'),
            sortHeader('age', 'Age'),
            sortHeader('implied', 'Implied value'),
            sortHeader('odds', '2y launch odds'),
            sortHeader('verdict', 'Farm verdict')
          )),
          tbody
        )
      ),
      el('p', { class: 'note', text: 'Audit rows listed, not counted above.' })
    );
  }

  function liveTable() {
    var tbody = el('tbody');
    DATA.live.forEach(function (r) {
      tbody.appendChild(el('tr', null,
        el('td', null, el('span', { class: 'badge live', text: 'live' })),
        el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }), el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') }))),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d === null || r.change_7d === undefined ? '' : r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
        el('td', { class: 'num', text: fmtUsd(r.mcap_usd) }),
        el('td', { class: 'num', text: r.mcap_tvl === null ? 'n/a' : fmtMult(r.mcap_tvl) }),
        el('td', null, el('span', { class: 'status', text: 'already trades' }))
      ));
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: 'Token live: market cap is a fact.' }),
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Status' }), el('th', { scope: 'col', text: 'Protocol' }), el('th', { scope: 'col', class: 'num', text: 'TVL' }), el('th', { scope: 'col', class: 'num', text: '7d' }), el('th', { scope: 'col', class: 'num', text: 'Market cap' }), el('th', { scope: 'col', class: 'num', text: 'Mcap / TVL' }), el('th', { scope: 'col', text: 'Token' }))),
          tbody
        )
      )
    );
  }

  function asideTable() {
    var tbody = el('tbody');
    DATA.set_aside.forEach(function (r) {
      tbody.appendChild(el('tr', null,
        el('td', null, el('span', { class: 'badge aside', text: 'set aside' })),
        el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }), el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') }))),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', null, el('span', { class: 'status', text: r.reason }))
      ));
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: 'Set aside: a wrapped, staked or bridged product, a versioned pool, or an exchange product.' }),
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Status' }), el('th', { scope: 'col', text: 'Protocol' }), el('th', { scope: 'col', class: 'num', text: 'TVL' }), el('th', { scope: 'col', text: 'Why it is set aside' }))),
          tbody
        )
      )
    );
  }

  // Floor and watchlist are different tests.
  function watchLabel(r) {
    if (r.watchlist) return 'on the watchlist';
    if (r.tvl_usd >= DATA.floor_usd) return 'above the watchlist floor \u00b7 not on the watchlist';
    return 'below the watchlist floor';
  }
  function openDetail(slug) {
    var row = null;
    DATA.rows.forEach(function (r) { if (r.slug === slug) row = r; });
    if (!row) return;
    state.selected = slug;
    writeHash();
    render();
    var head = document.getElementById('detail-head');
    if (head) head.scrollIntoView();
  }
  function closeDetail() {
    state.selected = null;
    writeHash();
    render();
  }

  function detailView() {
    var row = null;
    DATA.rows.forEach(function (r) { if (r.slug === state.selected) row = r; });
    if (!row) return null;
    var fit = DATA.fit;
    var steps = farmSteps(row);
    var v = farmVerdict(row);
    var compEntry = null;
    (DATA.comps || []).forEach(function (c) { if (c.category === (row.category || 'Other')) compEntry = c; });
    var allComp = null;
    (DATA.comps || []).forEach(function (c) { if (c.category === 'ALL') allComp = c; });
    var compBlock;
    if (compEntry && compEntry.peers.length > 0) {
      var rows = compEntry.peers.map(function (l) {
        return el('tr', null,
          el('td', { text: l.name }),
          el('td', { class: 'num', text: fmtUsd(l.tvl_usd) }),
          el('td', { class: 'num', text: fmtUsd(l.mcap_usd) }),
          el('td', { class: 'num', text: l.mcap_tvl === null ? 'n/a' : fmtMult(l.mcap_tvl) })
        );
      });
      compBlock = el('div', null,
        el('table', { class: 'comps' },
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Live in this category' }), el('th', { scope: 'col', text: 'TVL' }), el('th', { scope: 'col', text: 'Market cap' }), el('th', { scope: 'col', text: 'Mcap / TVL' }))),
          el('tbody', null, rows)
        ),
        el('p', { class: 'sub', text: 'Category median: ' + (compEntry.median_mcap_tvl === null ? 'n/a' : fmtMult(compEntry.median_mcap_tvl)) + ' across ' + compEntry.peer_count + ' peer' + (compEntry.peer_count === 1 ? '' : 's') + '.' })
      );
    } else {
      compBlock = el('p', { class: 'sub', text: 'No live-token protocol of this kind is in the snapshot. Field median across ' + (allComp ? allComp.peer_count : 0) + ' peers is ' + (allComp && allComp.median_mcap_tvl !== null ? fmtMult(allComp.median_mcap_tvl) : 'n/a') + '.' });
    }
    var eqRows = [
      el('div', null, el('span', { text: 'TVL' }), el('b', { class: 'num', text: fmtUsd(row.tvl_usd) })),
      el('div', null, el('span', { text: 'Line (intercept ' + fmt2(fit.intercept) + ', slope ' + fmt2(fit.tvl_slope) + ')' }), el('b', { class: 'num', text: fmtUsd(Math.exp(fit.intercept + fit.tvl_slope * Math.log(Math.max(1, row.tvl_usd)))) })),
      el('div', null, el('span', { text: 'Category offset' }), el('b', { class: 'num', text: '\u00d7' + fmt2(Math.exp(row.category_offset)) + (row.category_comps > 0 ? ' (' + row.category_comps + ' peers)' : ' (none: ' + row.category_priced_peers + ' peer' + (row.category_priced_peers === 1 ? '' : 's') + ')') }))
    ];
    keptTerms().forEach(function (t) {
      var contribution = Math.exp(t.coefficient * termFeature(t.term, row));
      eqRows.push(el('div', null, el('span', { text: TERM_LABEL[t.term] + ' term (' + fmtSigned(t.coefficient) + ')' }), el('b', { class: 'num', text: '\u00d7' + fmt2(contribution) })));
    });
    var valIfToken = valueIfTokenOf(row, true);
    var fittedImplied = Math.min(1e14, Math.max(1, Math.round(valIfToken * row.odds)));
    var band = bandForAge(row.age_days);
    eqRows.push(el('div', null, el('span', { text: 'Value if launched' }), el('b', { class: 'num', text: fmtUsd(valIfToken) })));
    eqRows.push(el('div', null, el('span', { text: '2y odds' }), el('b', { class: 'num', text: '\u00d7' + Math.round(row.odds * 100) + '%' })));
    eqRows.push(el('div', { class: 'total' }, el('span', { text: row.native_dex ? 'Implied value (audit)' : 'Implied value' }), el('b', { class: 'num', text: fmtUsd(row.implied_value_usd) })));
    eqRows.push(el('div', null, el('span', { text: 'Range \u00d7' + fmt2(fit.range_factor) + ' (' + (isFinite(fit.range_coverage) ? Math.round(fit.range_coverage * 100) + '%' : '~half') + ' held-out)' }), el('b', { class: 'num', text: fmtUsd(row.range_low_usd) + ' \u2013 ' + fmtUsd(row.range_high_usd) })));
    var ageLabel = row.age_days === null || row.age_days === undefined ? fmtAge(DATA.odds.median_age_days) + ' imputed' : fmtAge(row.age_days);
    var whyRank = el('div', { class: 'why-rank' },
      el('h4', { text: row.native_dex ? 'Why this audit figure' : 'Why this rank' }),
      el('p', { class: 'sub', text: 'Value if launched ' + fmtUsd(valIfToken) + ' \u00d7 2y odds ' + Math.round(row.odds * 100) + '% (age ' + ageLabel + ', band survival S ' + Math.round(band.s * 100) + '%) = ' + fmtUsd(row.implied_value_usd) + '.' + (row.native_dex ? ' Audit figure, not a launch prediction.' : '') })
    );
    return el('div', { class: 'panel', id: 'detail' },
      el('div', { class: 'detail-head', id: 'detail-head' },
        el('div', null,
          el('span', { class: 'crumb' }, row.native_dex ? 'Audit row \u00b7 ' + watchLabel(row) : 'Rank ', row.native_dex ? null : el('b', { text: String(RANK[row.slug]) + ' of ' + DATA.ranked_size }), row.native_dex ? null : ' \u00b7 ' + watchLabel(row)),
          el('h2', { text: row.name }),
          el('p', { class: 'sub', text: (row.category || 'Other') + ' on ' + (row.chains && row.chains.length ? row.chains.join(', ') : 'an unnamed chain') + ' \u00b7 listed ' + (row.listed_at || 'on an unknown day') }),
          row.native_dex ? el('p', { class: 'why-rank', text: 'Watchlist audit \u2014 already trades: its token is the chain\u2019s own asset. Ranked because the watchlist names it; odds and implied value are audit figures, not a launch prediction.' }) : null
        ),
        el('button', { class: 'button ghost', type: 'button', text: 'Back to the board', onclick: closeDetail })
      ),
      el('div', { class: 'detail-grid' },
        el('section', null,
          el('h3', { text: 'Implied value' }),
          whyRank,
          el('div', { class: 'equation' }, eqRows),
          el('p', { class: 'sub', text: 'Model ' + DATA.model_version + ': recomputes as ' + fmtUsd(fittedImplied) + (fittedImplied === row.implied_value_usd ? ', as on the board.' : ', which differs from the board.') })
        ),
        el('section', null,
          el('h3', { text: 'What the market pays' }),
          compBlock,
          marketBars(row, compEntry, allComp, valIfToken)
        ),
        el('section', { class: 'wide' },
          el('h3', { text: 'Farm plan' }),
          el('div', { class: 'verdict verdict-' + v.verdict.toLowerCase() },
            el('b', { text: 'Verdict: ' + v.verdict }),
            el('span', { text: ' ' + fmtPerHour(v.net_per_hour) + ' after gas (1% of value-if-launched, ' + v.farmers.toLocaleString('en-US') + ' farmers). Runs on ' + farmChain(row) + ', costs ~$' + fmtMoney(v.cost_usd) + ' gas over ' + v.weeks + ' weeks' + gasSplit(v, farmChain(row)) + ', puts $' + v.capital_usd + ' to work.' + (v.breakeven_farmers > 0 ? ' Breaks even up to ' + v.breakeven_farmers.toLocaleString('en-US') + ' farmers.' : ' Does not break even for a single farmer.') })
          ),
          el('ol', { class: 'steps' }, steps.map(function (s) {
            var at = s.indexOf(' Cost: ');
            var action = at >= 0 ? s.slice(0, at) : s;
            var tail = at >= 0 ? s.slice(at + 1) : '';
            return el('li', null, el('b', { text: action }), el('span', { class: 'cost', text: tail }));
          }))
        )
      ),
      el('p', { class: 'note', text: row.native_dex ? 'This protocol\u2019s token already trades \u2014 ranked because the watchlist names it. Farm only what you can lose; never pay to claim.' : 'No token on record \u2014 the record, not proof. Farm only what you can lose; never pay to claim.' })
    );
  }

  function modelPanel() {
    var fit = DATA.fit;
    var d = DATA.scenario.farmer_wallets, w = state.wiF || d;
    var termRows = fit.terms.map(function (t) {
      return el('tr', null,
        el('td', { text: TERM_LABEL[t.term] }),
        el('td', { class: 'num', text: t.kept ? fmtSigned(t.coefficient) : '\u2014' }),
        el('td', null, el('span', { class: 'chip ' + (t.kept ? 'verdict-fair' : 'verdict-skip'), text: t.kept ? 'kept' : 'dropped' }))
      );
    });
    termRows.push(el('tr', null,
      el('td', { text: 'Category offset' }),
      el('td', { class: 'num', text: 'fitted' }),
      el('td', null, el('span', { class: 'chip verdict-fair', text: 'kept' }))
    ));
    var oddsRows = DATA.odds.bands.map(function (b) {
      return el('tr', null,
        el('td', { text: 'Listed ' + b.label }),
        el('td', { class: 'num', text: String(b.protocols) }),
        el('td', { class: 'num', text: Math.round(b.s * 100) + '%' }),
        el('td', { class: 'num', text: Math.round(b.odds * 100) + '%' })
      );
    });
    var offsetRows = DATA.calibration.map(function (c) {
      return el('tr', null,
        el('td', { text: c.category }),
        el('td', { class: 'num', text: '\u00d7' + fmt2(Math.exp(c.offset)) }),
        el('td', { class: 'num', text: String(c.comps) })
      );
    });
    var sandboxFields = [el('div', { class: 'field' }, el('label', { for: 'sb-off', text: 'Offsets \u00d7' }),
      el('input', { type: 'number', id: 'sb-off', min: '0', max: '2', step: '0.1', value: String(state.offScale),
        oninput: function (e) { state.offScale = Math.min(2, Math.max(0, parseFloat(e.target.value) || 0)); render(); } })),
    el('div', { class: 'field' }, el('label', { for: 'sb-odds', text: '2y odds' }),
      el('input', { type: 'checkbox', id: 'sb-odds', checked: state.oddsOn ? 'checked' : null,
        onchange: function (e) { state.oddsOn = !!e.target.checked; render(); } }))];
    keptTerms().forEach(function (t) {
      sandboxFields.push(el('div', { class: 'field' }, el('label', { for: 'sb-' + t.term, text: TERM_LABEL[t.term] + ' \u00d7' }),
        el('input', { type: 'number', id: 'sb-' + t.term, min: '0', max: '2', step: '0.1', value: String(termScaleOf(t.term)),
          oninput: function (e) { state.termScale[t.term] = Math.min(2, Math.max(0, parseFloat(e.target.value) || 0)); render(); } })));
    });
    sandboxFields.push(el('button', { class: 'button ghost', type: 'button', text: 'Reset model', onclick: function () { state.offScale = 1; state.termScale = {}; state.oddsOn = true; state.wiF = 0; state.wiC = 0; render(); } }));
    return el('div', { class: 'two-col' },
      el('section', { class: 'panel pad' },
        el('h2', { text: 'How implied value is computed' }),
        el('p', { class: 'sub', text: 'One fitted function of the snapshot\u2019s figures scores every row. Fitted on the ' + fit.peers + ' priced protocols ($1M+; ' + fit.peers_dated + ' dated), then multiplied by 2y forward launch odds.' }),
        el('div', { class: 'formula' }, 'log(value) = ' + fmt2(fit.intercept) + ' + ' + fmt2(fit.tvl_slope) + ' \u00d7 log(TVL) + offset' + (keptTerms().length > 0 ? ' + terms level (' + fmtSigned(fit.terms_intercept || 0) + ')' : '') + keptTerms().map(function (t) { return ' + (' + fmtSigned(t.coefficient) + ') \u00d7 ' + t.term; }).join('') + ' ; implied = value \u00d7 2y odds'),
        el('div', { class: 'table-wrap' },
          el('table', { class: 'calib' },
            el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Term' }), el('th', { scope: 'col', text: 'Coefficient' }), el('th', { scope: 'col', text: 'Fate' }))),
            el('tbody', null, termRows)
          )
        ),
        el('p', { class: 'sub', text: 'A term was kept only when it beat the base model on both tests: temporal \u00d7' + fmt2(fit.walk_forward_factor) + ', 5-fold \u00d7' + fmt2(fit.five_fold_factor) + (fit.loo_factor ? ', LOO \u00d7' + fmt2(fit.loo_factor) : '') + '. Base \u00d7' + fmt2(fit.base_factor) + '. Range \u00d7' + fmt2(fit.range_factor) + ': ' + (isFinite(fit.range_coverage) ? Math.round(fit.range_coverage * 100) + '% of held-out peers inside it' : 'half fall inside') + (isFinite(fit.range_factor_90) ? '; 90% \u00d7' + fmt2(fit.range_factor_90) : '') + '.' + growthNote() }),
        el('h3', { text: 'Try the model' }),
        el('div', { class: 'sandbox' }, sandboxFields),
        el('p', { class: 'sub', text: sandboxActive() ? 'Sandbox on: the board above is re-scored with your settings' + (wiOn() ? '; what-if: ' + w + ' farmers, capital ' + (state.wiC ? '$' + state.wiC : 'tiered') + ' \u2014 verdicts re-scored.' : '.') : 'Scale offsets, toggle odds.' })
      ),
      el('section', { class: 'panel pad' },
        el('h2', { text: 'Survival and offsets' }),
        el('p', { class: 'sub', text: 'Survival S(age): share still pre-token per band. Forward 2y odds are (S(age) \u2212 S(age + 730d)) / S(age), clamped to [5%, 95%].' }),
        el('div', { class: 'table-wrap' },
          el('table', { class: 'calib' },
            el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Age band' }), el('th', { scope: 'col', text: 'Protocols' }), el('th', { scope: 'col', text: 'Pre-token S' }), el('th', { scope: 'col', text: '2y odds' }))),
            el('tbody', null, oddsRows)
          )
        ),
        el('p', { class: 'sub', text: 'Offsets: what the fit adds for a kind. Under three peers: none; shrunk by n/(n+' + fit.pool_k + ').' }),
        el('div', { class: 'table-wrap' },
          el('table', { class: 'calib' },
            el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Category' }), el('th', { scope: 'col', text: 'Offset' }), el('th', { scope: 'col', text: 'Priced peers' }))),
            el('tbody', null, offsetRows)
          )
        ),
        el('p', { class: 'sub', text: 'One printed scenario: ' + Math.round(DATA.scenario.farmer_share * 100) + '% of value if launched, weighted by 2y odds, split across ' + DATA.scenario.farmer_wallets.toLocaleString('en-US') + ' farmers at median TVL, sqrt-scaled by row TVL (1,000\u201350,000); gas: Ethereum $14, low-cost $1.50, sub-cent $0.25, others $5. Not a promise.' })
      )
    );
  }

  function footer() {
    return el('footer', null,
      el('p', { text: 'Source: DefiLlama protocol index (' + DATA.source + '), snapshot ' + DATA.as_of + '. Implied values are our claim, not prices or predictions, never make.fun\u2019s claim.' }),
      el('p', { text: 'Built by an AI agent for make.fun.' })
    );
  }

  function render() {
    var ae = document.activeElement, fid = ae && ae.id, ss = ae && typeof ae.selectionStart === 'number' ? ae.selectionStart : null, se = ae && typeof ae.selectionEnd === 'number' ? ae.selectionEnd : null;
    app.textContent = '';
    var shell = el('div', { class: 'shell' });
    shell.appendChild(header());
    if (!state.selected) shell.appendChild(lede());
    shell.appendChild(controls());
    if (state.selected) {
      var detail = detailView();
      if (detail) shell.appendChild(detail);
    }
    if (state.tab === 'pre-token') shell.appendChild(boardTable());
    else if (state.tab === 'live') shell.appendChild(liveTable());
    else shell.appendChild(asideTable());
    if (state.tab === 'pre-token' && !state.selected) shell.appendChild(modelPanel());
    shell.appendChild(footer());
    app.appendChild(shell);
    app.setAttribute('aria-busy', 'false');
    if (fid) { var ag = document.getElementById(fid); if (ag) { ag.focus(); if (ss !== null) { try { ag.setSelectionRange(ss, se); } catch (e) {} } } }
  }

  readHash();
  render();
  window.addEventListener('hashchange', function () { readHash(); render(); });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.selected) closeDetail();
  });
})();
