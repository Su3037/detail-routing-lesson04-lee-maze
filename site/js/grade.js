// Challenge definitions and grading. Grading reads the actual lab maze and search state (state challenges) or the
// learner's answers, recomputes everything with domain.js (BFS for layers, the independent oracle for lengths,
// validatePath for legality), and never trusts display text, click counts or a claimed success flag.
import {lee, layers, validatePath, obstacleSet, oracleSteps, key, unkey} from './domain.js';

/** kind: 'answer' (fields only) or 'state' (the lab must be set up with "Start in lab" and is graded from its maze). */
export const CHALLENGES = [
  {id: 'c1', category: 'predict', difficulty: 1, kind: 'answer', fields: ['layer2']},
  {id: 'c2', category: 'compute', difficulty: 1, kind: 'answer', fields: ['d22', 'd31', 'p30', 'steps']},
  {id: 'c3', category: 'diagnose', difficulty: 2, kind: 'answer', fields: ['index', 'cause'], radio: {cause: ['noblock', 'onpop', 'stack']}},
  {id: 'c4', category: 'execute', difficulty: 2, kind: 'state', fields: ['steps', 'first'], lab: {maze: 'srcDetour', allow: []}},
  {id: 'c5', category: 'repair', difficulty: 3, kind: 'state', fields: [], lab: {maze: 'repair', allow: ['wall'], budget: {wall: 1}, fixedEndpoints: true, maxSteps: 7}},
  {id: 'c6', category: 'classify', difficulty: 2, kind: 'answer', fields: ['a', 'b', 'c', 'd'], radio: ['found', 'unreachable', 'blocked-endpoint', 'invalid']},
  {id: 'c7', category: 'compare', difficulty: 2, kind: 'answer', fields: ['A', 'B', 'C', 'D'], radio: ['shortest', 'long', 'illegal']},
  {id: 'c8', category: 'transfer', difficulty: 3, kind: 'answer', fields: ['steps', 'path', 'cand'], radio: {cand: ['shortest', 'long', 'illegal']}},
];

/** Cases used by c6 and c7 (graded by recomputation, not by a stored key). */
export const C6_CASES = {
  a: {nx: 3, ny: 3, start: [0, 1], goal: [2, 1], blocked: [[1, 0], [1, 1], [1, 2]]},
  b: {nx: 3, ny: 3, start: [1, 1], goal: [1, 1], blocked: [[1, 1]]},
  c: {nx: 3, ny: 3, start: [0, 0], goal: [3, 0], blocked: []},
  d: {nx: 3, ny: 3, start: [2, 2], goal: [2, 2], blocked: []},
};
export const C7_PATHS = {
  A: [[0, 1], [1, 1], [1, 2], [2, 2], [3, 2], [4, 2], [4, 1]],
  B: [[0, 1], [1, 1], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1]],
  C: [[0, 1], [0, 2], [1, 2], [2, 2], [3, 2], [3, 1], [3, 0], [4, 0], [4, 1]],
  D: [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1]],
};
export const C3_PATH = [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2]];
export const C8_CANDIDATE = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4]];

export const parseNum = s => { const v = Number(String(s ?? '').trim()); return String(s ?? '').trim() !== '' && Number.isInteger(v) ? v : null; };
/** "(1,2) (3,4)" / "1,2; 3,4" / "[[1,2],[3,4]]" -> [[1,2],[3,4]]; null if unparsable. */
export function parseCells(s) {
  const t = String(s ?? '').trim();
  if (!t) return null;
  const nums = t.replace(/[（]/g, '(').replace(/[）]/g, ')').replace(/[，、；;]/g, ',').match(/-?\d+/g);
  const clean = t.replace(/[\s()（）[\],，、;；\-→>0-9]/g, '');
  if (clean.length || !nums || nums.length % 2) return null;
  const out = [];
  for (let i = 0; i < nums.length; i += 2) out.push([Number(nums[i]), Number(nums[i + 1])]);
  return out;
}
const sameSet = (a, b) => { const A = new Set(a.map(c => key(...c))), B = new Set(b.map(c => key(...c))); return A.size === B.size && [...A].every(x => B.has(x)); };
const classOf = (m, p) => { const v = validatePath(m, p); return !v.legal ? 'illegal' : v.optimal ? 'shortest' : 'long'; };

