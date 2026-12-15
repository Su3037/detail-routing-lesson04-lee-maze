# Outline · 大纲

## Page (ten sections, deep links `#goals … #repro`; also `#algo`, `#lab`, `#challenges`, `#python`)

1. **Goals / problem** (`#goals`): six learning outcomes; input / output / out of scope.
2. **Four films** (`#films`): story (music), concise (narrated), advanced (silent reading film), lab walkthrough
   (narrated); captions, chapters, transcripts, in-film questions with a Try it panel, "Open this frame in the lab".
3. **Illustrated lesson** (`#lesson`), ten parts:
   1. Why maze routing (`#why`)
   2. Terms first, each with a figure (`#terms`): grid and cells, blocked cells, step and neighbours, distance and
      wavefront, queue / discovered / parent, path and step count
   3. Algorithm and pseudocode (`#algo`), line by line
   4. A complete example (`#worked`): live execution table for the 4 × 3 maze
   5. Why it is right, why it stops (`#proof`)
   6. Cost (`#cost`): what O(V + E) requires; measured table vs path-copying queue
   7. Edge cases and failure reports (`#cases`): four statuses, live table
   8. Back to the source instance (`#source`): tiny_dr.json, nudged pins E/F, net E–F
   9. Problems in the original code (`#audit`): live comparison table
   10. What it cannot tell you (`#limits`)
4. **Slides** (`#slides`): 12 pages, notes below, PDF and PPTX.
5. **Lab** (`#lab`): step / expand / layer / run, pseudocode line, queue, edits with explanation, snapshot
   comparison, upstream comparison, keyboard and numeric input.
6. **Challenges** (`#challenges`): c1 predict, c2 compute, c3 diagnose, c4 execute (lab), c5 repair (lab, several
   answers), c6 classify, c7 compare (ties), c8 transfer (fresh maze).
7. **Quiz** (`#quiz`): eight questions, each with feedback.
8. **Online Python** (`#python`): `neighbors4`, `reconstruct_path`, `lee_maze`, `validate_path`, `report`; result
   picture of the returned paths.
9. **Mistakes and limits** (`#mistakes`).
10. **Sources and reproduction** (`#repro`).

## Glossary · 术语表

| 中文 | English | Meaning in this lesson |
|---|---|---|
| 网格、格 | grid, cell | nx × ny integer cells (x, y), x right, y up |
| 障碍格 | blocked cell | a cell in the single explicit obstacle set (listed cells + half-open rectangles) |
| 一步、邻居 | step, neighbour | a move to the left/right/up/down cell; cost 1 |
| 邻居顺序 | neighbour order | +x, −x, +y, −y; only breaks ties between equally short paths |
| 距离 | distance | fewest steps from the start (not time, not track usage) |
| 波前、层 | wavefront, layer | all cells with the same distance |
| 队列（先进先出） | FIFO queue | cells waiting to be expanded, front first |
| 已发现 | discovered | queued at least once; marked when queued |
| 展开 | expand | pop a cell and check its four neighbours |
| 父格 | parent | the cell a cell was discovered from |
| 回溯 | trace back | follow parents from the goal to the start, then reverse |
| 端点被挡 | blocked endpoint | start or goal is blocked: a failure, not a 0-step success |
| 没有路 | unreachable / no path | the queue ran empty before the goal was popped |
| 输入无效 | invalid input | bad size, endpoint outside the grid, malformed rectangle |
| 曼哈顿距离 | Manhattan distance | \|Δx\| + \|Δy\|: a lower bound, equal to the answer only without detours |
| 轨道容量 | track capacity | how many wires a track can hold; not a blockage unless listed explicitly |

## Films

- **story** (popular science, music, ≈ 3:10): wires on a chip → a maze → a ripple → labels → the queue rule →
  reaching the goal → walled-in goal → ties → back to the chip.
- **concise** (narrated): title, contract, wavefront, data structures, the worked 4 × 3 example, correctness,
  the wall-with-gap example, cost, summary.
- **advanced** (reading film): the corrected source example, the real detour, the half-open rectangle, ties,
  visited-on-pop, stack vs queue, start = goal and blocked endpoints, no path and fallbacks, limits, summary.
- **lab** (narrated walkthrough recorded from the real page): open, step, layer, run, add a wall, move an endpoint,
  before/after, take over a film frame, challenges and Python.
