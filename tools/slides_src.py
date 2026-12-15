"""Generate content/slides.json (Detail Routing Lesson 04 deck, zh + en). Figures are board specs drawn by site/js/board.js."""
import json
from pathlib import Path

S = [
  ('title', None,
   ('Lee 迷宫布线', ['详细布线 · 第 4 课 · module02-01', '绕开障碍，最少要走几格？', '网格上的广度优先搜索'], '这一课讲 Lee 迷宫布线：在有障碍的网格上，从一个引脚到另一个引脚，怎样找到步数最少的走线，以及为什么它一定最少。'),
   ('Lee maze routing', ['Detailed routing · Lesson 4 · module02-01', 'Around the blockages: how few steps?', 'Breadth-first search on a grid'], 'This lesson is about Lee maze routing: on a grid with blockages, how to find the route with the fewest steps from one pin to another, and why it really is the fewest.')),
  ('why', {'maze': 'story', 'at': 'start'},
   ('为什么需要迷宫布线', ['详细布线：一格一格落到轨道上', '宏单元、已布的线 = 障碍格', '问题：绕开障碍，最少几步？', 'Lee（1961）：波前扩展'], '全局布线之后，每根线要落实到网格轨道上。已经占用的地方就是障碍。我们要问：绕开所有障碍，最少要走几格？Lee 在 1961 年给出了波前扩展的方法。'),
   ('Why maze routing', ['Detailed routing: cell by cell on tracks', 'Macros and earlier wires = blocked cells', 'Question: around them, how few steps?', 'Lee (1961): wavefront expansion'], 'After global routing each wire must be placed on grid tracks. Whatever is already taken is a blockage. We ask: going around all of them, how few cells must the wire cross? Lee answered with wavefront expansion in 1961.')),
  ('model', {'maze': 'srcDetour', 'at': 'start', 'show': {'dist': False, 'path': False, 'frontier': False, 'coords': True}},
   ('模型：网格、障碍、一步', ['格坐标 (x, y)，y 向上', '障碍：一个明确的集合（矩形半开展开）', '一步 = 上下左右，代价 1', '邻居顺序 +x −x +y −y：只管平局'], '模型只有三样东西：格、障碍、一步。障碍只有一个明确的集合。邻居顺序只决定平局时选哪条，不影响长度。'),
   ('Model: grid, blockages, one step', ['Cells (x, y), y up', 'Blockages: one explicit set (rectangles half-open)', 'One step = left/right/up/down, cost 1', 'Order +x −x +y −y: only breaks ties'], 'The model has three things: cells, blockages, and steps. There is exactly one explicit obstacle set. The neighbour order only decides which tied route is chosen, never the length.')),
  ('wave', {'maze': 'story', 'at': 0.45},
   ('波前：一层一层', ['距离 0：起点', '距离 d 的格都出队后，才轮到 d + 1', '先进先出的队列保证这个顺序', '画面里的数字就是距离'], '波前像水波：距离 0、1、2……一层一层扩开。先进先出的队列保证一层走完才轮到下一层。'),
   ('The wavefront: layer by layer', ['Distance 0: the start', 'All of layer d leaves before d + 1', 'A first-in-first-out queue enforces it', 'The numbers are distances'], 'The wavefront spreads like a ripple: distance 0, 1, 2 and so on. A first-in-first-out queue makes sure one layer finishes before the next begins.')),
  ('pseudo', 'code',
   ('伪代码', ['先校验，再判断起点 = 终点', '入队时标记“已发现”', '终点出队时停止，沿父格回溯', '队列取空：没有路'], '先校验输入和端点，再处理起点等于终点。入队时就标记，终点出队时停，沿父格倒着走回去。队列空了就是没有路。'),
   ('Pseudocode', ['Validate first, then start = goal', 'Mark discovered when queued', 'Stop when the goal is popped; trace parents', 'Queue empty: no path'], 'Validate the input and the endpoints first, then handle start equal to goal. Mark a cell when it is queued, stop when the goal is popped, and walk the parents back. An empty queue means no path.')),
  ('worked', {'maze': 'tiny', 'at': 'end', 'show': {'parents': True}},
   ('完整例子：4 × 3', ['起点 (0, 0)，终点 (3, 0)', '障碍 (1, 0)、(1, 1)', '终点出队时距离 7', '10 格被发现，9 格被展开'], '小例子里，波从起点往上绕过两格障碍，终点出队时距离是七。沿父格回溯就得到七步的路径。'),
   ('A full example: 4 × 3', ['Start (0, 0), goal (3, 0)', 'Blocked (1, 0), (1, 1)', 'Goal popped at distance 7', '10 cells discovered, 9 expanded'], 'In the small example the wave climbs around the two blocked cells; the goal leaves the queue at distance seven. Tracing the parents gives the seven-step path.')),
  ('proof', {'maze': 'layerQ', 'at': 'mixed'},
   ('为什么对，为什么会停', ['队列里只有 d 和 d + 1', '按距离从小到大出队', '第一次发现就是最短', '每格最多入队一次：一定结束'], '队列里的距离只有两种值，所以格子按距离从小到大出队。第一次发现一个格时，它的距离就已经是最短。每格只入队一次，所以一定会结束。'),
   ('Why it is right and why it stops', ['The queue holds only d and d + 1', 'Cells leave in distance order', 'First discovery is shortest', 'Each cell queued at most once: it ends'], 'The queue only ever holds two distance values, so cells leave in increasing distance. When a cell is first discovered its distance is already the shortest. Each cell is queued at most once, so the search ends.')),
  ('cost', {'maze': 'story', 'at': 'end', 'show': {'dist': False}},
   ('代价：O(V + E)', ['每格最多入队、出队一次', '每次出队查 4 个邻居', '要求：O(1) 取队首、O(1) 查障碍', '队列里拷贝整条路径就不是线性'], '每格最多处理一次，每次查四个邻居，所以是 V 加 E。前提是取队首和查障碍都是常数时间，而且队列里只存格子，不存整条路径。'),
   ('Cost: O(V + E)', ['Each cell queued and popped at most once', 'Four neighbour checks per pop', 'Needs O(1) dequeue and O(1) blockage lookup', 'Copying whole paths into the queue is not linear'], 'Each cell is handled at most once with four neighbour checks, so the cost is V plus E. That assumes constant-time dequeue and blockage lookup, and a queue that stores cells, not whole paths.')),
  ('cases', {'maze': 'unreachable', 'at': 'end'},
   ('四种结果', ['输入无效：不搜索', '端点被挡：不是成功', '找到：路径 + 步数', '没有路：队列取空，不画假路径'], '一个函数要分清四种结果。被挡住的同一点不是零步成功；没有路时也不能用两点直连充数。'),
   ('Four outcomes', ['Invalid input: no search', 'Blocked endpoint: not a success', 'Found: path and steps', 'No path: queue empty, no fake path'], 'One function must tell four outcomes apart. A blocked start-equals-goal is not a zero-step success, and when there is no path we must not draw a straight line instead.')),
  ('source', {'maze': 'srcDetour', 'at': 'end'},
   ('更正源码的例子', ['(4,1)→(7,1)：y = 1 是空的，直走 3 步', '真正的绕行：(4,2)→(7,2)，5 步', 'E、F 落在障碍里：挪到 (4,3)、(7,3)', '轨道容量不是障碍'], '原例子说 (4,1) 到 (7,1) 要绕行，其实那一行是空的，直走三步。真正要绕的是 (4,2) 到 (7,2)，五步。'),
   ('Correcting the source example', ['(4,1)→(7,1): row y = 1 is free, straight 3 steps', 'A real detour: (4,2)→(7,2), 5 steps', 'E, F land in the block: nudged to (4,3), (7,3)', 'Track capacity is not a blockage'], 'The original example says (4,1) to (7,1) needs a detour, but that row is free: three straight steps. The real detour is (4,2) to (7,2), five steps.')),
  ('audit', {'maze': 'unreachable', 'at': 'end', 'extra': 'wrapper'},
   ('原始代码的问题', ['捷径放在校验前：被挡的点“成功”', '浏览器多一个隐藏矩形', '失败后画两点直连（红虚线）', '队列项拷贝整条路径'], '审读原代码发现几处问题。最危险的是失败后画两点直连：它穿过障碍，看上去像一条线，其实什么也没布通。'),
   ('Problems in the original code', ['Shortcut before validation: a blocked point "succeeds"', 'The browser adds a hidden rectangle', 'On failure a straight line is drawn (dashed)', 'Queue entries copy whole paths'], 'Reading the original code turned up several issues. The most dangerous is the straight-line fallback on failure: it crosses the blockage and looks like a wire, but nothing was routed.')),
  ('limits', None,
   ('局限与练习', ['单层、单位代价、一次一根两端线', '最少步数 ≠ 最好：拐弯、通孔、拥塞', '要加代价：Dijkstra 或下一课 A*', '实验台、八个挑战、Python 练习'], 'Lee 只在单层、单位代价的网格上数步数。要考虑拐弯、通孔和拥塞，就需要带代价的搜索。最后到实验台、挑战和 Python 练习里自己动手。'),
   ('Limits and practice', ['One layer, unit cost, one two-pin net at a time', 'Fewest steps ≠ best: bends, vias, congestion', 'Costs need Dijkstra or next lesson\'s A*', 'Lab, eight challenges, Python practice'], 'Lee counts steps on a single-layer, unit-cost grid. Bends, vias and congestion need a search with costs. Finally, try it yourself in the lab, the challenges and the Python practice.')),
]
out = {'note': 'Slide source, generated by tools/slides_src.py. Figures are board specs drawn by site/js/board.js from fixtures/lee-fixtures.json; no figure is hand-drawn.', 'slides': []}
for sid, fig, zh, en in S:
    d = {'id': sid, 'fig': None if fig in (None, 'code') else fig}
    if fig == 'code':
        d['code'] = True
    for k, (title, bullets, notes) in (('zh', zh), ('en', en)):
        d[k] = {'title': title, 'bullets': bullets, 'notes': notes}
    out['slides'].append(d)
Path(__file__).resolve().parents[1].joinpath('content/slides.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
print(len(out['slides']), 'slides')
