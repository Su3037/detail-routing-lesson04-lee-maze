# Storyboard · 分镜

Four films, each in a Chinese and an English version, 1920×1080, 30 fps. Times come from
`site/data/films/<id>.clock.<lang>.json` (built by `scripts/build-films.mjs`). Every frame is `Scene(stateAt(t))`;
boards are drawn by the same `Board()` as the lab. Caption text: `content/films/<id>.json` (source `tools/films_src.py`).

## 科普 · 迷宫里的波 · Popular science · A wave in the maze

cut to “We Never (Remix)（若如初见）”, Hi Noise / 秋成; cues start at fixed times in the track. Duration zh 3:09.8, en 3:09.8.

| Ch | Cue | Scene | zh start | en start | Title | First line (zh) |
|---|---|---|---|---|---|---|
| 00 走线 | s01 | s_wires | 0:00.0 | 0:00.0 | 走线 · Wires | 芯片上，成千上万根导线要连到各自的引脚。 |
| 00 走线 | s02 | s_wires | 0:10.8 | 0:10.8 | 最短的路 · The shortest way | 怎样找到最短的那一条？ |
| 01 一 · 迷宫 | s03 | s_maze | 0:17.4 | 0:17.4 | 一个迷宫 · A maze | 一个迷宫：起点、终点，中间几堵墙。 |
| 01 一 · 迷宫 | s04 | s_title | 0:32.0 | 0:32.0 | Lee 迷宫布线 · Lee maze routing |  |
| 02 二 · 波 | s05 | s_ripple | 0:40.6 | 0:40.6 | 一圈一圈 · Ring by ring | 像往水里丢一颗石子。 |
| 02 二 · 波 | s06 | s_ripple2 | 0:49.1 | 0:49.1 | 每圈多一步 · One more step | 每一圈，都多走一步。 |
| 02 二 · 波 | s07 | s_labels | 0:53.3 | 0:53.3 | 格子上的数 · Numbers on cells | 格子上的数，是走到这里最少要几步。 |
| 02 二 · 波 | s08 | s_rule | 1:03.1 | 1:03.1 | 先到为准 · First arrival wins | 先到的，就是最短的。 |
| 03 三 · 排队 | s09 | s_queue | 1:08.2 | 1:08.2 | 排队 · The queue | 排队：先进来的先处理。 |
| 03 三 · 排队 | s10 | s_reach | 1:20.2 | 1:20.2 | 碰到终点 · Touching the goal | 波碰到了终点。 |
| 03 三 · 排队 | s11 | s_hold | 1:37.2 | 1:37.2 | 一步也省不了 · Not one step less | 29 步，一步也省不了。 |
| 04 四 · 边界 | s12 | s_noway | 1:42.5 | 1:42.5 | 没有路 · No way through | 如果终点被围死了呢？ |
| 04 四 · 边界 | s13 | s_ties | 1:59.3 | 1:59.3 | 不止一条 · More than one | 有时最短路不止一条。 |
| 05 五 · 在芯片上 | s14 | s_chip | 2:14.2 | 2:14.2 | 在真实芯片上 · On a real chip | 真实芯片有很多层、很多线网。 |
| 05 五 · 在芯片上 | s15 | s_end | 2:50.6 | 2:50.6 | 去实验台 · To the lab | 去实验台，亲手砌一堵墙试试。 |

## 精讲 · Lee 迷宫布线与 BFS · Concise · Lee maze routing and BFS

narrated (synthetic: zh Qwen3-TTS serena, en VoxCPM2 designed voice); each cue's clock is set by the measured takes. Duration zh 3:51.3, en 3:47.7.

| Ch | Cue | Scene | zh start | en start | Title | First line (zh) |
|---|---|---|---|---|---|---|
| 01 问题 | k01 | k_title | 0:00.0 | 0:00.0 | 开场 · Opening | 这一讲：在有障碍的布线网格上，为一条线找最短的走法。这就是 Lee 迷宫布线，也就是广度优先搜索，BFS。 |
| 01 问题 | k02 | k_contract | 0:25.0 | 0:21.4 | 输入与输出 · Input and output | 把布线区域切成格子。每个空格是一个顶点，上下左右相邻的两个空格之间走一步，代价都是 1。 |
| 02 波前 | k03 | k_wave | 0:52.0 | 0:48.3 | 一层一层 · Layer by layer | Lee 的想法像水波：先标出一步能到的格子，再标两步能到的，一层一层往外扩。 |
| 03 算法 | k04 | k_struct | 1:17.6 | 1:14.0 | 队列、已发现、父格 · Queue, discovered, parent | 实现要三样东西：一个先进先出的队列，一张已发现表，一张父格表。 |
| 04 完整例子 | k05 | k_worked | 1:42.9 | 1:39.3 | 4 × 3 的小例子 · A 4 × 3 example | 看一个 4 乘 3 的小例子：起点在左下，终点在右下，中间有一堵两格高的墙。 |
| 05 为什么对 | k06 | k_proof | 2:08.6 | 2:05.0 | 为什么是最短 · Why it is shortest | 为什么第一次标上的就是最短？队列里的距离只会是 d 或 d 加 1，所以格子按距离从小到大出队。 |
| 05 为什么对 | k07 | k_wall | 2:38.6 | 2:34.9 | 墙与缺口 · A wall with a gap | 再看一堵墙：它只在最上面留了一个缺口。 |
| 06 代价与小结 | k08 | k_cost | 3:00.7 | 2:57.0 | 代价 · Cost | 每个格最多入队一次，每次检查四个邻居：时间是 O(V 加 E)，在网格上就是 O(nx 乘 ny)；额外空间是 O(V)。 |
| 06 代价与小结 | k09 | k_summary | 3:29.0 | 3:25.3 | 小结 · Summary | 第一，BFS 一层层扩，第一次到达就是最少步数。 |

