"""Source of content/films/*.json (kept as Python for readable bilingual lines). Run: python3 tools/films_src.py

Detail Routing Lesson 04 - Lee maze routing (BFS on an unweighted four-neighbour grid). Four films:
  story     popular-science film cut to the author's music (cue times are the track's phrase starts)
  concise   narrated core explanation: contract, wavefront, data structures, a full worked run, proof, complexity
  advanced  silent reading film over the original score: the source example, bounds, ties, bugs, endpoints, limits
  lab       narrated walkthrough of the real page (recorded screenshots)
`speak_zh` / `speak_en` are what the voice says when the caption has digits or symbols a TTS reads badly.
"""
import json
from pathlib import Path


def L(zh, en, hold=None, sz=None, se=None):
    d = {"zh": zh, "en": en}
    if hold is not None: d["hold"] = hold
    if sz: d["speak_zh"] = sz
    if se: d["speak_en"] = se
    return d


def C(id, scene, chapter, layout, tzh, ten, lines, at=None):
    d = {"id": id, "scene": scene, "chapter": chapter, "layout": layout, "title": {"zh": tzh, "en": ten}, "lines": lines}
    if at is not None: d["at"] = at
    return d


story = {"id": "story", "kind": "music", "music": "wenever",
 "title": {"zh": "科普 · 迷宫里的波", "en": "Popular science · A wave in the maze"},
 "chapters": {"00": {"zh": "走线", "en": "Wires"}, "01": {"zh": "一 · 迷宫", "en": "I · The maze"}, "02": {"zh": "二 · 波", "en": "II · The wave"},
              "03": {"zh": "三 · 排队", "en": "III · The queue"}, "04": {"zh": "四 · 边界", "en": "IV · Edge cases"}, "05": {"zh": "五 · 在芯片上", "en": "V · On a chip"}},
 "cues": [
  C("s01", "s_wires", "00", "wide", "走线", "Wires", [L("芯片上，成千上万根导线要连到各自的引脚。", "On a chip, many thousands of wires must reach their pins.", 3.5), L("每根线都沿着格子走，不能撞上障碍。", "Each wire follows the grid and must not hit a blockage.", 3.5)], 0.0),
  C("s02", "s_wires", "00", "wide", "最短的路", "The shortest way", [L("怎样找到最短的那一条？", "How do we find the shortest one?", 3)], 10.75),
  C("s03", "s_maze", "01", "board", "一个迷宫", "A maze", [L("一个迷宫：起点、终点，中间几堵墙。", "A maze: a start, a goal, and walls between.", 3), L("凭眼睛找，很容易绕远。", "By eye, it is easy to take the long way.", 3), L("能不能让答案自己长出来？", "Can the answer grow by itself?", 3)], 17.41),
  C("s04", "s_title", "01", "title", "Lee 迷宫布线", "Lee maze routing", [L("", "", 6.0)], 32.03),
  C("s05", "s_ripple", "02", "board", "一圈一圈", "Ring by ring", [L("像往水里丢一颗石子。", "Like a stone dropped into water.", 2.5), L("波从起点一圈圈散开。", "A wave spreads out from the start.", 2.5)], 40.6),
  C("s06", "s_ripple2", "02", "board", "每圈多一步", "One more step", [L("每一圈，都多走一步。", "Each ring is one more step.", 3)], 49.06),
  C("s07", "s_labels", "02", "board", "格子上的数", "Numbers on cells", [L("格子上的数，是走到这里最少要几步。", "The number on a cell is the fewest steps to reach it.", 4), L("墙挡住的地方，波就绕过去。", "Where a wall stands, the wave goes around.", 3), L("", "", 0.5)], 53.3),
  C("s08", "s_rule", "02", "board", "先到为准", "First arrival wins", [L("先到的，就是最短的。", "The first arrival is the shortest.", 3)], 63.15),
  C("s09", "s_queue", "03", "board", "排队", "The queue", [L("排队：先进来的先处理。", "A queue: first in, first out.", 2.5), L("处理过的格子，不再回头。", "A cell once handled is never revisited.", 3), L("每个格子只进队一次。", "Every cell joins the queue once.", 3)], 68.2),
  C("s10", "s_reach", "03", "board", "碰到终点", "Touching the goal", [L("波碰到了终点。", "The wave reaches the goal.", 2.5), L("沿着来路，一格一格往回找。", "Follow the way back, cell by cell.", 3), L("这就是最短的走线。", "That is the shortest route.", 3.5)], 80.16),
  C("s11", "s_hold", "03", "board", "一步也省不了", "Not one step less", [L("29 步，一步也省不了。", "29 steps, not one less.", 3)], 97.19),
  C("s12", "s_noway", "04", "board", "没有路", "No way through", [L("如果终点被围死了呢？", "What if the goal is walled in?", 3.5), L("波散尽了，也没碰到它。", "The wave dies out without touching it.", 4.5), L("没有路，也是一个答案。", "No path is an answer too.", 3.5)], 102.5),
  C("s13", "s_ties", "04", "board", "不止一条", "More than one", [L("有时最短路不止一条。", "Sometimes there is more than one shortest route.", 4), L("长度一样，哪条都对。", "Same length: either one is right.", 4), L("", "", 0.5)], 119.27),
  C("s14", "s_chip", "05", "wide", "在真实芯片上", "On a real chip", [L("真实芯片有很多层、很多线网。", "A real chip has many layers and many nets.", 2.5), L("还要看拥塞、拐弯和通孔。", "Congestion, bends and vias matter too.", 3.5), L("最短，不等于最好。", "Shortest is not always best.", 3.5), L("那需要代价和 A*，是下一课。", "That needs costs and A*: the next lesson.", 3.5), L("可一切从这道波开始。", "But it all starts with this wave.", 4), L("一层一层，找到出路。", "Layer by layer, it finds the way.", 4)], 134.16),
  C("s15", "s_end", "05", "title", "去实验台", "To the lab", [L("去实验台，亲手砌一堵墙试试。", "Go to the lab and build a wall yourself.", 3.5), L("音乐：We Never (Remix)（若如初见）· Hi Noise / 秋成", "Music: We Never (Remix) · Hi Noise / Qiucheng", 4)], 170.6),
 ]}

