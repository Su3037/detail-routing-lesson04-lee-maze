// Shared SVG board for routing grids. The film renderer, the live lab, the lesson figures, the slides, the Try it
// panel and the Python result picture all call Board(). It only DRAWS; every distance, parent, queue entry and path
// it shows comes from domain.js (lee + snapshotAt), or from the learner's returned path checked by validatePath.
import {lee, snapshotAt, obstacleSet, key, unkey, validatePath} from './domain.js';

// House palette (dark technical films): ivory text, gold focus, teal main accent, rose for refusal / error.
export const THEME = {bg: '#081a22', line: '#1d3640', grid: '#12303a', axis: '#3d5d64', tick: '#6f8a8c', ink: '#eeeadd', muted: '#8fa3a3',
  gold: '#ddbd78', teal: '#76cbb5', rose: '#d99a9a', sage: '#9fc79a', node: '#0b2029', wire: '#6f9ea0', blue: '#86a9e0',
  free: '#0e2a33', block: '#2b2a30', hatch: '#8c6f73', expanded: '#1f5a55', queued: '#76cbb5'};

export const escapeText = value => String(value).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const E = escapeText;
const n1 = v => Math.round(v * 10) / 10;

export const VERDICT = {
  zh: {oob: '越界', blocked: '障碍', seen: '已发现', enqueue: '入队'},
  en: {oob: 'outside', blocked: 'blocked', seen: 'seen', enqueue: 'queued'},
};
const L = {
  zh: {partial: (k, n) => `搜索进行中：第 ${k} / ${n} 步`, found: s => `找到：${s} 步`, unreachable: '没有路（队列已空）', 'blocked-endpoint': '端点被挡：不搜索', invalid: '输入无效：先修正数据',
    stale: '迷宫已改动：旧搜索作废，请重新运行', start: '起', goal: '终', yours: '你的路径'},
  en: {partial: (k, n) => `search in progress: step ${k} of ${n}`, found: s => `found: ${s} steps`, unreachable: 'no path (queue empty)', 'blocked-endpoint': 'blocked endpoint: no search', invalid: 'invalid input: fix the data first',
    stale: 'maze edited: the old search is void, run again', start: 'S', goal: 'T', yours: 'your path'},
};

/** Cell geometry: the lab inverts clicks with the SAME function used to draw. y grows upward. */
export function gridGeometry(m, {width = 900, height = 640, pad = 44, padTop = 64, padLeft = pad, padBottom = pad, maxCell = 120} = {}) {
  const s = Math.min((width - padLeft - pad) / m.nx, (height - padTop - padBottom) / m.ny, maxCell);
  const ox = padLeft + (width - padLeft - pad - s * m.nx) / 2, oy = padTop + (height - padTop - padBottom - s * m.ny) / 2;
  return {s, ox, oy, width, height,
    x: gx => ox + gx * s, y: gy => oy + (m.ny - 1 - gy) * s,
    cx: gx => ox + (gx + 0.5) * s, cy: gy => oy + (m.ny - 1 - gy + 0.5) * s,
    toCell: (px, py) => [Math.floor((px - ox) / s), m.ny - 1 - Math.floor((py - oy) / s)]};
}

/**
 * Board(view, opts) -> SVG string.
 * view: {maze, run?, k?, show: {dist, parents, path, frontier, coords, order}, hi: [cells], changed: [cells],
 *        student: {path, check}, stale, title, dim, pathColor}
 */
