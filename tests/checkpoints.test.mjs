// Checkpoint data, and the facts the correct answers state, recomputed with the domain code.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareFixtures, lee, snapshotAt, toggleBlocked, dfsPath, validatePath, manhattan} from '../site/js/domain.js';
import {CHECKPOINTS} from '../site/js/tryit.js';

const F = prepareFixtures(JSON.parse(readFileSync(new URL('../site/data/fixtures.json', import.meta.url))));
test('checkpoints: every question sits at a real cue, is bilingual, and has a valid answer', () => {
  for (const [film, list] of Object.entries(CHECKPOINTS)) {
    const script = JSON.parse(readFileSync(new URL(`../site/data/films/${film}.json`, import.meta.url)));
    const ids = script.cues.map(c => c.id);
    const seen = new Set();
    let last = -1;
    for (const c of list) {
      assert.ok(ids.includes(c.after), `${film}.${c.id}: cue ${c.after}`);
      assert.ok(ids.indexOf(c.after) > last, `${film}.${c.id}: in film order`); last = ids.indexOf(c.after);
      assert.ok(ids.indexOf(c.after) < ids.length - 1, `${film}.${c.id}: not after the last cue`);
      assert.ok(!seen.has(c.id)); seen.add(c.id);
      assert.ok(Number.isInteger(c.answer) && c.answer >= 0 && c.answer < c.options.length);
      assert.ok(c.options.length >= 2 && c.options.length <= 4);
      for (const t of [c.q, c.short, c.explain, c.try.title, ...c.options, ...(c.hints ?? []).filter(Boolean)]) assert.ok(t.zh && t.en, `${film}.${c.id}: bilingual`);
      assert.ok(!/teacher|老师|作业|assignment/i.test(JSON.stringify(c)));
    }
  }
});

test('checkpoints: the stated answers match the model', () => {
  // story
  assert.equal(lee(toggleBlocked(F.unreachable, [1, 1]).maze).status, 'found');
  assert.equal(lee(F.unreachable).status, 'unreachable');
  const alt = CHECKPOINTS.story.find(c => c.id === 'ties').try.alt;
  const v = validatePath(F.twoWays, alt); assert.ok(v.legal && v.optimal);
  assert.equal(lee(F.twoWays).steps, 6);
  // concise
  assert.equal(lee(F.open5).steps, 8); assert.equal(manhattan(F.open5), 8);
  const r = lee(F.tiny), k = r.events.findIndex(e => e.op === 'expanded') + 1;
  assert.deepEqual(snapshotAt(r, k, F.tiny).queue, ['0,1']);
  assert.equal(lee(F.wallGap).steps, 8); assert.equal(manhattan(F.wallGap), 4);
  // advanced
  assert.equal(lee(F.srcStraight).steps, 3); assert.equal(lee(F.srcDetour).steps, 5);
  assert.equal(validatePath(F.open5, dfsPath(F.open5)).steps, 16);
  assert.equal(lee(F.sameBlocked).status, 'blocked-endpoint');
  // lab
  assert.equal(lee(toggleBlocked(F.tiny, [2, 2]).maze).status, 'unreachable');
});

test('checkpoint Try it panels reference real mazes', () => {
  for (const list of Object.values(CHECKPOINTS)) for (const c of list) {
    assert.ok(F[c.try.maze], `${c.id}: ${c.try.maze}`);
    for (const v of c.try.variants ?? []) assert.ok(F[v.maze]);
    for (const t of c.try.toggles ?? []) assert.ok(t[0] < F[c.try.maze].nx && t[1] < F[c.try.maze].ny);
  }
});
