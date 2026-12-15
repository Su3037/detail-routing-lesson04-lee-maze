// Seeded cross-language and metamorphic checks. The JS model (domain.js) and the Python reference
// (exercises/python/reference/lee_reference.py) were written separately; they must agree on 300 random mazes
// (status, step count, expanded count with the same neighbour order). Metamorphic: mirroring the maze keeps
// the shortest length; adding a blockage off the shortest path never changes the length; adding one anywhere
// never makes it shorter.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {lee, oracleSteps, obstacleSet, key, toggleBlocked} from '../site/js/domain.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
function randomMaze(r, i) {
  const nx = 1 + Math.floor(r() * 10), ny = 1 + Math.floor(r() * 8), p = 0.1 + r() * 0.35;
  const blocked = [];
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) if (r() < p) blocked.push([x, y]);
  const cell = () => [Math.floor(r() * nx), Math.floor(r() * ny)];
  const m = {nx, ny, start: cell(), goal: cell(), blocked, rects: []};
  if (i % 10 === 3) m.goal = m.start.slice();
  if (i % 17 === 5) m.goal = [nx, 0];
  if (i % 7 === 2 && nx > 2 && ny > 2) m.rects = [[1, 1, 1 + Math.floor(r() * (nx - 2)), 1]];
  return m;
}
const r = rng(20261215);
const mazes = Array.from({length: 300}, (_, i) => randomMaze(r, i));

test('JS model and Python reference agree on 300 seeded mazes', () => {
  const py = `
import json, sys
sys.path.insert(0, 'exercises/python/reference')
import lee_reference as m
out = []
for mz in json.load(sys.stdin):
    r = m.lee_maze(mz)
    out.append({'status': r['status'], 'steps': r['steps'], 'expanded': r['expanded'], 'path': None if r['path'] is None else [list(c) for c in r['path']]})
print(json.dumps(out))`;
  const res = spawnSync('python3', ['-c', py], {input: JSON.stringify(mazes), encoding: 'utf8'});
  assert.equal(res.status, 0, res.stderr);
  const P = JSON.parse(res.stdout);
  const seen = new Set();
  mazes.forEach((m, i) => {
    const a = lee(m, {trace: false});
    seen.add(a.status);
    assert.equal(P[i].status, a.status, `status ${i}`);
    assert.equal(P[i].steps, a.steps, `steps ${i}`);
    if (a.status === 'found' || a.status === 'unreachable') assert.equal(P[i].expanded, a.expanded, `expanded ${i}`);
    assert.deepEqual(P[i].path, a.path, `path ${i} (same neighbour order, same tie-break)`);
  });
  assert.deepEqual([...seen].sort(), ['blocked-endpoint', 'found', 'invalid', 'unreachable']);
});

test('metamorphic: mirroring keeps the length', () => {
  for (const m of mazes.slice(0, 120)) {
    const mx = {...m, start: [m.nx - 1 - m.start[0], m.start[1]], goal: [m.nx - 1 - m.goal[0], m.goal[1]], blocked: [...obstacleSet(m)].map(k => k.split(',').map(Number)).map(([x, y]) => [m.nx - 1 - x, y]), rects: []};
    assert.equal(lee(mx).steps, lee(m).steps);
  }
});

test('metamorphic: a new blockage never shortens; off the path it changes nothing', () => {
  for (const m of mazes.slice(0, 150)) {
    const a = lee(m);
    if (a.status !== 'found') continue;
    const on = new Set(a.path.map(c => key(...c)));
    for (let x = 0; x < m.nx; x++) for (let y = 0; y < m.ny; y++) {
      if (obstacleSet(m).has(key(x, y))) continue;
      const b = oracleSteps(toggleBlocked(m, [x, y]).maze);
      if (!on.has(key(x, y))) assert.equal(b, a.steps);
      else if (b !== null) assert.ok(b >= a.steps);
    }
  }
});
