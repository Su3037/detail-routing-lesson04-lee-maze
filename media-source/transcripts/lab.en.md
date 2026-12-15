# Lab walkthrough · The Lee maze lab

Narration transcript (matches the voice-over). Times match site/data/films/lab.clock.en.json.

## The lab

### Open the lab `w01` (00:00:00.000)

- This is the lab. On the left is the grid: hatched cells are blocked, the gold square is the start and the teal square is the goal. On the right are the queue, the pseudocode and the distance table.

## Stepping the search

### One step `w02` (00:00:14.050)

- Press Step: each press does one operation, either taking the front of the queue or checking one neighbour. The matching pseudocode line lights up and says why it was skipped or queued.

### One layer `w03` (00:00:26.600)

- Press One layer and a whole wavefront appears. Outlined cells are queued but not yet expanded; filled cells have been expanded.

### Run to the end `w04` (00:00:36.450)

- Run to the end: the goal leaves the queue and the path is traced back along the parent arrows. The step count and the discovered and expanded counts are shown at the top right.

## Editing the maze

### Place a blockage `w05` (00:00:47.900)

- Click a cell to add or remove a blockage. After an edit the old search is discarded, and the note below says how the path length changed and why.

### Move an endpoint `w06` (00:00:57.850)

- Drag the start or the goal, or use the keyboard or type coordinates. Wall the goal in and the result is no path.

### Before and after `w07` (00:01:06.400)

- Press Snapshot, make one change, and compare side by side: the same scale, the changed cell marked, and the difference in length.

## Films and practice

### Taking over a frame `w08` (00:01:16.150)

- Pause any frame in a film and press Open this frame in the lab: that frame's grid, queue and search progress come over exactly, and one click returns you to the film.

### Challenges and Python `w09` (00:01:27.300)

- Finally, the challenges and online Python: the path your function returns is drawn on the grid below and checked step by step for legality and length.
