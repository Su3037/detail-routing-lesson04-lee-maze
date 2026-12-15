// The "upstream" comparison views are independent rewrites of the audited behaviour. They must reproduce the
// outputs recorded by executing the source course's own functions at 003bcd4 (research/source-probes.json in the
// task pack, copied below as plain data). These views are never used for grading.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareFixtures, legacyPython, legacyBrowser, legacyWrapper, lee, validatePath} from '../site/js/domain.js';

const F = prepareFixtures(JSON.parse(readFileSync(new URL('../fixtures/lee-fixtures.json', import.meta.url))));
const RECT = [[5, 2, 2, 2]];
const M = (start, goal) => ({nx: 12, ny: 8, start, goal, blocked: [], rects: RECT});
const PROBE = {
  'source-claimed-detour': [M([4, 1], [7, 1]), [[4, 1], [5, 1], [6, 1], [7, 1]]],
  'actual-detour': [M([4, 2], [7, 2]), [[4, 2], [4, 1], [5, 1], [6, 1], [7, 1], [7, 2]]],
  'blocked-identical': [M([5, 2], [5, 2]), [[5, 2]]],
};
for (const [name, [m, want]] of Object.entries(PROBE)) {
  test(`upstream Python and browser probes reproduced: ${name}`, () => {
    assert.deepEqual(legacyPython(m).path, want);
    assert.deepEqual(legacyBrowser({...m, rects: []}).path, want, 'the browser adds the same rectangle as a hidden global');
  });
}
test('lesson model differs from upstream exactly where the audit says', () => {
  const blockedSame = M([5, 2], [5, 2]);
  assert.equal(lee(blockedSame).status, 'blocked-endpoint');
  assert.equal(legacyPython(blockedSame).path.length, 1);
  // the hidden rectangle makes the browser disagree on a maze that has no blockage at (5, 2)
  assert.equal(lee(F.layerQ).steps, 8);
  assert.equal(legacyBrowser(F.layerQ).path, null);
  // the wrapper's fallback is a straight line through the wall, which is illegal
  const w = legacyWrapper(F.unreachable);
  assert.equal(w.fallback, true);
  assert.equal(validatePath(F.unreachable, w.path).legal, false);
  assert.equal(lee(F.unreachable).status, 'unreachable');
});
test('path-copying queue: copies grow far beyond the grid size', () => {
  const r = legacyPython(F.story);
  assert.ok(r.copies > 10 * F.story.nx * F.story.ny, String(r.copies));
});