concise = {"id": "concise", "kind": "voice",
 "title": {"zh": "精讲 · Lee 迷宫布线与 BFS", "en": "Concise · Lee maze routing and BFS"},
 "chapters": {"01": {"zh": "问题", "en": "The problem"}, "02": {"zh": "波前", "en": "The wavefront"}, "03": {"zh": "算法", "en": "The algorithm"},
              "04": {"zh": "完整例子", "en": "A full example"}, "05": {"zh": "为什么对", "en": "Why it works"}, "06": {"zh": "代价与小结", "en": "Cost and summary"}},
 "cues": [
  C("k01", "k_title", "01", "title", "开场", "Opening", [
    L("这一讲：在有障碍的布线网格上，为一条线找最短的走法。这就是 Lee 迷宫布线，也就是广度优先搜索，BFS。",
      "This lesson: find the shortest way for a wire across a routing grid with blockages. That is Lee maze routing, which is breadth-first search, BFS.", 3),
    L("详细布线时，线只能沿格子走，不能穿过障碍；我们要的是步数最少的那条路。",
      "In detailed routing a wire moves along grid cells and may not pass through a blockage; we want the route with the fewest steps.", 3)]),
  C("k02", "k_contract", "01", "board", "输入与输出", "Input and output", [
    L("把布线区域切成格子。每个空格是一个顶点，上下左右相邻的两个空格之间走一步，代价都是 1。",
      "Cut the routing area into cells. Every free cell is a vertex, and one step between two side-by-side free cells costs 1.", 3,
      "把布线区域切成格子。每个空格是一个顶点，上下左右相邻的两个空格之间走一步，代价都是一。"),
    L("输入：网格大小、起点、终点和障碍格。输出：一条最短路径，或者明确地报告没有路。",
      "Input: the grid size, a start, a goal and the blocked cells. Output: a shortest path, or a clear report that there is none.", 3),
    L("不能斜着走，不能穿过障碍，也不能从一边绕到另一边。",
      "No diagonal moves, no passing through blockages, and no wrapping around from one edge to the other.", 2.5)]),
  C("k03", "k_wave", "02", "board", "一层一层", "Layer by layer", [
    L("Lee 的想法像水波：先标出一步能到的格子，再标两步能到的，一层一层往外扩。",
      "Lee's idea is a ripple: first mark the cells one step away, then those two steps away, growing layer by layer.", 3),
    L("每个格子第一次被标上的数字，就是它离起点的最少步数。",
      "The number a cell receives the first time it is reached is its fewest steps from the start.", 3),
    L("在 5 乘 5 的空网格里，角到角要 8 步；最短路有很多条，挑哪一条只取决于检查邻居的顺序。",
      "On an open 5 by 5 grid, corner to corner takes 8 steps. There are many shortest routes; which one we get depends only on the order we check neighbours.", 3,
      "在五乘五的空网格里，角到角要八步；最短路有很多条，挑哪一条只取决于检查邻居的顺序。",
      "On an open five by five grid, corner to corner takes eight steps. There are many shortest routes; which one we get depends only on the order we check neighbours.")]),
  C("k04", "k_struct", "03", "board", "队列、已发现、父格", "Queue, discovered, parent", [
    L("实现要三样东西：一个先进先出的队列，一张已发现表，一张父格表。",
      "We need three things: a first-in first-out queue, a discovered set, and a parent table.", 3),
    L("从队首取出一个格，按右、左、上、下的顺序看它的四个邻居。",
      "Take the cell at the front of the queue and look at its four neighbours in the order right, left, up, down.", 3),
    L("出界的、是障碍的、已经发现过的，跳过；否则记下距离加 1、父格是当前格，放到队尾。",
      "Skip a neighbour that is outside, blocked, or already discovered; otherwise record its distance plus 1, set its parent to the current cell, and add it to the back.", 3,
      "出界的、是障碍的、已经发现过的，跳过；否则记下距离加一、父格是当前格，放到队尾。",
      "Skip a neighbour that is outside, blocked, or already discovered. Otherwise record its distance plus one, set its parent to the current cell, and add it to the back.")]),
  C("k05", "k_worked", "04", "board", "4 × 3 的小例子", "A 4 × 3 example", [
    L("看一个 4 乘 3 的小例子：起点在左下，终点在右下，中间有一堵两格高的墙。",
      "A 4 by 3 example: the start is bottom left, the goal bottom right, and a wall two cells high stands between.", 3,
      "看一个四乘三的小例子：起点在左下，终点在右下，中间有一堵两格高的墙。",
      "A four by three example: the start is bottom left, the goal bottom right, and a wall two cells high stands between."),
    L("距离一层层长出来：0、1、2。墙挡住了下面两行，波只能从最上面一行绕过去。",
      "The distances grow layer by layer: 0, 1, 2. The wall blocks the two lower rows, so the wave must go around through the top row.", 3,
      "距离一层层长出来：零、一、二。墙挡住了下面两行，波只能从最上面一行绕过去。",
      "The distances grow layer by layer: zero, one, two. The wall blocks the two lower rows, so the wave must go around through the top row."),
    L("终点出队时距离是 7。沿父格从终点倒着走回起点，再倒过来，就是路径。",
      "The goal leaves the queue with distance 7. Follow the parents back from the goal to the start, reverse the list, and that is the path.", 3,
      "终点出队时距离是七。沿父格从终点倒着走回起点，再倒过来，就是路径。",
      "The goal leaves the queue with distance seven. Follow the parents back from the goal to the start, reverse the list, and that is the path.")]),
  C("k06", "k_proof", "05", "board", "为什么是最短", "Why it is shortest", [
    L("为什么第一次标上的就是最短？队列里的距离只会是 d 或 d 加 1，所以格子按距离从小到大出队。",
      "Why is the first label the shortest? The queue only ever holds distances d and d plus 1, so cells leave it in order of distance.", 3,
      "为什么第一次标上的就是最短？队列里的距离只会是 d 或 d 加一，所以格子按距离从小到大出队。",
      "Why is the first label the shortest? The queue only ever holds distances d and d plus one, so cells leave it in order of distance."),
    L("一个格第一次被发现时，它的前一格已经是最短的，所以它也是最短；以后再碰到它，直接跳过。",
      "When a cell is first discovered, the cell before it is already at its shortest distance, so this one is too; later encounters are skipped.", 3),
    L("每个格最多入队一次，每次看四个邻居，网格又是有限的，所以搜索一定会结束。",
      "Each cell joins the queue at most once, each visit checks four neighbours, and the grid is finite, so the search always ends.", 3)]),
  C("k07", "k_wall", "05", "board", "墙与缺口", "A wall with a gap", [
    L("再看一堵墙：它只在最上面留了一个缺口。",
      "Now a wall that leaves only one gap, at the top.", 2.5),
    L("曼哈顿距离只有 4，最短路却要 8 步：波必须先绕到缺口。",
      "The Manhattan distance is only 4, yet the shortest route takes 8 steps: the wave must reach the gap first.", 3,
      "曼哈顿距离只有四，最短路却要八步：波必须先绕到缺口。",
      "The Manhattan distance is only four, yet the shortest route takes eight steps: the wave must reach the gap first."),
    L("如果终点被整列墙隔开，队列会被取空，结果是没有路。这是正确的答案，不是程序出错。",
      "If a full column of wall cuts off the goal, the queue runs empty and the result is no path. That is a correct answer, not a crash.", 3)]),
  C("k08", "k_cost", "06", "board", "代价", "Cost", [
    L("每个格最多入队一次，每次检查四个邻居：时间是 O(V 加 E)，在网格上就是 O(nx 乘 ny)；额外空间是 O(V)。",
      "Each cell is queued at most once and checks four neighbours: time O(V plus E), which on a grid is O(nx times ny), with O(V) extra space.", 3,
      "每个格最多入队一次，每次检查四个邻居：时间是 O，V 加 E，在网格上就是 O，nx 乘 ny；额外空间是 O，V。",
      "Each cell is queued at most once and checks four neighbours: time big O of V plus E, which on a grid is big O of nx times ny, with big O of V extra space."),
    L("前提是：取队首和查障碍都是常数时间，路径只在最后重建一次。",
      "That assumes taking the front of the queue and checking a blockage are constant time, and the path is rebuilt once at the end.", 3),
    L("如果每个队列项都拷一份整条路径，或者每次从数组头部删除，就达不到这个界。",
      "Copying the whole path into every queue entry, or deleting from the front of an array each time, breaks that bound.", 3)]),
  C("k09", "k_summary", "06", "summary", "小结", "Summary", [
    L("第一，BFS 一层层扩，第一次到达就是最少步数。", "One: BFS grows layer by layer, and the first arrival is the fewest steps.", 2.5),
    L("第二，入队时就标记已发现；父格表在最后重建路径。", "Two: mark a cell discovered when it is queued; the parent table rebuilds the path at the end.", 3),
    L("第三，先查越界和障碍，再判断起点是否就是终点；没有路，就如实报告。", "Three: check bounds and blockages before testing whether start equals goal, and report no path honestly.", 3)]),
 ]}

