"""Checker for the Detail Routing Lesson 04 (Lee maze routing) Python practice.

  python3 check.py                                      # checks lee_starter.py
  python3 check.py --module reference/lee_reference.py  # checks the reference

Exit code 0 only when every case passes. Expected statuses and step counts in fixtures/cases.json were computed
by the lesson's JavaScript model (site/js/domain.js). Paths you return are NOT compared with one fixed answer:
this checker verifies them itself (legal moves, avoids blockages, ends at the goal) and compares their length
with a shortest distance computed here by a different method (repeated relaxation, no queue).
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def load(path: Path):
    spec = importlib.util.spec_from_file_location("student_lee", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _blocked(m):
    out = {tuple(c) for c in m.get("blocked", [])}
    for x, y, w, h in m.get("rects", []):
        out.update((gx, gy) for gx in range(x, x + w) for gy in range(y, y + h))
    return out


def oracle_steps(m):
    """Shortest step count by repeated relaxation (independent of any BFS queue). None if no path or bad input."""
    nx, ny = m["nx"], m["ny"]
    s, g = tuple(m["start"]), tuple(m["goal"])
    inside = lambda c: 0 <= c[0] < nx and 0 <= c[1] < ny
    b = _blocked(m)
    if nx <= 0 or ny <= 0 or not inside(s) or not inside(g) or s in b or g in b:
        return None
    inf = float("inf")
    d = {(x, y): inf for x in range(nx) for y in range(ny) if (x, y) not in b}
    d[s] = 0
    changed = True
    while changed:
        changed = False
        for (x, y), v in list(d.items()):
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q in d and d[q] + 1 < v:
                    v = d[q] + 1
                    d[(x, y)] = v
                    changed = True
    return None if d[g] == inf else int(d[g])


def path_ok(m, path):
    """(legal, reason) for a returned path, checked here independently."""
    if path is None:
        return False, "no path"
    try:
        cells = [(int(c[0]), int(c[1])) for c in path]
    except Exception:  # noqa: BLE001
        return False, "path is not a list of (x, y) pairs"
    if not cells:
        return False, "empty path"
    b = _blocked(m)
    if cells[0] != tuple(m["start"]):
        return False, "does not start at start"
    if cells[-1] != tuple(m["goal"]):
        return False, "does not end at goal"
    for i, c in enumerate(cells):
        if not (0 <= c[0] < m["nx"] and 0 <= c[1] < m["ny"]):
            return False, f"cell {i} {c} is outside the grid"
        if c in b:
            return False, f"cell {i} {c} is blocked"
        if i and abs(c[0] - cells[i - 1][0]) + abs(c[1] - cells[i - 1][1]) != 1:
            return False, f"step {i - 1}->{i} is not a single 4-neighbour move"
    return True, "ok"


def tup(c):
    return None if c is None else (int(c[0]), int(c[1]))


def run_case(mod, case, data):
    fn, exp = case["fn"], case.get("expect")
    m = data["mazes"][case["maze"]]
    try:
        if fn == "neighbors4":
            got = [list(map(int, c)) for c in mod.neighbors4(tuple(case["cell"]), m["nx"], m["ny"], _blocked(m))]
            return got == exp, ("ok" if got == exp else f"got {got}, expected {exp} (order +x, -x, +y, -y)")
        if fn == "reconstruct_path":
            parent = {tup(c): tup(p) for c, p in case["parent"]}
            r = mod.reconstruct_path(parent, tup(case["goal"]))
            got = None if r is None else [list(map(int, c)) for c in r]
            return got == exp, ("ok" if got == exp else f"got {got}, expected {exp}")
        if fn == "lee_maze":
            r = mod.lee_maze(m)
            st = r.get("status")
            if st != exp["status"]:
                return False, f"status {st!r}, expected {exp['status']!r}"
            if st == "found":
                legal, why = path_ok(m, r.get("path"))
                if not legal:
                    return False, f"returned path is illegal: {why}"
                steps = len(r["path"]) - 1
                best = oracle_steps(m)
                if steps != best:
                    return False, f"path has {steps} steps, shortest is {best}"
                if r.get("steps") != steps:
                    return False, f"'steps' is {r.get('steps')}, but the path has {steps} steps"
            elif r.get("path") is not None:
                return False, f"status {st!r} must come with path None (no fallback path)"
            if case.get("checkExpanded") and r.get("expanded") != exp["expanded"]:
                return False, f"expanded {r.get('expanded')}, expected {exp['expanded']} (every reachable cell once)"
            return True, "ok"
        if fn == "validate_path":
            r = mod.validate_path(m, [tuple(c) for c in case["path"]])
            got = bool(r[0] if isinstance(r, (tuple, list)) else r)
            return got == exp, ("ok" if got == exp else f"said legal={got}, expected {exp}")
        if fn == "report":
            r = mod.report(m)
            got = {"status": r.get("status"), "steps": r.get("steps"), "legal": r.get("legal")}
            if got != exp:
                return False, f"got {got}, expected {exp}"
            if exp["status"] == "found":
                legal, why = path_ok(m, r.get("path"))
                if not legal:
                    return False, f"report path is illegal: {why}"
            return True, "ok"
        return False, f"unknown function {fn}"
    except NotImplementedError:
        return False, "not implemented yet"
    except Exception as e:  # noqa: BLE001
        return False, f"{type(e).__name__}: {e}"


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--module", default=str(HERE / "lee_starter.py"))
    args = ap.parse_args(argv)
    mod = load(Path(args.module))
    data = json.loads((HERE / "fixtures/cases.json").read_text(encoding="utf-8"))
    ok_all = True
    for case in data["cases"]:
        ok, info = run_case(mod, case, data)
        ok_all &= ok
        tag = "PASS" if ok else ("TODO" if info == "not implemented yet" else "FAIL")
        print(f"{tag}  {case['name']}" + ("" if ok else f"  ({info})"))
    print("All tests passed." if ok_all else "Some tests did not pass.")
    return 0 if ok_all else 1


if __name__ == "__main__":
    sys.exit(main())
