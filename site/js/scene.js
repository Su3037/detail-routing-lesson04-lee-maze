// Film scene composition: board + panel + caption for one semantic state. Used by render.html (frame export) and
// by the in-page synced preview. Pure string output from state; no timing logic here.
import {Board, escapeText as E, VERDICT} from './board.js';
import {key, unkey, manhattan, validatePath, leeVisitOnPop, legacyPython, oracleSteps} from './domain.js';

export const CODE = {
  zh: ['校验网格、端点和障碍', '起点或终点被挡 → 报告“端点被挡”', '起点 = 终点 → 返回 [起点]', 'queue ← [起点]; 已发现 ← {起点}; dist[起点] ← 0',
    'while queue 非空:', '    cur ← queue 队首出队', '    if cur = 终点: 沿 parent 回溯并返回', '    for nb in 邻居(cur)，顺序 +x −x +y −y:',
    '        越界 / 障碍 / 已发现 → 跳过', '        已发现 ∪= {nb}; dist[nb] ← dist[cur]+1; parent[nb] ← cur; 入队', '返回“没有路”'],
  en: ['validate grid, endpoints and obstacles', 'start or goal blocked → report blocked endpoint', 'start = goal → return [start]', 'queue ← [start]; discovered ← {start}; dist[start] ← 0',
    'while queue is not empty:', '    cur ← pop the front of queue', '    if cur = goal: trace parents back, return', '    for nb in neighbours(cur), order +x −x +y −y:',
    '        outside / blocked / discovered → skip', '        discovered ∪= {nb}; dist[nb] ← dist[cur]+1; parent[nb] ← cur; enqueue', 'return no path'],
};

