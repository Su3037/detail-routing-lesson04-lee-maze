// Domain tests: the Lee/BFS run against hand values, the independent oracle, property tests on random mazes,
// the trace replay (snapshotAt), path validation, edits, and the source-instance corrections.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import fc from 'fast-check';
import {lee, oracleSteps, oracleDistances, validatePath, snapshotAt, layers, layerEnd, toggleBlocked, moveEndpoint, obstacleSet, validate,
  sourceTerminals, prepareFixtures, manhattan, dfsPath, leeVisitOnPop, key} from '../site/js/domain.js';

const RAW = JSON.parse(readFileSync(new URL('../site/data/fixtures.json', import.meta.url)));
const F = prepareFixtures(RAW);

test('hand-checked small example (4 × 3)', () => {
  const r = lee(F.tiny);
  assert.equal(r.status, 'found'); assert.equal(r.steps, 7);
  assert.deepEqual(r.path, [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [3, 2], [3, 1], [3, 0]]);
  assert.equal(r.discovered, 10); assert.equal(r.expanded, 9);
  assert.equal(r.dist['2,2'], 4); assert.equal(r.dist['3,1'], 6); assert.equal(r.parent['3,0'], '3,1');
});

test('every fixture matches its stated expectation and the oracle', () => {
  for (const [id, m] of Object.entries(F)) {
    const r = lee(m), e = m.expect ?? {};
    if ('steps' in e) assert.equal(r.steps, e.steps, id);
    if (e.status) assert.equal(r.status, e.status, id);
    if (e.path) assert.deepEqual(r.path, e.path, id);
    if (e.discovered) assert.equal(r.discovered, e.discovered, id);
    assert.equal(r.steps, oracleSteps(m), `${id}: oracle`);
  }
});

test('source corrections: straight 3, real detour 5, nudged pins, blocked start = goal', () => {
  assert.equal(lee(F.srcStraight).steps, 3);
  assert.deepEqual(lee(F.srcStraight).path, [[4, 1], [5, 1], [6, 1], [7, 1]]);
  assert.equal(lee(F.srcDetour).steps, 5);
  const t = sourceTerminals(RAW.source);
  assert.deepEqual(t.E.cell, [4, 3]); assert.equal(t.E.nudged, true);
  assert.deepEqual(t.F.cell, [7, 3]); assert.equal(t.F.nudged, true);
  assert.deepEqual(t.A.cell, [1, 1]); assert.equal(t.A.nudged, false);
  assert.equal(lee(F.sourceEF).steps, 5);
  assert.equal(lee(F.sameBlocked).status, 'blocked-endpoint');
  assert.equal(lee(F.same).steps, 0);
});

test('statuses: invalid input is never searched', () => {
  for (const bad of [{nx: 0, ny: 3, start: [0, 0], goal: [0, 0]}, {nx: 3, ny: 3, start: [0, 0], goal: [3, 0]}, {nx: 3, ny: 3, start: [0.5, 0], goal: [1, 0]}, {nx: 2.5, ny: 3, start: [0, 0], goal: [1, 0]}]) {
    const r = lee(bad);
    assert.equal(r.status, 'invalid'); assert.equal(r.path, null);
    assert.ok(!r.events.some(e => e.op === 'pop'));
  }
});

const mazeArb = fc.record({nx: fc.integer({min: 1, max: 9}), ny: fc.integer({min: 1, max: 7}), seed: fc.array(fc.boolean(), {minLength: 63, maxLength: 63}), s: fc.nat(), g: fc.nat()})
  .map(({nx, ny, seed, s, g}) => {
    const blocked = [];
    for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) if (seed[(x * 7 + y) % 63] && (x + y) % 3) blocked.push([x, y]);
    const cell = n => [n % nx, Math.floor(n / nx) % ny];
    return {nx, ny, start: cell(s), goal: cell(g), blocked};
  });

