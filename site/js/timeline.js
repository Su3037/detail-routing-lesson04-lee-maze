// Deterministic random-access timeline: stateAt(t) depends only on t, the fixtures, the script and the clock.
// No wall clock, no randomness, no accumulated history. Every distance, queue and path is recomputed by domain.js
// (lee + snapshotAt replay the compact event trace up to the event index the cue asks for).
import {lee, snapshotAt, layerEnd, nextPop, clone, dfsPath, legacyWrapper, toggleBlocked} from './domain.js';

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = v => { const p = clamp(v); return p * p * (3 - 2 * p); };

/** Index of the cue whose picture window contains t (windows are contiguous and half-open). */
export function cueIndexAt(t, clock) {
  const segs = clock.segments;
  for (let i = 0; i < segs.length; i++) if (t < segs[i].sceneEnd) return i;
  return segs.length - 1;
}

export function validateClock(clock, script, {allowProvisional = false} = {}) {
  if (!clock || !Array.isArray(clock.segments) || !clock.segments.length) throw new TypeError('clock.segments required');
  if (clock.provisional && !allowProvisional) throw new Error('final film cannot use a provisional clock');
  let prev = 0;
  clock.segments.forEach((s, i) => {
    if (s.id !== script.cues[i]?.id) throw new Error(`clock/script order mismatch at ${i}: ${s.id}`);
    if (!(s.start >= 0 && s.start <= s.end && s.end <= s.sceneEnd && s.sceneEnd <= clock.duration)) throw new Error(`bad times in ${s.id}`);
    if (Math.abs(s.start - prev) > 1e-9) throw new Error(`gap before ${s.id}`);
    if (s.lines.length !== script.cues[i].lines.length) throw new Error(`line count mismatch in ${s.id}`);
    for (const L of s.lines) if (!(L.start >= s.start - 1e-9 && L.end <= s.end + 1e-9 && L.start < L.end)) throw new Error(`bad line in ${s.id}`);
    prev = s.sceneEnd;
  });
  if (Math.abs(prev - clock.duration) > 1e-9) throw new Error('clock does not end at duration');
  return true;
}

// Runs are pure functions of the maze; cache them by content so frames stay cheap and identical in any order.
const RUNS = new Map();
export function runOf(m) {
  const k = JSON.stringify([m.nx, m.ny, m.start, m.goal, m.blocked, m.rects]);
  if (!RUNS.has(k)) { if (RUNS.size > 200) RUNS.clear(); RUNS.set(k, lee(m)); }
  return RUNS.get(k);
}
const total = m => runOf(m).events.length;
/** Event index at which the search has expanded every cell of distance <= d (fractional d interpolates by events). */
function layerK(m, d) {
  const r = runOf(m), lo = Math.floor(d), f = d - lo;
  const a = lo < 0 ? 0 : layerEnd(r, lo), b = layerEnd(r, lo + 1);
  return Math.round(a + (Math.max(a, b) - a) * f);
}
const firstOp = (m, op, n = 1) => { const E = runOf(m).events; let c = 0; for (let i = 0; i < E.length; i++) if (E[i].op === op && ++c === n) return i + 1; return E.length; };
const goalK = m => { const E = runOf(m).events; const i = E.findIndex(e => e.op === 'goal'); return i < 0 ? E.length : i; };
/** First event index at which the FIFO holds two different distances (d and d + 1). */
function mixedK(m) {
  const r = runOf(m);
  for (let k = 1; k <= r.events.length; k++) { const sn = snapshotAt(r, k, m), ds = sn.queue.map(q => sn.dist[q]); if (ds.length > 1 && Math.min(...ds) !== Math.max(...ds)) return k; }
  return r.events.length;
}
const maxD = m => { const r = runOf(m); return Math.max(0, ...Object.values(r.dist)); };

const V = (maze, extra = {}) => ({maze, ...extra});
/** The story maze with its goal walled in (s12): four extra blocked cells around (14, 4). */
function walledIn(FX) {
  let m = clone(FX.story);
  for (const c of [[13, 4], [15, 4], [14, 3], [14, 5]]) m = toggleBlocked(m, c).maze;
  m.id = 'storyWalled'; m.title = {zh: '终点被围死', en: 'Goal walled in'};
  return m;
}
let WALLED = null;