advanced = {"id": "advanced", "kind": "reading",
 "title": {"zh": "进阶 · 例子、反例与边界", "en": "Advanced · Examples, counterexamples and limits"},
 "chapters": {"01": {"zh": "源码的例子", "en": "The source example"}, "02": {"zh": "长度与平局", "en": "Length and ties"}, "03": {"zh": "实现的坑", "en": "Implementation traps"},
              "04": {"zh": "端点与失败", "en": "Endpoints and failure"}, "05": {"zh": "边界", "en": "Limits"}},
 "cues": [
  C("a01", "a_title", "01", "title", "进阶：例子、反例与边界", "Advanced: examples, counterexamples and limits", [L("精讲片给出了算法。这一片问：哪里容易出错，边界在哪里？", "The concise film gave the algorithm. This one asks: where does it go wrong, and where does it stop?", 3), L("每一节都用一个能推翻捷径的小例子回答。", "Each section answers with a small example that breaks a shortcut.", 3)]),
  C("a02", "a_straight", "01", "board", "那个“绕行”其实是直线", "The 'detour' is a straight line", [L("原课程说：(4,1) 到 (7,1) 要绕过障碍 (5,2,2,2)。", "The source says (4,1) to (7,1) detours around blockage (5,2,2,2).", 4), L("可障碍只占 y = 2、3 两行：y = 1 这一行是空的，三步直走就到。", "But the blockage covers only rows y = 2 and 3: row y = 1 is free, three straight steps.", 4.5)]),
  C("a03", "a_detour", "01", "board", "真正的绕行", "A real detour", [L("把两端放到 y = 2：(4,2) 到 (7,2)，直线被挡住了。", "Put both ends on y = 2: (4,2) to (7,2), and the straight line is blocked.", 4), L("最短路从下面绕：五步。从上面绕要七步。", "The shortest route goes underneath: five steps. Going over the top takes seven.", 4)]),
  C("a04", "a_bound", "02", "board", "曼哈顿只是下界", "Manhattan is only a bound", [L("曼哈顿距离 |dx| + |dy| 只是下界：没有障碍时才一定能达到。", "The Manhattan distance |dx| + |dy| is only a lower bound, reached for sure only without blockages.", 4), L("墙把 4 变成 8。BFS 不猜，它一层层量出来。", "The wall turns 4 into 8. BFS does not guess; it measures layer by layer.", 3.5)]),
  C("a05", "a_ties", "02", "board", "最短路不止一条", "More than one shortest path", [L("绕过中间那一格，上绕、下绕都是 6 步。", "Around the middle cell, over or under, both take 6 steps.", 3.5), L("哪一条被选中，取决于邻居顺序。判分只看合法和长度，不看走的是哪一条。", "Which one is chosen depends on the neighbour order. Grading checks legality and length, not which route.", 5)]),
  C("a06", "a_visited", "03", "board", "出队才标记？", "Marking on pop?", [L("如果等到出队时才标记已发现，同一个格会被放进队列好几次。", "If a cell is marked only when it leaves the queue, it can join the queue several times.", 4.5), L("长度也许还对，可入队次数变多了。入队时就标记，每格只进一次。", "The length may still be right, but the queue does more work. Mark on enqueue: each cell joins once.", 4.5)]),
  C("a07", "a_stack", "03", "board", "把队列换成栈", "A stack instead of a queue", [L("把先进先出换成后进先出，就成了深度优先：它也能走到终点。", "Swap first-in first-out for last-in first-out and you get depth-first search: it still reaches the goal.", 4.5), L("可走到的路不一定最短。没有一层层的顺序，第一次到达就不再是最少步数。", "But its route need not be shortest. Without the layer order, the first arrival is no longer the fewest steps.", 5)]),
  C("a08", "a_same", "04", "board", "起点就是终点", "Start equals goal", [L("起点就是终点：如果它是空格，路径就是这一格，0 步。", "Start equals goal: if that cell is free, the path is the single cell, 0 steps.", 3.5), L("如果它被挡住，就要报告“端点被挡”。原代码先走捷径再查障碍，会把它当成成功。", "If it is blocked, report a blocked endpoint. The source takes the shortcut before checking, and calls it a success.", 5)]),
  C("a09", "a_noway", "04", "board", "没有路，就说没有路", "No path means no path", [L("整列墙隔开终点：队列被取空，结果是“没有路”。", "A full wall cuts off the goal: the queue runs empty and the result is no path.", 3.5), L("原课程的包装函数这时会直接连起点和终点，穿过障碍。本课保留失败，不画假路径。", "The source's wrapper then joins start and goal directly, through the wall. This lesson keeps the failure and draws no fake route.", 5)]),
  C("a10", "a_limits", "05", "board", "它不能告诉你什么", "What it cannot tell you", [L("Lee 只在格子上数步数：不看金属层、通孔、拐弯、拥塞或时序。", "Lee counts steps on cells only: no metal layers, vias, bends, congestion or timing.", 4), L("占满的走线轨道不会自动变成障碍，除非你把它写进障碍表。", "A full track is not a blockage unless you put it in the blocked set.", 4), L("要带代价，就要 Dijkstra 或 A*：那是下一课。", "Costs need Dijkstra or A*: that is the next lesson.", 3)]),
  C("a11", "a_summary", "05", "summary", "小结", "Summary", [L("先校验，再搜索；入队即标记；父格表重建路径。", "Validate, then search; mark on enqueue; rebuild the path from parents.", 3), L("无效输入、端点被挡、没有路：三种不同的报告。", "Invalid input, blocked endpoint, no path: three different reports.", 3), L("下面的实验台可以从任意一帧接着试。", "The lab below can pick up from any frame.", 3)]),
 ]}