const TXT = {
  zh: {
    brand: 'Su3037 · Detail Routing Lesson 04', titleWords: ['Lee ', '迷宫', '布线'], titleSub: '在有障碍的网格上，一层一层找到最短的走线', kicker2: '详细布线 · 第 4 课', rule: 'BFS',
    story: {
      wires: ['成千上万根导线', '沿格子走，不撞障碍'], shortest: ['哪一条最短？'], maze: ['起点、终点、几堵墙', '凭眼睛找：容易绕远', '让答案自己长出来'],
      ripple: ['一颗石子', '波一圈圈散开'], ripple2: ['每一圈，多走一步'], labels: ['格子上的数 = 最少步数', '墙挡住，就绕过去'],
      queue: ['先进先出', '处理过，不回头', '每格只进队一次'], reach: ['碰到终点', '沿来路往回找', '最短的走线'],
      noway: ['终点被围死', '波散尽，没碰到它', '没有路，也是答案'], ties: ['最短路不止一条', '长度一样，哪条都对'],
      chip: ['很多层，很多线网', '拥塞、拐弯、通孔', '最短 ≠ 最好', '代价与 A*：下一课', '一切从这道波开始', '一层一层，找到出路'],
    },
    ruleCard: ['先到的', '就是最短的'], steps: s => `${s} 步`, dfs: s => `凭感觉走的一条：${s} 步`, count: '最短路径的步数',
    contract: ['网格 nx × ny，格坐标 (x, y)，y 向上', '空格是顶点；上下左右相邻 = 一步，代价 1', '输入：起点、终点、障碍格集合', '输出：最短路径（含两端），或“没有路”', '不斜走、不穿障碍、不绕边'],
    layers: {head: ['距离 d', '这一层的格数', '累计'], note: ['先标 1 步，再标 2 步……', '第一次标上的数 = 最少步数', '最短路很多条：顺序决定挑哪条']},
    struct: {queue: '队列（队首在左）', disc: '已发现', exp: '已展开', cur: '当前格', nb: '正在检查', empty: '（空）', more: n => `… 还有 ${n} 个`},
    table: {head: ['格', 'dist', 'parent'], path: '路径', steps: '步数'},
    proof: ['队列里的距离只有 d 和 d + 1', '所以按距离从小到大出队', '第一次发现 = 最短；以后跳过', '每格最多入队一次 → 有限步内结束'], qd: '队列中的距离',
    wall: {head: ['', '曼哈顿下界', 'BFS 结果'], gap: '墙与缺口', none: '整列墙', noPath: '没有路', bound: '下界只在无障碍时一定达到'},
    cost: {rows: [['格子 V', 'v'], ['已发现', 'disc'], ['已展开', 'exp'], ['邻居检查', 'checks']], big: 'O(V + E) = O(nx · ny) 时间 · O(V) 额外空间', copy: n => `拷贝整条路径的写法：共拷 ${n} 个格`, notes: ['取队首 O(1)：数组 + 队首下标', '障碍查找 O(1)：一次建好集合', '路径只在最后回溯一次']},
    summary: ['BFS 一层层扩：第一次到达 = 最少步数', '入队即标记；parent 表最后重建路径', '先查越界和障碍，再判 start = goal；没有路如实报告'],
    asummary: ['先校验，再搜索；入队即标记', '无效输入 · 端点被挡 · 没有路：三种报告', '从任意一帧进实验台接着试'],
    srcclaim: {claim: '原课程：(4,1)→(7,1) “绕过” (5,2,2,2)', rect: '障碍覆盖 x = 5–6，y = 2–3', actual: '实际：y = 1 整行空着，直走', steps: '步数'},
    detour: {lower: '从下面绕', upper: '从上面绕', best: '最短'},
    ties: {head: ['路径', '合法', '步数', '最短？'], bfs: 'BFS 选中的（先 +y）', alt: '另一条（先 −y）', note: '判分：合法 + 长度 = 最短，路线不限'},
    visited: {head: ['写法', '入队次数', '队列最长', '步数'], enq: '入队即标记', pop: '出队才标记', note: '结果一样，工作量不一样'},
    stack: {head: ['', '步数'], bfs: 'BFS（队列）', dfs: 'DFS（栈）', note: '没有一层层的顺序，先到 ≠ 最短'},
    same: {head: ['情况', '本课', '原代码'], free: '起点 = 终点，空格', blk: '起点 = 终点，被挡', ok0: '[起点]，0 步', bad: '端点被挡', legacyOk: '[起点]（当成成功）'},
    noway: {lesson: '本课：没有路（队列已空）', wrap: '原包装函数：直接连 [起点, 终点]', bad: '穿过障碍、跳过中间格：不是合法路径'},
    notes: {limits: ['只数格子上的步数：没有层、通孔、拐弯', '不看拥塞和时序', '满轨道 ≠ 障碍，除非写进障碍表', '带代价：Dijkstra / A*（下一课）']},
    end: {lab: '实验台 · 挑战 · 在线 Python', site: 'su3037.github.io/detail-routing-lesson04-lee-maze', credit: '音乐：We Never (Remix)（若如初见）· Hi Noise / 秋成 · 不在本课的开放许可内'},
    status: {found: '找到', unreachable: '没有路', 'blocked-endpoint': '端点被挡', invalid: '输入无效'},
  },
  en: {
    brand: 'Su3037 · Detail Routing Lesson 04', titleWords: ['Lee ', 'maze ', 'routing'], titleSub: 'Find the shortest route on a blocked grid, layer by layer', kicker2: 'Detailed routing · Lesson 4', rule: 'BFS',
    story: {
      wires: ['Many thousands of wires', 'along the grid, around blockages'], shortest: ['Which one is shortest?'], maze: ['A start, a goal, some walls', 'By eye: easy to go the long way', 'Let the answer grow'],
      ripple: ['A stone in water', 'The wave spreads ring by ring'], ripple2: ['Each ring: one more step'], labels: ['Number on a cell = fewest steps', 'A wall in the way: go around'],
      queue: ['First in, first out', 'Handled once, never again', 'Each cell queued once'], reach: ['The goal is reached', 'Follow the way back', 'The shortest route'],
      noway: ['The goal is walled in', 'The wave dies out', 'No path is an answer'], ties: ['More than one shortest route', 'Same length: both right'],
      chip: ['Many layers, many nets', 'Congestion, bends, vias', 'Shortest ≠ best', 'Costs and A*: the next lesson', 'It starts with this wave', 'Layer by layer, a way through'],
    },
    ruleCard: ['First arrival', 'is the shortest'], steps: s => `${s} steps`, dfs: s => `One route by feel: ${s} steps`, count: 'steps on the shortest route',
    contract: ['Grid nx × ny, cells (x, y), y up', 'Free cells are vertices; side by side = one step, cost 1', 'Input: start, goal, set of blocked cells', 'Output: a shortest path (both ends), or no path', 'No diagonals, no blockages, no wrap-around'],
    layers: {head: ['distance d', 'cells in layer', 'total'], note: ['Mark 1 step, then 2 steps, ...', 'The first label = the fewest steps', 'Many shortest routes: the order picks one']},
    struct: {queue: 'queue (front on the left)', disc: 'discovered', exp: 'expanded', cur: 'current', nb: 'checking', empty: '(empty)', more: n => `… ${n} more`},
    table: {head: ['cell', 'dist', 'parent'], path: 'path', steps: 'steps'},
    proof: ['The queue holds only d and d + 1', 'so cells leave in order of distance', 'First discovery = shortest; later ones skipped', 'Each cell queued at most once → it ends'], qd: 'distances in the queue',
    wall: {head: ['', 'Manhattan bound', 'BFS result'], gap: 'wall with a gap', none: 'full wall', noPath: 'no path', bound: 'The bound is guaranteed only without blockages'},
    cost: {rows: [['cells V', 'v'], ['discovered', 'disc'], ['expanded', 'exp'], ['neighbour checks', 'checks']], big: 'O(V + E) = O(nx · ny) time · O(V) extra space', copy: n => `Copying whole paths instead: ${n} cells copied`, notes: ['Front of queue in O(1): array + head index', 'Blockage lookup in O(1): one set built once', 'Path traced back once at the end']},
    summary: ['BFS grows layer by layer: first arrival = fewest steps', 'Mark on enqueue; parents rebuild the path at the end', 'Check bounds and blockages before start = goal; report no path honestly'],
    asummary: ['Validate, then search; mark on enqueue', 'Invalid · blocked endpoint · no path: three reports', 'Pick up any frame in the lab'],
    srcclaim: {claim: 'Source: (4,1)→(7,1) "detours" around (5,2,2,2)', rect: 'blockage covers x = 5–6, y = 2–3', actual: 'Actually: row y = 1 is free, straight', steps: 'steps'},
    detour: {lower: 'under the block', upper: 'over the block', best: 'shortest'},
    ties: {head: ['route', 'legal', 'steps', 'shortest?'], bfs: 'chosen by BFS (+y first)', alt: 'the other (−y first)', note: 'Grading: legal + length = shortest, any route'},
    visited: {head: ['variant', 'enqueues', 'max queue', 'steps'], enq: 'mark on enqueue', pop: 'mark on pop', note: 'Same answer, different work'},
    stack: {head: ['', 'steps'], bfs: 'BFS (queue)', dfs: 'DFS (stack)', note: 'Without the layer order, first ≠ shortest'},
    same: {head: ['case', 'this lesson', 'source code'], free: 'start = goal, free', blk: 'start = goal, blocked', ok0: '[start], 0 steps', bad: 'blocked endpoint', legacyOk: '[start] (called a success)'},
    noway: {lesson: 'This lesson: no path (queue empty)', wrap: 'Source wrapper: joins [start, goal] directly', bad: 'Through the wall, skipping cells: not a legal path'},
    notes: {limits: ['Counts steps on cells only: no layers, vias, bends', 'No congestion or timing', 'A full track ≠ a blockage unless listed', 'Costs: Dijkstra / A* (next lesson)']},
    end: {lab: 'Lab · Challenges · Online Python', site: 'su3037.github.io/detail-routing-lesson04-lee-maze', credit: 'Music: We Never (Remix) · Hi Noise / Qiucheng · not covered by this lesson\'s open licence'},
    status: {found: 'found', unreachable: 'no path', 'blocked-endpoint': 'blocked endpoint', invalid: 'invalid input'},
  },
};

