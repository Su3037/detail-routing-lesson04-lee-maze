// Detail Routing Lesson 04 domain model: Lee wavefront maze routing = breadth-first search on a finite,
// unweighted four-neighbour routing grid. Pure functions only (no DOM): shared by the page, the lab, the film
// timeline, the slides, the Try it panel, the Python result picture and the tests.
//
// Maze contract (docs/model-spec.md):
//   {id, nx, ny, start: [x, y], goal: [x, y], blocked?: [[x, y], ...], rects?: [[x, y, w, h], ...]}
//   Cells are integer (x, y) with 0 <= x < nx and 0 <= y < ny; y grows upward (routing convention).
//   A rectangle blocks x <= gx < x + w and y <= gy < y + h (half-open). `blocked` and `rects` are merged ONCE into
//   one explicit obstacle set; nothing else (no hidden global rectangle, no track usage) blocks a cell.
//   Moves: +x, -x, +y, -y (this order is the documented tie-break), unit cost, no diagonals, no wrap-around.
// Result statuses: invalid (bad grid / endpoint / obstacle data), blocked-endpoint, found, unreachable; a trace
// cut before its end is reported as partial (incomplete search), never as a result.

export const DIRS = [[1, 0, '+x'], [-1, 0, '-x'], [0, 1, '+y'], [0, -1, '-y']];
export const clone = v => JSON.parse(JSON.stringify(v));
export const key = (x, y) => `${x},${y}`;
export const unkey = k => k.split(',').map(Number);
export const cellStr = c => `(${c[0]}, ${c[1]})`;
const isInt = v => typeof v === 'number' && Number.isInteger(v);
const isCell = c => Array.isArray(c) && c.length === 2 && isInt(c[0]) && isInt(c[1]);
export const inBounds = (c, nx, ny) => c[0] >= 0 && c[0] < nx && c[1] >= 0 && c[1] < ny;
export const fmt = v => (v === null || v === undefined ? '—' : String(v));

/** The single explicit obstacle set: explicit cells plus rectangle cells (half-open), built once. */
export function obstacleSet(m) {
  const s = new Set();
  for (const c of m.blocked ?? []) if (isCell(c)) s.add(key(c[0], c[1]));
  for (const r of m.rects ?? []) {
    if (!Array.isArray(r) || r.length !== 4 || !r.every(isInt)) continue;
    const [x, y, w, h] = r;
    for (let gx = x; gx < x + w; gx++) for (let gy = y; gy < y + h; gy++) s.add(key(gx, gy));
  }
  return s;
}

/**
 * validate(maze) -> {ok, status, errors[], blocked: Set}
 * Bounds and occupancy are checked BEFORE any start == goal shortcut. status: 'ok' | 'invalid' | 'blocked-endpoint'.
 */
export function validate(m) {
  const errors = [];
  const err = (code, detail = {}) => errors.push({code, ...detail});
  if (!m || typeof m !== 'object') return {ok: false, status: 'invalid', errors: [{code: 'not-a-maze'}], blocked: new Set()};
  if (!isInt(m.nx) || !isInt(m.ny) || m.nx < 1 || m.ny < 1) err('grid', {nx: m.nx, ny: m.ny});
  for (const which of ['start', 'goal']) {
    const c = m[which];
    if (!isCell(c)) err('endpoint-type', {which, cell: c});
    else if (!errors.some(e => e.code === 'grid') && !inBounds(c, m.nx, m.ny)) err('endpoint-bounds', {which, cell: c});
  }
  for (const c of m.blocked ?? []) {
    if (!isCell(c)) { err('blocked-type', {cell: c}); continue; }
    if (!errors.some(e => e.code === 'grid') && !inBounds(c, m.nx, m.ny)) err('blocked-bounds', {cell: c});
  }
  for (const r of m.rects ?? []) {
    if (!Array.isArray(r) || r.length !== 4 || !r.every(isInt) || r[2] < 0 || r[3] < 0) err('rect-type', {rect: r});
  }
  if (m.blocked !== undefined && !Array.isArray(m.blocked)) err('blocked-type', {cell: m.blocked});
  if (errors.length) return {ok: false, status: 'invalid', errors, blocked: new Set()};
  const blocked = obstacleSet(m);
  const bad = ['start', 'goal'].filter(w => blocked.has(key(...m[w])));
  if (bad.length) return {ok: false, status: 'blocked-endpoint', errors: bad.map(w => ({code: 'endpoint-blocked', which: w, cell: m[w]})), blocked};
  return {ok: true, status: 'ok', errors: [], blocked};
}

