// JavaScript version of cell 1 of repeater_ppo_v3_1.py (environment and hand-written policies) plus the
// session layer of the page.  It follows the Python code line by line; tools/trace_check.py replays
// recorded Python episodes through it and compares every state, observation, mask and policy action.
(function (root) {
"use strict";

// ------------------------------------------------------------------ random numbers
class Rng {                                   // mulberry32; binomial(n, p) as n Bernoulli draws
  constructor(seed) { this.a = seed >>> 0; }
  random() {
    let a = (this.a = (this.a + 0x6D2B79F5) | 0);
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  binomial(n, p) { let c = 0; for (let q = 0; q < n; q++) if (this.random() < p) c++; return c; }
  clone() { const r = new Rng(0); r.a = this.a; return r; }
}
function seedOf(...parts) { let h = 2166136261; for (const p of parts) { h ^= (p | 0); h = Math.imul(h, 16777619); h ^= h >>> 13; } return h >>> 0; }

// ------------------------------------------------------------------ physics
function distillWerner(f1, f2) {
  const p = f1 * f2 + (f1 * (1 - f2) + f2 * (1 - f1)) / 3.0 + 5.0 * (1 - f1) * (1 - f2) / 9.0;
  return [p, (f1 * f2 + (1 - f1) * (1 - f2) / 9.0) / p];
}
function swapWerner(f1, f2) { return f1 * f2 + (1 - f1) * (1 - f2) / 3.0; }

function combinations(arr, n) {
  const out = [];
  (function rec(start, cur) {
    if (cur.length === n) { out.push(cur.slice()); return; }
    for (let q = start; q < arr.length; q++) { cur.push(arr[q]); rec(q + 1, cur); cur.pop(); }
  })(0, []);
  return out;
}
function permutations(arr, n) {
  const out = [], used = arr.map(() => false);
  (function rec(cur) {
    if (cur.length === n) { out.push(cur.slice()); return; }
    for (let q = 0; q < arr.length; q++) if (!used[q]) { used[q] = true; cur.push(arr[q]); rec(cur); cur.pop(); used[q] = false; }
  })([]);
  return out;
}
const range = n => Array.from({length: n}, (_, q) => q);
const ORDER = {gen_done: [0, 0], dist_report: [0, 1], disc_exec: [0, 2], report: [0, 3], gen_exec: [1, 0], swap_exec: [1, 1], dist_exec: [1, 2]};

class Env {
  constructor(c) {
    this.N = c.N; this.M = c.M; this.pg = c.pg; this.ps = c.ps; this.f0 = c.f0; this.fT = c.fT;
    this.T = c.T_coh == null ? Infinity : c.T_coh; this.f_cut = c.f_cut == null ? 0.5 : c.f_cut;
    this.delays = c.delays !== false; this.max_steps = c.max_steps || 2000;
    const N = this.N, M = this.M;
    this.k = c.k == null ? Math.floor((N - 1) / 2) : c.k;
    this.lam = isFinite(this.T) ? Math.exp(-1.0 / this.T) : 1.0;
    this.pairs = []; this.pidx = {};
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { this.pidx[i + "," + j] = this.pairs.length; this.pairs.push([i, j]); }
    this.matchings = [[]];
    for (let n = 1; n <= M; n++) for (const la of combinations(range(M), n)) for (const rb of permutations(range(M), n)) this.matchings.push(la.map((l, q) => [l, rb[q]]));
    const combos = combinations(range(M), 2);
    this.dsets = [[]];
    for (let n = 1; n <= Math.floor(M / 2); n++) for (const c2 of combinations(combos, n)) if (new Set(c2.flat()).size === 2 * n) this.dsets.push(c2);
    this.mkey = new Map(this.matchings.map((m, q) => [JSON.stringify(m), q]));
    this.dkey = new Map(this.dsets.map((m, q) => [JSON.stringify(m), q]));
    this.n_gen = N - 1; this.n_swap = Math.max(N - 2, 0); this.n_pair = this.pairs.length;
    this.o_gen = this.n_pair * M; this.o_swap = this.o_gen + this.n_gen; this.o_dist = this.o_swap + this.n_swap;
    this.nvec = [].concat(Array(this.n_pair * M).fill(2), Array(this.n_gen).fill(M + 1), Array(this.n_swap).fill(this.matchings.length), Array(this.n_pair).fill(this.dsets.length));
    this.n_flight = this.n_gen + this.n_swap + 2 * this.n_pair;
    this.obs_dim = 2 * this.n_pair * M + 2 * this.n_flight;
    this.tscale = 2.0 * Math.max(this.k, N - 1 - this.k) + N;
    this.quiet = false;
  }
  _d(a, b) { return this.delays ? Math.abs(a - b) : 0; }
  _dgen(i) { return this.delays ? Math.max(this._d(this.k, i), this._d(this.k, i + 1)) : 0; }
  _knows(l, node) { return l.valid && (node === l.i ? l.kl : l.kr) <= this.t; }
  _confirmed(l) { return l.valid && l.kl <= this.t && l.kr <= this.t; }
  _count(node, side) {
    let n = 0;
    if (side === "R") { for (const l of this.links) if (l.i === node) n++; return n + (this.reserved[node] || 0); }
    for (const l of this.links) if (l.j === node) n++;
    return n + (this.reserved[node - 1] || 0);
  }
  _report(tArrive, node, extra) {
    const snap = [];
    for (const l of this.links) if ((l.i === node || l.j === node) && (l.valid || (node === l.i ? l.kl : l.kr) > this.t)) snap.push([l.i, l.j, l.f]);
    this._push(tArrive, "report", [node, this.t, snap, extra ? extra.slice() : []]);
  }
  _push(t, kind, payload) { const o = ORDER[kind]; this.events[o[0]].push([t, o[1], this.seq++, kind, payload]); }
  _age(f, dt) { return this.lam === 1.0 ? f : 0.25 + (f - 0.25) * Math.pow(this.lam, dt); }
  _near(i, j) { return Math.abs(this.k - i) <= Math.abs(this.k - j) ? i : j; }
  _say(kind, text) { if (!this.quiet) this.trace.push({kind, t: this.t, text}); }

  reset(rng) {
    this.rng = rng; this.seq = 0; this.t = 0; this.uid = 0;
    this.links = []; this.reserved = Array(this.N).fill(0); this.events = [[], []];
    this.belief = []; this.flight = []; this.trace = [];
    this.ops = {generation_attempts: 0, swaps: 0, distillations: 0, discards: 0};
    return this;
  }
  _add(l) { l.id = this.uid++; l.born = this.t; this.links.push(l); return l; }

  step(a) {
    const k = this.k, M = this.M;
    for (let p = 0; p < this.n_pair; p++) {
      const ranks = []; for (let r = 0; r < M; r++) if (a[p * M + r]) ranks.push(r);
      if (ranks.length) {
        const [i, j] = this.pairs[p], dmax = Math.max(this._d(k, i), this._d(k, j)), dmin = Math.min(this._d(k, i), this._d(k, j));
        this._push(this.t + dmax, "disc_exec", [i, j, ranks]); this.flight.push(["x", p, this.t + dmax + dmin]);
      }
    }
    for (let i = 0; i < this.n_gen; i++) if (a[this.o_gen + i]) {
      this._push(this.t + this._dgen(i), "gen_exec", [i, a[this.o_gen + i]]);
      this.flight.push(["g", i, this.t + (this.delays ? 2 * this._dgen(i) : 1)]);
    }
    for (let s = 0; s < this.n_swap; s++) {
      const prs = this.matchings[a[this.o_swap + s]];
      if (prs.length) { const node = s + 1; this._push(this.t + this._d(k, node), "swap_exec", [node, prs]); this.flight.push(["s", s, this.t + 2 * this._d(k, node)]); }
    }
    for (let p = 0; p < this.n_pair; p++) {
      const prs = this.dsets[a[this.o_dist + p]];
      if (prs.length) {
        const [i, j] = this.pairs[p], dmax = Math.max(this._d(k, i), this._d(k, j)), dmin = Math.min(this._d(k, i), this._d(k, j));
        this._push(this.t + dmax, "dist_exec", [i, j, prs]); this.flight.push(["d", p, this.t + dmax + this._d(i, j) + dmin]);
      }
    }
    this._process(0); this._process(1); this._process(0);
    this.t += 1;
    for (const l of this.links) l.f = this._age(l.f, 1);
    this.links = this.links.filter(l => l.f >= this.f_cut);
    for (const b of this.belief) b[2] = this._age(b[2], 1);
    this.belief = this.belief.filter(b => b[2] >= this.f_cut);
    this._cleanup();
    this._process(0);
    this.flight = this.flight.filter(x => x[2] > this.t);
    const e = this.N - 1;
    const knows = this.belief.some(b => b[0] === 0 && b[1] === e && b[2] >= this.fT - 1e-9);
    const good = this.links.some(l => l.i === 0 && l.j === e && this._confirmed(l) && l.f >= this.fT);
    const success = knows && good;
    return {done: success, truncated: this.t >= this.max_steps && !success};
  }
  _cleanup() { this.links = this.links.filter(l => l.valid || Math.max(l.kl, l.kr) > this.t); }
  _process(group) {
    const q = this.events[group];
    for (;;) {
      let best = -1;
      for (let n = 0; n < q.length; n++) {
        const e = q[n];
        if (e[0] > this.t) continue;
        if (best < 0) { best = n; continue; }
        const b = q[best];
        if (e[0] < b[0] || (e[0] === b[0] && (e[1] < b[1] || (e[1] === b[1] && e[2] < b[2])))) best = n;
      }
      if (best < 0) return;
      const e = q.splice(best, 1)[0];
      this["_ev_" + e[3]](e[4]);
    }
  }
  _ev_disc_exec(pl) {
    const [i, j, ranks] = pl;
    const ls = this.links.filter(l => l.i === i && l.j === j && this._confirmed(l)).sort((x, y) => y.f - x.f);
    const drop = ranks.filter(r => r < ls.length).map(r => ls[r]);
    this.ops.discards += drop.length;
    this.links = this.links.filter(l => !drop.includes(l));
    const near = this._near(i, j);
    this._report(this.t + this._d(this.k, near), near);
    this._say("phys", `discard on ${i}–${j}: ${drop.length} link${drop.length !== 1 ? "s" : ""} removed`);
  }
  _ev_gen_exec(pl) {
    const i = pl[0], free = this.M - Math.max(this._count(i, "R"), this._count(i + 1, "L"));
    const n = Math.min(pl[1], Math.max(free, 0));
    if (n) { this.reserved[i] += n; this.ops.generation_attempts += n; }
    this._push(this.t + 1, "gen_done", [i, n]);
    this._say("phys", `segment ${i}–${i + 1}: ${n} generation attempt${n !== 1 ? "s" : ""} started` + (n < pl[1] ? ` (${pl[1]} ordered, memories occupied)` : ""));
  }
  _ev_gen_done(pl) {
    const [i, n] = pl;
    if (n) {
      this.reserved[i] -= n;
      const made = this.rng.binomial(n, this.pg);
      for (let q = 0; q < made; q++) this._add({i, j: i + 1, f: this.f0, valid: true, kl: this.t, kr: this.t});
      this._say(made ? "good" : "bad", `segment ${i}–${i + 1}: ${made} of ${n} attempt${n !== 1 ? "s" : ""} succeeded`);
    }
    const near = this._near(i, i + 1);
    this._report(this.t + this._d(this.k, near), near);
  }
  _ev_swap_exec(pl) {
    const [node, prs] = pl;
    const left = this.links.filter(l => l.j === node && this._knows(l, node)).sort((x, y) => y.f - x.f);
    const right = this.links.filter(l => l.i === node && this._knows(l, node)).sort((x, y) => y.f - x.f);
    const usedL = new Set(), usedR = new Set(), extra = [];
    let did = 0;
    for (const [ra, rb] of prs) {
      if (usedL.has(ra) || usedR.has(rb)) continue;
      const a = ra < left.length ? left[ra] : null, b = rb < right.length ? right[rb] : null;
      if (a === null && b === null) continue;
      usedL.add(ra); usedR.add(rb);
      this.links = this.links.filter(l => l !== a && l !== b);
      if (a === null || b === null) { this._say("bad", `swap at node ${node}: only one link present, it was measured and lost`); did++; continue; }
      const ok = this.rng.random() < this.ps;
      this.ops.swaps += 1; did++;
      let f;
      if (this.delays) f = swapWerner(a.f, b.f);
      else f = this._age(swapWerner(this._age(a.f, 0.5), this._age(b.f, 0.5)), -0.5);
      if (f < this.f_cut) { this._say("bad", `swap at node ${node}: result below the cut-off fidelity, dropped`); continue; }
      let kl, kr;
      if (this.ps >= 1.0) kl = kr = this.t;
      else { kl = this.t + this._d(node, a.i); kr = this.t + this._d(node, b.j); }
      kl = Math.max(kl, a.kl); kr = Math.max(kr, b.kr);
      this._add({i: a.i, j: b.j, f, valid: ok, kl, kr});
      if (ok) extra.push([a.i, b.j, f]);
      this._say(ok ? "good" : "bad", `swap at node ${node}: link ${a.i}–${b.j} ` + (ok ? `created, F = ${f.toFixed(4)}` : "FAILED" + (Math.max(kl, kr) > this.t ? " (its ends do not know yet)" : "")));
    }
    if (!did) this._say("phys", `swap at node ${node}: no known links to swap`);
    this._cleanup();
    this._report(this.t + this._d(this.k, node), node, extra);
  }
  _ev_dist_exec(pl) {
    const [i, j, prs] = pl;
    const ls = this.links.filter(l => l.i === i && l.j === j && this._confirmed(l)).sort((x, y) => y.f - x.f);
    const used = new Set();
    let did = 0;
    for (const [ra, rb] of prs) {
      if (used.has(ra) || used.has(rb) || rb >= ls.length) continue;
      used.add(ra); used.add(rb);
      const a = ls[ra], b = ls[rb];
      this.ops.distillations += 1; did++;
      let p, f;
      if (this.delays) [p, f] = distillWerner(a.f, b.f);
      else { [p, f] = distillWerner(this._age(a.f, 0.5), this._age(b.f, 0.5)); f = this._age(f, -0.5); }
      this.links = this.links.filter(l => l !== b);
      a.f = f; a.valid = this.rng.random() < p; a.kl = a.kr = this.t + this._d(i, j);
      this._say(a.valid ? "good" : "bad", `distillation on ${i}–${j}: ` + (a.valid ? `succeeded, F = ${f.toFixed(4)}` : "FAILED") + (a.kl > this.t ? " (its nodes do not know yet)" : ""));
    }
    if (!did) this._say("phys", `distillation on ${i}–${j}: fewer than two confirmed links, nothing done`);
    this._cleanup();
    this._push(this.t + this._d(i, j), "dist_report", [i, j]);
  }
  _ev_dist_report(pl) { this._cleanup(); const near = this._near(pl[0], pl[1]); this._report(this.t + this._d(this.k, near), near); }
  _ev_report(pl) {
    const [node, tMade, snap, extra] = pl, age = this.t - tMade;
    this.belief = this.belief.filter(b => b[0] !== node && b[1] !== node);
    for (const e of snap.concat(extra.filter(x => x[0] !== node && x[1] !== node))) {
      const f = this._age(e[2], age);
      if (f >= this.f_cut) this.belief.push([e[0], e[1], f]);
    }
    if (this.delays) this._say("rep", `report from node ${node} (sent at t = ${tMade}) reaches the agent`);
  }

  believed() {                                // Map pair index -> fidelities, largest first; in order of first appearance
    const per = new Map();
    for (const [i, j, f] of this.belief) { const p = this.pidx[i + "," + j]; if (!per.has(p)) per.set(p, []); per.get(p).push(f); }
    for (const v of per.values()) v.sort((x, y) => y - x);
    return per;
  }
  obs() {
    const M = this.M, ob = new Float64Array(this.obs_dim), nf = this.n_pair * M;
    for (const [p, fs] of this.believed()) {
      const q = p * M;
      for (let r = 0; r < Math.min(fs.length, M); r++) {
        ob[q + r] = Math.fround(fs[r]);
        ob[nf + q + r] = Math.fround(Math.max(-5.0, Math.min(1.0, (fs[r] - this.f0) / (1.0 - this.f0))));
      }
    }
    const off = 2 * nf, base = {g: 0, s: this.n_gen, d: this.n_gen + this.n_swap, x: this.n_gen + this.n_swap + this.n_pair};
    const cnt = new Float64Array(this.n_flight), tmin = new Float64Array(this.n_flight).fill(Infinity);
    for (const [kind, idx, tr] of this.flight) { const q = base[kind] + idx; cnt[q] += 1; tmin[q] = Math.min(tmin[q], tr - this.t); }
    for (let q = 0; q < this.n_flight; q++) {
      ob[off + q] = Math.fround(Math.max(0, Math.min(1, cnt[q] / 4.0)));
      ob[off + this.n_flight + q] = isFinite(tmin[q]) ? Math.fround(Math.max(0, Math.min(1, tmin[q] / this.tscale))) : 0.0;
    }
    return ob;
  }
  _possible(bel) {
    const gen = new Set(), swp = new Set();
    for (const [kind, idx] of this.flight) { if (kind === "g") gen.add(idx); if (kind === "s") swp.add(idx + 1); }
    return this.pairs.map(([i, j], p) => {
      const n = bel.has(p) ? bel.get(p).length : 0;
      let unsure = false;
      if (j === i + 1) unsure = gen.has(i); else for (const m of swp) if (i < m && m < j) unsure = true;
      return unsure ? this.M : Math.min(n, this.M);
    });
  }
  limits() {                                  // what the mask allows, in the form the page needs
    const N = this.N, M = this.M, bel = this.believed(), poss = this._possible(bel), busy = this.flight.length > 0;
    const genMax = [];
    for (let i = 0; i < this.n_gen; i++) {
      let starts = 0, ends = 0;
      for (const [p, v] of bel) { if (this.pairs[p][0] === i) starts += v.length; if (this.pairs[p][1] === i + 1) ends += v.length; }
      genMax.push(Math.max(0, busy ? M : M - Math.max(starts, ends)));
    }
    const swap = {};
    for (let node = 1; node < N - 1; node++) {
      let nl = 0, nr = 0;
      this.pairs.forEach(([i, j], p) => { if (j === node) nl += poss[p]; if (i === node) nr += poss[p]; });
      swap[node] = {nl: Math.min(M, nl), nr: Math.min(M, nr)};
    }
    return {poss, genMax, swap};
  }
  actionMasks() {
    const M = this.M, {poss, genMax, swap} = this.limits(), mask = [];
    for (let p = 0; p < this.n_pair; p++) for (let r = 0; r < M; r++) mask.push(true, poss[p] > r);
    for (let i = 0; i < this.n_gen; i++) { mask.push(true); for (let n = 1; n <= M; n++) mask.push(n <= genMax[i]); }
    for (let node = 1; node < this.N - 1; node++) for (const mt of this.matchings) mask.push(mt.every(([a, c]) => a < swap[node].nl && c < swap[node].nr));
    for (let p = 0; p < this.n_pair; p++) for (const ds of this.dsets) mask.push(ds.every(([, rb]) => rb < poss[p]));
    return mask;
  }
  describe(a) {
    const M = this.M, out = [];
    for (let p = 0; p < this.n_pair; p++) for (let r = 0; r < M; r++) if (a[p * M + r]) out.push(`discard ${this.pairs[p].join("–")} #${r + 1}`);
    for (let i = 0; i < this.n_gen; i++) if (a[this.o_gen + i]) out.push(`generate ×${a[this.o_gen + i]} on ${i}–${i + 1}`);
    for (let s = 0; s < this.n_swap; s++) for (const [r, c] of this.matchings[a[this.o_swap + s]]) out.push(`swap at node ${s + 1}: left #${r + 1} with right #${c + 1}`);
    for (let p = 0; p < this.n_pair; p++) for (const [ra, rb] of this.dsets[a[this.o_dist + p]]) out.push(`distil ${this.pairs[p].join("–")}: #${ra + 1} with #${rb + 1}`);
    return out.length ? out.join("; ") : "wait";
  }
  clone() {
    const e = Object.create(Env.prototype);
    Object.assign(e, this);
    e.links = this.links.map(l => Object.assign({}, l)); e.reserved = this.reserved.slice();
    e.events = [this.events[0].slice(), this.events[1].slice()];
    e.belief = this.belief.map(b => b.slice()); e.flight = this.flight.slice();
    e.ops = Object.assign({}, this.ops); e.trace = this.trace.slice(); e.rng = this.rng.clone ? this.rng.clone() : this.rng;
    return e;
  }
}

// ------------------------------------------------------------------ hand-written policies
function pendSet(env) { const s = new Set(); for (const [kind, idx] of env.flight) s.add(kind + idx); return s; }
function genOrders(env, a, bel, pend) {
  const N = env.N, M = env.M, starts = Array(N).fill(0), ends = Array(N).fill(0);
  for (const [p, v] of bel) { starts[env.pairs[p][0]] += v.length; ends[env.pairs[p][1]] += v.length; }
  for (let i = 0; i < env.n_gen; i++) { const free = M - Math.max(starts[i], ends[i + 1]); if (free > 0 && !pend.has("g" + i)) a[env.o_gen + i] = Math.min(free, M); }
}
function baselineAction(env, rank, distillBelow, refreshBelow) {
  const N = env.N, M = env.M, a = Array(env.nvec.length).fill(0), bel = env.believed(), pend = pendSet(env), held = new Set();
  if (refreshBelow != null) for (let i = 0; i < env.n_gen; i++) {
    const p = env.pidx[i + "," + (i + 1)];
    if (pend.has("x" + p)) continue;
    (bel.get(p) || []).slice(0, M).forEach((f, r) => { if (f < refreshBelow) { a[p * M + r] = 1; held.add(p + ":" + r); } });
  }
  if (distillBelow != null) env.pairs.forEach((pr, p) => {
    const fs = bel.get(p) || [];
    if (pend.has("d" + p)) for (let r = 0; r < fs.length; r++) held.add(p + ":" + r);
    if (fs.length >= 2 && fs[0] < distillBelow && !pend.has("d" + p)) {
      const chosen = [];
      for (let slot = 0; slot < Math.floor(Math.min(fs.length, M) / 2); slot++) {
        if (held.has(p + ":" + 2 * slot) || held.has(p + ":" + (2 * slot + 1))) continue;
        chosen.push([2 * slot, 2 * slot + 1]); held.add(p + ":" + 2 * slot); held.add(p + ":" + (2 * slot + 1));
      }
      a[env.o_dist + p] = env.dkey.get(JSON.stringify(chosen));
    }
  });
  genOrders(env, a, bel, pend);
  for (let n = 1; n < N - 1; n++) {
    if (pend.has("s" + (n - 1))) continue;
    const side = [];
    for (const which of [1, 0]) {                       // links ending at n, then links starting at n
      const ls = [];
      for (const [p, v] of bel) if (env.pairs[p][which] === n) v.forEach((f, r) => ls.push({f, span: env.pairs[p][1] - env.pairs[p][0], tag: p + ":" + r}));
      ls.sort((x, y) => y.f - x.f);
      const ranked = [];
      ls.forEach((x, r) => { if (!held.has(x.tag) && r < M) ranked.push({r, f: x.f, span: x.span}); });
      ranked.sort(rank === "strongest" ? (x, y) => y.f - x.f : (x, y) => (y.span - x.span) || (y.f - x.f));
      side.push(ranked);
    }
    const prs = [];
    for (let q = 0; q < Math.min(side[0].length, side[1].length); q++) prs.push([side[0][q].r, side[1][q].r]);
    prs.sort((x, y) => (x[0] - y[0]) || (x[1] - y[1]));
    a[env.o_swap + n - 1] = env.mkey.get(JSON.stringify(prs));
  }
  return a;
}
function syncAction(env, nDistill, maxAge) {
  const N = env.N, M = env.M, k = env.k, a = Array(env.nvec.length).fill(0), bel = env.believed(), pend = pendSet(env);
  let busy = false; for (const [kind] of env.flight) if ("sdx".includes(kind)) busy = true;
  const fd = distillWerner(env.f0, env.f0)[1];
  const thrRaw = env._age(env.f0, maxAge) - 1e-9, thrDist = env._age(fd, maxAge) - 1e-9;
  const D = new Set(range(N - 1).sort((x, y) => (Math.abs(k - x - 0.5) - Math.abs(k - y - 0.5)) || (x - y)).slice(0, nDistill));
  const B = (i, j) => bel.get(env.pidx[i + "," + j]) || [];
  let chain = [], cur = 0;
  while (cur < N - 1) {
    let far = -1;
    for (const p of bel.keys()) if (env.pairs[p][0] === cur) far = Math.max(far, env.pairs[p][1]);
    if (far < 0) break;
    chain.push([cur, far]); cur = far;
  }
  const complete = cur === N - 1 && chain.length > 0;
  const junctions = complete ? chain.slice(0, -1).map(pr => pr[1]) : [];
  if (complete && !busy) {
    const byDist = junctions.slice().sort((x, y) => (Math.abs(k - x) - Math.abs(k - y)) || (x - y));
    let order, lag;
    if (env.ps >= 1.0) { order = byDist; lag = 2 * Math.max(0, ...junctions.map(n => Math.abs(k - n))) + 1; }
    else { order = byDist.slice(0, 1); lag = junctions.reduce((s, n) => s + 2 * Math.abs(k - n) + 1, 0); }
    if (!env.delays) lag = env.ps >= 1.0 ? 1 : junctions.length;
    let pred = null;
    for (const pr of chain) { const f = env._age(B(pr[0], pr[1])[0], lag); pred = pred === null ? f : swapWerner(pred, f); }
    if (pred >= env.fT && junctions.length) {
      let work = [];
      for (const [p, v] of bel) for (const f of v) work.push([env.pairs[p][0], env.pairs[p][1], f]);
      const inChain = (i, j) => chain.some(pr => pr[0] === i && pr[1] === j);
      const same = (x, y) => x[0] === y[0] && x[1] === y[1] && x[2] === y[2];
      for (const n of order) {
        const left = work.filter(l => l[1] === n).sort((x, y) => y[2] - x[2]), right = work.filter(l => l[0] === n).sort((x, y) => y[2] - x[2]);
        const la = left.find(l => inChain(l[0], l[1]) || l[0] === 0), rb = right.find(l => inChain(l[0], l[1]) || l[1] === N - 1);
        if (!la || !rb) continue;
        const ra = left.findIndex(l => same(l, la)), rr = right.findIndex(l => same(l, rb));
        if (ra < M && rr < M) a[env.o_swap + n - 1] = env.mkey.get(JSON.stringify([[ra, rr]]));
        work = work.filter(l => l !== la && l !== rb).concat([[la[0], rb[1], swapWerner(la[2], rb[2])]]);
        chain = chain.filter(pr => !((pr[0] === la[0] && pr[1] === la[1]) || (pr[0] === rb[0] && pr[1] === rb[1]))).concat([[la[0], rb[1]]]);
      }
      return a;
    }
    let stale = false;
    for (let i = 0; i < N - 1; i++) for (const f of B(i, i + 1)) if (f < thrRaw) stale = true;
    if (pred < env.fT && !stale) {
      const longs = chain.filter(pr => pr[1] - pr[0] > 1);
      let worst = longs.length ? longs[0] : null;
      if (!worst) { let best = Infinity; for (const pr of chain) { const v = B(pr[0], pr[1])[0] - (D.has(pr[0]) ? fd : env.f0); if (v < best) { best = v; worst = pr; } } }
      const p = env.pidx[worst[0] + "," + worst[1]];
      if (!pend.has("x" + p)) a[p * M] = 1;
    }
  }
  for (let i = 0; i < N - 1; i++) {
    const p = env.pidx[i + "," + (i + 1)], fs = B(i, i + 1).slice(0, M), old = [];
    fs.forEach((f, r) => { if (f < thrRaw) old.push(r); });
    if (old.length && !pend.has("x" + p)) for (const r of old) a[p * M + r] = 1;
    else if (D.has(i) && fs.length >= 2 && fs[0] < thrDist && !pend.has("d" + p) && !a[p * M]) a[env.o_dist + p] = env.dkey.get(JSON.stringify([[0, 1]]));
  }
  genOrders(env, a, bel, pend);
  return a;
}
const BASELINES = {
  "SN swap-ASAP": env => baselineAction(env, "strongest", null, env.f0 - 0.03),
  "FN swap-ASAP": env => baselineAction(env, "farthest", null, env.f0 - 0.03),
  "DISTILL-SWAP": env => baselineAction(env, "strongest", env.f0 + 0.02, env.f0 - 0.03),
};

// ------------------------------------------------------------------ PPO network from exported weights
function decode(e) {
  const bin = typeof atob === "function" ? atob(e.data) : Buffer.from(e.data, "base64").toString("binary");
  const bytes = new Uint8Array(bin.length);
  for (let q = 0; q < bin.length; q++) bytes[q] = bin.charCodeAt(q);
  return {a: new Float32Array(bytes.buffer), shape: e.shape};
}
class PpoPolicy {
  constructor(d) {
    this.hidden = d.hidden.map(([w, b]) => [decode(w), decode(b).a]);
    this.out = [decode(d.action[0]), decode(d.action[1]).a];
    this.nvec = d.nvec.slice(); this.obsDim = this.hidden[0][0].shape[1];
    this.id = d.id; this.config = d.config;
  }
  fits(env) { return this.obsDim === env.obs_dim && this.nvec.length === env.nvec.length && this.nvec.every((n, q) => n === env.nvec[q]); }
  act(env) {
    let h = env.obs();
    const layer = (w, b, f) => {
      const [rows, cols] = w.shape, o = new Float64Array(rows), wa = w.a;
      for (let r = 0, base = 0; r < rows; r++, base += cols) { let s = b[r]; for (let c = 0; c < cols; c++) s += wa[base + c] * h[c]; o[r] = f ? Math.tanh(s) : s; }
      return o;
    };
    for (const [w, b] of this.hidden) h = layer(w, b, true);
    const logits = layer(this.out[0], this.out[1], false), mask = env.actionMasks(), a = [];
    let pos = 0;
    for (const n of this.nvec) {
      let best = -1, bv = -Infinity;
      for (let q = 0; q < n; q++) { const v = mask[pos + q] ? logits[pos + q] : -1e8; if (v > bv) { bv = v; best = q; } }
      a.push(best); pos += n;
    }
    return a;
  }
}

// ------------------------------------------------------------------ evaluation of a policy from the empty chain
function runEpisodes(cfg, policy, episodes, seed0, maxSteps, giveUpAfter) {
  const env = new Env(Object.assign({}, cfg, {max_steps: 1e9})); env.quiet = true;
  const times = []; let fails = 0;
  for (let e = 0; e < episodes; e++) {
    env.reset(new Rng(seedOf(seed0, e)));
    let res = -1;
    for (let s = 0; s < maxSteps; s++) if (env.step(policy(env)).done) { res = env.t; break; }
    if (res < 0) fails++; else times.push(res);
    if (giveUpAfter && fails >= giveUpAfter && !times.length) break;
  }
  return {times, fails};
}

// ------------------------------------------------------------------ session used by the page
class Session {
  constructor() { this.policies = new Map(); this.sync = [1, 1]; this.hist = []; this.log = []; }
  policy(name) {
    if (name === "DISTILL-SYNC") { const [nd, age] = this.sync; return env => syncAction(env, nd, age); }
    if (name.startsWith("DISTILL-SYNC(")) { const [nd, age] = name.slice(13, -1).split(",").map(Number); return env => syncAction(env, nd, age); }
    if (BASELINES[name]) return BASELINES[name];
    const p = this.policies.get(name);
    if (!p) throw new Error("no policy " + name);
    return env => p.act(env);
  }
  start(cfg, seed) {
    this.cfg = cfg; this.seed = seed;
    this.env = new Env(cfg).reset(new Rng(seedOf(seed, 7919)));
    this.done = this.truncated = false; this.hist = []; this.log = [];
    return this.state();
  }
  decompose(a) {
    const e = this.env, M = e.M, s = {disc: [], gen: {}, swap: {}, dist: {}};
    for (let p = 0; p < e.n_pair; p++) for (let r = 0; r < M; r++) if (a[p * M + r]) s.disc.push([p, r]);
    for (let i = 0; i < e.n_gen; i++) if (a[e.o_gen + i]) s.gen[i] = a[e.o_gen + i];
    for (let q = 0; q < e.n_swap; q++) if (a[e.o_swap + q]) s.swap[q + 1] = e.matchings[a[e.o_swap + q]].map(x => x.slice());
    for (let p = 0; p < e.n_pair; p++) if (a[e.o_dist + p]) s.dist[p] = e.dsets[a[e.o_dist + p]].map(x => x.slice());
    return s;
  }
  compose(s) {
    const e = this.env, M = e.M, a = Array(e.nvec.length).fill(0), srt = l => l.map(x => x.slice()).sort((x, y) => (x[0] - y[0]) || (x[1] - y[1]));
    for (const [p, r] of s.disc || []) a[p * M + r] = 1;
    for (const [i, n] of Object.entries(s.gen || {})) a[e.o_gen + +i] = +n;
    for (const [node, prs] of Object.entries(s.swap || {})) a[e.o_swap + +node - 1] = e.mkey.get(JSON.stringify(srt(prs)));
    for (const [p, prs] of Object.entries(s.dist || {})) a[e.o_dist + +p] = e.dkey.get(JSON.stringify(srt(prs.map(x => x.slice().sort((u, v) => u - v)))));
    if (a.some(x => x === undefined)) throw new Error("not a valid combination");
    return a;
  }
  allowed(a) { const mask = this.env.actionMasks(); let pos = 0; for (let q = 0; q < a.length; q++) { if (!mask[pos + a[q]]) return false; pos += this.env.nvec[q]; } return true; }
  suggest(name) { const a = this.policy(name)(this.env); return {spec: this.decompose(a), text: this.env.describe(a), action: a}; }
  stepSpec(spec, who) { const a = this.compose(spec); if (!this.allowed(a)) throw new Error("not allowed in this state"); return this._step(a, who); }
  stepPolicy(name) { return this._step(this.policy(name)(this.env), name); }
  _step(a, who) {
    if (this.done) return this.state();
    const e = this.env;
    this.hist.push([e.clone(), this.log.length]); if (this.hist.length > 400) this.hist.shift();
    e.trace = [];
    this.log.push({t: e.t, kind: "sent", who, text: e.describe(a)});
    const r = e.step(a);
    for (const x of e.trace) this.log.push(x);
    this.done = r.done || r.truncated; this.truncated = r.truncated;
    if (r.done) this.log.push({t: e.t, kind: "done", text: `end-to-end link delivered and known to the agent: waiting time ${e.t}`});
    return this.state();
  }
  undo() { if (this.hist.length) { const [env, n] = this.hist.pop(); this.env = env; this.log.length = n; this.done = this.truncated = false; } return this.state(); }
  rollouts(name, n, seed0, horizon) {
    const pol = this.policy(name), out = [];
    for (let q = 0; q < n; q++) {
      const e = this.env.clone(); e.quiet = true; e.max_steps = 1e9; e.rng = new Rng(seedOf(seed0, q, e.t, 31));
      let res = -1; const t0 = e.t;
      for (let s = 0; s < horizon; s++) if (e.step(pol(e)).done) { res = e.t - t0; break; }
      out.push(res);
    }
    return out;
  }
  state() {
    const e = this.env, bel = e.belief.map(([i, j, f]) => ({i, j, f, p: e.pidx[i + "," + j]}));
    const rank = (list, key) => list.slice().sort((x, y) => y.f - x.f).forEach((b, r) => { b[key] = r; });
    for (let p = 0; p < e.n_pair; p++) rank(bel.filter(b => b.p === p), "r");
    for (let n = 0; n < e.N; n++) { rank(bel.filter(b => b.j === n), "lr"); rank(bel.filter(b => b.i === n), "rr"); }
    const lim = e.limits(), names = {g: "generation on {0}–{1}", s: "swap at node {0}", d: "distillation on {0}–{1}", x: "discard on {0}–{1}"};
    const flight = e.flight.slice().sort((x, y) => x[2] - y[2]).map(([kind, idx, tr]) => {
      const tgt = kind === "g" ? [idx, idx + 1] : kind === "s" ? [idx + 1] : e.pairs[idx];
      return {kind, text: names[kind].replace("{0}", tgt[0]).replace("{1}", tgt[1]), dt: tr - e.t};
    });
    const last = e.N - 1, mx = l => l.length ? Math.max(...l) : null;
    return {
      t: e.t, done: this.done, truncated: this.truncated, ops: Object.assign({}, e.ops),
      N: e.N, M: e.M, k: e.k, fT: e.fT, f0: e.f0, f_cut: e.f_cut, delays: e.delays, pairs: e.pairs,
      links: e.links.map(l => ({id: l.id, i: l.i, j: l.j, f: l.f, valid: l.valid, age: e.t - l.born, heralded: Math.max(l.kl, l.kr) <= e.t, wait: Math.max(l.kl, l.kr) - e.t})),
      reserved: e.reserved.slice(0, e.n_gen), belief: bel, flight, gen_max: lim.genMax, swap: lim.swap, poss: lim.poss,
      e2e_belief: mx(bel.filter(b => b.i === 0 && b.j === last).map(b => b.f)),
      e2e_true: mx(e.links.filter(l => l.i === 0 && l.j === last && l.valid).map(l => l.f)),
      log: this.log, undo: this.hist.length > 0,
    };
  }
}

const api = {Rng, Env, Session, PpoPolicy, BASELINES, baselineAction, syncAction, runEpisodes, seedOf, distillWerner, swapWerner};
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Repeater = api;
})(typeof window !== "undefined" ? window : globalThis);