const num = v => `<b class="num">${E(v)}</b>`;
const list = (items, reveal, cls = 'notes') => `<ul class="${cls}">${items.map((x, i) => `<li class="${i < reveal ? 'on' : 'off'}">${E(x)}</li>`).join('')}</ul>`;
const cs = k => { const [x, y] = unkey(k); return `(${x},${y})`; };

/** Queue strip: the FIFO contents with their distance labels (front first). */
export function queueStrip(snap, t, {max = 9} = {}) {
  const q = snap.queue ?? [];
  if (!q.length) return `<div class="qstrip empty">${E(t.struct.empty)}</div>`;
  return `<div class="qstrip">${q.slice(0, max).map((k, i) => `<span class="qcell${i === 0 ? ' front' : ''}">${E(cs(k))}<small>${snap.dist[k]}</small></span>`).join('')}${q.length > max ? `<span class="qmore">${E(t.struct.more(q.length - max))}</span>` : ''}</div>`;
}
export function codeBlock(lang, line) {
  return `<pre class="code">${CODE[lang].map((l, i) => `<div class="${i + 1 === line ? 'hl' : ''}"><i>${i + 1}</i>${E(l)}</div>`).join('')}</pre>`;
}

const PANELS = {
  walk: (s, t) => `<p class="walk-step num">${E(s.lang === 'zh' ? `第 ${Number(s.panel.step.slice(1))} 步，共 9 步` : `Step ${Number(s.panel.step.slice(1))} of 9`)}</p>`,
  title(s, t) {
    const n = s.panel.shown === undefined ? Infinity : s.panel.shown;
    const head = t.titleWords.map((w, i) => `<span class="${i < n ? 'on' : 'off'}">${E(w)}</span>`).join('');
    return `<div class="title-card"><div class="kicker">${E(s.filmTitle)}</div><h1 class="latin">${head}</h1><div class="hpwl" style="opacity:${n > 3 ? 1 : 0}">${E(t.rule)}</div><p style="opacity:${n > 4 ? 1 : 0}">${E(t.kicker2)} · ${E(t.titleSub)}</p></div>`;
  },
  story(s, t) {
    let out = list(t.story[s.panel.set], s.panel.reveal, 'story');
    if (s.panel.dfs) out += `<div class="eq big">${E(t.dfs(s.panel.dfs))}</div>`;
    return out;
  },
  rule: (s, t) => `<div class="big-rule"><div class="num">${E(t.ruleCard[0])}</div><p>${E(t.ruleCard[1])}</p></div>`,
  count: (s, t) => `<div class="big-rule"><div class="num">${E(String(s.panel.steps))}</div><p>${E(t.count)}</p></div>`,
  end: (s, t) => `<div class="end-card"><div class="kicker">${E(s.filmTitle)}</div><h1>${E(t.end.lab)}</h1><p class="site">${E(t.end.site)}</p><p class="credit ${s.panel.credit ? 'on' : 'off'}">${E(t.end.credit)}</p></div>`,
  notes: (s, t) => list(t.notes[s.panel.set], s.panel.reveal),
  contract: (s, t) => list(t.contract, [2, 4, 5][s.panel.reveal - 1] ?? 5),
  layers(s, t) {
    const sn = s.snap, by = [];
    for (const [k, d] of Object.entries(sn.dist)) by[d] = (by[d] ?? 0) + 1;
    let acc = 0;
    const rows = by.map((n, d) => { acc += n ?? 0; return `<tr class="${d === sn.layer ? 'cur' : 'on'}"><td>${d}</td><td>${num(String(n ?? 0))}</td><td>${acc}</td></tr>`; }).join('');
    return `<table class="tbl compact"><tr>${t.layers.head.map(h => `<th>${E(h)}</th>`).join('')}</tr>${rows}</table>${list(t.layers.note, s.panel.reveal)}`;
  },
  struct(s, t) {
    const sn = s.snap, T = t.struct;
    const v = sn.check ? `${cs(key(...sn.check.cell))} → ${VERDICT[s.lang][sn.check.verdict]}` : '—';
    return `${codeBlock(s.lang, sn.line)}<div class="kv"><span>${E(T.cur)}: ${num(sn.cur ? cs(key(...sn.cur)) : '—')}</span><span>${E(T.nb)}: ${num(v)}</span><span>${E(T.disc)}: ${num(String(sn.discovered))}</span><span>${E(T.exp)}: ${num(String(sn.expandedCount))}</span></div>
      <p class="sub">${E(T.queue)}</p>${queueStrip(sn, t)}`;
  },
  table(s, t) {
    const sn = s.snap, T = t.table;
    const keys = Object.keys(sn.dist);
    const rows = keys.map(k => `<tr class="${sn.cur && key(...sn.cur) === k ? 'cur' : 'on'}"><td>${E(cs(k))}</td><td>${num(String(sn.dist[k]))}</td><td>${E(sn.parent[k] ? cs(sn.parent[k]) : '—')}</td></tr>`).join('');
    let out = `<table class="tbl compact tight"><tr>${T.head.map(h => `<th>${E(h)}</th>`).join('')}</tr>${rows}</table>`;
    if (s.panel.path && s.run.path) out += `<div class="eq big">${E(T.steps)} = ${num(String(s.run.steps))} · ${E(s.run.path.map(c => `(${c[0]},${c[1]})`).join('→'))}</div>`;
    else out += `<p class="sub">${E(t.struct.queue)}</p>${queueStrip(sn, t, {max: 6})}`;
    return out;
  },
  proof(s, t) {
    const sn = s.snap, ds = (sn.queue ?? []).map(k => sn.dist[k]);
    return `${list(t.proof, s.panel.reveal + 1)}<p class="sub">${E(t.qd)}</p><div class="eq big">[ ${ds.map(d => num(String(d))).join(', ') || '—'} ]</div>`;
  },
  wall(s, t) {
    const W = t.wall, F = s.fixtures;
    const row = (lab, m, cur) => { const st = oracleSteps(m); return `<tr class="${cur ? 'cur' : 'on'}"><td>${E(lab)}</td><td>${num(String(manhattan(m)))}</td><td>${st === null ? `<span class="badv">${E(W.noPath)}</span>` : num(String(st))}</td></tr>`; };
    return `<table class="tbl"><tr>${W.head.map(h => `<th>${E(h)}</th>`).join('')}</tr>${row(W.gap, F.wallGap, s.panel.step <= 1)}${s.panel.step >= 2 || s.panel.bound ? row(W.none, F.unreachable, s.panel.step === 2) : ''}</table>
      ${s.panel.step >= 1 ? `<div class="note on">${E(W.bound)}</div>` : ''}`;
  },
  cost(s, t) {
    const r = s.run, checks = r.events.filter(e => e.op === 'check').length, m = s.board.maze;
    const vals = {v: m.nx * m.ny, disc: r.discovered, exp: r.expanded, checks};
    const copies = legacyPython(m).copies;
    return `<table class="tbl">${t.cost.rows.map(([lab, k]) => `<tr class="on"><td>${E(lab)}</td><td>${num(String(vals[k]))}</td></tr>`).join('')}</table>
      <div class="eq big">${E(t.cost.big)}</div>${list(t.cost.notes, s.panel.reveal)}${s.panel.reveal >= 3 ? `<div class="warn on">${E(t.cost.copy(copies))}</div>` : ''}`;
  },
  summary: (s, t) => list(t[s.panel.set ?? 'summary'], s.panel.reveal, 'summary'),
  srcclaim(s, t) {
    const C = t.srcclaim;
    return `${list([C.claim, C.rect, C.actual], s.panel.step + 2)}${s.panel.step >= 1 ? `<div class="eq big">${E(C.steps)} = ${num(String(s.run.steps))} · ${E(s.run.path.map(c => `(${c[0]},${c[1]})`).join('→'))}</div>` : ''}`;
  },
  detour(s, t) {
    const D = t.detour, up = validatePath(s.board.maze, s.board.extraPath?.path ?? null);
    return s.panel.step < 1 ? `<div class="eq big">(4,2) → (7,2)</div>` : `<table class="tbl"><tr class="cur"><td>${E(D.lower)}</td><td>${num(String(s.run.steps))}</td><td>${E(D.best)}</td></tr><tr class="on"><td>${E(D.upper)}</td><td>${num(String(up.steps))}</td><td></td></tr></table>`;
  },
  ties(s, t) {
    const T = t.ties, m = s.board.maze, a = validatePath(m, s.run.path), b = validatePath(m, s.panel.alt);
    const yes = v => (v ? '✓' : '✗');
    return `<table class="tbl"><tr>${T.head.map(h => `<th>${E(h)}</th>`).join('')}</tr><tr class="on"><td>${E(T.bfs)}</td><td>${yes(a.legal)}</td><td>${num(String(a.steps))}</td><td>${yes(a.optimal)}</td></tr><tr class="on"><td>${E(T.alt)}</td><td>${yes(b.legal)}</td><td>${num(String(b.steps))}</td><td>${yes(b.optimal)}</td></tr></table>
      <div class="note ${s.panel.step >= 1 ? 'on' : 'off'}">${E(T.note)}</div>`;
  },
  visited(s, t) {
    const T = t.visited, m = s.board.maze, p = leeVisitOnPop(m);
    return `<table class="tbl"><tr>${T.head.map(h => `<th>${E(h)}</th>`).join('')}</tr><tr class="on"><td>${E(T.enq)}</td><td>${num(String(s.run.discovered))}</td><td>—</td><td>${num(String(s.run.steps))}</td></tr><tr class="${s.panel.step >= 0 ? 'on' : 'off'}"><td>${E(T.pop)}</td><td class="badv">${p.pushes}</td><td>${p.maxQueue}</td><td>${num(String(p.steps))}</td></tr></table>
      <div class="note ${s.panel.step >= 1 ? 'on' : 'off'}">${E(T.note)}</div>`;
  },
  stack(s, t) {
    const T = t.stack;
    return `<table class="tbl"><tr>${T.head.map(h => `<th>${E(h)}</th>`).join('')}</tr><tr class="on"><td>${E(T.dfs)}</td><td class="badv">${s.panel.dfs}</td></tr><tr class="${s.panel.step >= 1 ? 'on' : 'off'}"><td>${E(T.bfs)}</td><td>${num(String(s.run.steps))}</td></tr></table>
      <div class="note ${s.panel.step >= 1 ? 'on' : 'off'}">${E(T.note)}</div>`;
  },
  same(s, t) {
    const T = t.same;
    return `<table class="tbl"><tr>${T.head.map(h => `<th>${E(h)}</th>`).join('')}</tr><tr class="${s.panel.step === 0 ? 'cur' : 'on'}"><td>${E(T.free)}</td><td>${num(T.ok0)}</td><td>${E(T.ok0)}</td></tr><tr class="${s.panel.step >= 1 ? 'cur' : 'off'}"><td>${E(T.blk)}</td><td>${num(T.bad)}</td><td class="badv">${E(T.legacyOk)}</td></tr></table>`;
  },
  noway(s, t) {
    const N = t.noway;
    return `${list([N.lesson, N.wrap], s.panel.step + 1)}${s.panel.step >= 1 ? `<div class="warn on">${E(N.bad)}</div>` : ''}`;
  },
  queue(s, t) {
    return `${list(t.story[s.panel.set], s.panel.reveal, 'story')}<p class="sub">${E(t.struct.queue)}</p>${queueStrip(s.snap, t, {max: 6})}`;
  },
};

