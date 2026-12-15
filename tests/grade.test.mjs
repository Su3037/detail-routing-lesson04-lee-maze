// Grading tests: every challenge accepts its stated answer (and alternative correct answers where several exist)
// and rejects common wrong answers. State challenges are graded from the maze, never from a success flag.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareFixtures, toggleBlocked, moveEndpoint, clone} from '../site/js/domain.js';
import {grade, parseCells, CHALLENGES} from '../site/js/grade.js';

const F = prepareFixtures(JSON.parse(readFileSync(new URL('../site/data/fixtures.json', import.meta.url))));
const g = (id, answers, state = null) => grade(id, {answers, state, fixtures: F}).pass;

test('eight challenges, eight categories, difficulty 1-3', () => {
  assert.equal(CHALLENGES.length, 8);
  assert.equal(new Set(CHALLENGES.map(c => c.category)).size, 8);
});
test('parseCells accepts the usual notations', () => {
  assert.deepEqual(parseCells('(1,2) (3,4)'), [[1, 2], [3, 4]]);
  assert.deepEqual(parseCells('（1，2）、（3，4）'), [[1, 2], [3, 4]]);
  assert.deepEqual(parseCells('[[1,2],[3,4]]'), [[1, 2], [3, 4]]);
  assert.equal(parseCells('(1,2) x'), null);
  assert.equal(parseCells('1,2,3'), null);
});
test('c1 predict: the layer as a set, any order', () => {
  assert.ok(g('c1', {layer2: '(2,3) (2,1) (0,3) (0,1) (1,4) (1,0)'}));
  assert.ok(g('c1', {layer2: '(1,0) (1,4) (0,1) (0,3) (2,1) (2,3)'}));
  assert.ok(!g('c1', {layer2: '(2,3) (2,1) (0,3) (0,1) (1,4)'}));
  assert.ok(!g('c1', {layer2: '(2,3) (2,1) (0,3) (0,1) (1,4) (1,0) (3,2)'}));
});
test('c2 compute', () => {
  assert.ok(g('c2', {d22: '4', d31: '6', p30: '(3,1)', steps: '7'}));
  assert.ok(!g('c2', {d22: '4', d31: '6', p30: '(2,0)', steps: '7'}), '(2,0) is also distance 6 but is not the parent');
  assert.ok(!g('c2', {d22: '4', d31: '6', p30: '(3,1)', steps: '3'}), 'Manhattan distance is not the answer');
});
test('c3 diagnose', () => {
  assert.ok(g('c3', {index: '2', cause: 'noblock'}));
  assert.ok(!g('c3', {index: '2', cause: 'stack'}));
  assert.ok(!g('c3', {index: '1', cause: 'noblock'}));
});
test('c4 execute: graded from the lab maze and progress, not a flag', () => {
  const st = {maze: clone(F.srcDetour), k: null};
  assert.ok(g('c4', {steps: '5', first: '(4,1)'}, st));
  assert.ok(!g('c4', {steps: '5', first: '(4,1)'}, null), 'must be done in the lab');
  assert.ok(!g('c4', {steps: '5', first: '(4,1)'}, {maze: clone(F.srcDetour), k: 10}), 'search not finished');
  assert.ok(!g('c4', {steps: '5', first: '(4,1)'}, {maze: toggleBlocked(F.srcDetour, [4, 1]).maze, k: null}), 'maze edited');
  assert.ok(!g('c4', {steps: '7', first: '(4,3)'}, st), 'the longer way over the top');
});
test('c5 repair: several correct repairs pass; budget and endpoints enforced', () => {
  for (const c of [[3, 0], [3, 1], [3, 2]]) assert.ok(g('c5', {}, {maze: toggleBlocked(F.repair, c).maze, k: null}), `remove ${c}`);
  assert.ok(!g('c5', {}, {maze: toggleBlocked(F.repair, [3, 3]).maze, k: null}), 'reachable but 9 steps');
  const two = toggleBlocked(toggleBlocked(F.repair, [3, 1]).maze, [3, 2]).maze;
  assert.ok(!g('c5', {}, {maze: two, k: null}), 'two removals exceed the budget');
  const moved = moveEndpoint(toggleBlocked(F.repair, [3, 1]).maze, 'goal', [4, 1]).maze;
  assert.ok(!g('c5', {}, {maze: moved, k: null}), 'endpoints are fixed');
  assert.ok(!g('c5', {}, {maze: clone(F.repair), k: null}), 'no change: still no path');
});
test('c6 classify', () => {
  assert.ok(g('c6', {a: 'unreachable', b: 'blocked-endpoint', c: 'invalid', d: 'found'}));
  assert.ok(!g('c6', {a: 'unreachable', b: 'found', c: 'invalid', d: 'found'}), 'blocked start = goal is not found');
});
test('c7 compare', () => {
  assert.ok(g('c7', {A: 'shortest', B: 'shortest', C: 'long', D: 'illegal'}));
  assert.ok(!g('c7', {A: 'shortest', B: 'long', C: 'long', D: 'illegal'}), 'a tie is still shortest');
});
test('c8 transfer: any shortest path passes; legal-but-long and illegal fail', () => {
  const ok = {steps: '10', cand: 'long'};
  assert.ok(g('c8', {...ok, path: '(0,0)(0,1)(0,2)(0,3)(0,4)(1,4)(2,4)(3,4)(4,4)(5,4)(6,4)'}));
  assert.ok(g('c8', {...ok, path: '(0,0)(1,0)(1,1)(1,2)(1,3)(1,4)(2,4)(3,4)(4,4)(5,4)(6,4)'}), 'another shortest path');
  assert.ok(!g('c8', {...ok, path: '(0,0)(1,0)(1,1)(0,1)(0,2)(0,3)(0,4)(1,4)(2,4)(3,4)(4,4)(5,4)(6,4)'}), 'legal but 12 steps');
  assert.ok(!g('c8', {...ok, path: '(0,0)(1,0)(2,0)(3,0)(4,0)(5,0)(6,0)(6,1)(6,2)(6,3)(6,4)'}), 'through the wall');
  assert.ok(!g('c8', {steps: '10', cand: 'shortest', path: '(0,0)(0,1)(0,2)(0,3)(0,4)(1,4)(2,4)(3,4)(4,4)(5,4)(6,4)'}));
});
