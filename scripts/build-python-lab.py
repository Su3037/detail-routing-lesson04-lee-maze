"""Bundle the Python practice for the in-browser interpreter (site/python-lab/exercise.json)."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXERCISE = ROOT / 'exercises/python'
RUNNER = '''import json, types
from pathlib import Path
import grader

def _viz(mod, data):
    """What the learner's lee_maze returned on a few mazes; the page draws and checks these paths independently."""
    out = {}
    for mid in ('tiny', 'srcDetour', 'twoWays', 'unreachable', 'sameBlocked', 'transfer'):
        m = data['mazes'][mid]
        try:
            r = mod.lee_maze(m)
            path = r.get('path')
            out[mid] = {'status': r.get('status'), 'path': None if path is None else [[int(c[0]), int(c[1])] for c in path][:2000]}
        except NotImplementedError:
            out[mid] = {'error': 'not implemented yet'}
        except Exception as e:
            out[mid] = {'error': f'{type(e).__name__}: {e}'}
    return out

def execute(source, mode):
    mod = types.ModuleType('__main__' if mode == 'run' else 'student_solution')
    mod.__file__ = 'lee_starter.py'
    try:
        exec(compile(source, 'lee_starter.py', 'exec'), mod.__dict__)
    except SystemExit as e:
        if mode != 'run' or e.code not in (None, 0):
            raise
    if mode == 'run':
        return json.dumps({'kind': 'run'})
    data = json.loads(Path('fixtures/cases.json').read_text())
    rows = []
    for case in data['cases']:
        passed, info = grader.run_case(mod, case, data)
        status = 'pass' if passed else 'incomplete' if info == 'not implemented yet' else 'fail'
        rows.append({'name': case['name'], 'status': status, 'detail': info})
    return json.dumps({'kind': 'tests', 'rows': rows, 'viz': _viz(mod, data)})
'''
SAMPLE = '''# Breadth-first search on a 4 x 3 grid by hand: watch the distances grow one layer at a time.
from collections import deque
nx, ny = 4, 3
start, goal = (0, 0), (3, 0)
blocked = {(1, 0), (1, 1)}
dist = {start: 0}
queue = deque([start])
while queue:
    x, y = queue.popleft()
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nb = (x + dx, y + dy)
        if 0 <= nb[0] < nx and 0 <= nb[1] < ny and nb not in blocked and nb not in dist:
            dist[nb] = dist[(x, y)] + 1
            queue.append(nb)
for y in reversed(range(ny)):
    print(" ".join("##" if (x, y) in blocked else f"{dist.get((x, y), '..'):>2}" for x in range(nx)))
print("steps to goal:", dist[goal])
assert dist[goal] == 7
'''
data = {'id': 'lee04', 'filename': 'lee_starter.py',
        'starter': (EXERCISE / 'lee_starter.py').read_text(),
        'reference': (EXERCISE / 'reference/lee_reference.py').read_text(),
        'grader': (EXERCISE / 'check.py').read_text(),
        'fixtures': json.loads((EXERCISE / 'fixtures/cases.json').read_text()),
        'runner': RUNNER, 'sample': SAMPLE}
destination = ROOT / 'site/python-lab/exercise.json'
destination.parent.mkdir(parents=True, exist_ok=True)
destination.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
print(f'Browser Python exercise: {len(data["fixtures"]["cases"])} cases')
