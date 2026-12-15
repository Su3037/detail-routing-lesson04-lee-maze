// Checkpoint questions for the four films, and the small maze model in the "Try it" panel.
// Every distance, queue, path and status the panel shows comes from domain.js (the same code as the lab), and the
// panel keeps its own copy of the maze: it never edits the lab's maze or the film's frozen frame.
import {lee, snapshotAt, layerEnd, nextPop, clone, toggleBlocked, moveEndpoint, dfsPath, validatePath, key} from './domain.js';
import {Board, escapeText as E} from './board.js';
import {queueStrip, SCENE_TEXT} from './scene.js';

const t2 = (zh, en) => ({zh, en});

// after: the cue whose end is the pause point (just before the film reveals the answer). answer: index of the right option.
export const CHECKPOINTS = {
  story: [
    {id: 'label', after: 's06', short: t2('格子上的数是什么意思？', 'What does the number on a cell mean?'),
      q: t2('波一圈圈扩开。一个格子第一次被波碰到时标上的数，表示什么？', 'The wave spreads ring by ring. The number a cell gets when the wave first reaches it means what?'),
      options: [t2('从起点走到这里最少要几步', 'The fewest steps from the start to here'), t2('离终点还有几步', 'Steps still left to the goal'), t2('这格被检查了几次', 'How many times the cell was checked')], answer: 0,
      hints: [null, t2('波是从起点出发的，它还不知道终点在哪儿。', 'The wave starts at the start; it does not know where the goal is.'), t2('每个格只在第一次碰到时标数，之后跳过。', 'A cell is labelled only the first time; later it is skipped.')],
      explain: t2('第 d 圈的格子离起点正好 d 步，所以第一次标上的数就是最少步数。终点的数就是最短路的长度。', 'Cells in ring d are exactly d steps from the start, so the first label is the fewest steps. The goal\'s number is the shortest length.'),
      try: {title: t2('一层一层地长出来', 'Grow it layer by layer'), maze: 'wallGap', start: 0}},
    {id: 'walled', after: 's11', short: t2('终点被围死会怎样？', 'What if the goal is walled in?'),
      q: t2('如果把终点四周都砌上墙，Lee 算法会怎样？', 'If the goal is walled in on every side, what does Lee do?'),
      options: [t2('穿过一堵墙直接连过去', 'Cross one wall and connect'), t2('队列被取空，报告“没有路”', 'The queue runs empty and it reports no path'), t2('一直搜索，停不下来', 'It searches forever')], answer: 1,
      hints: [t2('Lee 从不走进障碍格。', 'Lee never steps into a blocked cell.'), null, t2('每个格最多入队一次，格子数是有限的。', 'Each cell is queued at most once and there are finitely many cells.')],
      explain: t2('能到的格都被展开以后，队列就空了：结果是“没有路”。这是一个正确的答案。', 'Once every reachable cell is expanded the queue is empty: the result is no path. That is a correct answer.'),
      try: {title: t2('砌墙或拆墙，看终点能否到达', 'Add or remove walls and see if the goal is reachable'), maze: 'unreachable', toggles: [[1, 0], [1, 1], [1, 2]]}},
    {id: 'ties', after: 's12', short: t2('两条一样长的路，哪条对？', 'Two equal routes: which is right?'),
      q: t2('绕过中间一格，上绕 6 步，下绕也 6 步。哪一条是正确答案？', 'Around the middle cell, over is 6 steps and under is 6 steps. Which is the right answer?'),
      options: [t2('只有上绕', 'Only over'), t2('只有下绕', 'Only under'), t2('两条都对', 'Both are right')], answer: 2,
      hints: [t2('上绕是 BFS 按 +y 先于 −y 挑中的，但这只是平局时的顺序。', 'BFS picks over because +y comes before −y, but that is only a tie-break.'), t2('下绕也合法，长度也是 6。', 'Under is legal too, and also 6 steps.'), null],
      explain: t2('两条都合法、都是 6 步，所以都是最短路。判分看合法和长度，不看是哪一条。', 'Both are legal and 6 steps, so both are shortest. Grading checks legality and length, not which one.'),
      try: {title: t2('比较两条路', 'Compare the two routes'), maze: 'twoWays', alt: [[0, 1], [1, 1], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1]]}},
  ],
  concise: [
    {id: 'corner', after: 'k02', short: t2('5 × 5 角到角几步？', 'Corner to corner on 5 × 5?'),
      q: t2('5 × 5 的空网格，从 (0,0) 走到 (4,4)，最少几步？', 'On an open 5 × 5 grid, how many steps at least from (0,0) to (4,4)?'),
      options: [t2('4 步', '4'), t2('8 步', '8'), t2('16 步', '16'), t2('25 步', '25')], answer: 1,
      hints: [t2('不能斜着走。', 'No diagonal moves.'), null, t2('那是绕远的走法，最短路不会回头。', 'That is a long way round; a shortest path never doubles back.'), t2('那是格子总数，不是步数。', 'That is the number of cells, not steps.')],
      explain: t2('向右 4 步、向上 4 步，共 8 步；没有障碍时它等于曼哈顿距离。', '4 right and 4 up: 8 steps. Without blockages this equals the Manhattan distance.'),
      try: {title: t2('一层一层数到终点', 'Count layer by layer to the goal'), maze: 'open5', start: 0}},
    {id: 'queue', after: 'k04', short: t2('第一步之后队列里是谁？', 'What is in the queue after the first step?'),
      q: t2('4 × 3 的小例子：队首 (0,0) 出队，它的右边 (1,0) 是墙，上面 (0,1) 是空格。四个邻居查完后，队列里是？', 'In the 4 × 3 example, (0,0) leaves the queue. Its right neighbour (1,0) is a wall and (0,1) above is free. After checking all four, what is in the queue?'),
      options: [t2('[(0,1)]', '[(0,1)]'), t2('[(1,0), (0,1)]', '[(1,0), (0,1)]'), t2('[(0,1), (0,−1)]', '[(0,1), (0,−1)]'), t2('空', 'empty')], answer: 0,
      hints: [null, t2('墙格不会入队。', 'A wall cell is never queued.'), t2('(0,−1) 在网格外面。', '(0,−1) is outside the grid.'), t2('(0,1) 是空格，而且还没被发现过。', '(0,1) is free and not yet discovered.')],
      explain: t2('+x 是墙，−x 和 −y 出界，只有 +y 的 (0,1) 入队，距离 1、父格 (0,0)。', '+x is a wall, −x and −y are outside, so only (0,1) via +y is queued, with distance 1 and parent (0,0).'),
      try: {title: t2('一次一个操作', 'One operation at a time'), maze: 'tiny', start: 0, single: true}},
    {id: 'gap', after: 'k06', short: t2('墙只留一个缺口，几步？', 'A wall with one gap: how many steps?'),
      q: t2('x = 2 这一列是墙，只在最上面 (2,4) 留了缺口。从 (0,2) 到 (4,2) 最短几步？', 'Column x = 2 is a wall except a gap at the top, (2,4). How many steps at least from (0,2) to (4,2)?'),
      options: [t2('4 步', '4'), t2('6 步', '6'), t2('8 步', '8'), t2('没有路', 'no path')], answer: 2,
      hints: [t2('4 是曼哈顿距离，直线被墙挡住了。', '4 is the Manhattan distance; the straight line is blocked.'), t2('先上到第 4 行要 2 步，过缺口再下来又要 2 步。', 'Going up to row 4 takes 2 steps, and coming back down takes 2 more.'), null, t2('缺口 (2,4) 是空的。', 'The gap (2,4) is free.')],
      explain: t2('上 2、右 4、下 2：共 8 步。曼哈顿距离 4 只是下界。', 'Up 2, right 4, down 2: 8 steps. The Manhattan distance 4 is only a lower bound.'),
      try: {title: t2('堵上或打开缺口', 'Close or open the gap'), maze: 'wallGap', toggles: [[2, 4], [2, 2]]}},
  ],
  advanced: [
    {id: 'claim', after: 'a01', short: t2('(4,1)→(7,1) 要绕行吗？', 'Does (4,1)→(7,1) detour?'),
      q: t2('障碍矩形 (x=5, y=2, w=2, h=2) 按半开区间盖住格子。从 (4,1) 到 (7,1) 最短几步？', 'The blockage rectangle (x=5, y=2, w=2, h=2) covers cells half-open. How many steps at least from (4,1) to (7,1)?'),
      options: [t2('3 步，直走', '3, straight'), t2('5 步，绕到下面', '5, around underneath'), t2('7 步，绕到上面', '7, over the top')], answer: 0,
      hints: [null, t2('矩形只盖住 y = 2 和 y = 3 两行。', 'The rectangle covers only rows y = 2 and 3.'), t2('y = 1 这一行根本没被挡。', 'Row y = 1 is not blocked at all.')],
      explain: t2('5 ≤ x < 7、2 ≤ y < 4：y = 1 整行空着，三步直走。原课程把它叫作“绕行”是错的；真正的绕行要把两端放到 y = 2。', '5 ≤ x < 7 and 2 ≤ y < 4: row y = 1 is free, three straight steps. Calling it a detour is the source\'s mistake; a real detour puts both ends on y = 2.'),
      try: {title: t2('换一行试试', 'Try another row'), maze: 'srcStraight', variants: [{label: t2('y = 1', 'y = 1'), maze: 'srcStraight'}, {label: t2('y = 2', 'y = 2'), maze: 'srcDetour'}]}},
    {id: 'stack', after: 'a06', short: t2('换成栈还是最短吗？', 'Still shortest with a stack?'),
      q: t2('把队列换成栈（后进先出），在 5 × 5 空网格上从 (0,0) 到 (4,4)。找到的路一定是 8 步吗？', 'Replace the queue with a stack (last in, first out) on the open 5 × 5 grid from (0,0) to (4,4). Is the route found always 8 steps?'),
      options: [t2('一定是 8 步', 'Always 8'), t2('不一定，可能长得多', 'Not necessarily; it can be much longer'), t2('一定更短', 'Always shorter')], answer: 1,
      hints: [t2('栈会一直往最后放进去的方向钻。', 'A stack keeps digging in the direction pushed last.'), null, t2('8 步已经是下界，不可能更短。', '8 is already the lower bound; nothing is shorter.')],
      explain: t2('栈没有“一层一层”的顺序。同样的邻居顺序下，深度优先找到的是一条 16 步的路，合法但不是最短。', 'A stack has no layer order. With the same neighbour order, depth-first finds a 16-step route: legal, but not shortest.'),
      try: {title: t2('对比 BFS 与 DFS', 'Compare BFS and DFS'), maze: 'open5', dfs: true}},
    {id: 'same', after: 'a07', short: t2('被挡住的起点 = 终点？', 'A blocked start = goal?'),
      q: t2('起点 = 终点 = (1,1)，而 (1,1) 本身是障碍格。正确的报告是？', 'Start = goal = (1,1), and (1,1) itself is blocked. What is the correct report?'),
      options: [t2('路径 [(1,1)]，0 步', 'path [(1,1)], 0 steps'), t2('端点被挡，不算成功', 'blocked endpoint, not a success'), t2('搜索后：没有路', 'no path, after a search')], answer: 1,
      hints: [t2('这正是原代码的错误：它在查障碍之前就走了捷径。', 'That is exactly the source\'s bug: it takes the shortcut before checking blockages.'), null, t2('端点被挡时根本不用搜索，这是另一种报告。', 'With a blocked endpoint there is nothing to search; it is a different report.')],
      explain: t2('先校验越界和障碍，再判断起点是否等于终点。被挡住的端点要单独报告。', 'Check bounds and blockages first, then start = goal. A blocked endpoint gets its own report.'),
      try: {title: t2('把这一格砌上或拆开', 'Block or free this cell'), maze: 'same', toggles: [[1, 1]]}},
  ],
  lab: [
    {id: 'seal', after: 'w04', short: t2('再砌一格墙会怎样？', 'One more wall cell?'),
      q: t2('4 × 3 小例子里，再把 (2,2) 砌成墙。从 (0,0) 到 (3,0) 还有路吗？', 'In the 4 × 3 example, also block (2,2). Is there still a route from (0,0) to (3,0)?'),
      options: [t2('有，还是 7 步', 'Yes, still 7'), t2('有，变成 9 步', 'Yes, now 9'), t2('没有路了', 'No path any more')], answer: 2,
      hints: [t2('原来的路经过 (2,2)。', 'The old route used (2,2).'), t2('左边三格 (0,*) 和 (1,2) 还能从别处出去吗？', 'Can (0,*) and (1,2) get out any other way?'), null],
      explain: t2('墙 (1,0)、(1,1) 加上 (2,2) 把左边 4 个格完全围住，队列取空：没有路。', 'Walls at (1,0), (1,1) and (2,2) close off the four left cells; the queue runs empty: no path.'),
      try: {title: t2('砌上或拆开 (2,2)', 'Block or free (2,2)'), maze: 'tiny', toggles: [[2, 2], [1, 1]]}},
    {id: 'stale', after: 'w06', short: t2('改了迷宫，旧搜索还能用吗？', 'After an edit, is the old search valid?'),
      q: t2('搜索走到一半时砌了一格墙。旧的距离和队列还能接着用吗？', 'Halfway through a search you add a wall. Can the old distances and queue be continued?'),
      options: [t2('能，接着搜就行', 'Yes, just continue'), t2('不能：旧搜索作废，从起点重新开始', 'No: the old search is void; restart from the start'), t2('只要终点没动就能', 'Yes, if the goal did not move')], answer: 1,
      hints: [t2('新墙可能挡住了已经算过的距离背后的路。', 'The new wall may block routes behind distances already computed.'), null, t2('终点不动，距离一样可能变。', 'Even with the goal fixed, distances can change.')],
      explain: t2('距离标签是对旧迷宫算的。实验台在每次改动后都清掉旧轨迹，重新开始。', 'The labels were computed for the old maze. The lab discards the old trace after every edit and restarts.'),
      try: {title: t2('改一格，看搜索重来', 'Edit one cell and watch the search restart'), maze: 'tiny', start: 0, single: true, toggles: [[2, 2], [3, 1]]}},
  ],
};