## 进阶 · 例子、反例与边界 · Advanced · Examples, counterexamples and limits

silent reading film with the original score; captions timed by reading speed. Duration zh 2:46.3, en 2:46.3.

| Ch | Cue | Scene | zh start | en start | Title | First line (zh) |
|---|---|---|---|---|---|---|
| 01 源码的例子 | a01 | a_title | 0:00.0 | 0:00.0 | 进阶：例子、反例与边界 · Advanced: examples, counterexamples and limits | 精讲片给出了算法。这一片问：哪里容易出错，边界在哪里？ |
| 01 源码的例子 | a02 | a_straight | 0:13.2 | 0:13.2 | 那个“绕行”其实是直线 · The 'detour' is a straight line | 原课程说：(4,1) 到 (7,1) 要绕过障碍 (5,2,2,2)。 |
| 01 源码的例子 | a03 | a_detour | 0:26.3 | 0:26.3 | 真正的绕行 · A real detour | 把两端放到 y = 2：(4,2) 到 (7,2)，直线被挡住了。 |
| 02 长度与平局 | a04 | a_bound | 0:37.9 | 0:37.9 | 曼哈顿只是下界 · Manhattan is only a bound | 曼哈顿距离 |dx| + |dy| 只是下界：没有障碍时才一定能达到。 |
| 02 长度与平局 | a05 | a_ties | 0:50.3 | 0:50.3 | 最短路不止一条 · More than one shortest path | 绕过中间那一格，上绕、下绕都是 6 步。 |
| 03 实现的坑 | a06 | a_visited | 1:04.2 | 1:04.2 | 出队才标记？ · Marking on pop? | 如果等到出队时才标记已发现，同一个格会被放进队列好几次。 |
| 03 实现的坑 | a07 | a_stack | 1:19.5 | 1:19.5 | 把队列换成栈 · A stack instead of a queue | 把先进先出换成后进先出，就成了深度优先：它也能走到终点。 |
| 04 端点与失败 | a08 | a_same | 1:35.6 | 1:35.6 | 起点就是终点 · Start equals goal | 起点就是终点：如果它是空格，路径就是这一格，0 步。 |
| 04 端点与失败 | a09 | a_noway | 1:51.9 | 1:51.9 | 没有路，就说没有路 · No path means no path | 整列墙隔开终点：队列被取空，结果是“没有路”。 |
| 05 边界 | a10 | a_limits | 2:07.9 | 2:07.9 | 它不能告诉你什么 · What it cannot tell you | Lee 只在格子上数步数：不看金属层、通孔、拐弯、拥塞或时序。 |
| 05 边界 | a11 | a_summary | 2:27.9 | 2:27.9 | 小结 · Summary | 先校验，再搜索；入队即标记；父格表重建路径。 |

## 实验演示 · Lee 迷宫实验台 · Lab walkthrough · The Lee maze lab

narrated (synthetic: zh Qwen3-TTS serena, en VoxCPM2 designed voice); each cue's clock is set by the measured takes. Duration zh 1:48.0, en 1:48.0.

| Ch | Cue | Scene | zh start | en start | Title | First line (zh) |
|---|---|---|---|---|---|---|
| 01 实验台 | w01 | walk | 0:00.0 | 0:00.0 | 打开实验台 · Open the lab | 这是实验台。左边是网格：带斜纹的是障碍，金色方块是起点，青色方块是终点。右边是队列、伪代码和距离表。 |
| 02 单步搜索 | w02 | walk | 0:13.3 | 0:13.3 | 单步 · One step | 按“单步”，每次只做一个操作：取出队首，或检查一个邻居。对应的伪代码行会亮起，并说明为什么跳过或入队。 |
| 02 单步搜索 | w03 | walk | 0:26.2 | 0:26.2 | 走完一层 · One layer | 按“走完一层”，整层波前一起长出来。空心框是已入队、还没展开的格；实心的是已经展开过的格。 |
| 02 单步搜索 | w04 | walk | 0:37.8 | 0:37.8 | 运行到底 · Run to the end | 运行到底：终点出队，沿父格箭头倒着画出路径。步数、已发现和已展开的格数写在右上角。 |
| 03 改迷宫 | w05 | walk | 0:49.0 | 0:49.0 | 放一个障碍 · Place a blockage | 点一个格子就能放上或移走障碍。改动以后旧的搜索会作废，下面会说明路径长度怎样变了、为什么变。 |
| 03 改迷宫 | w06 | walk | 1:00.8 | 1:00.8 | 移动端点 · Move an endpoint | 拖动起点或终点，也可以用键盘或直接输入坐标。把终点围死，结果就是“没有路”。 |
| 03 改迷宫 | w07 | walk | 1:10.8 | 1:10.8 | 前后对比 · Before and after | 先按“存快照”，再改一处，就能并排比较：同一个比例，标出改了哪一格，长度差多少。 |
| 04 影片与练习 | w08 | walk | 1:21.3 | 1:21.3 | 从影片接过来 · Taking over a frame | 在影片里暂停任意一帧，点“在实验台中打开此帧”：那一帧的网格、队列和搜索进度原样搬进来，还能一键回到影片。 |
| 04 影片与练习 | w09 | walk | 1:34.7 | 1:34.7 | 挑战与 Python · Challenges and Python | 最后是挑战和在线 Python：你的函数返回的路径会画在下面的网格上，逐步检查是否合法、是否最短。 |