export function Scene(state, script, {lang = 'zh', captions = true, fixtures = null} = {}) {
  const t = TXT[lang];
  const cue = script.cues[state.cueIndex];
  const chapter = script.chapters[state.chapter][lang];
  const s = {...state, lang, filmTitle: script.title[lang], fixtures};
  let boards = '';
  const bopt = {lang, id: 'film-board', font: null};
  if (state.panel.kind === 'walk') boards = walkStage(state, lang);
  else if (state.board && state.layout === 'wide') boards = `<div class="boards wide">${Board(state.board, {...bopt, width: 1110, height: 776})}</div>`;
  else if (state.board) boards = `<div class="boards one ${state.layout === 'title' ? 'faded' : ''}">${Board(state.board, {...bopt, width: 1060, height: 706})}</div>`;
  const panel = PANELS[state.panel.kind](s, t);
  const cap = captions && state.caption ? `<div class="caption"><div class="shade"></div><p class="main">${E(state.caption[lang])}</p>${lang === 'zh' && state.caption.en ? `<p class="second">${E(state.caption.en)}</p>` : ''}</div>` : '';
  const pcls = state.panel.kind === 'walk' ? ' walk' : !state.board ? ' full' : state.layout === 'wide' ? ' narrow' : '';
  return `<section class="film-frame layout-${state.layout}" data-cue="${state.cueId}" lang="${lang === 'zh' ? 'zh-CN' : 'en'}"><header><span class="brand">${E(t.brand)}</span><span class="chap">${E(chapter)}</span><span class="film">${E(script.title[lang].split(' · ')[0])}</span></header>${boards}<div class="panel${pcls}"><h2>${E(cue.title[lang])}</h2>${panel}</div>${cap}</section>`;
}