export function grade(id, {state = null, answers = {}, fixtures, ops = {}}) {
  const A = answers, checks = [];
  const add = (k, ok, got) => checks.push({key: k, ok: Boolean(ok), got});
  if (id === 'c1') {
    const want = layers(lee(fixtures.layerQ))[2];
    const got = parseCells(A.layer2);
    add('layer2', got && sameSet(got, want), got ? got.length : null);
  } else if (id === 'c2') {
    const r = lee(fixtures.tiny);
    add('d22', parseNum(A.d22) === r.dist['2,2'], parseNum(A.d22));
    add('d31', parseNum(A.d31) === r.dist['3,1'], parseNum(A.d31));
    const p = parseCells(A.p30);
    add('p30', p && p.length === 1 && key(...p[0]) === r.parent['3,0']);
    add('steps', parseNum(A.steps) === r.steps, parseNum(A.steps));
  } else if (id === 'c3') {
    const v = validatePath(fixtures.wallGap, C3_PATH), first = v.issues.find(i => i.kind === 'blocked');
    add('index', first && parseNum(A.index) === first.index, parseNum(A.index));
    add('cause', A.cause === 'noblock');
  } else if (id === 'c4') {
    const want = fixtures.srcDetour;
    if (!state?.maze) { add('lab', false); return {pass: false, checks}; }
    const sameMaze = sameSet([...obstacleSet(state.maze)].map(unkey), [...obstacleSet(want)].map(unkey)) && key(...state.maze.start) === key(...want.start) && key(...state.maze.goal) === key(...want.goal);
    add('maze', sameMaze);
    add('ran', state.k === null);
    const r = lee(want);
    add('steps', parseNum(A.steps) === r.steps, parseNum(A.steps));
    const f = parseCells(A.first);
    add('first', f && f.length === 1 && key(...f[0]) === key(...r.path[1]));
  } else if (id === 'c5') {
    const base = fixtures.repair, spec = CHALLENGES.find(c => c.id === 'c5').lab;
    if (!state?.maze) { add('lab', false); return {pass: false, checks}; }
    const b0 = obstacleSet(base), b1 = obstacleSet(state.maze);
    const removed = [...b0].filter(k => !b1.has(k)), added = [...b1].filter(k => !b0.has(k));
    add('fixed', key(...state.maze.start) === key(...base.start) && key(...state.maze.goal) === key(...base.goal) && state.maze.nx === base.nx && state.maze.ny === base.ny);
    add('budget', removed.length === 1 && added.length === 0, `${removed.length}/${added.length}`);
    const s = oracleSteps(state.maze);
    add('reachable', s !== null);
    add('short', s !== null && s <= spec.maxSteps, s);
  } else if (id === 'c6') {
    for (const k of Object.keys(C6_CASES)) add(k, A[k] === lee(C6_CASES[k]).status);
  } else if (id === 'c7') {
    for (const k of Object.keys(C7_PATHS)) add(k, A[k] === classOf(fixtures.twoWays, C7_PATHS[k]));
  } else if (id === 'c8') {
    const m = fixtures.transfer, s = oracleSteps(m);
    add('steps', parseNum(A.steps) === s, parseNum(A.steps));
    const p = parseCells(A.path), v = p ? validatePath(m, p) : null;
    add('path', v && v.legal && v.optimal, v ? (v.legal ? v.steps : 'illegal') : null);
    add('cand', A.cand === classOf(m, C8_CANDIDATE));
  }
  return {pass: checks.length > 0 && checks.every(c => c.ok), checks};
}
