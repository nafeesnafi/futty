// Islands map and navigation (task 8): the full map (M), GPS routes along the road graph, the rotating minimap
// that zooms out with speed, discovered-area fog and landmark discovery. Islands carry Bangladesh division names; shops and markets are invented.
//
// Public (pure, also in node):
//   VG.Islands.Map.graph() -> {xs, zs, adj, n}        road graph: road vertices, true crossings, T-junctions,
//                                                      bridge spans, and penalised straight 'sea' links between
//                                                      islands that have no bridge (so a route always exists)
//   route(ax, az, bx, bz) -> {pts, kinds, nodes, len}  A* along the graph, straight off-road legs at both ends;
//                                                      kinds[i] is the kind of segment i: road, bridge, off, sea
//   nextTurn(route, idx, x, z) -> {dist, dir, ...}     next junction turn (left/right/sharp/uturn), boat, arrive
//   track(route, x, z, idx) -> {idx, off, left}        progress along a route, distance off it, distance left
//   fogNew(), fogReveal(fog, x, z, r), fogSeen(fog, x, z), fogEncode(fog), fogDecode(str)
//   landmarks [{id, kind, x, z, r, name, bn, island}], addLandmark(l), piers [[x0, z0, x1, z1]]
// Runtime (browser): open(), close(), toggle(), setWaypoint(x, z), clearWaypoint(), worldToScreen(x, z),
//   state (route, waypoint, view...). Islands hook 'map'. Wraps VG.Islands.drawRadar (falls back to the old one).
(function (root) {
  const VG = root.VG = root.VG || {};
  const I = VG.Islands;
  if (!I || !I.heightAt) return;
  const M = I.Map = I.Map || {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const B = I.BOUNDS;

  // =====================================================================
  // road graph
  // =====================================================================
  const OFF_COST = 1.6, SEA_COST = 4;  // cost per metre off road / across the sea (by boat)
  let G0 = null;
  function buildGraph() {
    const xs = [], zs = [], adj = [], keyOf = new Map();
    const node = (x, z) => {
      const k = Math.round(x * 2) + ',' + Math.round(z * 2);
      let id = keyOf.get(k);
      if (id === undefined) { id = xs.length; keyOf.set(k, id); xs.push(x); zs.push(z); adj.push([]); }
      return id;
    };
    const link = (a, b, kind, mul) => {
      if (a === b) return;
      for (const e of adj[a]) if (e[0] === b) return;
      const len = Math.hypot(xs[a] - xs[b], zs[a] - zs[b]);
      adj[a].push([b, len * mul, kind, len]); adj[b].push([a, len * mul, kind, len]);
    };
    // segments of every road; each collects split points (param t along it)
    const segs = [];
    I.roads.forEach((r, ri) => {
      for (let i = 0; i + 1 < r.pts.length; i++) segs.push({ ri, a: r.pts[i], b: r.pts[i + 1], cut: [] });
    });
    const CELL = 40, cells = new Map();
    const ckey = (i, j) => i * 10007 + j;
    segs.forEach((s, si) => {
      const i0 = Math.floor((Math.min(s.a[0], s.b[0]) - 14) / CELL), i1 = Math.floor((Math.max(s.a[0], s.b[0]) + 14) / CELL);
      const j0 = Math.floor((Math.min(s.a[1], s.b[1]) - 14) / CELL), j1 = Math.floor((Math.max(s.a[1], s.b[1]) + 14) / CELL);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const k = ckey(i, j); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(si);
      }
    });
    const near = (si) => {
      const s = segs[si], out = new Set();
      const i = Math.floor((s.a[0] + s.b[0]) / 2 / CELL), j = Math.floor((s.a[1] + s.b[1]) / 2 / CELL);
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (const o of cells.get(ckey(i + di, j + dj)) || []) if (o !== si) out.add(o);
      return out;
    };
    const joins = []; // [x, z, x2, z2] links from a road end to a point on another road
    segs.forEach((s, si) => {
      for (const oi of near(si)) {
        if (oi < si) continue;
        const o = segs[oi];
        if (o.ri === s.ri) continue;
        // proper crossing
        const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], ex = o.b[0] - o.a[0], ez = o.b[1] - o.a[1];
        const den = dx * ez - dz * ex;
        if (Math.abs(den) < 1e-9) continue;
        const fx = o.a[0] - s.a[0], fz = o.a[1] - s.a[1];
        const t = (fx * ez - fz * ex) / den, u = (fx * dz - fz * dx) / den;
        if (t >= -1e-6 && t <= 1 + 1e-6 && u >= -1e-6 && u <= 1 + 1e-6) {
          const x = s.a[0] + dx * t, z = s.a[1] + dz * t;
          s.cut.push([clamp(t, 0, 1), x, z]); o.cut.push([clamp(u, 0, 1), x, z]);
        }
      }
    });
    // T-junctions: a road end close to another road's segment
    I.roads.forEach((r, ri) => {
      for (const end of [r.pts[0], r.pts[r.pts.length - 1]]) {
        let best = null, bd = 14;
        const ci = Math.floor(end[0] / CELL), cj = Math.floor(end[1] / CELL);
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (const oi of cells.get(ckey(ci + di, cj + dj)) || []) {
          const o = segs[oi]; if (o.ri === ri) continue;
          const ex = o.b[0] - o.a[0], ez = o.b[1] - o.a[1], L2 = ex * ex + ez * ez || 1;
          const t = clamp(((end[0] - o.a[0]) * ex + (end[1] - o.a[1]) * ez) / L2, 0, 1);
          const x = o.a[0] + ex * t, z = o.a[1] + ez * t, d = Math.hypot(x - end[0], z - end[1]);
          if (d < bd) { bd = d; best = [o, t, x, z]; }
        }
        if (best) { best[0].cut.push([best[1], best[2], best[3]]); joins.push([end[0], end[1], best[2], best[3]]); }
      }
    });
    // emit edges along each segment between its sorted split points
    for (const s of segs) {
      const pts = [[0, s.a[0], s.a[1]], ...s.cut, [1, s.b[0], s.b[1]]].sort((p, q) => p[0] - q[0]);
      let prev = node(pts[0][1], pts[0][2]);
      for (let i = 1; i < pts.length; i++) { const n = node(pts[i][1], pts[i][2]); link(prev, n, 'road', 1); prev = n; }
    }
    for (const j of joins) link(node(j[0], j[1]), node(j[2], j[3]), 'road', 1);
    // spatial index of nodes
    const NC = 60, ngrid = new Map();
    const addIdx = (id) => { const k = ckey(Math.floor(xs[id] / NC), Math.floor(zs[id] / NC)); let l = ngrid.get(k); if (!l) ngrid.set(k, l = []); l.push(id); };
    for (let id = 0; id < xs.length; id++) addIdx(id);
    const nearest = (x, z, maxR, filter) => {
      let best = -1, bd = maxR || 1e9;
      const ci = Math.floor(x / NC), cj = Math.floor(z / NC), rr = Math.ceil((maxR || 600) / NC);
      for (let r = 0; r <= rr; r++) {
        for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
          for (const id of ngrid.get(ckey(ci + di, cj + dj)) || []) {
            if (filter && !filter(id)) continue;
            const d = Math.hypot(xs[id] - x, zs[id] - z); if (d < bd) { bd = d; best = id; }
          }
        }
        if (best >= 0 && bd < r * NC) break; // nothing closer can be further out
      }
      return best;
    };
    // bridges: one straight span, ends joined to the nearest road node
    for (const br of I.BRIDGES) {
      const pa = br.axis === 'x' ? [br.a, br.c] : [br.c, br.a], pb = br.axis === 'x' ? [br.b, br.c] : [br.c, br.b];
      const na = nearest(pa[0], pa[1], 80), nb = nearest(pb[0], pb[1], 80);
      const ea = node(pa[0], pa[1]), eb = node(pb[0], pb[1]);
      addIdx(ea); addIdx(eb);
      link(ea, eb, 'bridge', 1);
      if (na >= 0) link(na, ea, 'road', 1);
      if (nb >= 0) link(nb, eb, 'road', 1);
    }
    // components; join every stray piece to the nearest other piece (off road on land, by boat over water)
    const comp = new Int32Array(xs.length).fill(-1);
    const label = () => {
      comp.fill(-1); let c = 0; const sizes = [];
      for (let s = 0; s < xs.length; s++) {
        if (comp[s] >= 0) continue;
        const st = [s]; comp[s] = c; let n = 0;
        while (st.length) { const a = st.pop(); n++; for (const e of adj[a]) if (comp[e[0]] < 0) { comp[e[0]] = c; st.push(e[0]); } }
        sizes.push(n); c++;
      }
      return sizes;
    };
    for (let guard = 0; guard < 60; guard++) {
      const sizes = label();
      if (sizes.length <= 1) break;
      let small = 0; for (let c = 1; c < sizes.length; c++) if (sizes[c] < sizes[small]) small = c;
      let bi = -1, bj = -1, bd = 1e18;
      for (let i = 0; i < xs.length; i++) {
        if (comp[i] !== small) continue;
        const j = nearest(xs[i], zs[i], 3000, (id) => comp[id] !== small);
        if (j < 0) continue;
        const d = Math.hypot(xs[i] - xs[j], zs[i] - zs[j]); if (d < bd) { bd = d; bi = i; bj = j; }
      }
      if (bi < 0) break;
      let wet = false;
      for (let k = 1; k < 10; k++) { const t = k / 10; if (I.heightAt(xs[bi] + (xs[bj] - xs[bi]) * t, zs[bi] + (zs[bj] - zs[bi]) * t) < -0.5) { wet = true; break; } }
      link(bi, bj, wet ? 'sea' : 'off', wet ? SEA_COST : OFF_COST);
    }
    return { xs, zs, adj, n: xs.length, nearest, comp };
  }
  M.graph = () => G0 || (G0 = buildGraph());

  // binary heap A*
  function astar(g, s, t) {
    const n = g.n, gs = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), done = new Uint8Array(n);
    const heap = [], hf = [];
    const push = (id, f) => {
      heap.push(id); hf.push(f); let i = heap.length - 1;
      while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= hf[i]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; [hf[p], hf[i]] = [hf[i], hf[p]]; i = p; }
    };
    const pop = () => {
      const top = heap[0], lid = heap.pop(), lf = hf.pop();
      if (heap.length) {
        heap[0] = lid; hf[0] = lf; let i = 0;
        for (;;) {
          const l = 2 * i + 1, r = l + 1; let m = i;
          if (l < heap.length && hf[l] < hf[m]) m = l; if (r < heap.length && hf[r] < hf[m]) m = r;
          if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; [hf[m], hf[i]] = [hf[i], hf[m]]; i = m;
        }
      }
      return top;
    };
    const h = (id) => Math.hypot(g.xs[id] - g.xs[t], g.zs[id] - g.zs[t]);
    gs[s] = 0; push(s, h(s));
    while (heap.length) {
      const a = pop();
      if (a === t) break;
      if (done[a]) continue; done[a] = 1;
      for (const e of g.adj[a]) {
        const b = e[0], c = gs[a] + e[1];
        if (c < gs[b]) { gs[b] = c; from[b] = a; push(b, c + h(b)); }
      }
    }
    if (s !== t && from[t] < 0) return null;
    const path = [t]; while (path[path.length - 1] !== s) path.push(from[path[path.length - 1]]);
    return path.reverse();
  }
  const edgeKind = (g, a, b) => { for (const e of g.adj[a]) if (e[0] === b) return e[2]; return 'off'; };
  function wetLine(ax, az, bx, bz) {
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 20));
    for (let k = 1; k < n; k++) if (I.heightAt(ax + (bx - ax) * k / n, az + (bz - az) * k / n) < -0.5 && I.deckAt(ax + (bx - ax) * k / n, az + (bz - az) * k / n) === null) return true;
    return false;
  }
  M.route = function (ax, az, bx, bz) {
    const g = M.graph();
    const direct = Math.hypot(bx - ax, bz - az);
    const s = g.nearest(ax, az), t = g.nearest(bx, bz);
    const ds = Math.hypot(g.xs[s] - ax, g.zs[s] - az), dt = Math.hypot(g.xs[t] - bx, g.zs[t] - bz);
    const straight = () => {
      const k = wetLine(ax, az, bx, bz) ? 'sea' : 'off';
      return { pts: [[ax, az], [bx, bz]], kinds: [k], nodes: [-1, -1], len: direct };
    };
    if (s < 0 || t < 0 || direct < 60 || direct <= (ds + dt) * 1.1) return straight();
    const path = astar(g, s, t);
    if (!path) return straight();
    const pts = [[ax, az]], kinds = [], nodes = [-1];
    if (ds > 1) { pts.push([g.xs[s], g.zs[s]]); kinds.push(wetLine(ax, az, g.xs[s], g.zs[s]) ? 'sea' : 'off'); nodes.push(s); }
    else nodes[0] = s, pts[0] = [g.xs[s], g.zs[s]];
    for (let i = 1; i < path.length; i++) { pts.push([g.xs[path[i]], g.zs[path[i]]]); kinds.push(edgeKind(g, path[i - 1], path[i])); nodes.push(path[i]); }
    if (dt > 1) { pts.push([bx, bz]); kinds.push(wetLine(g.xs[t], g.zs[t], bx, bz) ? 'sea' : 'off'); nodes.push(-1); }
    let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return { pts, kinds, nodes, len };
  };

  // closest point on a route near segment idx (searches a window ahead, or everything when idx < 0)
  M.track = function (r, x, z, idx) {
    const n = r.pts.length - 1;
    let i0 = 0, i1 = n - 1;
    if (idx >= 0) { i0 = Math.max(0, idx - 4); i1 = Math.min(n - 1, idx + 80); }
    let bi = 0, bd = 1e18, bt = 0;
    for (let i = i0; i <= i1; i++) {
      const a = r.pts[i], b = r.pts[i + 1], ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez || 1e-9;
      const t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / L2, 0, 1);
      const d = Math.hypot(a[0] + ex * t - x, a[1] + ez * t - z);
      if (d < bd) { bd = d; bi = i; bt = t; }
    }
    let left = 0;
    if (n >= 1) {
      const a = r.pts[bi], b = r.pts[bi + 1];
      left = Math.hypot(b[0] - a[0], b[1] - a[1]) * (1 - bt);
      for (let i = bi + 1; i < n; i++) left += Math.hypot(r.pts[i + 1][0] - r.pts[i][0], r.pts[i + 1][1] - r.pts[i][1]);
    }
    return { idx: bi, t: bt, off: bd, left };
  };
  M.REROUTE_M = 40;
  M.shouldReroute = (off, secondsOff) => off > M.REROUTE_M && secondsOff > 1.2;

  // the next decision ahead of segment idx: a turn at a junction, a boat leg, or the arrival
  M.nextTurn = function (r, idx, x, z) {
    const g = M.graph(), P = r.pts;
    let dist = Math.hypot(P[idx + 1][0] - x, P[idx + 1][1] - z);
    const back = (i, m) => { // a point about m metres before / after vertex i
      let j = i, d = 0;
      while (j > 0 && d < m) { d += Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); j--; }
      return P[j];
    };
    const fwd = (i, m) => {
      let j = i, d = 0;
      while (j < P.length - 1 && d < m) { d += Math.hypot(P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1]); j++; }
      return P[j];
    };
    for (let i = idx + 1; i < P.length - 1; i++) {
      if (r.kinds[i] === 'sea' && r.kinds[i - 1] !== 'sea') return { dist, dir: 'boat' };
      const id = r.nodes[i];
      const junction = id >= 0 && g.adj[id].length >= 3;
      const kindChange = r.kinds[i] !== r.kinds[i - 1] && (r.kinds[i] === 'off' || r.kinds[i - 1] === 'off');
      if (junction || kindChange) {
        const a = back(i, 18), b = fwd(i, 18), c = P[i];
        const ix = c[0] - a[0], iz = c[1] - a[1], ox = b[0] - c[0], oz = b[1] - c[1];
        const ang = Math.atan2(ix * oz - iz * ox, ix * ox + iz * oz); // > 0: clockwise on the map (x east, z south) = right
        const deg = Math.abs(ang) * 180 / Math.PI;
        if (deg > 32) {
          const side = ang > 0 ? 'right' : 'left';
          return { dist, dir: deg > 150 ? 'uturn' : deg > 110 ? 'sharp-' + side : side, at: c };
        }
      }
      dist += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
    }
    return { dist, dir: 'arrive' };
  };

  // =====================================================================
  // fog of the discovered area: a bit grid over the bounds
  // =====================================================================
  const FOG_CELL = 64, FOG_N = Math.ceil((B.x1 - B.x0) / FOG_CELL);
  M.FOG_N = FOG_N; M.FOG_CELL = FOG_CELL;
  M.fogNew = () => new Uint8Array(Math.ceil(FOG_N * FOG_N / 8));
  const fogIdx = (x, z) => {
    const i = Math.floor((x - B.x0) / FOG_CELL), j = Math.floor((z - B.z0) / FOG_CELL);
    return i < 0 || j < 0 || i >= FOG_N || j >= FOG_N ? -1 : j * FOG_N + i;
  };
  M.fogSeen = (f, x, z) => { const k = fogIdx(x, z); return k >= 0 && !!(f[k >> 3] & (1 << (k & 7))); };
  M.fogCell = (f, i, j) => { const k = j * FOG_N + i; return !!(f[k >> 3] & (1 << (k & 7))); };
  M.fogReveal = function (f, x, z, r) { // returns the number of newly seen cells
    let n = 0; const c = Math.ceil(r / FOG_CELL);
    const i0 = Math.floor((x - B.x0) / FOG_CELL), j0 = Math.floor((z - B.z0) / FOG_CELL);
    for (let j = j0 - c; j <= j0 + c; j++) for (let i = i0 - c; i <= i0 + c; i++) {
      if (i < 0 || j < 0 || i >= FOG_N || j >= FOG_N) continue;
      const cx = B.x0 + (i + 0.5) * FOG_CELL, cz = B.z0 + (j + 0.5) * FOG_CELL;
      if (Math.hypot(cx - x, cz - z) > r + FOG_CELL * 0.5) continue;
      const k = j * FOG_N + i; if (!(f[k >> 3] & (1 << (k & 7)))) { f[k >> 3] |= 1 << (k & 7); n++; }
    }
    return n;
  };
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  M.fogEncode = function (f) {
    let s = '';
    for (let i = 0; i < f.length; i += 3) {
      const a = f[i], b = i + 1 < f.length ? f[i + 1] : 0, c = i + 2 < f.length ? f[i + 2] : 0, v = (a << 16) | (b << 8) | c;
      s += B64[(v >> 18) & 63] + B64[(v >> 12) & 63] + B64[(v >> 6) & 63] + B64[v & 63];
    }
    return s;
  };
  M.fogDecode = function (s) {
    const f = M.fogNew();
    if (typeof s !== 'string') return f;
    for (let i = 0, o = 0; i + 3 < s.length && o < f.length; i += 4) {
      const v = (B64.indexOf(s[i]) << 18) | (B64.indexOf(s[i + 1]) << 12) | (B64.indexOf(s[i + 2]) << 6) | B64.indexOf(s[i + 3]);
      if (v < 0) break;
      f[o++] = (v >> 16) & 255; if (o < f.length) f[o++] = (v >> 8) & 255; if (o < f.length) f[o++] = v & 255;
    }
    return f;
  };

  // =====================================================================
  // landmarks (zones, island names, invented markets) and piers
  // =====================================================================
  const ICON = {
    airport: ['#9ad1ff', '✈'], aerd: ['#ff9b4d', '◆'], launchpad: ['#ff9b4d', '▲'], port: ['#5fd0c6', '⚓'], industry: ['#d4a017', 'M'],
    hospital: ['#ff5a5a', '+'], armory: ['#ffcc4d', 'A'], garage: ['#6fc3ff', 'G'], safehouse: ['#9fd356', 'S'],
    shop: ['#f78fd0', '$'], helipad: ['#e0e0e0', 'H'], army: ['#b5c46a', '★'], village: ['#e8c48a', '⌂'],
    beach: ['#ffe08a', '☀'], runway: ['#cfd6dc', '='], pier: ['#7fd0ff', '⚓'],
  };
  M.ICON = ICON;
  const SHOPS = [ // [island, fx, fz, English, Bangla]
    ['city', 0.16, 0.1, 'Shapla Bazar', 'শাপলা বাজার'],
    ['city', -0.14, -0.13, 'Chattogram New Market', 'চট্টগ্রাম নিউ মার্কেট'],
    ['city', 0.36, 0.3, 'Kathal Chattar tea stalls', 'কাঁঠাল চত্বর চায়ের দোকান'],
    ['port', 0.3, -0.38, 'Khulna fish market', 'খুলনা মাছ বাজার'],
    ['village', -0.22, 0.2, 'Barishal haat', 'বরিশাল হাট'],
    ['beach', 0.24, -0.32, 'Padma ghat snack stalls', 'পদ্মা ঘাটের খাবারের দোকান'],
    ['airport', 0.12, 0.14, 'Dhaka duty free', 'ঢাকা ডিউটি ফ্রি'],
  ];
  M.landmarks = [];
  M.addLandmark = function (l) {
    if (!l || !l.id || M.landmarks.some(o => o.id === l.id)) return null;
    l.r = l.r || 40; M.landmarks.push(l); return l;
  };
  for (const z of I.zones) {
    if (!ICON[z.kind] || z.kind === 'runway') continue;
    M.addLandmark({ id: z.id, kind: z.kind === 'garage' && z.island !== 'city' && z.island !== 'army' ? 'pier' : z.kind, x: z.x, z: z.z, r: Math.min(z.r + 30, 160), name: z.name, bn: z.bn, island: z.island, major: z.r >= 200 });
  }
  function snapToRoad(x, z, island) { // nearest road vertex on the same island (pure, no graph needed)
    let best = [x, z], bd = 1e9;
    for (const r of I.roads) if (r.island === island) for (const p of r.pts) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; best = p; } }
    return bd < 120 ? best : [x, z];
  }
  SHOPS.forEach(([il, fx, fz, name, bn], i) => {
    const isl = I.byId[il], p = snapToRoad(isl.x + fx * isl.R, isl.z + fz * isl.R, il);
    M.addLandmark({ id: 'shop-' + i, kind: 'shop', x: Math.round(p[0] + 8), z: Math.round(p[1] + 8), r: 45, name, bn, island: il });
  });
  // piers: from each boat ghat straight out to open water
  M.piers = [];
  for (const l of M.landmarks) {
    if (l.kind !== 'pier') continue;
    let best = null;
    for (let a = 0; a < 16; a++) {
      const dx = Math.cos(a / 16 * Math.PI * 2), dz = Math.sin(a / 16 * Math.PI * 2);
      for (let d = 5; d < 320; d += 5) if (I.heightAt(l.x + dx * d, l.z + dz * d) < -0.6) { if (!best || d < best[0]) best = [d, dx, dz]; break; }
    }
    if (best) M.piers.push([l.x + best[1] * (best[0] - 12), l.z + best[2] * (best[0] - 12), l.x + best[1] * (best[0] + 26), l.z + best[2] * (best[0] + 26)]);
  }
  M.TURN_TEXT = {
    left: ['বামে ঘুরুন', 'Turn left'], right: ['ডানে ঘুরুন', 'Turn right'], 'sharp-left': ['তীক্ষ্ণ বামে', 'Sharp left'],
    'sharp-right': ['তীক্ষ্ণ ডানে', 'Sharp right'], uturn: ['ঘুরে যান', 'Make a U-turn'], boat: ['নৌকা নিন', 'Take a boat across'],
    arrive: ['গন্তব্য', 'Destination'], off: ['রাস্তায় ফিরুন', 'Head to the route'],
  };

  if (typeof root.THREE === 'undefined' || !root.document) return; // node: data and maths only

  // =====================================================================
  // runtime (browser)
  // =====================================================================
  const THREE = root.THREE;
  const $ = (id) => document.getElementById(id);
  I.hooks = I.hooks || [];
  const SAVE = 'fsg.vanguard.islands.map';
  const FONT = "Rajdhani, 'Noto Sans Bengali', sans-serif";
  const S = M.state = { open: false, wp: null, route: null, idx: 0, offT: 0, fog: null, seen: {}, dirty: false, saveT: 0, fogT: 0,
    range: 300, view: null, base: null, baseReady: false, mesh: null, meshAt: null, toastQ: [], toastT: 0, hint: '' };

  if (!$('isMapCss')) {
    const st = document.createElement('style'); st.id = 'isMapCss';
    st.textContent = [
      '#isMap{position:fixed;inset:0;z-index:60;background:#0b1a22;display:none;touch-action:none;user-select:none;font-family:' + FONT + '}',
      'body.mapopen #isMap{display:block} body.mapopen #pause{display:none!important}',
      '#isMap canvas{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair}',
      '#isMap .top{position:absolute;left:0;right:0;top:0;padding:12px 18px;display:flex;gap:14px;align-items:center;background:linear-gradient(#000a,#0000);color:#e8eef2;pointer-events:none}',
      '#isMap .top b{font-size:22px;letter-spacing:2px} #isMap .top span{opacity:.75;font-size:14px}',
      '#isMap .btns{position:absolute;right:14px;top:10px;display:flex;gap:8px}',
      '#isMap button{font:600 15px ' + FONT + ';color:#fff;background:#0009;border:1px solid #fff4;border-radius:6px;padding:7px 12px;cursor:pointer}',
      '#isMap .legend{position:absolute;left:14px;bottom:14px;background:#000a;border-radius:8px;padding:8px 10px;color:#dfe7ea;font-size:13px;line-height:19px;pointer-events:none}',
      '#isMap .legend i{display:inline-block;width:16px;text-align:center;font-style:normal;font-weight:700;margin-right:4px}',
      '#isMap .info{position:absolute;right:14px;bottom:14px;background:#000a;border-radius:8px;padding:8px 12px;color:#ffe9a6;font-size:16px;pointer-events:none}',
      '#isGps{position:absolute;left:22px;top:228px;min-width:150px;max-width:230px;background:rgba(8,20,28,.78);border-left:3px solid #4fe3ff;border-radius:6px;padding:6px 10px;color:#eaf6ff;font:600 15px ' + FONT + ';display:none}',
      '#isGps .d{font-size:22px;color:#4fe3ff} #isGps .a{font-size:26px;float:left;margin-right:8px;line-height:44px} #isGps .s{opacity:.75;font-size:12px}',
      'body.islands #isGps.on{display:block} body.touch #isGps{left:10px;top:140px;transform:scale(.8);transform-origin:0 0}',
      '#isToast{position:absolute;left:50%;top:18%;transform:translateX(-50%);text-align:center;color:#fff;font-family:' + FONT + ';opacity:0;transition:opacity .5s;pointer-events:none}',
      '#isToast.show{opacity:1} #isToast .k{font-size:13px;letter-spacing:3px;color:#ffcc4d} #isToast .b{font-size:30px;font-weight:700} #isToast .e{font-size:18px;opacity:.85}',
      'body.islands.touch #radarWrap{pointer-events:auto}',
    ].join('\n');
    document.head.appendChild(st);
  }

  // ---------- base map image (terrain shading), built once in slices ----------
  function buildBase(size, done) {
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(size, size), d = img.data;
    const mpp = (B.x1 - B.x0) / size;
    let row = 0;
    const H = new Float32Array(size + 1), Hn = new Float32Array(size + 1);
    for (let i = 0; i <= size; i++) H[i] = I.heightAt(B.x0 + i * mpp, B.z0);
    const slice = () => {
      const t0 = performance.now();
      while (row < size && performance.now() - t0 < 4) { // 4 ms slices between frames (the game is running)
        const z = B.z0 + (row + 1) * mpp;
        for (let i = 0; i <= size; i++) Hn[i] = I.heightAt(B.x0 + i * mpp, z);
        for (let i = 0; i < size; i++) {
          const h = H[i], o = (row * size + i) * 4;
          let r, g, b;
          if (h < 0) { // sea: lighter on the shelf
            const t = clamp(-h / 30, 0, 1);
            r = 40 - 26 * t; g = 92 - 52 * t; b = 112 - 40 * t;
          } else {
            const shade = clamp(1 + ((H[i + 1] - h) - (Hn[i] - h)) * 0.6 / mpp * 4, 0.55, 1.35);
            if (h < 1.6) { r = 196; g = 182; b = 132; } // sand
            else if (h < 30) { r = 104 + h; g = 128 + h * 0.5; b = 78; }
            else { const t = clamp((h - 30) / 80, 0, 1); r = 88 + 40 * t; g = 112 + 10 * t; b = 72 + 30 * t; }
            r *= shade; g *= shade; b *= shade;
          }
          d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
        }
        H.set(Hn); row++;
      }
      if (row < size) setTimeout(slice, 16);
      else {
        ctx.putImageData(img, 0, 0);
        // paved pads (city, port, airport apron) as a grey wash
        ctx.save(); ctx.scale(1 / mpp, 1 / mpp); ctx.translate(-B.x0, -B.z0);
        for (const isl of I.ISLANDS) for (const pd of isl.pads) {
          ctx.fillStyle = pd.paint === 'runway' ? 'rgba(60,62,64,.85)' : 'rgba(150,150,146,.45)';
          if (pd.r) { ctx.beginPath(); ctx.arc(pd.x, pd.z, pd.r, 0, Math.PI * 2); ctx.fill(); } else if (pd.x0 !== undefined) ctx.fillRect(pd.x0, pd.z0, pd.x1 - pd.x0, pd.z1 - pd.z0);
        }
        ctx.strokeStyle = 'rgba(230,240,240,.5)'; ctx.lineWidth = mpp * 0.8;
        for (const isl of I.ISLANDS) { const pts = I.coast(isl, 160); ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.stroke(); }
        ctx.restore();
        done(cv);
      }
    };
    slice();
  }

  // ---------- shared vector drawing (world coordinates, px = metres * k) ----------
  function roadBounds(r) {
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const q of r.pts) { x0 = Math.min(x0, q[0]); z0 = Math.min(z0, q[1]); x1 = Math.max(x1, q[0]); z1 = Math.max(z1, q[1]); }
    return [x0, z0, x1, z1, r.width || 0];
  }
  function drawRoads(c, k, cx, cz, reach) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const pass of [0, 1]) {
      c.strokeStyle = pass ? '#d9d4c4' : 'rgba(30,30,28,.85)';
      for (const r of I.roads) {
        if (reach) {
          const a = r.pts[0], b = r.pts[r.pts.length - 1];
          if (Math.min(Math.hypot(a[0] - cx, a[1] - cz), Math.hypot(b[0] - cx, b[1] - cz)) > reach + 1500) continue;
          // the road's bounds (+ its widest line) miss the drawn square: nothing of it would show
          const bb = r._bb || (r._bb = roadBounds(r)), m = bb[4] + 4 / k;
          if (bb[0] - m > cx + reach || bb[2] + m < cx - reach || bb[1] - m > cz + reach || bb[3] + m < cz - reach) continue;
        }
        const w = Math.max(r.width, (r.kind === 'avenue' ? 2.6 : 1.8) / k);
        c.lineWidth = pass ? w * 0.55 : w + 1.5 / k;
        c.beginPath(); c.moveTo(r.pts[0][0], r.pts[0][1]); for (const q of r.pts) c.lineTo(q[0], q[1]); c.stroke();
      }
      for (const br of I.BRIDGES) {
        c.lineWidth = Math.max(br.w, 3 / k) * (pass ? 0.6 : 1) + (pass ? 0 : 2 / k);
        c.strokeStyle = pass ? '#efe6c8' : 'rgba(20,20,20,.9)';
        c.beginPath();
        if (br.axis === 'x') { c.moveTo(br.a, br.c); c.lineTo(br.b, br.c); } else { c.moveTo(br.c, br.a); c.lineTo(br.c, br.b); }
        c.stroke();
      }
    }
    c.strokeStyle = '#8a6a44'; c.lineWidth = Math.max(4, 2.5 / k);
    for (const p of M.piers) { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.stroke(); }
  }
  function drawBuildings(c, cx, cz, reach) {
    const L = VG.Buildings && VG.Buildings.list; if (!L || !L.length) return;
    c.fillStyle = 'rgba(66,70,78,.9)';
    for (const b of L) {
      const r = b.rect; if (!r) continue;
      if (reach && (Math.abs(r.x0 - cx) > reach * 1.5 || Math.abs(r.z0 - cz) > reach * 1.5)) continue;
      c.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0);
    }
  }
  function drawRoute(c, k, from) {
    const r = S.route; if (!r) return;
    const P = r.pts, i0 = Math.max(0, from || 0);
    for (const pass of [0, 1]) {
      c.lineWidth = (pass ? 3 : 9) / k; c.strokeStyle = pass ? '#7ff3ff' : 'rgba(40,200,255,.35)';
      c.setLineDash(pass ? [] : []);
      c.beginPath(); c.moveTo(P[i0][0], P[i0][1]);
      for (let i = i0 + 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]);
      c.stroke();
    }
    // sea legs dashed on top
    c.setLineDash([8 / k, 6 / k]); c.strokeStyle = '#ffffff'; c.lineWidth = 2 / k;
    for (let i = i0; i < P.length - 1; i++) if (r.kinds[i] === 'sea') { c.beginPath(); c.moveTo(P[i][0], P[i][1]); c.lineTo(P[i + 1][0], P[i + 1][1]); c.stroke(); }
    c.setLineDash([]);
  }
  function icon(c, kind, px, py, size, dim) {
    const ic = ICON[kind] || ['#fff', '?'];
    c.fillStyle = dim ? 'rgba(20,20,20,.55)' : 'rgba(0,0,0,.7)'; c.beginPath(); c.arc(px, py, size, 0, Math.PI * 2); c.fill();
    c.lineWidth = 1.5; c.strokeStyle = dim ? 'rgba(255,255,255,.25)' : ic[0]; c.stroke();
    c.fillStyle = dim ? 'rgba(255,255,255,.4)' : ic[0]; c.font = '700 ' + Math.round(size * 1.25) + 'px ' + FONT;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ic[1], px, py + 1);
  }
  // a landmark icon drawn once into a small canvas (2x for sharpness), redrawn after web fonts finish loading
  const sprites = new Map();
  let spritesFonts = false;
  function iconSprite(kind, size, dim) {
    if (!spritesFonts && document.fonts && document.fonts.ready) { spritesFonts = true; document.fonts.ready.then(() => sprites.clear()).catch(() => {}); }
    const key = kind + '|' + size + '|' + (dim ? 1 : 0);
    let cv = sprites.get(key);
    if (!cv) {
      const half = size + 2;
      cv = document.createElement('canvas'); cv.width = cv.height = half * 4; cv.half = half;
      const x = cv.getContext('2d'); x.scale(2, 2); icon(x, kind, half, half, size, dim);
      sprites.set(key, cv);
    }
    return cv;
  }
  function pin(c, px, py) {
    c.fillStyle = '#ff4fa3'; c.strokeStyle = '#fff'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(px, py); c.arc(px, py - 16, 8, Math.PI * 0.8, Math.PI * 2.2); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py - 16, 3, 0, Math.PI * 2); c.fill();
  }
  const posOf = (G) => { const v = G.driving; return v ? [v.pos.x, v.pos.z] : [G.player.pos.x, G.player.pos.z]; };

  // ---------- minimap (rotating, zooms out with speed) ----------
  // The ground, buildings and roads don't change, so they are drawn once into a north-up layer around the player
  // (~3000 canvas calls) and each frame only rotates that layer in with one drawImage; it is drawn again when the
  // player has moved about half the view or the zoom changed by more than ~12 %. Extras marked .static (building
  // footprints) go into the layer too; the route, vehicles, aircraft, icons and the arrow are drawn every frame.
  const baseRadar = I.drawRadar;
  const LAYER_PX = 512;
  function radarLayer(G, cx, cz, k) {
    const range = S.range;
    let L = S.layer;
    if (!L) {
      const cv = document.createElement('canvas'); cv.width = cv.height = LAYER_PX;
      L = S.layer = { cv, ctx: cv.getContext('2d'), cx: 1e9, cz: 1e9, cover: 0, range: 0, k: 0, builds: 0 };
    }
    if (Math.max(Math.abs(cx - L.cx), Math.abs(cz - L.cz)) + range * 1.02 <= L.cover && range < L.range * 1.12 && range > L.range * 0.88) return L;
    const cover = range * 1.6, c = L.ctx, px = LAYER_PX / (2 * cover);
    L.cx = cx; L.cz = cz; L.cover = cover; L.range = range; L.k = k; L.builds++;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, LAYER_PX, LAYER_PX);
    c.save();
    c.scale(px, px); c.translate(-(cx - cover), -(cz - cover));
    const sz = S.base.width, mpp = (B.x1 - B.x0) / sz;
    const sx = clamp((cx - cover - B.x0) / mpp, 0, sz - 1), sy = clamp((cz - cover - B.z0) / mpp, 0, sz - 1);
    const sw = clamp(cover * 2 / mpp, 1, sz - sx), sh = clamp(cover * 2 / mpp, 1, sz - sy);
    c.drawImage(S.base, sx, sy, sw, sh, B.x0 + sx * mpp, B.z0 + sy * mpp, sw * mpp, sh * mpp);
    drawBuildings(c, cx, cz, cover);
    drawRoads(c, k, cx, cz, cover);
    for (const f of I.radarExtra || []) if (f.static) VG.safe('radar', () => f(c, G, k, cx, cz, cover));
    c.restore();
    return L;
  }
  function myRadar(c, G, R) {
    if (!S.baseReady) return baseRadar(c, G, R);
    const p = G.player, dv = G.driving, yaw = p.yaw;
    const [cx, cz] = posOf(G);
    const spd = dv ? Math.hypot(dv.vx || 0, dv.vz || 0) || Math.abs(dv.speed || 0) : Math.hypot(p.vel.x, p.vel.z);
    S.range += (clamp(260 + spd * 11, 260, 820) - S.range) * 0.04;
    const k = R / S.range;
    c.save();
    c.beginPath(); c.arc(R, R, R - 1, 0, Math.PI * 2); c.clip();
    c.fillStyle = '#10303c'; c.fillRect(0, 0, 2 * R, 2 * R);
    c.translate(R, R); c.rotate(yaw); c.scale(k, k); c.translate(-cx, -cz);
    const L = radarLayer(G, cx, cz, k);
    c.drawImage(L.cv, L.cx - L.cover, L.cz - L.cover, L.cover * 2, L.cover * 2);
    drawRoute(c, k, S.idx);
    for (const f of I.radarExtra || []) if (!f.static) VG.safe('radar', () => f(c, G, k));
    // icons stay upright: drawn in radar pixels (the clip stays), from pre-drawn sprites
    c.setTransform(1, 0, 0, 1, 0, 0);
    const co = Math.cos(yaw), si = Math.sin(yaw);
    const sx = (x, z) => R + ((x - cx) * co - (z - cz) * si) * k, sy = (x, z) => R + ((x - cx) * si + (z - cz) * co) * k;
    const lim2 = S.range * 1.15 * S.range * 1.15;
    for (const l of M.landmarks) {
      if ((l.x - cx) * (l.x - cx) + (l.z - cz) * (l.z - cz) > lim2 || l.major) continue;
      const sp = iconSprite(l.kind, 7, !S.seen[l.id]);
      c.drawImage(sp, sx(l.x, l.z) - sp.half, sy(l.x, l.z) - sp.half, sp.half * 2, sp.half * 2);
    }
    if (S.wp) {
      const dx = S.wp[0] - cx, dz = S.wp[1] - cz, d = Math.hypot(dx, dz), lim = S.range * 0.9;
      const wx = d > lim ? cx + dx / d * lim : S.wp[0], wz = d > lim ? cz + dz / d * lim : S.wp[1];
      pin(c, sx(wx, wz), sy(wx, wz));
    }
    c.restore();
    // north marker on the rim
    c.save(); c.translate(R, R); c.rotate(yaw);
    c.fillStyle = '#fff'; c.font = '700 13px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.translate(0, -(R - 11)); c.rotate(-yaw); c.fillText('N', 0, 0); c.restore();
    c.fillStyle = '#ffcc4d';
    c.beginPath(); c.moveTo(R, R - 8); c.lineTo(R + 6, R + 6); c.lineTo(R, R + 2); c.lineTo(R - 6, R + 6); c.closePath(); c.fill();
  }
  I.drawRadar = function (c, G, R) {
    try { myRadar(c, G, R); } catch (e) { console.error('[map radar]', e); try { c.restore(); } catch (_) { /* */ } baseRadar(c, G, R); }
  };

  // ---------- full map ----------
  let root2 = null, cv = null, ctx = null, infoEl = null;
  function ensureDom() {
    if (root2) return;
    root2 = document.createElement('div'); root2.id = 'isMap';
    root2.innerHTML = '<canvas></canvas><div class="top"><b>নীল সাগর · NIL SAGAR</b><span>Drag to pan · wheel or pinch to zoom · click to set a waypoint · right-click clears · M / Esc closes</span></div>'
      + '<div class="btns"><button data-a="me">◎ Me</button><button data-a="clear">✕ Waypoint</button><button data-a="close">Close [M]</button></div>'
      + '<div class="legend">' + [['hospital', 'Hospital · হাসপাতাল'], ['armory', 'Armory · অস্ত্রাগার'], ['garage', 'Garage · গ্যারেজ'], ['safehouse', 'Safehouse · নিরাপদ ঘর'],
        ['shop', 'Shops · দোকান'], ['pier', 'Ghat, boats · নৌকা ঘাট'], ['airport', 'Airport · বিমানবন্দর'], ['aerd', 'AERD · এআরডি']].map(([k, t]) => '<div><i style="color:' + ICON[k][0] + '">' + ICON[k][1] + '</i>' + t + '</div>').join('') + '</div>'
      + '<div class="info"></div>';
    document.body.appendChild(root2);
    cv = root2.querySelector('canvas'); ctx = cv.getContext('2d'); infoEl = root2.querySelector('.info');
    root2.querySelector('.btns').addEventListener('click', (e) => {
      const a = e.target.dataset && e.target.dataset.a;
      if (a === 'close') M.close(); else if (a === 'clear') { M.clearWaypoint(); draw(); } else if (a === 'me') { const p = posOf(VG.Game); S.view.cx = p[0]; S.view.cz = p[1]; S.view.s = Math.max(S.view.s, 0.6); draw(); }
    });
    // pointer input: pan, pinch, tap
    const pts = new Map(); let tap = null, pinch = null;
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) tap = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, btn: e.button };
      else { tap = null; const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: S.view.s }; }
    });
    cv.addEventListener('pointermove', (e) => {
      const prev = pts.get(e.pointerId); if (!prev) return;
      const dx = e.clientX - prev[0], dy = e.clientY - prev[1];
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) {
        if (tap) tap.moved += Math.abs(dx) + Math.abs(dy);
        S.view.cx -= dx / S.view.s; S.view.cz -= dy / S.view.s; draw();
      } else if (pinch && pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, pinch.s * d / pinch.d / S.view.s);
      }
    });
    const up = (e) => {
      pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
      if (tap && pts.size === 0 && tap.moved < 8 && tap.btn === 0) {
        const w = screenToWorld(e.clientX, e.clientY);
        const wp = S.wp && worldToScreen(S.wp[0], S.wp[1]);
        if (wp && Math.hypot(wp[0] - e.clientX, wp[1] - e.clientY + 14) < 16) M.clearWaypoint(); else M.setWaypoint(w[0], w[1]);
        draw();
      }
      tap = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); zoomAt(e.clientX, e.clientY, Math.pow(1.0015, -e.deltaY)); }, { passive: false });
    cv.addEventListener('contextmenu', (e) => { e.preventDefault(); M.clearWaypoint(); draw(); });
    addEventListener('resize', () => { if (S.open) draw(); });
  }
  function screenToWorld(x, y) { const v = S.view; return [v.cx + (x - innerWidth / 2) / v.s, v.cz + (y - innerHeight / 2) / v.s]; }
  function worldToScreen(x, z) { const v = S.view; return [innerWidth / 2 + (x - v.cx) * v.s, innerHeight / 2 + (z - v.cz) * v.s]; }
  M.worldToScreen = (x, z) => worldToScreen(x, z);
  function zoomAt(x, y, f) {
    const v = S.view, w = screenToWorld(x, y);
    v.s = clamp(v.s * f, Math.min(innerWidth, innerHeight) / 6000, 4);
    v.cx = w[0] - (x - innerWidth / 2) / v.s; v.cz = w[1] - (y - innerHeight / 2) / v.s;
    draw();
  }
  let fogCv = null;
  function fogCanvas() {
    if (!fogCv) { fogCv = document.createElement('canvas'); fogCv.width = fogCv.height = M.FOG_N; }
    const fc = fogCv.getContext('2d'), img = fc.createImageData(M.FOG_N, M.FOG_N);
    for (let j = 0; j < M.FOG_N; j++) for (let i = 0; i < M.FOG_N; i++) {
      const o = (j * M.FOG_N + i) * 4; img.data[o] = 6; img.data[o + 1] = 14; img.data[o + 2] = 20;
      img.data[o + 3] = M.fogCell(S.fog, i, j) ? 0 : 150;
    }
    fc.putImageData(img, 0, 0);
    return fogCv;
  }
  function draw() {
    if (!S.open || !ctx) return;
    const G = VG.Game, dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const v = S.view, k = v.s;
    const c = ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#0d2530'; c.fillRect(0, 0, W, H);
    c.save();
    c.translate(W / 2, H / 2); c.scale(k, k); c.translate(-v.cx, -v.cz);
    c.imageSmoothingEnabled = true;
    if (S.base) c.drawImage(S.base, B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
    if (k > 0.2) drawBuildings(c, 0, 0, 0);
    drawRoads(c, k, 0, 0, 0);
    c.drawImage(fogCanvas(), B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
    drawRoute(c, k, 0);
    // vehicles
    const V = VG.Vehicles;
    if (V && V.list) for (const veh of V.list) {
      if (veh === G.driving) continue;
      if (veh.spec && veh.spec.boat) { // boats and ships: a small hull pointing the way it faces, outlined
        const sz = (veh.spec.ship ? 9 : 6) / k, fx = -Math.sin(veh.yaw) * sz, fz = -Math.cos(veh.yaw) * sz, rx = -fz * 0.5, rz = fx * 0.5;
        c.beginPath(); c.moveTo(veh.pos.x + fx, veh.pos.z + fz); c.lineTo(veh.pos.x - fx * 0.8 + rx, veh.pos.z - fz * 0.8 + rz); c.lineTo(veh.pos.x - fx * 0.8 - rx, veh.pos.z - fz * 0.8 - rz); c.closePath();
        c.fillStyle = '#7fd0ff'; c.fill(); c.lineWidth = 1.5 / k; c.strokeStyle = '#06222c'; c.stroke();
        continue;
      }
      c.fillStyle = '#f2f2f2';
      c.fillRect(veh.pos.x - 3 / k, veh.pos.z - 3 / k, 6 / k, 6 / k);
    }
    c.restore();
    // island names
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const isl of I.ISLANDS) {
      const [x, y] = worldToScreen(isl.x, isl.z - isl.R * 0.62);
      if (y < 64 || y > H - 30 || x < -200 || x > W + 200) continue;
      c.font = '700 ' + clamp(Math.round(k * 60), 14, 30) + 'px ' + FONT; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.65)'; c.fillStyle = '#fff';
      c.strokeText(isl.bn, x, y); c.fillText(isl.bn, x, y);
      c.font = '600 ' + clamp(Math.round(k * 40), 11, 20) + 'px ' + FONT; c.fillStyle = '#d6e4ea';
      c.strokeText(isl.name.toUpperCase(), x, y + clamp(k * 50, 14, 26)); c.fillText(isl.name.toUpperCase(), x, y + clamp(k * 50, 14, 26));
    }
    // landmarks (names once discovered and zoomed in enough)
    for (const l of M.landmarks) {
      const [x, y] = worldToScreen(l.x, l.z);
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      const seen = !!S.seen[l.id];
      if (l.major && k < 0.35) continue;
      icon(c, l.kind, x, y, 9, !seen);
      if (seen && (k > 0.32 || l.major)) {
        c.textAlign = 'left'; c.font = '700 13px ' + FONT; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.fillStyle = '#fff';
        c.strokeText(l.bn, x + 13, y - 6); c.fillText(l.bn, x + 13, y - 6);
        c.font = '600 11px ' + FONT; c.fillStyle = '#cfe0e6';
        c.strokeText(l.name, x + 13, y + 8); c.fillText(l.name, x + 13, y + 8);
        c.textAlign = 'center';
      }
    }
    if (S.wp) { const [x, y] = worldToScreen(S.wp[0], S.wp[1]); pin(c, x, y); }
    // player arrow
    const [px, pz] = posOf(G), [sx, sy] = worldToScreen(px, pz);
    c.save(); c.translate(sx, sy); c.rotate(-G.player.yaw);
    c.fillStyle = '#ffcc4d'; c.strokeStyle = '#000'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, -12); c.lineTo(9, 9); c.lineTo(0, 4); c.lineTo(-9, 9); c.closePath(); c.stroke(); c.fill(); c.restore();
    // scale bar
    const m = [50, 100, 250, 500, 1000, 2000].find(q => q * k > 70) || 2000;
    c.fillStyle = '#fff'; c.fillRect(W - 30 - m * k, H - 64, m * k, 3);
    c.font = '600 12px ' + FONT; c.textAlign = 'right'; c.fillText(m >= 1000 ? m / 1000 + ' km' : m + ' m', W - 30, H - 74);
    infoEl.textContent = S.route ? 'Route ' + fmtDist(S.route.len) + (S.route.kinds.includes('sea') ? ' · needs a boat' : '') : 'No waypoint';
  }
  M.draw = draw;
  const fmtDist = (d) => d >= 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 10) * 10 + ' m';

  M.open = function () {
    const G = VG.Game;
    if (!I.active || !G || !G.running || G.ended || S.open) return;
    ensureDom();
    S.open = true; document.body.classList.add('mapopen');
    if (!S.view) S.view = { cx: 0, cz: -300, s: Math.min(innerWidth, innerHeight) / 4600 };
    const p = posOf(G); // first time: the whole archipelago leaning toward you; later: centred on you, same zoom
    if (!S.view.moved) { S.view.cx = p[0] * 0.5; S.view.cz = p[1] * 0.5; } else { S.view.cx = p[0]; S.view.cz = p[1]; }
    if (document.pointerLockElement) document.exitPointerLock(); // pointerlockchange pauses the game
    if (!G.paused) G.setPaused(true);
    draw();
  };
  M.close = function () {
    const G = VG.Game;
    if (!S.open) return;
    S.open = false; S.view.moved = true; document.body.classList.remove('mapopen');
    if (G && G.running) { G.setPaused(false); if (!G.touch && !G.noLock) G.requestLock(); }
  };
  M.toggle = () => (S.open ? M.close() : M.open());
  addEventListener('keydown', (e) => {
    const G = VG.Game;
    if (!I.active || !G || !G.running) return;
    if (e.code === 'KeyM' && !e.repeat && (S.open || !G.paused)) { e.preventDefault(); M.toggle(); }
    else if (e.code === 'Escape' && S.open) { e.preventDefault(); M.close(); }
  });

  // ---------- waypoint and route ----------
  M.setWaypoint = function (x, z) {
    x = clamp(x, B.x0 + 30, B.x1 - 30); z = clamp(z, B.z0 + 30, B.z1 - 30);
    S.wp = [x, z]; reroute(); save(true);
  };
  M.clearWaypoint = function () { S.wp = null; S.route = null; S.idx = 0; S.meshAt = null; if (S.mesh) S.mesh.visible = false; gpsPanel(null); save(true); };
  function reroute() {
    const G = VG.Game; if (!S.wp || !G || !G.player) return;
    const p = posOf(G);
    S.route = M.route(p[0], p[1], S.wp[0], S.wp[1]); S.idx = 0; S.offT = 0; S.meshAt = null;
  }
  M.reroute = reroute;

  // ---------- in-world route: a glowing chevron ribbon over the next stretch ----------
  const SEG = 90, STEP = 3, HALF = 1.3;
  let chevTex = null;
  function chevrons() {
    if (chevTex) return chevTex;
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 64, 0);
    gr.addColorStop(0, 'rgba(40,200,255,0)'); gr.addColorStop(0.25, 'rgba(40,200,255,.55)'); gr.addColorStop(0.75, 'rgba(40,200,255,.55)'); gr.addColorStop(1, 'rgba(40,200,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    x.strokeStyle = 'rgba(220,255,255,1)'; x.lineWidth = 9; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(16, 46); x.lineTo(32, 22); x.lineTo(48, 46); x.stroke();
    chevTex = new THREE.CanvasTexture(c); chevTex.wrapS = chevTex.wrapT = THREE.RepeatWrapping;
    if (THREE.SRGBColorSpace) chevTex.colorSpace = THREE.SRGBColorSpace;
    return chevTex;
  }
  function makeMesh(scene) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 2 * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 2 * 2), 2));
    const idx = [];
    for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    g.setIndex(idx);
    const m = new THREE.MeshBasicMaterial({ map: chevrons(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'isGpsRoute'; mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.visible = false;
    scene.add(mesh); return mesh;
  }
  function updateMesh(px, pz) {
    const r = S.route, mesh = S.mesh; if (!mesh) return;
    if (!r) { mesh.visible = false; return; }
    const pos = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv;
    // walk the route from the player's projection
    const P = r.pts; let i = S.idx, a = P[i], b = P[i + 1];
    const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez) || 1;
    let t = clamp(((px - a[0]) * ex + (pz - a[1]) * ez) / (L * L), 0, 1) * L, along = 0, n = 0;
    let last = null;
    for (; n <= SEG; n++) {
      while (i < P.length - 1 && t > Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])) { t -= Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); i++; }
      if (i >= P.length - 1) { i = P.length - 2; t = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); }
      const q0 = P[i], q1 = P[i + 1], sl = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1;
      const dx = (q1[0] - q0[0]) / sl, dz = (q1[1] - q0[1]) / sl;
      const x = q0[0] + dx * t, z = q0[1] + dz * t;
      const y = Math.max(I.groundAt(x, z), 0) + 0.32;
      pos.setXYZ(n * 2, x - dz * HALF, y, z + dx * HALF); pos.setXYZ(n * 2 + 1, x + dz * HALF, y, z - dx * HALF);
      uv.setXY(n * 2, 0, along / (HALF * 2)); uv.setXY(n * 2 + 1, 1, along / (HALF * 2));
      const end = i === P.length - 2 && t >= sl - 0.01;
      last = n;
      if (end) break;
      t += STEP; along += STEP;
    }
    // collapse the unused tail onto the last point
    for (let m = last + 1; m <= SEG; m++) { pos.setXYZ(m * 2, pos.getX(last * 2), pos.getY(last * 2), pos.getZ(last * 2)); pos.setXYZ(m * 2 + 1, pos.getX(last * 2 + 1), pos.getY(last * 2 + 1), pos.getZ(last * 2 + 1)); uv.setXY(m * 2, 0, 0); uv.setXY(m * 2 + 1, 1, 0); }
    pos.needsUpdate = true; uv.needsUpdate = true;
    mesh.visible = true;
  }

  // ---------- GPS panel, toasts ----------
  let gpsEl = null, toastEl = null;
  const ARROW = { left: '↰', right: '↱', 'sharp-left': '↰', 'sharp-right': '↱', uturn: '↶', boat: '⛴', arrive: '⚑', off: '➜', straight: '↑' };
  function gpsPanel(turn, left) {
    if (!gpsEl) { gpsEl = document.createElement('div'); gpsEl.id = 'isGps'; ($('hud') || document.body).appendChild(gpsEl); }
    if (!turn) { gpsEl.classList.remove('on'); S.hint = ''; return; }
    const tx = M.TURN_TEXT[turn.dir] || ['', ''];
    const html = '<span class="a">' + (ARROW[turn.dir] || '↑') + '</span><div class="d">' + fmtDist(turn.dist) + '</div><div>' + tx[0] + '</div><div>' + tx[1] + '</div><div class="s">' + fmtDist(left) + ' to waypoint</div>';
    if (html !== S.hint) { gpsEl.innerHTML = html; S.hint = html; }
    gpsEl.classList.add('on');
  }
  function toast(k, bn, en) { S.toastQ.push([k, bn, en]); }
  function updateToast(dt) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.id = 'isToast'; ($('hud') || document.body).appendChild(toastEl); }
    if (S.toastT > 0) { S.toastT -= dt; if (S.toastT <= 0) toastEl.classList.remove('show'); return; }
    if (S.toastT > -0.6) { S.toastT -= dt; return; }
    const t = S.toastQ.shift(); if (!t) return;
    toastEl.innerHTML = '<div class="k">' + t[0] + '</div><div class="b">' + t[1] + '</div><div class="e">' + t[2] + '</div>';
    toastEl.classList.add('show'); S.toastT = 3.2;
  }

  // ---------- save ----------
  function load() {
    const G = VG.Game, sv = G && G.store ? G.store.get(SAVE, null) : null;
    S.fog = M.fogDecode(sv && sv.fog); S.seen = (sv && sv.seen) || {};
    S.wp = sv && Array.isArray(sv.wp) && isFinite(sv.wp[0]) ? sv.wp : null;
  }
  function save(now) {
    S.dirty = true;
    if (!now) return;
    const G = VG.Game; if (!G || !G.store || !S.fog) return;
    G.store.set(SAVE, { fog: M.fogEncode(S.fog), seen: S.seen, wp: S.wp }); S.dirty = false; S.saveT = 0;
  }

  // ---------- hook ----------
  I.hooks.push({
    name: 'map',
    start(w) {
      load();
      S.open = false; S.route = null; S.idx = 0; S.range = 300; S.toastQ = []; S.toastT = 0; S.meshAt = null;
      if (S.layer) S.layer.cover = 0; // the minimap layer is drawn again (this session's buildings)
      sprites.clear();
      S.mesh = makeMesh(w.scene);
      S.discT = 0;
      if (!S.base && !S.building) {
        S.building = true;
        buildBase(w.gfx > 0 ? 768 : 512, (cvs) => { S.base = cvs; S.baseReady = true; S.building = false; if (S.open) draw(); });
      }
      // the route graph (~30 ms in node, once a page) is built now, behind the loading banner: a timer 0.3 s
      // into the game made it a hitch in the first second of play
      M.graph();
      setTimeout(() => { if (I.active && S.wp) reroute(); }, 300);
      if (VG.Game && VG.Game.touch) {
        const rw = $('radarWrap');
        if (rw && !rw.dataset.map) { rw.dataset.map = '1'; rw.addEventListener('pointerdown', (e) => { if (I.active) { e.preventDefault(); M.toggle(); } }); }
      }
    },
    stop() {
      if (S.open) { S.open = false; document.body.classList.remove('mapopen'); }
      if (S.fog) save(true);
      S.mesh = null; S.route = null; gpsPanel(null);
      if (toastEl) toastEl.classList.remove('show');
    },
    tick(dt, real, G) {
      const [x, z] = posOf(G);
      // discovery
      S.discT -= real;
      if (S.discT <= 0) {
        S.discT = 0.5;
        if (M.fogReveal(S.fog, x, z, 180) > 0) save(false);
        for (const l of M.landmarks) {
          if (S.seen[l.id] || Math.hypot(l.x - x, l.z - z) > l.r + 40) continue;
          S.seen[l.id] = 1; save(false);
          toast(l.kind === 'shop' ? 'দোকান · SHOP FOUND' : 'নতুন স্থান · DISCOVERED', l.bn, l.name);
        }
        for (const isl of I.ISLANDS) {
          const id = 'isl-' + isl.id;
          if (!S.seen[id] && Math.hypot(isl.x - x, isl.z - z) < isl.R * 0.8) { S.seen[id] = 1; save(false); toast('দ্বীপ · ISLAND', isl.bn + (isl.roleBn ? ' · ' + isl.roleBn : ''), isl.name + (isl.role ? ' · ' + isl.role : '')); }
        }
      }
      S.saveT += real; if (S.dirty && S.saveT > 6) save(true);
      updateToast(real);
      // route
      if (S.wp && !S.route && G0) reroute();
      const r = S.route;
      if (!r) { gpsPanel(null); return; }
      const tr = M.track(r, x, z, S.idx);
      S.idx = tr.idx;
      if (tr.off > M.REROUTE_M) S.offT += real || dt || 0.016; else S.offT = 0;
      S.dbg = [Math.round(tr.off), +S.offT.toFixed(2), tr.idx];
      if (M.shouldReroute(tr.off, S.offT)) { reroute(); S.rerouted = (S.rerouted || 0) + 1; return; }
      if (Math.hypot(S.wp[0] - x, S.wp[1] - z) < 22) {
        toast('পৌঁছেছেন · ARRIVED', 'গন্তব্যে পৌঁছেছেন', 'You reached the waypoint'); M.clearWaypoint(); return;
      }
      const turn = tr.off > 25 ? { dir: 'off', dist: tr.off } : M.nextTurn(r, S.idx, x, z);
      gpsPanel(turn, tr.left);
      if (!S.meshAt || Math.hypot(S.meshAt[0] - x, S.meshAt[1] - z) > 6) { S.meshAt = [x, z]; updateMesh(x, z); }
      if (chevTex) chevTex.offset.y = (chevTex.offset.y - real * 0.9) % 1;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