// Pseudocode lines (1-based), shared by the lab, the film panel and the slides:
//  1 validate grid, endpoints and obstacles      2 if start or goal blocked: return blocked-endpoint
//  3 if start == goal: return [start]            4 queue = FIFO([start]); discovered = {start}; dist[start] = 0
//  5 while queue is not empty:                   6   cur = queue.pop_front()
//  7   if cur == goal: return traceback(parent)   8   for nb in neighbours4(cur) in +x, -x, +y, -y order:
//  9     if out of bounds / blocked / discovered: continue
// 10     discovered.add(nb); dist[nb] = dist[cur] + 1; parent[nb] = cur; queue.push_back(nb)
// 11 return no path
export const PSEUDO_LINES = 11;

/**
 * lee(maze, {trace}) -> the complete Lee/BFS run.
 * Efficient FIFO: one array plus a head index (no Array.shift). One predecessor per discovered cell; the path is
 * reconstructed once, after the goal is popped (stop convention: goal popped; docs/algorithm.md).
 * Events are compact records (no grid or queue copies); snapshotAt() replays them for any partial step.
 */
export function lee(m, {trace = true} = {}) {
  const v = validate(m);
  const ev = [];
  const push = e => { if (trace) ev.push(e); };
  const base = {status: null, path: null, steps: null, dist: {}, parent: {}, order: [], expanded: 0, discovered: 0, events: ev, errors: v.errors, nx: m?.nx, ny: m?.ny};
  push({op: 'validate', line: 1, ok: v.ok, status: v.status});
  if (v.status === 'invalid') { push({op: 'done', line: 1, status: 'invalid'}); return {...base, status: 'invalid'}; }
  if (v.status === 'blocked-endpoint') { push({op: 'done', line: 2, status: 'blocked-endpoint'}); return {...base, status: 'blocked-endpoint'}; }
  const {nx, ny} = m, blocked = v.blocked;
  const S = key(...m.start), G = key(...m.goal);
  if (S === G) {
    push({op: 'same', line: 3, cell: m.start});
    push({op: 'done', line: 3, status: 'found'});
    return {...base, status: 'found', path: [m.start.slice()], steps: 0, dist: {[S]: 0}, parent: {[S]: null}, order: [S], discovered: 1};
  }
  const queue = [S];
  let head = 0;
  const dist = {[S]: 0}, parent = {[S]: null}, order = [S];
  push({op: 'init', line: 4, cell: m.start});
  let expanded = 0;
  while (head < queue.length) {
    const ck = queue[head++];
    const cur = unkey(ck);
    push({op: 'pop', line: 6, cell: cur, d: dist[ck]});
    if (ck === G) {
      const path = [];
      for (let k = G; k !== null; k = parent[k]) path.push(unkey(k));
      path.reverse();
      push({op: 'goal', line: 7, cell: cur, d: dist[ck]});
      push({op: 'traceback', line: 7, n: path.length});
      push({op: 'done', line: 7, status: 'found'});
      return {...base, status: 'found', path, steps: path.length - 1, dist, parent, order, expanded, discovered: order.length};
    }
    expanded++;
    for (const [dx, dy, dir] of DIRS) {
      const nb = [cur[0] + dx, cur[1] + dy];
      let verdict;
      if (!inBounds(nb, nx, ny)) verdict = 'oob';
      else {
        const nk = key(nb[0], nb[1]);
        if (blocked.has(nk)) verdict = 'blocked';
        else if (nk in dist) verdict = 'seen';
        else {
          verdict = 'enqueue';
          dist[nk] = dist[ck] + 1; parent[nk] = ck; order.push(nk); queue.push(nk);
        }
      }
      push({op: 'check', line: verdict === 'enqueue' ? 10 : 9, from: cur, cell: nb, dir, verdict, d: verdict === 'enqueue' ? dist[key(nb[0], nb[1])] : null});
    }
    push({op: 'expanded', line: 8, cell: cur});
  }
  push({op: 'done', line: 11, status: 'unreachable'});
  return {...base, status: 'unreachable', dist, parent, order, expanded, discovered: order.length};
}

