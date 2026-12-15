# Algorithm

## Pseudocode (the same 11 lines appear in the lesson, the lab, the films and the slides)

```
lee(nx, ny, start, goal, blocked):
 1  validate: nx, ny positive integers; endpoints integer and in bounds; obstacle data well formed
 2  if start ∈ blocked or goal ∈ blocked: return blocked endpoint
 3  if start == goal: return [start]                      # 0 steps
 4  queue ← FIFO([start]); discovered ← {start}; dist[start] ← 0; parent[start] ← none
 5  while queue is not empty:
 6      cur ← queue.pop_front()
 7      if cur == goal: return the parent chain from goal back to start, reversed
 8      for nb in the neighbours in direction order (+x, −x, +y, −y):
 9          if nb is outside or nb ∈ blocked or nb ∈ discovered: continue
10          discovered.add(nb); dist[nb] ← dist[cur] + 1; parent[nb] ← cur; queue.push_back(nb)
11  return no path
```

## Worked example (hand-checked; also the lesson's live table and challenge c2)

4 × 3 grid, start (0, 0), goal (3, 0), blocked (1, 0), (1, 1).

| pop | dist | +x | −x | +y | −y | queue after |
|---|---|---|---|---|---|---|
| (0,0) | 0 | blocked | outside | queue (0,1)=1 | outside | (0,1) |
| (0,1) | 1 | blocked | outside | queue (0,2)=2 | seen | (0,2) |
| (0,2) | 2 | queue (1,2)=3 | outside | outside | seen | (1,2) |
| (1,2) | 3 | queue (2,2)=4 | seen | outside | blocked | (2,2) |
| (2,2) | 4 | queue (3,2)=5 | seen | outside | queue (2,1)=5 | (3,2) (2,1) |
| (3,2) | 5 | outside | seen | outside | queue (3,1)=6 | (2,1) (3,1) |
| (2,1) | 5 | seen | blocked | seen | queue (2,0)=6 | (3,1) (2,0) |
| (3,1) | 6 | outside | seen | seen | queue (3,0)=7 | (2,0) (3,0) |
| (2,0) | 6 | seen | blocked | seen | outside | (3,0) |
| (3,0) | 7 | goal popped: stop | | | | |

Path (3,0) ← (3,1) ← (3,2) ← (2,2) ← (1,2) ← (0,2) ← (0,1) ← (0,0), reversed: 7 steps. 10 cells discovered,
9 expanded. Via (2,0) is also 7 steps: an equally shortest path that this neighbour order does not report.

## Correctness

1. **Queue invariant.** At any time the distances in the queue are non-decreasing from front to back and take at
   most two values, d and d + 1. Initially the queue holds only the start (0). Popping a cell of distance d only
   appends cells of distance d + 1 at the back. Hence cells leave the queue in non-decreasing distance order
   (tested as a property on random mazes: `tests/domain.test.mjs`).
2. **First discovery is shortest.** By induction on d: assume every cell at true distance < d got its correct label.
   A cell v at true distance d has a neighbour u at distance d − 1; u leaves the queue before every cell of
   distance ≥ d, and when u is expanded v is labelled d unless it was labelled already. It cannot have been
   labelled with a smaller value, since that would need a closer neighbour. So `dist[v]` is the true distance.
3. **The path is legal and shortest.** Each `parent[nb] = cur` joins two adjacent free cells with
   `dist[nb] = dist[cur] + 1`; walking parents from the goal decreases the distance by one per step and reaches the
   start after exactly `dist[goal]` steps.
4. **Stopping when the goal is popped** is safe: the goal's label was final when it was discovered (point 2).
   Stopping when it is discovered would also be correct for BFS; the lesson uses one convention everywhere.

## Termination

Each cell is queued at most once (it is marked when queued), each pop checks four neighbours, and the grid is
finite: at most V pops and 4V checks.

## Complexity

With V = nx · ny cells and E ≤ 2V adjacent free pairs: time O(V + E) = O(nx · ny), auxiliary space O(V) for the
queue, the discovered set, `dist` and `parent`; path reconstruction O(path length). This bound **requires**:

- O(1) dequeue (head index or deque; not `Array.shift`, which is linear);
- O(1) blockage lookup (one set built once, not a scan of every rectangle per neighbour);
- queue entries that hold one cell, not a copy of the whole path.

The source course's helpers copy the path into each queue entry (`path + [nb]`) and the JS uses `shift()`; their
results are correct but the cost exceeds O(V + E). The lesson's cost table measures the copied cells on the same
mazes (e.g. 1 456 cells copied on the 16 × 9 illustrative maze, whose grid has 144 cells).

Input validation is O(V + number of blockages). Recording the trace, drawing and animation are presentation
costs, not part of the algorithm's complexity.

## Common wrong variants (all exercised by tests)

| variant | effect | caught by |
|---|---|---|
| no blockage check in `neighbors4` | path walks through walls and looks shorter | `validatePath` (blocked step), Python checker, c3 |
| mark on pop instead of on queue | same cell queued many times; usually same length, more work | `leeVisitOnPop` pushes > discovered (domain test) |
| stack instead of queue (DFS) | reaches the goal by a much longer path (16 vs 8 on open 5 × 5) | oracle length check, Python checker |
| start = goal before the blockage check | blocked point reported as a 0-step success | `blocked-endpoint` status tests, c6 |
| straight-line fallback on failure | an illegal "path" through blockages | `validatePath`, Python checker (fake path), lab comparison |