def W(id, ch, tzh, ten, zh, en, hold, sz=None, se=None):
    return {"id": id, "chapter": ch, "title": {"zh": tzh, "en": ten}, "lines": [L(zh, en, hold, sz, se)], "scene": "walk"}


lab = {"id": "lab", "kind": "voice",
 "title": {"zh": "实验演示 · Lee 迷宫实验台", "en": "Lab walkthrough · The Lee maze lab"},
 "chapters": {"01": {"zh": "实验台", "en": "The lab"}, "02": {"zh": "单步搜索", "en": "Stepping the search"}, "03": {"zh": "改迷宫", "en": "Editing the maze"}, "04": {"zh": "影片与练习", "en": "Films and practice"}},
 "cues": [
  W("w01", "01", "打开实验台", "Open the lab", "这是实验台。左边是网格：带斜纹的是障碍，金色方块是起点，青色方块是终点。右边是队列、伪代码和距离表。",
    "This is the lab. On the left is the grid: hatched cells are blocked, the gold square is the start and the teal square is the goal. On the right are the queue, the pseudocode and the distance table.", 4),
  W("w02", "02", "单步", "One step", "按“单步”，每次只做一个操作：取出队首，或检查一个邻居。对应的伪代码行会亮起，并说明为什么跳过或入队。",
    "Press Step: each press does one operation, either taking the front of the queue or checking one neighbour. The matching pseudocode line lights up and says why it was skipped or queued.", 4),
  W("w03", "02", "走完一层", "One layer", "按“走完一层”，整层波前一起长出来。空心框是已入队、还没展开的格；实心的是已经展开过的格。",
    "Press One layer and a whole wavefront appears. Outlined cells are queued but not yet expanded; filled cells have been expanded.", 4),
  W("w04", "02", "运行到底", "Run to the end", "运行到底：终点出队，沿父格箭头倒着画出路径。步数、已发现和已展开的格数写在右上角。",
    "Run to the end: the goal leaves the queue and the path is traced back along the parent arrows. The step count and the discovered and expanded counts are shown at the top right.", 4),
  W("w05", "03", "放一个障碍", "Place a blockage", "点一个格子就能放上或移走障碍。改动以后旧的搜索会作废，下面会说明路径长度怎样变了、为什么变。",
    "Click a cell to add or remove a blockage. After an edit the old search is discarded, and the note below says how the path length changed and why.", 4),
  W("w06", "03", "移动端点", "Move an endpoint", "拖动起点或终点，也可以用键盘或直接输入坐标。把终点围死，结果就是“没有路”。",
    "Drag the start or the goal, or use the keyboard or type coordinates. Wall the goal in and the result is no path.", 4),
  W("w07", "03", "前后对比", "Before and after", "先按“存快照”，再改一处，就能并排比较：同一个比例，标出改了哪一格，长度差多少。",
    "Press Snapshot, make one change, and compare side by side: the same scale, the changed cell marked, and the difference in length.", 4),
  W("w08", "04", "从影片接过来", "Taking over a frame", "在影片里暂停任意一帧，点“在实验台中打开此帧”：那一帧的网格、队列和搜索进度原样搬进来，还能一键回到影片。",
    "Pause any frame in a film and press Open this frame in the lab: that frame's grid, queue and search progress come over exactly, and one click returns you to the film.", 4),
  W("w09", "04", "挑战与 Python", "Challenges and Python", "最后是挑战和在线 Python：你的函数返回的路径会画在下面的网格上，逐步检查是否合法、是否最短。",
    "Finally, the challenges and online Python: the path your function returns is drawn on the grid below and checked step by step for legality and length.", 4),
 ]}

out = Path(__file__).resolve().parents[1] / "content" / "films"
out.mkdir(parents=True, exist_ok=True)
for f in (story, concise, advanced, lab):
    (out / f"{f['id']}.json").write_text(json.dumps(f, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print("wrote", [f["id"] for f in (story, concise, advanced, lab)])