export function Board(view, {width = 900, height = 640, lang = 'zh', id = 'board', compact = false, font = null, pickable = false, maxCell = 120} = {}) {
  const t = L[lang], V = VERDICT[lang];
  const m = view.maze;
  const run = view.run ?? lee(m);
  const snap = view.snap ?? snapshotAt(run, view.k ?? run.events.length, m);
  const show = {dist: true, parents: false, path: true, frontier: true, coords: !compact, ...(view.show ?? {})};
  const G = gridGeometry(m, compact ? {width, height, pad: 18, padTop: view.title || view.header !== false ? 36 : 18, padLeft: show.coords ? 30 : 18, padBottom: show.coords ? 28 : 18, maxCell}
    : {width, height, pad: 40, padTop: 70, padLeft: show.coords ? 58 : 40, padBottom: show.coords ? 52 : 40, maxCell});
  const s = G.s;
  const fs = font ?? Math.max(10, Math.min(compact ? 16 : 26, s * 0.38));
  const blocked = obstacleSet(m);
  const parts = [];
  const hid = `${id}-hatch`.replace(/[^A-Za-z0-9_-]/g, '');
  parts.push(`<defs><pattern id="${hid}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="${THEME.block}"/><line x1="0" y1="0" x2="0" y2="8" stroke="${THEME.hatch}" stroke-width="3"/></pattern>
    <marker id="${hid}-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${THEME.muted}"/></marker></defs>`);
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" fill="${THEME.bg}"/>`);
  const S = m.start, T = m.goal;
  const inQueue = new Set(snap.queue ?? []);
  const changed = new Set((view.changed ?? []).map(c => key(...c)));
  const hi = new Set((view.hi ?? []).map(c => key(...c)));
  const pathSet = new Set((show.path && snap.path ? snap.path : []).map(c => key(...c)));
  // cells
  for (let gx = 0; gx < m.nx; gx++) for (let gy = 0; gy < m.ny; gy++) {
    const k = key(gx, gy), x = G.x(gx), y = G.y(gy);
    const isB = blocked.has(k);
    let fill = isB ? `url(#${hid})` : THEME.free;
    if (!isB && show.frontier && snap.expanded?.has(k)) fill = THEME.expanded;
    parts.push(`<rect class="${pickable ? 'cell' : ''}" data-cell="${k}" x="${n1(x + 1)}" y="${n1(y + 1)}" width="${n1(s - 2)}" height="${n1(s - 2)}" rx="${compact ? 2 : 3}" fill="${fill}"${view.dim ? ' opacity="0.55"' : ''}${pickable ? ` tabindex="-1"` : ''}/>`);
    if (!isB && show.frontier && inQueue.has(k)) parts.push(`<rect x="${n1(x + 4)}" y="${n1(y + 4)}" width="${n1(s - 8)}" height="${n1(s - 8)}" rx="3" fill="none" stroke="${THEME.queued}" stroke-width="${compact ? 1.6 : 2.4}"/>`);
    if (changed.has(k)) parts.push(`<rect x="${n1(x + 2)}" y="${n1(y + 2)}" width="${n1(s - 4)}" height="${n1(s - 4)}" fill="none" stroke="${THEME.rose}" stroke-width="3" stroke-dasharray="6 4"/>`);
    if (hi.has(k)) parts.push(`<rect x="${n1(x + 2)}" y="${n1(y + 2)}" width="${n1(s - 4)}" height="${n1(s - 4)}" fill="none" stroke="${THEME.ink}" stroke-width="2.5"/>`);
  }
  // outer frame
  parts.push(`<rect x="${n1(G.ox)}" y="${n1(G.oy)}" width="${n1(s * m.nx)}" height="${n1(s * m.ny)}" fill="none" stroke="${THEME.axis}" stroke-width="1.5"/>`);
  if (show.coords) {
    const cf = Math.max(10, Math.min(18, s * 0.3));
    for (let gx = 0; gx < m.nx; gx++) parts.push(`<text x="${n1(G.cx(gx))}" y="${n1(G.oy + s * m.ny + cf + 6)}" font-family="JetBrains Mono" font-size="${n1(cf)}" fill="${THEME.tick}" text-anchor="middle">${gx}</text>`);
    for (let gy = 0; gy < m.ny; gy++) parts.push(`<text x="${n1(G.ox - 8)}" y="${n1(G.cy(gy) + cf * 0.35)}" font-family="JetBrains Mono" font-size="${n1(cf)}" fill="${THEME.tick}" text-anchor="end">${gy}</text>`);
  }
  // parent arrows (from a cell toward its parent)
  if (show.parents) for (const [k, p] of Object.entries(snap.parent ?? {})) {
    if (p === null) continue;
    const [ax, ay] = unkey(k), [bx, by] = unkey(p);
    const x0 = G.cx(ax), y0 = G.cy(ay), x1 = G.cx(bx), y1 = G.cy(by);
    const f0 = 0.18, f1 = 0.62;
    parts.push(`<line x1="${n1(x0 + (x1 - x0) * f0)}" y1="${n1(y0 + (y1 - y0) * f0)}" x2="${n1(x0 + (x1 - x0) * f1)}" y2="${n1(y0 + (y1 - y0) * f1)}" stroke="${THEME.muted}" stroke-width="${compact ? 1.2 : 2}" marker-end="url(#${hid}-ar)" opacity="0.85"/>`);
  }
  // path (search result)
  const poly = (path, col, w, dash = '') => path.length > 1 ? `<polyline points="${path.map(c => `${n1(G.cx(c[0]))},${n1(G.cy(c[1]))}`).join(' ')}" fill="none" stroke="${col}" stroke-width="${n1(w)}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''} opacity="0.95"/>` : '';
  if (show.path && snap.path) parts.push(poly(snap.path, view.pathColor ?? THEME.gold, Math.max(3, s * 0.16)));
  if (view.extraPath) parts.push(poly(view.extraPath.path, view.extraPath.color ?? THEME.blue, Math.max(2.5, s * 0.1), view.extraPath.dash ?? '8 6'));
  // the learner's path (Python result): drawn as returned, with every problem step marked
  let student = null;
  if (view.student) {
    const p = Array.isArray(view.student.path) ? view.student.path.filter(c => Array.isArray(c) && c.length === 2 && c.every(Number.isFinite)) : [];
    student = view.student.check ?? validatePath(m, view.student.path);
    parts.push(poly(p, student.optimal ? THEME.sage : student.legal ? THEME.blue : THEME.rose, Math.max(3, s * 0.13)));
    for (const is of student.issues ?? []) {
      if (is.index < 0 || !p[is.index]) continue;
      const c = p[is.index], x = G.cx(c[0]), y = G.cy(c[1]), r = s * 0.26;
      parts.push(`<path d="M${n1(x - r)} ${n1(y - r)} L${n1(x + r)} ${n1(y + r)} M${n1(x + r)} ${n1(y - r)} L${n1(x - r)} ${n1(y + r)}" stroke="${THEME.rose}" stroke-width="3.5" stroke-linecap="round"/>`);
    }
  }
  // distance labels
  if (show.dist) for (const [k, d] of Object.entries(snap.dist ?? {})) {
    const [gx, gy] = unkey(k);
    if ((gx === S[0] && gy === S[1]) || (gx === T[0] && gy === T[1] && !(view.labelGoal))) continue;
    const cur = snap.cur && key(...snap.cur) === k;
    const col = cur ? THEME.gold : pathSet.has(k) ? THEME.bg : THEME.ink;
    const halo = pathSet.has(k) ? '' : ` stroke="${THEME.bg}" stroke-width="3" paint-order="stroke"`;
    parts.push(`<text x="${n1(G.cx(gx))}" y="${n1(G.cy(gy) + fs * 0.36)}" font-family="JetBrains Mono" font-weight="700" font-size="${n1(fs)}" fill="${col}" text-anchor="middle"${halo}>${d}</text>`);
  }
  // endpoints
  for (const [c, col, lab] of [[S, THEME.gold, t.start], [T, THEME.teal, t.goal]]) {
    if (!Array.isArray(c) || !(c[0] >= 0 && c[0] < m.nx && c[1] >= 0 && c[1] < m.ny)) continue;
    const x = G.x(c[0]), y = G.y(c[1]), ins = s * 0.16;
    parts.push(`<rect x="${n1(x + ins)}" y="${n1(y + ins)}" width="${n1(s - 2 * ins)}" height="${n1(s - 2 * ins)}" rx="4" fill="${col}" stroke="${THEME.bg}" stroke-width="2"/>`);
    const lf = Math.max(10, Math.min(compact ? 15 : 24, s * 0.34));
    const d = snap.dist?.[key(...c)];
    const txt = c === T && d !== undefined && show.dist ? String(d) : lab;
    parts.push(`<text x="${n1(G.cx(c[0]))}" y="${n1(G.cy(c[1]) + lf * 0.36)}" font-family="${txt === lab && lang === 'zh' ? 'Noto Sans SC' : 'JetBrains Mono'}" font-weight="700" font-size="${n1(lf)}" fill="${THEME.bg}" text-anchor="middle">${E(txt)}</text>`);
  }
  // the cell being expanded and the neighbour being checked
  if (snap.cur && snap.partial !== false && snap.status === null) {
    const [gx, gy] = snap.cur;
    parts.push(`<rect x="${n1(G.x(gx) - 1)}" y="${n1(G.y(gy) - 1)}" width="${n1(s + 2)}" height="${n1(s + 2)}" rx="4" fill="none" stroke="${THEME.gold}" stroke-width="${compact ? 2.5 : 4}"/>`);
  }
  if (snap.check && snap.status === null) {
    const [gx, gy] = snap.check.cell, ok = snap.check.verdict === 'enqueue';
    const x = G.x(gx), y = G.y(gy);
    parts.push(`<rect x="${n1(x + 2)}" y="${n1(y + 2)}" width="${n1(s - 4)}" height="${n1(s - 4)}" rx="4" fill="none" stroke="${ok ? THEME.teal : THEME.rose}" stroke-width="${compact ? 2 : 3}" stroke-dasharray="7 5"/>`);
    if (!compact || s > 34) {
      const tf = Math.max(11, Math.min(20, s * 0.24)), label = V[snap.check.verdict];
      const tx = Math.min(Math.max(G.cx(gx), 40), width - 40), ty = Math.min(Math.max(y - 6, tf + 4), height - 6);
      parts.push(`<text x="${n1(tx)}" y="${n1(ty)}" font-family="Noto Sans SC" font-size="${n1(tf)}" fill="${ok ? THEME.teal : THEME.rose}" text-anchor="middle" stroke="${THEME.bg}" stroke-width="4" paint-order="stroke">${E(label)}</text>`);
    }
  }
  // header
  const head = [];
  if (view.title) head.push(view.title);
  if (view.header !== false) {
    if (view.stale) head.push(t.stale);
    else if (snap.partial && snap.status === null) head.push(t.partial(snap.k, snap.total));
    else if (snap.status === 'found') head.push(t.found(run.steps));
    else if (snap.status) head.push(t[snap.status]);
  }
  if (head.length) {
    const col = view.stale || (snap.status && snap.status !== 'found') ? THEME.rose : snap.partial && snap.status === null ? THEME.gold : THEME.muted;
    parts.push(`<text x="${compact ? 10 : 22}" y="${compact ? 24 : 42}" font-family="Noto Sans SC" font-size="${compact ? 14 : 22}" fill="${col}">${E(head.join(' · '))}</text>`);
  }
  return `<svg id="${E(id)}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${E(m.title?.[lang] ?? m.id ?? 'maze')}">${parts.join('')}</svg>`;
}

/** Legend next to boards. */
export function legendHtml(lang = 'zh') {
  const zh = lang === 'zh';
  const sw = (style, s) => `<span class="lg"><i style="${style}"></i>${E(s)}</span>`;
  return `<div class="legend">${sw(`--c:${THEME.gold};background:${THEME.gold}`, zh ? '起点' : 'start')}${sw(`--c:${THEME.teal};background:${THEME.teal}`, zh ? '终点' : 'goal')}${sw(`background:repeating-linear-gradient(45deg,${THEME.block} 0 3px,${THEME.hatch} 3px 5px)`, zh ? '障碍' : 'blocked')}${sw(`background:transparent;border:2px solid ${THEME.queued}`, zh ? '已入队（未展开）' : 'queued (not expanded)')}${sw(`background:${THEME.expanded}`, zh ? '已展开' : 'expanded')}${sw(`background:${THEME.gold};height:4px`, zh ? '最短路径' : 'shortest path')}</div>`;
}
