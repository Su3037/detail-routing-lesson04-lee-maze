# Concise · Lee maze routing and BFS

Narration transcript (matches the voice-over). Times match site/data/films/concise.clock.en.json.

## The problem

### Opening `k01` (00:00:00.000)

- This lesson: find the shortest way for a wire across a routing grid with blockages. That is Lee maze routing, which is breadth-first search, BFS.
- In detailed routing a wire moves along grid cells and may not pass through a blockage; we want the route with the fewest steps.

### Input and output `k02` (00:00:21.444)

- Cut the routing area into cells. Every free cell is a vertex, and one step between two side-by-side free cells costs 1.
- Input: the grid size, a start, a goal and the blocked cells. Output: a shortest path, or a clear report that there is none.
- No diagonal moves, no passing through blockages, and no wrapping around from one edge to the other.

## The wavefront

### Layer by layer `k03` (00:00:48.311)

- Lee's idea is a ripple: first mark the cells one step away, then those two steps away, growing layer by layer.
- The number a cell receives the first time it is reached is its fewest steps from the start.
- On an open 5 by 5 grid, corner to corner takes 8 steps. There are many shortest routes; which one we get depends only on the order we check neighbours.

## The algorithm

### Queue, discovered, parent `k04` (00:01:13.956)

- We need three things: a first-in first-out queue, a discovered set, and a parent table.
- Take the cell at the front of the queue and look at its four neighbours in the order right, left, up, down.
- Skip a neighbour that is outside, blocked, or already discovered; otherwise record its distance plus 1, set its parent to the current cell, and add it to the back.

## A full example

### A 4 × 3 example `k05` (00:01:39.267)

- A 4 by 3 example: the start is bottom left, the goal bottom right, and a wall two cells high stands between.
- The distances grow layer by layer: 0, 1, 2. The wall blocks the two lower rows, so the wave must go around through the top row.
- The goal leaves the queue with distance 7. Follow the parents back from the goal to the start, reverse the list, and that is the path.

## Why it works

### Why it is shortest `k06` (00:02:04.956)

- Why is the first label the shortest? The queue only ever holds distances d and d plus 1, so cells leave it in order of distance.
- When a cell is first discovered, the cell before it is already at its shortest distance, so this one is too; later encounters are skipped.
- Each cell joins the queue at most once, each visit checks four neighbours, and the grid is finite, so the search always ends.

### A wall with a gap `k07` (00:02:34.933)

- Now a wall that leaves only one gap, at the top.
- The Manhattan distance is only 4, yet the shortest route takes 8 steps: the wave must reach the gap first.
- If a full column of wall cuts off the goal, the queue runs empty and the result is no path. That is a correct answer, not a crash.

## Cost and summary

### Cost `k08` (00:02:57.044)

- Each cell is queued at most once and checks four neighbours: time O(V plus E), which on a grid is O(nx times ny), with O(V) extra space.
- That assumes taking the front of the queue and checking a blockage are constant time, and the path is rebuilt once at the end.
- Copying the whole path into every queue entry, or deleting from the front of an array each time, breaks that bound.

### Summary `k09` (00:03:25.333)

- One: BFS grows layer by layer, and the first arrival is the fewest steps.
- Two: mark a cell discovered when it is queued; the parent table rebuilds the path at the end.
- Three: check bounds and blockages before testing whether start equals goal, and report no path honestly.
