"""The Python practice: the reference passes every case; the untouched starter passes none; cases are in sync."""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PY = ROOT / "exercises/python"


def run(*args):
    return subprocess.run([sys.executable, "check.py", *args], cwd=PY, capture_output=True, text=True)


def test_reference_passes():
    r = run("--module", "reference/lee_reference.py")
    assert r.returncode == 0, r.stdout + r.stderr
    assert "All tests passed." in r.stdout


def test_starter_is_all_todo():
    r = run()
    assert r.returncode == 1
    assert "PASS" not in r.stdout
    assert r.stdout.count("TODO") == len(json.loads((PY / "fixtures/cases.json").read_text())["cases"])


def test_browser_bundle_matches_sources():
    ex = json.loads((ROOT / "site/python-lab/exercise.json").read_text())
    assert ex["starter"] == (PY / "lee_starter.py").read_text()
    assert ex["reference"] == (PY / "reference/lee_reference.py").read_text()
    assert ex["fixtures"] == json.loads((PY / "fixtures/cases.json").read_text())


def test_hand_goldens():
    data = json.loads((PY / "fixtures/cases.json").read_text())
    by = {c["name"]: c["expect"] for c in data["cases"]}
    assert by["lee_maze · tiny"] == {"status": "found", "steps": 7, "expanded": 9}
    assert by["lee_maze · srcStraight"]["steps"] == 3
    assert by["lee_maze · srcDetour"]["steps"] == 5
    assert by["lee_maze · sameBlocked"]["status"] == "blocked-endpoint"
    assert by["lee_maze · same"]["steps"] == 0
    assert by["lee_maze · repair"]["status"] == "unreachable"
    assert by["neighbors4 · tiny [2,1]"] == [[3, 1], [2, 2], [2, 0]]


BUGS = {
    "no blocked check": ("if 0 <= nb[0] < nx and 0 <= nb[1] < ny and nb not in blocked:", "if 0 <= nb[0] < nx and 0 <= nb[1] < ny:"),
    "fallback path": ('return {"status": "unreachable", "path": None', 'return {"status": "unreachable", "path": [start, goal]'),
    "shortcut before check": ("    blocked = blocked_set(maze)\n    if start in blocked or goal in blocked:", "    blocked = blocked_set(maze)\n    if start == goal:\n        return {\"status\": \"found\", \"path\": [start], \"steps\": 0, \"expanded\": 0}\n    if start in blocked or goal in blocked:"),
    "stack instead of queue": ("cur = queue.popleft()", "cur = queue.pop()"),
}


def test_checker_catches_bugs(tmp_path):
    src = (PY / "reference/lee_reference.py").read_text()
    for name, (old, new) in BUGS.items():
        assert old in src, name
        f = tmp_path / f"bug_{name.replace(' ', '_')}.py"
        f.write_text(src.replace(old, new, 1))
        r = run("--module", str(f))
        assert r.returncode == 1, f"checker missed: {name}\n{r.stdout}"