const WALK = {zh: {missing: '（实验台截图尚未录制：运行 scripts/record-walk.mjs）'}, en: {missing: '(Lab screenshots not recorded yet: run scripts/record-walk.mjs)'}};
const CURSOR = '<path d="M0 0 L0 30 L8 23 L13.5 35 L18.5 33 L13 21.5 L23 21.5 Z" fill="#fffdf8" stroke="#0b1b1f" stroke-width="2" stroke-linejoin="round"/>';
function walkStage(state, lang) {
  const w = state.walk;
  if (!w) return `<div class="walk-stage"><div class="walk-missing">${E(WALK[lang].missing)}</div></div>`;
  const W = 1380, H = Math.round(W * w.viewport.h / w.viewport.w);
  const [fx, fy, fw] = w.focus ?? [0, 0, w.viewport.w, w.viewport.h];
  const k = W / fw;
  const [cx0, cy0] = w.cursor ?? [w.viewport.w / 2, w.viewport.h / 2];
  const cx = (cx0 - fx) * k, cy = (cy0 - fy) * k;
  const ring = w.click == null ? '' : `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(12 + 40 * w.click).toFixed(1)}" fill="none" stroke="#ddbd78" stroke-width="4" opacity="${(1 - w.click).toFixed(3)}"/>`;
  return `<div class="walk-stage"><div class="walk-chrome"><i></i><i></i><i></i><span>su3037.github.io/detail-routing-lesson04-lee-maze/${lang === 'en' ? '?lang=en' : ''}</span></div>
    <div class="walk-shot" style="width:${W}px;height:${H}px"><img src="${E(w.img)}" style="left:${(-fx * k).toFixed(1)}px;top:${(-fy * k).toFixed(1)}px;width:${(w.viewport.w * k).toFixed(1)}px;height:${(w.viewport.h * k).toFixed(1)}px" alt="">
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${ring}<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(1.25)">${CURSOR}</g></svg></div></div>`;
}

export {TXT as SCENE_TEXT};
