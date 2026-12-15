"""Detail Routing Lesson 04 · Lee maze routing · reference solution (study mode).

Same contract and same neighbour order (+x, -x, +y, -y) as the lesson's JavaScript model.
"""
from collections import deque

DIRS = ((1, 0), (-1, 0), (0, 1), (0, -1))


def blocked_set(maze):
    """One explicit obstacle set: listed cells plus half-open rectangles [x, x+w) x [y, y+h)."""
    out = {tuple(c) for c in maze.get("blocked", [])}
    for x, y, w, h in maze.get("rects", []):
        for gx in range(x, x + w):
            for gy in range(y, y + h):
                out.add((gx, gy))
    return out


def neighbors4(cell, nx, ny, blocked):
    x, y = cell
    out = []
    for dx, dy in DIRS:
        nb = (x + dx, y + dy)
        if 0 <= nb[0] < nx and 0 <= nb[1] < ny and nb not in blocked:
            out.append(nb)
    return out


def reconstruct_path(parent, goal):
    if goal not in parent:
        return None
    path = []
    cur = goal
    while cur is not None:
        path.append(cur)
        cur = parent[cur]
    path.reverse()
    return path


def _inside(c, nx, ny):
    return 0 <= c[0] < nx and 0 <= c[1] < ny


def lee_maze(maze):
    nx, ny = maze["nx"], maze["ny"]
    start, goal = tuple(maze["start"]), tuple(maze["goal"])
    if nx <= 0 or ny <= 0 or not _inside(start, nx, ny) or not _inside(goal, nx, ny):
        return {"status": "invalid", "path": None, "steps": None, "expanded": 0}
    blocked = blocked_set(maze)
    if start in blocked or goal in blocked:
        return {"status": "blocked-endpoint", "path": None, "steps": None, "expanded": 0}
    if start == goal:
        return {"status": "found", "path": [start], "steps": 0, "expanded": 0}
    parent = {start: None}
    dist = {start: 0}
    queue = deque([start])
    expanded = 0
    while queue:
        cur = queue.popleft()
        if cur == goal:
            path = reconstruct_path(parent, goal)
            return {"status": "found", "path": path, "steps": len(path) - 1, "expanded": expanded}
        expanded += 1
        for nb in neighbors4(cur, nx, ny, blocked):
            if nb not in parent:          # mark when queued, not when popped
                parent[nb] = cur
                dist[nb] = dist[cur] + 1
                queue.append(nb)
    return {"status": "unreachable", "path": None, "steps": None, "expanded": expanded}


def validate_path(maze, path):
    """Return (legal, reason). Legal = starts at start, ends at goal, unit 4-neighbour moves, stays inside, avoids blocked cells."""
    nx, ny = maze["nx"], maze["ny"]
    blocked = blocked_set(maze)
    if not path:
        return False, "empty"
    cells = [tuple(c) for c in path]
    if cells[0] != tuple(maze["start"]):
        return False, "start"
    if cells[-1] != tuple(maze["goal"]):
        return False, "goal"
    for i, c in enumerate(cells):
        if not _inside(c, nx, ny):
            return False, f"oob at {i}"
        if c in blocked:
            return False, f"blocked at {i}"
        if i and abs(c[0] - cells[i - 1][0]) + abs(c[1] - cells[i - 1][1]) != 1:
            return False, f"not adjacent at {i}"
    return True, "ok"


def report(maze):
    r = lee_maze(maze)
    out = {"status": r["status"], "steps": r["steps"], "path": None if r["path"] is None else [list(c) for c in r["path"]]}
    out["legal"] = None if r["path"] is None else validate_path(maze, r["path"])[0]
    return out
