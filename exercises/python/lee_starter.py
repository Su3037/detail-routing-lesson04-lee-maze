"""Detail Routing Lesson 04 · Lee maze routing · Python practice.

A maze is a dict:
    {"nx": 4, "ny": 3, "start": [0, 0], "goal": [3, 0],
     "blocked": [[1, 0], [1, 1]],          # explicit blocked cells
     "rects": [[5, 2, 2, 2]]}              # optional rectangles x, y, w, h (half-open: x <= gx < x+w)

Cells are (x, y) tuples, x to the right, y up, 0 <= x < nx, 0 <= y < ny.
One step = move to a left/right/up/down neighbour. Neighbour order: +x, -x, +y, -y.
lee_maze returns {"status": ..., "path": [...] or None, "steps": int or None, "expanded": int}
with status one of "invalid", "blocked-endpoint", "found", "unreachable".

Fill in every TODO, then press "Test my code" (or run: python3 check.py).
"""
from collections import deque

DIRS = ((1, 0), (-1, 0), (0, 1), (0, -1))


def blocked_set(maze):
    """Given: one explicit obstacle set (listed cells plus half-open rectangles)."""
    out = {tuple(c) for c in maze.get("blocked", [])}
    for x, y, w, h in maze.get("rects", []):
        for gx in range(x, x + w):
            for gy in range(y, y + h):
                out.add((gx, gy))
    return out


def neighbors4(cell, nx, ny, blocked):
    """Return the free in-bounds neighbours of cell, in the order +x, -x, +y, -y."""
    # TODO 1
    raise NotImplementedError


def reconstruct_path(parent, goal):
    """parent maps cell -> previous cell (start maps to None). Return [start, ..., goal], or None if goal not in parent."""
    # TODO 2
    raise NotImplementedError


def lee_maze(maze):
    """BFS from start. Check in this order: invalid input -> blocked endpoint -> start == goal -> search.

    Use a FIFO (collections.deque), mark a cell as discovered when it is QUEUED, stop when the goal is POPPED,
    and count "expanded" = number of cells popped and expanded (the goal itself is not expanded).
    """
    # TODO 3
    raise NotImplementedError


def validate_path(maze, path):
    """Return (legal, reason) without searching: start, goal, inside, not blocked, unit 4-neighbour moves."""
    # TODO 4
    raise NotImplementedError


def report(maze):
    """Return {"status", "steps", "path" (list of [x, y] or None), "legal" (validate_path result, or None when no path)}."""
    # TODO 5
    raise NotImplementedError