const UI = {
  zh: {step: '单步', layer: '下一层', all: '到底', restart: '重来', dfs: '显示 DFS（栈）的路', steps: s => `${s} 步`, status: {found: '找到', unreachable: '没有路', 'blocked-endpoint': '端点被挡', invalid: '输入无效'}, partial: '搜索中',
    block: c => `砌墙 / 拆墙 (${c[0]}, ${c[1]})`, alt: '另一条路', legal: '合法', optimal: '最短', yes: '是', no: '否', q: '队列', layerOf: d => `当前层 d = ${d}`, voided: '迷宫改了：旧搜索作废，已从头开始。'},
  en: {step: 'Step', layer: 'Next layer', all: 'To the end', restart: 'Restart', dfs: 'Show the DFS (stack) route', steps: s => `${s} steps`, status: {found: 'found', unreachable: 'no path', 'blocked-endpoint': 'blocked endpoint', invalid: 'invalid input'}, partial: 'searching',
    block: c => `Block / free (${c[0]}, ${c[1]})`, alt: 'The other route', legal: 'legal', optimal: 'shortest', yes: 'yes', no: 'no', q: 'queue', layerOf: d => `layer d = ${d}`, voided: 'Maze edited: the old search is void and restarted.'},
};

/** Mount the maze model for one checkpoint into `el`. All values come from domain.lee / snapshotAt / validatePath. */
export function createTryMount(fixtures) {
  return function mountTry(el, spec, lang) {
    const u = UI[lang];
    let vi = 0;
    const baseOf = () => clone(fixtures[spec.variants ? spec.variants[vi].maze : spec.maze]);
    let maze = baseOf(), run = lee(maze), k = spec.start === 0 ? 0 : run.events.length, showDfs = false, note = '';
    const handlers = [];
    const on = (node, ev, fn) => { node.addEventListener(ev, fn); handlers.push(() => node.removeEventListener(ev, fn)); };
    function render() {
      const snap = snapshotAt(run, k, maze);
      const dfs = showDfs ? dfsPath(maze) : null;
      const alt = spec.alt && snap.status === 'found' ? spec.alt : null;
      const svg = Board({maze, run, k, snap, show: {coords: true}, extraPath: dfs ? {path: dfs, color: '#d99a9a', dash: ''} : alt ? {path: alt, color: '#86a9e0'} : null},
        {width: 340, height: 250, lang, compact: true, id: `try-${spec.maze}-${vi}`});
      const st = snap.status ? u.status[snap.status] : u.partial;
      let info = `<p class="try-read"><b>${E(st)}</b>${snap.status === 'found' ? ` · ${E(u.steps(run.steps))}` : ` · ${E(u.layerOf(snap.layer))}`}</p>`;
      if (dfs) { const c = validatePath(maze, dfs); info += `<p class="try-read">DFS: ${E(u.steps(c.steps))} · BFS: ${E(u.steps(run.steps))}</p>`; }
      if (alt) { const c = validatePath(maze, alt); info += `<p class="try-read">${E(u.alt)}: ${E(u.steps(c.steps))} · ${E(u.legal)} ${c.legal ? u.yes : u.no} · ${E(u.optimal)} ${c.optimal ? u.yes : u.no}</p>`; }
      const ctl = `<div class="try-ctl"><button type="button" data-t="${spec.single ? 'step' : 'layer'}">${E(spec.single ? u.step : u.layer)}</button>${spec.single ? `<button type="button" data-t="layer">${E(u.layer)}</button>` : ''}<button type="button" data-t="all">${E(u.all)}</button><button type="button" data-t="restart">${E(u.restart)}</button></div>`;
      const vars = spec.variants ? `<div class="try-vars">${spec.variants.map((v, i) => `<button type="button" data-v="${i}" aria-pressed="${i === vi}">${E(v.label[lang])}</button>`).join('')}</div>` : '';
      const tog = (spec.toggles ?? []).map(c => `<button type="button" data-cell="${c[0]},${c[1]}">${E(u.block(c))}</button>`).join('');
      const dfsBox = spec.dfs ? `<label class="try-dfs"><input type="checkbox" data-t="dfs"${showDfs ? ' checked' : ''}> ${E(u.dfs)}</label>` : '';
      el.innerHTML = `${vars}<div class="try-board">${svg}</div>${info}${ctl}${tog ? `<div class="try-toggles">${tog}</div>` : ''}${dfsBox}
        <div class="try-q"><span class="small muted">${E(u.q)}</span>${queueStrip(snap, SCENE_TEXT[lang], {max: 5})}</div><p class="try-note" aria-live="polite">${E(note)}</p>`;
    }
    on(el, 'click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      note = '';
      const n = run.events.length;
      if (b.dataset.t === 'step') k = Math.min(n, k + 1);
      if (b.dataset.t === 'layer') { const d = snapshotAt(run, k, maze).layer; let nk = layerEnd(run, d); if (nk <= k) nk = layerEnd(run, d + 1); k = nk <= k ? n : nk; }
      if (b.dataset.t === 'all') k = n;
      if (b.dataset.t === 'restart') k = 0;
      if (b.dataset.v !== undefined) { vi = Number(b.dataset.v); maze = baseOf(); run = lee(maze); k = run.events.length; }
      if (b.dataset.cell) {
        const c = b.dataset.cell.split(',').map(Number);
        maze = toggleBlocked(maze, c).maze; run = lee(maze);
        k = spec.start === 0 ? 0 : run.events.length;
        note = spec.start === 0 ? u.voided : '';
      }
      render();
    });
    on(el, 'change', ev => { if (ev.target.dataset.t === 'dfs') { showDfs = ev.target.checked; render(); } });
    render();
    return {destroy() { handlers.forEach(f => f()); el.innerHTML = ''; }, state: () => ({maze: clone(maze), k, status: snapshotAt(run, k, maze).status})};
  };
}
export {key, nextPop, moveEndpoint};