/** Shortest path length by a DIFFERENT method (iterated relaxation, no queue), used as an independent oracle. */
export function oracleDistances(m) {
  const v = validate(m);
  if (!v.ok) return null;
  const {nx, ny} = m, INF = Infinity;
  const d = Array.from({length: nx}, () => new Array(ny).fill(INF));
  d[m.start[0]][m.start[1]] = 0;
  let changed = true;
  while (changed) {
    changed = false;
    for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) {
      if (v.blocked.has(key(x, y)) || (x === m.start[0] && y === m.start[1])) continue;
      let best = d[x][y];
      if (x > 0) best = Math.min(best, d[x - 1][y] + 1);
      if (x < nx - 1) best = Math.min(best, d[x + 1][y] + 1);
      if (y > 0) best = Math.min(best, d[x][y - 1] + 1);
      if (y < ny - 1) best = Math.min(best, d[x][y + 1] + 1);
      if (best < d[x][y]) { d[x][y] = best; changed = true; }
    }
  }
  return d;
}
export function oracleSteps(m) {
  const d = oracleDistances(m);
  if (!d) return null;
  const s = d[m.goal[0]][m.goal[1]];
  return Number.isFinite(s) ? s : null;
}

/**
 * Check a returned path independently of any search: legality first, then optimality against the oracle.
 * issues: {index, kind} with kind in noninteger | oob | blocked | start | goal | diagonal | jump | stay | repeat.
 */
export function validatePath(m, path, {maxLen = 10000} = {}) {
  const v = validate(m);
  const out = {legal: false, steps: null, issues: [], shortest: null, optimal: false, kind: 'path'};
  if (!v.ok) { out.issues.push({index: -1, kind: v.status}); return out; }
  out.shortest = oracleSteps(m);
  if (path === null || path === undefined) { out.kind = 'none'; out.claimsNoPath = true; out.correctNoPath = out.shortest === null; return out; }
  if (!Array.isArray(path) || !path.length) { out.issues.push({index: -1, kind: 'empty'}); return out; }
  if (path.length > maxLen) { out.issues.push({index: -1, kind: 'too-long'}); return out; }
  const seen = new Set();
  path.forEach((c, i) => {
    if (!isCell(c)) { out.issues.push({index: i, kind: 'noninteger'}); return; }
    if (!inBounds(c, m.nx, m.ny)) out.issues.push({index: i, kind: 'oob'});
    else if (v.blocked.has(key(...c))) out.issues.push({index: i, kind: 'blocked'});
    const k = key(...c);
    if (seen.has(k)) out.issues.push({index: i, kind: 'repeat'});
    seen.add(k);
    if (i > 0 && isCell(path[i - 1])) {
      const dx = Math.abs(c[0] - path[i - 1][0]), dy = Math.abs(c[1] - path[i - 1][1]);
      if (dx + dy === 0) out.issues.push({index: i, kind: 'stay'});
      else if (dx === 1 && dy === 1) out.issues.push({index: i, kind: 'diagonal'});
      else if (dx + dy > 1) out.issues.push({index: i, kind: 'jump'});
    }
  });
  if (!isCell(path[0]) || path[0][0] !== m.start[0] || path[0][1] !== m.start[1]) out.issues.push({index: 0, kind: 'start'});
  const last = path[path.length - 1];
  if (!isCell(last) || last[0] !== m.goal[0] || last[1] !== m.goal[1]) out.issues.push({index: path.length - 1, kind: 'goal'});
  // A repeated cell makes a path non-simple; it is still a legal walk but can never be shortest.
  out.legal = !out.issues.some(x => x.kind !== 'repeat');
  out.steps = path.length - 1;
  out.optimal = out.legal && out.shortest !== null && out.steps === out.shortest;
  return out;
}

/**
 * snapshotAt(result, k, maze): the search state after the first k events (k = events.length: the end).
 * Returns discovered/expanded sets, distance labels, parents, the FIFO contents, the cell being expanded, the
 * neighbour just checked and its verdict, the highlighted pseudocode line, and whether the run is partial.
 */
export function snapshotAt(res, k, m) {
  const E = res.events, n = Math.max(0, Math.min(E.length, k ?? E.length));
  const dist = {}, parent = {}, expanded = new Set(), queue = [];
  let head = 0, cur = null, check = null, line = 1, status = null, layer = 0, path = null, lastOp = null;
  for (let i = 0; i < n; i++) {
    const e = E[i];
    line = e.line; lastOp = e.op;
    if (e.op === 'init') { const s = key(...e.cell); dist[s] = 0; parent[s] = null; queue.push(s); cur = null; check = null; }
    else if (e.op === 'same') { const s = key(...e.cell); dist[s] = 0; parent[s] = null; path = [e.cell]; }
    else if (e.op === 'pop') { head++; cur = e.cell; check = null; layer = e.d; }
    else if (e.op === 'check') {
      check = {cell: e.cell, dir: e.dir, verdict: e.verdict, from: e.from};
      if (e.verdict === 'enqueue') { const nk = key(...e.cell); dist[nk] = e.d; parent[nk] = key(...e.from); queue.push(nk); }
    } else if (e.op === 'expanded') { expanded.add(key(...e.cell)); check = null; }
    else if (e.op === 'goal') { check = null; }
    else if (e.op === 'traceback') { path = res.path; }
    else if (e.op === 'done') { status = e.status; check = null; if (e.status !== 'found') cur = null; }
  }
  return {k: n, total: E.length, partial: n < E.length, status, line, lastOp, dist, parent, expanded, queue: queue.slice(head), queueAll: queue, head,
    cur, check, layer, path, discovered: Object.keys(dist).length, expandedCount: expanded.size, maze: m};
}