test('property: BFS length = oracle length; path legal; distances = oracle distances; each cell queued once', () => {
  fc.assert(fc.property(mazeArb, m => {
    const r = lee(m);
    assert.equal(r.steps, oracleSteps(m));
    if (r.status === 'found') { const v = validatePath(m, r.path); assert.ok(v.legal && v.optimal); }
    if (r.status === 'found' || r.status === 'unreachable') {
      const d = oracleDistances(m);
      for (const [k, v] of Object.entries(r.dist)) { const [x, y] = k.split(',').map(Number); assert.equal(v, d[x][y]); }
      const enq = r.events.filter(e => e.op === 'check' && e.verdict === 'enqueue').length;
      assert.equal(enq + 1, r.discovered);
      assert.ok(r.events.filter(e => e.op === 'check').length <= 4 * m.nx * m.ny);
    }
  }), {numRuns: 400});
});

test('property: pops come out in non-decreasing distance (the FIFO invariant)', () => {
  fc.assert(fc.property(mazeArb, m => {
    const ds = lee(m).events.filter(e => e.op === 'pop').map(e => e.d);
    for (let i = 1; i < ds.length; i++) assert.ok(ds[i] >= ds[i - 1] && ds[i] - ds[0] >= 0);
  }), {numRuns: 300});
});

test('snapshotAt replays partial states; the end equals the full run', () => {
  const r = lee(F.layerQ);
  const end = snapshotAt(r, r.events.length, F.layerQ);
  assert.equal(end.status, 'found'); assert.deepEqual(end.path, r.path); assert.equal(end.partial, false);
  assert.equal(end.discovered, r.discovered);
  const mid = snapshotAt(r, Math.floor(r.events.length / 2), F.layerQ);
  assert.equal(mid.partial, true); assert.equal(mid.status, null);
  for (const q of mid.queue) assert.ok(mid.dist[q] - mid.dist[mid.queue[0]] <= 1, 'queue holds at most d and d + 1');
  assert.equal(snapshotAt(r, 0, F.layerQ).discovered, 0);
  const L = layers(r);
  assert.deepEqual(L[0], [[1, 2]]); assert.equal(L[2].length, 6);
  const k1 = layerEnd(r, 1); assert.ok(snapshotAt(r, k1, F.layerQ).expandedCount >= 5);
});

test('path validation reports each kind of problem', () => {
  const kinds = p => validatePath(F.open5, p).issues.map(i => i.kind);
  assert.ok(kinds([[0, 0], [1, 1]]).includes('diagonal'));
  assert.ok(kinds([[0, 0], [0, 2]]).includes('jump'));
  assert.ok(kinds([[0, 0], [-1, 0]]).includes('oob'));
  assert.ok(kinds([[1, 0], [0, 0]]).includes('start'));
  assert.ok(validatePath(F.wallGap, [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2]]).issues.some(i => i.kind === 'blocked' && i.index === 2));
  const none = validatePath(F.unreachable, null); assert.equal(none.correctNoPath, true);
  assert.equal(validatePath(F.tiny, null).correctNoPath, false);
});

test('edits: toggle and move produce a new maze, never mutate the old one', () => {
  const m0 = F.tiny, m1 = toggleBlocked(m0, [2, 2]).maze;
  assert.ok(obstacleSet(m1).has('2,2')); assert.ok(!obstacleSet(m0).has('2,2'));
  assert.equal(lee(m1).status, 'unreachable');
  const m2 = moveEndpoint(m0, 'goal', [3, 1]).maze;
  assert.deepEqual(m2.goal, [3, 1]); assert.deepEqual(m0.goal, [3, 0]);
  assert.equal(lee(m2).steps, 6);
  const r = toggleBlocked(F.srcDetour, [5, 2]).maze;
  assert.equal(toggleBlocked(F.tiny, [9, 9]).ok, false);
  assert.ok(!obstacleSet(r).has('5,2')); assert.ok(obstacleSet(r).has('6,2'));
});

test('one explicit obstacle set: rectangles are half-open', () => {
  const s = obstacleSet({rects: [[5, 2, 2, 2]]});
  assert.deepEqual([...s].sort(), ['5,2', '5,3', '6,2', '6,3']);
  assert.equal(validate({nx: 4, ny: 4, start: [0, 0], goal: [3, 3], rects: [[1, 1, -1, 2]]}).status, 'invalid');
});

test('wrong variants: DFS can be much longer; visit-on-pop pushes more', () => {
  const d = dfsPath(F.open5); assert.equal(validatePath(F.open5, d).steps, 16);
  assert.equal(manhattan(F.open5), 8);
  const v = leeVisitOnPop(F.open5); assert.ok(v.pushes > lee(F.open5).discovered);
});
