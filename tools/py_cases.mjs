// Generate exercises/python/fixtures/cases.json from the lesson fixtures, with expected values from domain.js.
import {readFileSync, writeFileSync} from 'node:fs';
import {lee, validatePath, obstacleSet, key} from '../site/js/domain.js';
import {C3_PATH} from '../site/js/grade.js';
const raw = JSON.parse(readFileSync(new URL('../fixtures/lee-fixtures.json', import.meta.url)));
const pick = ['tiny', 'open5', 'wallGap', 'srcStraight', 'srcDetour', 'unreachable', 'same', 'sameBlocked', 'twoWays', 'sourceEF', 'repair', 'layerQ', 'transfer', 'fresh'];
const mazes = {};
for (const id of pick) { const m = raw.mazes[id]; mazes[id] = {nx: m.nx, ny: m.ny, start: m.start, goal: m.goal, blocked: m.blocked ?? [], rects: m.rects ?? []}; }
mazes.invalidGoal = {nx: 3, ny: 3, start: [0, 0], goal: [3, 0], blocked: [], rects: []};
mazes.emptyGrid = {nx: 0, ny: 3, start: [0, 0], goal: [0, 0], blocked: [], rects: []};
const cases = [];
const add = (name, fn, maze, expect, extra = {}) => cases.push({name, fn, maze, expect, ...extra});
const nb = (m, c) => { const b = obstacleSet(m); return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [c[0] + dx, c[1] + dy]).filter(q => q[0] >= 0 && q[0] < m.nx && q[1] >= 0 && q[1] < m.ny && !b.has(key(...q))); };
for (const [id, c] of [['tiny', [0, 0]], ['tiny', [2, 1]], ['open5', [2, 2]], ['open5', [4, 4]], ['srcDetour', [4, 2]]]) add(`neighbors4 · ${id} ${JSON.stringify(c)}`, 'neighbors4', id, nb(mazes[id], c), {cell: c});
const tinyRun = lee(mazes.tiny);
const parentPairs = Object.entries(tinyRun.parent).map(([k, p]) => [k.split(',').map(Number), p === null ? null : p.split(',').map(Number)]);
add('reconstruct_path · tiny parents', 'reconstruct_path', 'tiny', tinyRun.path, {parent: parentPairs, goal: [3, 0]});
add('reconstruct_path · goal never reached', 'reconstruct_path', 'tiny', null, {parent: [[[0, 0], null], [[0, 1], [0, 0]]], goal: [3, 0]});
add('reconstruct_path · start = goal', 'reconstruct_path', 'same', [[1, 1]], {parent: [[[1, 1], null]], goal: [1, 1]});
for (const id of [...pick, 'invalidGoal', 'emptyGrid']) {
  const r = lee(mazes[id], {trace: false});
  add(`lee_maze · ${id}`, 'lee_maze', id, {status: r.status, steps: r.steps, expanded: r.expanded}, {checkExpanded: r.status === 'unreachable'});
}
const vp = (name, id, path) => add(`validate_path · ${name}`, 'validate_path', id, validatePath(mazes[id], path).legal, {path});
vp('tiny shortest', 'tiny', tinyRun.path);
vp('through a wall', 'wallGap', C3_PATH);
vp('diagonal step', 'open5', [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4]]);
vp('jump', 'tiny', [[0, 0], [0, 2], [3, 2], [3, 0]]);
vp('wrong start', 'tiny', [[0, 1], [0, 2], [1, 2], [2, 2], [3, 2], [3, 1], [3, 0]]);
vp('legal but long', 'twoWays', [[0, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [4, 1]]);
vp('outside the grid', 'open5', [[0, 0], [-1, 0], [-1, 1], [0, 1]]);
for (const id of ['tiny', 'sameBlocked', 'unreachable', 'sourceEF']) {
  const r = lee(mazes[id], {trace: false});
  add(`report · ${id}`, 'report', id, {status: r.status, steps: r.steps, legal: r.path ? true : null});
}
const must = (c, v) => { if (JSON.stringify(cases.find(x => x.name === c).expect) !== JSON.stringify(v)) throw new Error(`golden ${c}: ${JSON.stringify(cases.find(x => x.name === c).expect)}`); };
must('neighbors4 · tiny [2,1]', [[3, 1], [2, 2], [2, 0]]);
must('lee_maze · tiny', {status: 'found', steps: 7, expanded: 9});
must('lee_maze · sameBlocked', {status: 'blocked-endpoint', steps: null, expanded: 0});
must('lee_maze · invalidGoal', {status: 'invalid', steps: null, expanded: 0});
must('validate_path · legal but long', true);
must('validate_path · through a wall', false);
writeFileSync(new URL('../exercises/python/fixtures/cases.json', import.meta.url), JSON.stringify({mazes, cases}, null, 1) + '\n');
console.log(`${cases.length} cases`);