/** Event index right after the last event of distance layer d is expanded (for "one complete layer" stepping). */
export function layerEnd(res, d) {
  const E = res.events;
  let last = -1;
  for (let i = 0; i < E.length; i++) if (E[i].op === 'pop' && E[i].d <= d) {
    let j = i + 1; while (j < E.length && E[j].op !== 'pop' && E[j].op !== 'done' && E[j].op !== 'goal') j++;
    last = j;
  }
  return last < 0 ? 0 : Math.min(E.length, last);
}
/** Event index of the next 'pop' after k (one complete expansion). */
export function nextPop(res, k) {
  const E = res.events;
  for (let i = k + 1; i < E.length; i++) if (E[i].op === 'pop' || E[i].op === 'done') return i;
  return E.length;
}
/** Cells grouped by distance (the wavefront layers). */
export function layers(res) {
  const L = [];
  for (const k of res.order) { const d = res.dist[k]; (L[d] ??= []).push(unkey(k)); }
  return L;
}

/** Manhattan lower bound. */
export const manhattan = m => Math.abs(m.start[0] - m.goal[0]) + Math.abs(m.start[1] - m.goal[1]);

// ---------- editing (each returns a new maze; the old search becomes stale) ----------

/** Toggle one explicit blocked cell. Rectangles are first expanded into explicit cells so the toggle is exact. */
export function toggleBlocked(m, cell) {
  if (!isCell(cell) || !inBounds(cell, m.nx, m.ny)) return {ok: false, maze: m, reason: 'oob'};
  const h = clone(m);
  const s = obstacleSet(h);
  const k = key(...cell);
  if (s.has(k)) s.delete(k); else s.add(k);
  h.blocked = [...s].map(unkey).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  delete h.rects;
  return {ok: true, maze: h, now: s.has(k) ? 'blocked' : 'free'};
}
export function moveEndpoint(m, which, cell) {
  if (!['start', 'goal'].includes(which) || !isCell(cell) || !inBounds(cell, m.nx, m.ny)) return {ok: false, maze: m, reason: 'oob'};
  const h = clone(m);
  h[which] = cell.slice();
  return {ok: true, maze: h};
}
export function blockedList(m) { return [...obstacleSet(m)].map(unkey).sort((a, b) => a[1] - b[1] || a[0] - b[0]); }

/** What changed between two mazes and their runs (for the lab's before/after explanation). */
export function diffRuns(m0, r0, m1, r1) {
  const b0 = obstacleSet(m0), b1 = obstacleSet(m1);
  const added = [...b1].filter(k => !b0.has(k)).map(unkey), removed = [...b0].filter(k => !b1.has(k)).map(unkey);
  const moved = ['start', 'goal'].filter(w => key(...(m0[w] ?? [NaN, NaN])) !== key(...(m1[w] ?? [NaN, NaN])));
  return {added, removed, moved, status: [r0.status, r1.status], steps: [r0.steps, r1.steps], explored: [r0.expanded, r1.expanded],
    pathChanged: JSON.stringify(r0.path) !== JSON.stringify(r1.path)};
}

// ---------- upstream compatibility views (comparison only, never used for grading) ----------
// Independent re-implementations of the documented BEHAVIOUR of the source course's helpers
// (solvers.py lee_maze and detailed-routing-core.js leeMaze), audited in docs/source-audit.md.

/** Python lee_maze: start == goal shortcut BEFORE the occupancy check; queue entries carry whole paths; returns on discovery. */
export function legacyPython(m, {limit = 200000} = {}) {
  const {nx, ny} = m;
  if (m.start[0] === m.goal[0] && m.start[1] === m.goal[1]) return {path: [m.start.slice()], note: 'shortcut'};
  const block = new Set((m.blocked ?? []).map(c => key(...c)));
  for (const r of m.rects ?? []) for (let x = r[0]; x < r[0] + r[2]; x++) for (let y = r[1]; y < r[1] + r[3]; y++) block.add(key(x, y));
  if (block.has(key(...m.start)) || block.has(key(...m.goal))) return {path: null, note: 'blocked'};
  const q = [[m.start, [m.start]]];
  const vis = new Set([key(...m.start)]);
  let copies = 0;
  while (q.length) {
    const [cur, path] = q.shift();
    for (const [dx, dy] of DIRS) {
      const nb = [cur[0] + dx, cur[1] + dy];
      if (!inBounds(nb, nx, ny) || block.has(key(...nb))) continue;
      if (nb[0] === m.goal[0] && nb[1] === m.goal[1]) return {path: path.concat([nb]), note: 'found', copies};
      if (!vis.has(key(...nb))) { vis.add(key(...nb)); q.push([nb, path.concat([nb])]); copies += path.length + 1; if (copies > limit) return {path: null, note: 'limit'}; }
    }
  }
  return {path: null, note: 'none', copies};
}

