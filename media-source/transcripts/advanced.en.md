# Advanced · Examples, counterexamples and limits

Caption transcript of the silent film. Times match site/data/films/advanced.clock.en.json.

## The source example

### Advanced: examples, counterexamples and limits `a01` (00:00:00.000)

- The concise film gave the algorithm. This one asks: where does it go wrong, and where does it stop?
- Each section answers with a small example that breaks a shortcut.

### The 'detour' is a straight line `a02` (00:00:13.222)

- The source says (4,1) to (7,1) detours around blockage (5,2,2,2).
- But the blockage covers only rows y = 2 and 3: row y = 1 is free, three straight steps.

### A real detour `a03` (00:00:26.289)

- Put both ends on y = 2: (4,2) to (7,2), and the straight line is blocked.
- The shortest route goes underneath: five steps. Going over the top takes seven.

## Length and ties

### Manhattan is only a bound `a04` (00:00:37.933)

- The Manhattan distance |dx| + |dy| is only a lower bound, reached for sure only without blockages.
- The wall turns 4 into 8. BFS does not guess; it measures layer by layer.

### More than one shortest path `a05` (00:00:50.333)

- Around the middle cell, over or under, both take 6 steps.
- Which one is chosen depends on the neighbour order. Grading checks legality and length, not which route.

## Implementation traps

### Marking on pop? `a06` (00:01:04.178)

- If a cell is marked only when it leaves the queue, it can join the queue several times.
- The length may still be right, but the queue does more work. Mark on enqueue: each cell joins once.

### A stack instead of a queue `a07` (00:01:19.467)

- Swap first-in first-out for last-in first-out and you get depth-first search: it still reaches the goal.
- But its route need not be shortest. Without the layer order, the first arrival is no longer the fewest steps.

## Endpoints and failure

### Start equals goal `a08` (00:01:35.644)

- Start equals goal: if that cell is free, the path is the single cell, 0 steps.
- If it is blocked, report a blocked endpoint. The source takes the shortcut before checking, and calls it a success.

### No path means no path `a09` (00:01:51.933)

- A full wall cuts off the goal: the queue runs empty and the result is no path.
- The source's wrapper then joins start and goal directly, through the wall. This lesson keeps the failure and draws no fake route.

## Limits

### What it cannot tell you `a10` (00:02:07.889)

- Lee counts steps on cells only: no metal layers, vias, bends, congestion or timing.
- A full track is not a blockage unless you put it in the blocked set.
- Costs need Dijkstra or A*: that is the next lesson.

### Summary `a11` (00:02:27.867)

- Validate, then search; mark on enqueue; rebuild the path from parents.
- Invalid input, blocked endpoint, no path: three different reports.
- The lab below can pick up from any frame.
