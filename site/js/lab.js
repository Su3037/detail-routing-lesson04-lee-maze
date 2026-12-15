// Live Lee maze lab. Draws with the shared Board() and replays the compact BFS trace from domain.js.
// Editing the maze (a blockage, an endpoint) always voids the old search: the trace is rebuilt from the new maze
// and the view goes back to step 0, so a trace from an old obstacle field is never spliced into a new one.
import {Board, gridGeometry, escapeText as E, legendHtml, VERDICT} from './board.js';
import {lee, snapshotAt, layerEnd, nextPop, clone, key, unkey, toggleBlocked, moveEndpoint, diffRuns, obstacleSet,
  legacyPython, legacyBrowser, legacyWrapper, validatePath, manhattan} from './domain.js';
import {CODE, queueStrip, SCENE_TEXT} from './scene.js';

const W = 900, H = 640;
export const LAB_MAZES = ['tiny', 'open5', 'wallGap', 'twoWays', 'srcStraight', 'srcDetour', 'sourceEF', 'unreachable', 'same', 'sameBlocked', 'layerQ', 'repair', 'transfer', 'fresh'];

export function createLab(root, {fixtures, text, lang, onChange = () => {}}) {
  const L = text.lab;
  let st = {maze: clone(fixtures.tiny), k: null, show: {dist: true, parents: false}};
  let ui = {mode: 'wall', legacy: '', message: '', banner: '', snapshot: null, challenge: null, origin: 'tiny', cursor: [0, 0], stale: false};
  const undo = [], redo = [];
  let challengeSpec = null;
  let run = lee(st.maze);
  const ensureRun = () => { if (run.__maze !== st.maze) { run = lee(st.maze); run.__maze = st.maze; } return run; };
  run.__maze = st.maze;
  const kOf = () => (st.k === null ? ensureRun().events.length : Math.min(st.k, ensureRun().events.length));

  root.innerHTML = `
  <div class="lab-controls">
    <label>${E(L.maze)} <select data-k="maze">${LAB_MAZES.map(id => `<option value="${id}">${E(fixtures[id].title[lang])}</option>`).join('')}</select></label>
    <fieldset class="mode"><legend>${E(L.mode)}</legend><label><input type="radio" name="lab-mode" value="wall"> ${E(L.modeWall)}</label><label><input type="radio" name="lab-mode" value="start"> ${E(L.modeStart)}</label><label><input type="radio" name="lab-mode" value="goal"> ${E(L.modeGoal)}</label></fieldset>
    <label><input type="checkbox" data-k="sdist"> ${E(L.showDist)}</label>
    <label><input type="checkbox" data-k="spar"> ${E(L.showParents)}</label>
    <label>${E(L.compare)} <select data-k="legacy"><option value="">${E(L.none)}</option><option value="python">${E(L.py)}</option><option value="browser">${E(L.br)}</option><option value="wrapper">${E(L.wrap)}</option></select></label>
  </div>
  <div class="lab-banner" data-k="banner" hidden></div>
  <div class="lab-main">
    <div class="lab-board"><div data-k="board" class="board-host" tabindex="0" role="application" aria-label="${E(L.boardAria)}"></div>${legendHtml(lang)}<p class="small muted lab-keys">${E(L.keys)}</p></div>
    <div class="lab-side">
      <div class="lab-total" data-k="total"></div>
      <div class="lab-row"><button type="button" data-a="step">${E(L.step)}</button><button type="button" data-a="expand">${E(L.expand)}</button><button type="button" data-a="layer">${E(L.layer)}</button><button type="button" data-a="all">${E(L.all)}</button><button type="button" data-a="restart">${E(L.restart)}</button></div>
      <p class="scanlog" data-k="steplog" aria-live="polite"></p>
      <pre class="code lab-code" data-k="code"></pre>
      <div class="lab-queue"><span class="small muted">${E(L.queue)}</span><div data-k="queue"></div></div>
      <div class="lab-row cell-edit"><label>${E(L.start)} x <input data-k="sx" type="number" step="1" inputmode="numeric"></label><label>y <input data-k="sy" type="number" step="1" inputmode="numeric"></label>
        <label>${E(L.goal)} x <input data-k="gx" type="number" step="1" inputmode="numeric"></label><label>y <input data-k="gy" type="number" step="1" inputmode="numeric"></label><button type="button" data-a="apply">${E(L.apply)}</button></div>
      <div class="lab-row"><label>${E(L.cellLabel)} <input data-k="cell" type="text" placeholder="3,1" size="6" autocomplete="off"></label><button type="button" data-a="toggle">${E(L.toggle)}</button></div>
      <div class="lab-row"><button type="button" data-a="undo">${E(L.undo)}</button><button type="button" data-a="redo">${E(L.redo)}</button><button type="button" data-a="reset">${E(L.reset)}</button>
        <button type="button" data-a="snap">${E(L.snapshot)}</button><button type="button" data-a="export">${E(L.export)}</button></div>
      <p class="lab-status" data-k="status" aria-live="polite"></p>
      <div class="lab-why" data-k="why"></div>
      <div class="lab-compare" data-k="compare"></div>
      <div class="lab-legacy" data-k="legacyOut"></div>
      <details class="lab-table"><summary>${E(L.tableTitle)}</summary><div class="table-wrap"><table class="contrib degtable" data-k="table"></table></div></details>
    </div>
  </div>`;
  const $ = k => root.querySelector(`[data-k="${k}"]`);
  const boardEl = $('board');

  function commit(next, message = '') {
    undo.push(clone(st)); if (undo.length > 200) undo.shift();
    redo.length = 0;
    st = next; ui.message = message;
    render();
  }
  const cs = c => `(${c[0]}, ${c[1]})`;

  /** Plain-language reason for the last operation of the trace (state-dependent explanation). */
  function explainEvent(r, snap) {
    const e = r.events[snap.k - 1];
    if (!e) return L.ev.ready;
    if (e.op === 'validate') return e.ok ? L.ev.valid : L.ev.invalid;
    if (e.op === 'init') return L.ev.init(cs(e.cell));
    if (e.op === 'same') return L.ev.same(cs(e.cell));
    if (e.op === 'pop') return L.ev.pop(cs(e.cell), e.d, snap.queue.length);
    if (e.op === 'check') return L.ev.check[e.verdict](cs(e.cell), cs(e.from), e.dir, e.d);
    if (e.op === 'expanded') return L.ev.expanded(cs(e.cell));
    if (e.op === 'goal') return L.ev.goal(cs(e.cell), e.d);
    if (e.op === 'traceback') return L.ev.traceback(r.steps);
    if (e.op === 'done') return L.ev.done[e.status](r);
    return '';
  }
  function explainEdit(m0, m1) {
    const r0 = lee(m0), r1 = lee(m1), d = diffRuns(m0, r0, m1, r1);
    const parts = [];
    for (const c of d.added) parts.push(L.added(cs(c), Boolean(r0.path?.some(p => p[0] === c[0] && p[1] === c[1]))));
    for (const c of d.removed) parts.push(L.removed(cs(c)));
    for (const w of d.moved) parts.push(L.movedEnd(w, cs(m1[w])));
    parts.push(L.effect(r0, r1));
    return parts.join(' ');
  }

  function legacyResult() {
    if (!ui.legacy) return null;
    const m = st.maze;
    const r = ui.legacy === 'python' ? legacyPython(m) : ui.legacy === 'browser' ? legacyBrowser(m) : legacyWrapper(m);
    return {path: r.path, check: r.path ? validatePath(m, r.path) : null, fallback: r.fallback};
  }

  function render() {
    const r = ensureRun(), k = kOf(), snap = snapshotAt(r, k, st.maze);
    const leg = legacyResult();
    const view = {maze: st.maze, run: r, k, snap, show: {...st.show, coords: true}, stale: false, hi: [ui.cursor],
      extraPath: leg?.path ? {path: leg.path, color: '#d99a9a', dash: '10 7'} : null};
    const had = document.activeElement === boardEl;
    boardEl.innerHTML = Board(view, {width: W, height: H, id: 'lab-board-svg', lang, pickable: true, maxCell: 200});
    if (had) boardEl.focus({preventScroll: true});
    $('maze').value = ui.origin;
    root.querySelectorAll('input[name="lab-mode"]').forEach(x => { x.checked = x.value === ui.mode; });
    $('sdist').checked = st.show.dist; $('spar').checked = st.show.parents; $('legacy').value = ui.legacy;
    for (const [f, v] of [['sx', st.maze.start[0]], ['sy', st.maze.start[1]], ['gx', st.maze.goal[0]], ['gy', st.maze.goal[1]]]) if (document.activeElement !== $(f)) $(f).value = v;
    // summary
    const S = L.statusName[snap.status ?? (snap.partial ? 'partial' : 'ready')];
    $('total').innerHTML = `<span>${E(L.result)}</span><b class="${snap.status === 'found' ? 'ok' : snap.status ? 'bad' : ''}">${E(S)}${snap.status === 'found' ? ` · ${E(L.stepsN(r.steps))}` : ''}</b>
      <span>${E(L.counts)}</span><b>${E(L.countsVal(snap.discovered, snap.expandedCount, snap.queue.length))}</b>
      <span>${E(L.bound)}</span><b>${E(L.boundVal(manhattan(st.maze), r.steps))}</b>`;
    $('steplog').textContent = `${L.progress(snap.k, snap.total)} · ${explainEvent(r, snap)}`;
    $('code').innerHTML = CODE[lang].map((line, i) => `<div class="${i + 1 === snap.line ? 'hl' : ''}"><i>${i + 1}</i>${E(line)}</div>`).join('');
    $('queue').innerHTML = queueStrip(snap, SCENE_TEXT[lang], {max: 10});
    // distance / parent table in discovery order
    $('table').innerHTML = `<thead><tr><th scope="col">${E(L.cell)}</th><th scope="col">dist</th><th scope="col">parent</th><th scope="col">${E(L.state)}</th></tr></thead><tbody>${Object.keys(snap.dist).map(c => {
      const st2 = snap.expanded.has(c) ? L.stExpanded : snap.queue.includes(c) ? L.stQueued : L.stDone;
      return `<tr><th scope="row">${E(cs(unkey(c)))}</th><td><b>${snap.dist[c]}</b></td><td>${E(snap.parent[c] ? cs(unkey(snap.parent[c])) : '—')}</td><td>${E(st2)}</td></tr>`;
    }).join('')}</tbody>`;
    // before / after
    if (ui.snapshot) {
      const a = ui.snapshot, ra = lee(a.maze), d = diffRuns(a.maze, ra, st.maze, r);
      const changed = [...d.added, ...d.removed];
      const size = (a.maze.nx === st.maze.nx && a.maze.ny === st.maze.ny);
      const small = (m, rr, id) => Board({maze: m, run: rr, show: {dist: false, coords: false}, changed}, {width: 300, height: 230, lang, compact: true, id});
      $('compare').innerHTML = `<h4>${E(L.compareTitle)}</h4><div class="cmp-grid"><figure>${small(a.maze, ra, 'cmp-a')}<figcaption>${E(L.before)}: ${E(L.summary(ra))}</figcaption></figure><figure>${small(st.maze, r, 'cmp-b')}<figcaption>${E(L.after)}: ${E(L.summary(r))}</figcaption></figure></div>
        <p class="small">${E(size ? L.compareNote(d) : L.compareScale)}</p><button type="button" class="btn small" data-a="unsnap">${E(L.clearSnap)}</button>`;
    } else $('compare').innerHTML = '';
    if (leg) {
      const c = leg.check;
      const verdict = !leg.path ? L.legNone : !c.legal ? L.legIllegal(c.issues.map(i => i.kind).join(', ')) : c.optimal ? L.legOk(c.steps) : L.legLong(c.steps, c.shortest);
      $('legacyOut').innerHTML = `<h4>${E(L[ui.legacy === 'python' ? 'py' : ui.legacy === 'browser' ? 'br' : 'wrap'])}</h4><p>${E(verdict)}</p><p class="small">${E(L.legNote(r.status, leg))}</p>`;
    } else $('legacyOut').innerHTML = '';
    $('status').textContent = ui.message;
    $('why').innerHTML = ui.why ? `<p>${E(ui.why)}</p>` : '';
    const bn = $('banner'); bn.hidden = !ui.banner; bn.innerHTML = ui.banner;
    onChange(api);
  }

  // ---- editing ----
  function locked(op) { return challengeSpec?.allow && !challengeSpec.allow.includes(op); }
  function budgetLeft(op) { if (!challengeSpec?.budget) return true; return (ui.challenge?.ops?.[op] ?? 0) < (challengeSpec.budget[op] ?? Infinity); }
  function countOp(op) { if (ui.challenge) ui.challenge.ops[op] = (ui.challenge.ops[op] ?? 0) + 1; }
  function edit(next, opName) {
    const why = explainEdit(st.maze, next);
    commit({...st, maze: next, k: 0}, L.editVoid);
    ui.why = why;
    render();
    return true;
  }
  function toggleCell(c) {
    if (locked('wall') || !budgetLeft('wall')) { ui.message = L.locked; render(); return false; }
    if (challengeSpec?.fixedEndpoints && [st.maze.start, st.maze.goal].some(e => e[0] === c[0] && e[1] === c[1])) { ui.message = L.locked; render(); return false; }
    const t = toggleBlocked(st.maze, c);
    if (!t.ok) { ui.message = L.badCell; render(); return false; }
    countOp('wall');
    return edit(t.maze, 'wall');
  }
  function placeEnd(which, c) {
    if (locked('move')) { ui.message = L.locked; render(); return false; }
    const t = moveEndpoint(st.maze, which, c);
    if (!t.ok) { ui.message = L.badCell; render(); return false; }
    if (key(...st.maze[which]) === key(...c)) return false;
    countOp('move');
    return edit(t.maze, 'move');
  }
  const geo = () => gridGeometry(st.maze, {width: W, height: H, pad: 40, padTop: 70, padLeft: 58, padBottom: 52, maxCell: 200});
  const cellAt = ev => {
    const svg = boardEl.querySelector('svg'), rect = svg.getBoundingClientRect();
    return geo().toCell((ev.clientX - rect.left) * W / rect.width, (ev.clientY - rect.top) * H / rect.height);
  };
  const inGrid = c => c[0] >= 0 && c[0] < st.maze.nx && c[1] >= 0 && c[1] < st.maze.ny;
  let drag = null;
  boardEl.addEventListener('pointerdown', ev => {
    const c = cellAt(ev);
    if (!inGrid(c)) return;
    ui.cursor = c;
    const on = w => st.maze[w][0] === c[0] && st.maze[w][1] === c[1];
    if (on('start') || on('goal')) { drag = {which: on('start') ? 'start' : 'goal', from: c}; boardEl.setPointerCapture?.(ev.pointerId); ev.preventDefault(); return; }
    if (ui.mode === 'wall') toggleCell(c); else placeEnd(ui.mode, c);
  });
  boardEl.addEventListener('pointerup', ev => {
    if (!drag) return;
    const d = drag; drag = null;
    const c = cellAt(ev);
    if (inGrid(c) && key(...c) !== key(...d.from)) placeEnd(d.which, c); else render();
  });
  boardEl.addEventListener('pointercancel', () => { drag = null; });
  boardEl.addEventListener('keydown', ev => {
    const dir = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[ev.key];
    if (dir) {
      ev.preventDefault();
      const c = [Math.max(0, Math.min(st.maze.nx - 1, ui.cursor[0] + dir[0])), Math.max(0, Math.min(st.maze.ny - 1, ui.cursor[1] + dir[1]))];
      ui.cursor = c; ui.message = L.cursorAt(cs(c), obstacleSet(st.maze).has(key(...c))); render(); return;
    }
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (ui.mode === 'wall') toggleCell(ui.cursor); else placeEnd(ui.mode, ui.cursor); }
  });

  // ---- stepping ----
  // Stepping changes only the search progress, not the maze, so it is not an undo step (undo / redo are for edits).
  function setK(k, msg = '') { const n = ensureRun().events.length, kk = Math.max(0, Math.min(n, k)); st = {...st, k: kk === n ? null : kk}; ui.message = msg; render(); }
  root.addEventListener('click', ev => {
    const a = ev.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    const r = ensureRun(), k = kOf();
    if (a === 'step') setK(k + 1);
    if (a === 'expand') setK(nextPop(r, k));
    if (a === 'layer') { const d = snapshotAt(r, k, st.maze).layer; let nk = layerEnd(r, d); if (nk <= k) nk = layerEnd(r, d + 1); if (nk <= k) nk = r.events.length; setK(nk); }
    if (a === 'all') setK(r.events.length);
    if (a === 'restart') setK(0, L.restarted);
    if (a === 'undo' && undo.length) { redo.push(clone(st)); st = undo.pop(); ui.message = L.undone; ui.why = ''; render(); }
    if (a === 'redo' && redo.length) { undo.push(clone(st)); st = redo.pop(); ui.why = ''; render(); }
    if (a === 'reset') { const g = challengeSpec ? challengeSpec.maze : ui.origin; commit({...st, maze: clone(fixtures[g]), k: null}, L.resetDone); ui.why = ''; if (ui.challenge) ui.challenge.ops = {}; render(); }
    if (a === 'apply') {
      const s = [Number($('sx').value), Number($('sy').value)], g = [Number($('gx').value), Number($('gy').value)];
      if (![...s, ...g].every(Number.isInteger) || !inGrid(s) || !inGrid(g)) { ui.message = L.badCell; render(); return; }
      if (locked('move')) { ui.message = L.locked; render(); return; }
      let m = moveEndpoint(st.maze, 'start', s).maze; m = moveEndpoint(m, 'goal', g).maze;
      if (key(...s) !== key(...st.maze.start) || key(...g) !== key(...st.maze.goal)) { countOp('move'); edit(m, 'move'); }
    }
    if (a === 'toggle') {
      const mm = String($('cell').value).match(/^\s*\(?\s*(-?\d+)\s*[,，\s]\s*(-?\d+)\s*\)?\s*$/);
      if (!mm) { ui.message = L.badCell; render(); return; }
      toggleCell([Number(mm[1]), Number(mm[2])]);
    }
    if (a === 'snap') { ui.snapshot = clone(st); ui.message = L.snapSaved; render(); }
    if (a === 'unsnap') { ui.snapshot = null; render(); }
    if (a === 'export') {
      const rr = ensureRun();
      const blob = new Blob([JSON.stringify({maze: st.maze, status: rr.status, steps: rr.steps, path: rr.path, discovered: rr.discovered, expanded: rr.expanded, neighbourOrder: ['+x', '-x', '+y', '-y']}, null, 1)], {type: 'application/json'});
      const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = 'lee-lab-maze.json'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
    }
    if (a === 'back' && ui.returnTo) { const fn = ui.returnTo; ui.returnTo = null; ui.banner = ''; render(); fn(); }
  });
  root.addEventListener('change', ev => {
    const k = ev.target.dataset.k;
    if (ev.target.name === 'lab-mode') { ui.mode = ev.target.value; ui.message = L.modeHint[ui.mode]; render(); return; }
    if (k === 'maze') { ui.origin = ev.target.value; challengeSpec = null; ui.challenge = null; ui.banner = ''; ui.why = ''; ui.cursor = [0, 0]; commit({...st, maze: clone(fixtures[ev.target.value]), k: null}, ''); }
    if (k === 'sdist') { st = {...st, show: {...st.show, dist: ev.target.checked}}; render(); }
    if (k === 'spar') { st = {...st, show: {...st.show, parents: ev.target.checked}}; render(); }
    if (k === 'legacy') { ui.legacy = ev.target.value; render(); }
  });

  const api = {
    getState: () => clone(st),
    run: () => ensureRun(),
    snapshotState: () => snapshotAt(ensureRun(), kOf(), st.maze),
    snapshot: () => ui.snapshot && clone(ui.snapshot),
    ops: () => clone(ui.challenge?.ops ?? {}),
    activeChallenge: () => ui.challenge?.id ?? null,
    /** Take over a film frame: the exact maze and event index (search progress) on screen, not a chapter preset. */
    load(h, {returnTo = null} = {}) {
      if (!h) return;
      challengeSpec = null; ui.challenge = null;
      ui.origin = LAB_MAZES.find(id => fixtures[id].title?.zh === h.maze.title?.zh) ?? ui.origin;
      ui.returnTo = returnTo; ui.why = '';
      const mm = Math.floor(h.time / 60), ss = String(Math.floor(h.time % 60)).padStart(2, '0');
      ui.banner = `${E(L.fromFilm(h.cueId, `${mm}:${ss}`, h.partial, h.k))}${returnTo ? ` <button type="button" class="btn small" data-a="back">${E(L.backToFilm)}</button>` : ''}`;
      const m = clone(h.maze), n = lee(m).events.length;
      commit({...st, maze: m, k: h.k >= n ? null : h.k}, '');
    },
    /** Set up a lab challenge: its maze and the operations it allows. */
    setup(ch) {
      challengeSpec = ch.lab;
      ui.challenge = {id: ch.id, ops: {}};
      ui.origin = ch.lab.maze; ui.banner = E(L.challengeBanner(text.ch[ch.id].title)); ui.why = '';
      ui.mode = ch.lab.allow?.includes('wall') ? 'wall' : 'start';
      commit({...st, maze: clone(fixtures[ch.lab.maze]), k: null}, text.ch[ch.id].goal);
    },
    setMode(m) { ui.mode = m; render(); },
    toggle: c => toggleCell(c),
    moveEnd: (w, c) => placeEnd(w, c),
    step() { root.querySelector('[data-a="step"]').click(); },
    stepTo(k) { setK(k); },
    loadMaze(id) { const el = $('maze'); el.value = id; el.dispatchEvent(new Event('change', {bubbles: true})); },
    setLegacy(v) { ui.legacy = v; render(); },
    message: () => ui.message,
    why: () => ui.why,
    /** Persist / restore across a language switch (maze, progress, view options, mode, comparison). */
    save: () => ({st: clone(st), mode: ui.mode, legacy: ui.legacy, origin: ui.origin, snapshot: ui.snapshot ? clone(ui.snapshot) : null, v: 1}),
    restore(saved) {
      if (!saved?.st?.maze || saved.v !== 1) return;
      ui.mode = saved.mode ?? ui.mode; ui.legacy = saved.legacy ?? ''; ui.origin = saved.origin ?? ui.origin; ui.snapshot = saved.snapshot ?? null;
      commit(clone(saved.st), '');
    },
  };
  render();
  return api;
}