/** Browser leeMaze: same shortcut; neighbours ALSO skip a hidden global rectangle list (default the fixture's 5,2,2,2). */
export function legacyBrowser(m, {globalRects = [[5, 2, 2, 2]]} = {}) {
  const hidden = {...m, rects: [...(m.rects ?? []), ...globalRects]};
  return legacyPython(hidden);
}

/** Routing wrapper fallback (route_single mode 'lee'): on failure the source draws [a, b] directly. */
export function legacyWrapper(m) {
  const r = legacyPython(m);
  return r.path ? {path: r.path, fallback: false} : {path: [m.start.slice(), m.goal.slice()], fallback: true};
}

/** Source fixture placement: round, clamp, and nudge a pin out of a blockage to its first free neighbour. */
export function sourceTerminals(data) {
  const nx = data.grid.nx, ny = data.grid.ny;
  const rects = data.blockages.map(b => [b.x, b.y, b.w, b.h]);
  const blocked = obstacleSet({rects});
  const out = {};
  for (const [id, p] of Object.entries(data.placement)) {
    let g = [Math.max(0, Math.min(nx - 1, Math.round(p.x))), Math.max(0, Math.min(ny - 1, Math.round(p.y)))];
    const raw = g.slice();
    let nudged = false;
    if (blocked.has(key(...g))) {
      for (const [dx, dy] of DIRS) { const q = [g[0] + dx, g[1] + dy]; if (inBounds(q, nx, ny) && !blocked.has(key(...q))) { g = q; nudged = true; break; } }
    }
    out[id] = {raw, cell: g, nudged};
  }
  return out;
}

// ---------- fixtures ----------
export function prepareFixtures(raw) {
  const out = {};
  for (const [id, m] of Object.entries(raw.mazes)) out[id] = {...m, id};
  return out;
}

/** Human-readable status. */
export const STATUS = ['invalid', 'blocked-endpoint', 'found', 'unreachable'];

// ---------- teaching counterexamples (labelled as wrong variants; never used to grade) ----------

/** Depth-first search with an explicit stack (LIFO) and the same neighbour order: reaches the goal, not shortest. */
export function dfsPath(m) {
  const v = validate(m);
  if (!v.ok) return null;
  const S = key(...m.start), G = key(...m.goal);
  const parent = {[S]: null}, stack = [S];
  while (stack.length) {
    const ck = stack.pop();
    if (ck === G) { const p = []; for (let k = G; k !== null; k = parent[k]) p.push(unkey(k)); return p.reverse(); }
    const cur = unkey(ck);
    for (const [dx, dy] of DIRS) {
      const nb = [cur[0] + dx, cur[1] + dy], nk = key(...nb);
      if (!inBounds(nb, m.nx, m.ny) || v.blocked.has(nk) || nk in parent) continue;
      parent[nk] = ck; stack.push(nk);
    }
  }
  return null;
}

/** BFS that marks a cell only when it is popped: the same lengths, but cells can be queued many times. */
export function leeVisitOnPop(m) {
  const v = validate(m);
  if (!v.ok) return null;
  const S = key(...m.start), G = key(...m.goal);
  const queue = [[S, 0]], done = new Set();
  let head = 0, pushes = 1, maxLen = 1;
  while (head < queue.length) {
    const [ck, d] = queue[head++];
    if (done.has(ck)) continue;
    done.add(ck);
    if (ck === G) return {steps: d, pushes, maxQueue: maxLen};
    const cur = unkey(ck);
    for (const [dx, dy] of DIRS) {
      const nb = [cur[0] + dx, cur[1] + dy], nk = key(...nb);
      if (!inBounds(nb, m.nx, m.ny) || v.blocked.has(nk) || done.has(nk)) continue;
      queue.push([nk, d + 1]); pushes++;
      maxLen = Math.max(maxLen, queue.length - head);
    }
  }
  return {steps: null, pushes, maxQueue: maxLen};
}