/** Build the cue-specific picture. `c` holds timing helpers for this cue. */
const CUES = {
  // ---------- popular-science film (cut to music) ----------
  s_wires(FX, c) { return {board: V(FX.story, {k: 0, show: {dist: false, coords: false}, header: false}), panel: {kind: 'story', set: c.cue.id === 's01' ? 'wires' : 'shortest', reveal: c.li + 1}}; },
  s_maze(FX, c) {
    const dfs = dfsPath(FX.story);
    const n = c.li >= 1 ? Math.max(2, Math.round((c.li === 1 ? c.lp(1, 0, 0.9) : 1) * dfs.length)) : 0;
    return {board: V(FX.story, {k: 0, show: {dist: false, coords: false}, header: false, extraPath: n ? {path: dfs.slice(0, n), color: '#86a9e0', dash: ''} : null}),
      panel: {kind: 'story', set: 'maze', reveal: c.li + 1, dfs: c.li >= 1 ? dfs.length - 1 : null}};
  },
  s_title(FX, c) {
    const hits = c.hits.filter(h => h >= c.seg.start - 0.05 && h <= (c.sections.lock ?? c.seg.start + 2) + 0.05);
    const shown = hits.filter(h => h <= c.T).length;
    return {board: V(FX.story, {show: {dist: false, coords: false}, header: false}), panel: {kind: 'title', shown: c.T >= (c.sections.lock ?? c.seg.start) + 0.8 ? 99 : shown}};
  },
  s_ripple(FX, c) { const d = 6 * c.since(c.seg.start + 0.3, c.seg.sceneEnd - c.seg.start - 0.3); return {board: V(FX.story, {k: layerK(FX.story, d - 1), show: {dist: false, coords: false}}), panel: {kind: 'story', set: 'ripple', reveal: c.li + 1}, intermediate: true}; },
  s_ripple2(FX, c) { const d = 5 + 5 * c.since(c.seg.start, c.seg.sceneEnd - c.seg.start); return {board: V(FX.story, {k: layerK(FX.story, d), show: {dist: false, coords: false}}), panel: {kind: 'story', set: 'ripple2', reveal: 1}, intermediate: true}; },
  s_labels(FX, c) { const d = 10 + 10 * c.since(c.seg.start, c.seg.sceneEnd - c.seg.start); return {board: V(FX.story, {k: layerK(FX.story, d), show: {dist: true, coords: false}}), panel: {kind: 'story', set: 'labels', reveal: c.li + 1}, intermediate: true}; },
  s_rule(FX, c) { const d = 20 + 3 * c.since(c.seg.start, c.seg.sceneEnd - c.seg.start); return {board: V(FX.story, {k: layerK(FX.story, d), show: {dist: true, coords: false}}), panel: {kind: 'rule'}, intermediate: true}; },
  s_queue(FX, c) {
    const a = layerK(FX.story, 23), b = layerK(FX.story, 26);
    const k = Math.round(a + (b - a) * c.since(c.seg.start, c.seg.sceneEnd - c.seg.start));
    return {board: V(FX.story, {k, show: {dist: true, coords: false}}), panel: {kind: 'queue', story: true, set: 'queue', reveal: c.li + 1}, intermediate: true};
  },
  s_reach(FX, c) {
    const g = goalK(FX.story), a = layerK(FX.story, 26);
    if (c.li === 0) return {board: V(FX.story, {k: Math.round(a + (g + 1 - a) * c.lp(0, 0, 0.9)), show: {dist: true, coords: false}}), panel: {kind: 'story', set: 'reach', reveal: 1}, intermediate: true};
    const r = runOf(FX.story), p = c.li === 1 ? c.lp(1, 0, 0.95) : 1;
    const n = Math.max(1, Math.round(p * r.path.length));
    return {board: V(FX.story, {k: total(FX.story), show: {dist: true, coords: false, path: false}, extraPath: {path: r.path.slice(r.path.length - n), color: '#ddbd78', dash: ''}, labelGoal: true}),
      panel: {kind: 'story', set: 'reach', reveal: c.li + 1}, intermediate: c.li === 1 && p < 1};
  },
  s_hold(FX, c) { return {board: V(FX.story, {show: {dist: false, coords: false}}), panel: {kind: 'count', steps: runOf(FX.story).steps}}; },
  s_noway(FX, c) {
    WALLED ??= walledIn(FX);
    const m = WALLED, d = c.li === 0 ? 0 : c.li === 1 ? 32 * c.lp(1, 0, 1) : 99;
    const k = c.li === 0 ? 0 : c.li === 1 ? layerK(m, d) : total(m);
    return {board: V(m, {k, show: {dist: false, coords: false}}), panel: {kind: 'story', set: 'noway', reveal: c.li + 1}, intermediate: c.li === 1};
  },
  s_ties(FX, c) {
    const alt = [[0, 1], [1, 1], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1]];
    return {board: V(FX.twoWays, {show: {dist: c.li >= 1, coords: false}, extraPath: c.li >= 1 ? {path: alt, color: '#86a9e0'} : null}), panel: {kind: 'story', set: 'ties', reveal: c.li + 1}};
  },
  s_chip(FX, c) { return {board: V(FX.story, {show: {dist: c.li >= 1, coords: false, frontier: c.li >= 1}}), panel: {kind: 'story', set: 'chip', reveal: c.li + 1}}; },
  s_end(FX, c) { return {board: V(FX.story, {show: {dist: false, coords: false}}), panel: {kind: 'end', credit: c.li >= 1}}; },

  // ---------- concise ----------
  k_title(FX, c) { return {board: V(FX.story, {show: {dist: false, coords: false}, header: false}), panel: {kind: 'title'}}; },
  k_contract(FX, c) { return {board: V(FX.tiny, {k: 0, show: {dist: false}, header: false, hi: c.li === 2 ? [[0, 1], [1, 2], [2, 2]] : []}), panel: {kind: 'contract', reveal: c.li + 1}}; },
  k_wave(FX, c) {
    const m = FX.open5;
    if (c.li === 0) return {board: V(m, {k: layerK(m, -1 + 3 * c.lp(0, 0, 0.9))}), panel: {kind: 'layers', reveal: 1}, intermediate: true};
    if (c.li === 1) return {board: V(m, {k: layerK(m, 2 + 5 * c.lp(1, 0, 0.9))}), panel: {kind: 'layers', reveal: 2}, intermediate: true};
    return {board: V(m), panel: {kind: 'layers', reveal: 3}};
  },
  k_struct(FX, c) {
    const m = FX.tiny;
    if (c.li === 0) return {board: V(m, {k: firstOp(m, 'init')}), panel: {kind: 'struct'}, intermediate: true};
    // one operation per ~0.6 s of the line, from the first pop through its four neighbour checks and the next pop
    const a = firstOp(m, 'pop', 1), b = firstOp(m, 'pop', 3) - 1;
    const p = c.li === 1 ? 0.45 * c.raw(1) : 0.45 + 0.55 * c.raw(2);
    return {board: V(m, {k: Math.round(a + (b - a) * p)}), panel: {kind: 'struct'}, intermediate: true};
  },
  k_worked(FX, c) {
    const m = FX.tiny;
    if (c.li === 0) return {board: V(m, {k: firstOp(m, 'init')}), panel: {kind: 'table', partial: true}, intermediate: true};
    if (c.li === 1) return {board: V(m, {k: layerK(m, -1 + 7 * c.lp(1, 0, 0.95))}), panel: {kind: 'table'}, intermediate: true};
    const p = c.lp(2, 0.1, 0.7);
    return {board: V(m, {k: p < 0.5 ? goalK(m) + 1 : total(m), show: {parents: true}}), panel: {kind: 'table', path: p >= 0.5}, intermediate: p < 0.5};
  },
  k_proof(FX, c) {
    const m = FX.tiny;
    // a moment where the queue holds both d and d + 1 (cell (2,2) expanded, (3,2) queued with d + 1)
    const k = c.li === 0 ? mixedK(m) : c.li === 1 ? mixedK(m) + 2 : total(m);
    return {board: V(m, {k, show: {parents: c.li >= 1}}), panel: {kind: 'proof', reveal: c.li + 1}, intermediate: c.li < 2};
  },
  k_wall(FX, c) {
    if (c.li === 0) return {board: V(FX.wallGap, {k: 0, show: {dist: false}}), panel: {kind: 'wall', step: 0}};
    if (c.li === 1) { const m = FX.wallGap, p = c.lp(1, 0, 0.8); return {board: V(m, {k: p < 1 ? layerK(m, -1 + 9 * p) : total(m)}), panel: {kind: 'wall', step: 1}, intermediate: p < 1}; }
    return {board: V(FX.unreachable), panel: {kind: 'wall', step: 2}};
  },
  k_cost(FX, c) { return {board: V(FX.open5, {show: {parents: c.li >= 1}}), panel: {kind: 'cost', reveal: c.li + 1}}; },
  k_summary(FX, c) { return {board: V(FX.wallGap, {show: {parents: true}}), panel: {kind: 'summary', reveal: c.li + 1}}; },

  // ---------- advanced ----------
  a_title(FX, c) { return {board: V(FX.srcDetour, {show: {dist: false}, header: false}), panel: {kind: 'title'}}; },
  a_straight(FX, c) { return {board: V(FX.srcStraight, {show: {dist: c.li >= 1, path: c.li >= 1}, k: c.li >= 1 ? undefined : 0}), panel: {kind: 'srcclaim', step: c.li}}; },
  a_detour(FX, c) {
    const up = [[4, 2], [4, 3], [4, 4], [5, 4], [6, 4], [7, 4], [7, 3], [7, 2]];
    return {board: V(FX.srcDetour, {k: c.li >= 1 ? undefined : 0, show: {dist: c.li >= 1}, extraPath: c.li >= 1 ? {path: up, color: '#86a9e0'} : null}), panel: {kind: 'detour', step: c.li}};
  },
  a_bound(FX, c) { return {board: V(FX.wallGap), panel: {kind: 'wall', step: 1, bound: true}}; },
  a_ties(FX, c) {
    const alt = [[0, 1], [1, 1], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1]];
    return {board: V(FX.twoWays, {extraPath: {path: alt, color: '#86a9e0'}}), panel: {kind: 'ties', step: c.li, alt}};
  },
  a_visited(FX, c) { return {board: V(FX.open5, {k: layerK(FX.open5, 3), show: {dist: true}}), panel: {kind: 'visited', step: c.li}, intermediate: true}; },
  a_stack(FX, c) {
    const dfs = dfsPath(FX.open5);
    return {board: V(FX.open5, {show: {dist: c.li >= 1, path: c.li >= 1}, extraPath: {path: dfs, color: '#d99a9a'}}), panel: {kind: 'stack', step: c.li, dfs: dfs.length - 1}};
  },
  a_same(FX, c) { return {board: V(c.li === 0 ? FX.same : FX.sameBlocked), panel: {kind: 'same', step: c.li}}; },
  a_noway(FX, c) {
    const m = FX.unreachable;
    return {board: V(m, {extraPath: c.li >= 1 ? {path: legacyWrapper(m).path, color: '#d99a9a', dash: '10 8'} : null}), panel: {kind: 'noway', step: c.li}};
  },
  a_limits(FX, c) { return {board: V(FX.sourceEF), panel: {kind: 'notes', set: 'limits', reveal: c.li + 1}}; },
  a_summary(FX, c) { return {board: V(FX.srcDetour), panel: {kind: 'summary', set: 'asummary', reveal: c.li + 1}}; },

  // Lab walkthrough: recorded screenshots of the real page (scripts/record-walk.mjs), a cursor that travels between
  // the recorded pointer positions, and a click ring. Still a pure function of t and the recorded data.
  walk(FX, c) {
    const shots = c.walk?.shots?.[c.cue.id] ?? [];
    const u = clamp((c.T - c.seg.start) / Math.max(0.001, c.seg.sceneEnd - c.seg.start));
    let k = 0;
    shots.forEach((s, i) => { if (s.at <= u) k = i; });
    const cur = shots[k] ?? null, prev = shots[k - 1] ?? cur;
    const since = cur ? (c.T - (c.seg.start + cur.at * (c.seg.sceneEnd - c.seg.start))) : 0;
    const move = ease(since / 0.45);
    const cursor = cur && prev ? [prev.cursor[0] + (cur.cursor[0] - prev.cursor[0]) * move, prev.cursor[1] + (cur.cursor[1] - prev.cursor[1]) * move].map(v => +v.toFixed(2)) : null;
    const full = [0, 0, c.walk?.viewport?.w ?? 1440, c.walk?.viewport?.h ?? 810];
    const f0 = prev?.focus ?? full, f1 = cur?.focus ?? full;
    const focus = f0.map((v, i) => +(v + (f1[i] - v) * move).toFixed(2));
    const shown = cur && since < 0.45 && prev !== cur ? prev : cur;
    const click = cur?.click && since >= 0.45 && since < 0.95 ? +((since - 0.45) / 0.5).toFixed(3) : null;
    return {board: null, panel: {kind: 'walk', step: c.cue.id, n: shots.length}, walk: shown ? {img: shown.img, cursor, click, focus, viewport: c.walk.viewport} : null};
  },
};

/**
 * stateAt(t, fixtures, script, clock): the complete semantic state at time t.
 */
export function stateAt(time, fixtures, script, clock, {walk = null} = {}) {
  if (!Number.isFinite(time)) throw new TypeError('A finite time is required.');
  const t = clamp(time, 0, clock.duration);
  const i = cueIndexAt(t, clock);
  const seg = clock.segments[i], cue = script.cues[i];
  if (!cue || cue.id !== seg.id) throw new Error(`Missing script cue for ${seg.id}`);
  const L = seg.lines;
  let li = 0;
  for (let k = 0; k < L.length; k++) if (L[k].start <= t) li = k;
  const raw = k => (k < li ? 1 : k > li ? 0 : clamp((t - L[k].start) / (L[k].end - L[k].start)));
  const lp = (k, a = 0, b = 1) => ease((raw(k) - a) / (b - a));
  const scene = cue.scene ?? cue.id;
  const build = CUES[scene];
  if (!build) throw new Error(`No picture for scene ${scene} (cue ${cue.id})`);
  const since = (a, d = 1) => ease((t - a) / d);
  const pic = build(fixtures, {li, raw, lp, T: t, seg, since, hits: clock.track?.hits ?? [], sections: clock.track?.sections ?? {}, cue, walk});
  const line = cue.lines[li];
  const captionOn = t >= L[li].start && t < L[li].end && Boolean(line.zh || line.en);
  let run = null, snap = null;
  if (pic.board) {
    run = runOf(pic.board.maze);
    const k = pic.board.k === undefined ? run.events.length : Math.max(0, Math.min(run.events.length, pic.board.k));
    pic.board.k = k;
    snap = snapshotAt(run, k, pic.board.maze);
    pic.board.run = run; pic.board.snap = snap;
  }
  return {
    time: t, duration: clock.duration, cueIndex: i, cueId: cue.id, chapter: cue.chapter, layout: cue.layout,
    lineIndex: li, lineProgress: raw(li), cueProgress: clamp((t - seg.start) / (seg.sceneEnd - seg.start)),
    caption: captionOn ? {zh: cue.lines[li].zh, en: cue.lines[li].en, id: `${cue.id}-${li + 1}`} : null,
    intermediate: Boolean(pic.intermediate) || Boolean(snap?.partial),
    board: pic.board, panel: pic.panel, run, snap, walk: pic.walk ?? null,
  };
}

/** What "Try this frame" hands to the lab: the actual maze and the exact event index (search progress) on screen. */
export function labHandoff(state) {
  const b = state.board;
  if (!b || !b.maze) return null;
  const {id, title, nx, ny, start, goal, blocked, rects} = b.maze;
  return {maze: clone({id, title, nx, ny, start, goal, blocked: blocked ?? [], ...(rects ? {rects} : {})}), k: b.k, partial: Boolean(state.snap?.partial),
    cueId: state.cueId, time: state.time, intermediate: state.intermediate, status: state.snap?.status ?? null};
}

/** Frame index <-> time mapping used by both the renderer and the web player. */
export const frameTime = (frame, fps) => frame / fps;
export const frameAt = (seconds, fps) => Math.floor(seconds * fps + 1e-6);
export {nextPop};
