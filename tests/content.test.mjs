// Content parity: zh and en have the same structure; quiz answers in range; 12 slides with notes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TEXT} from '../site/js/content.js';

const shape = v => Array.isArray(v) ? v.map(shape) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, shape(v[k])])) : typeof v;
test('zh and en have the same keys and list lengths', () => {
  assert.deepEqual(shape(TEXT.en), shape(TEXT.zh));
});
test('ten sections in the house order', () => {
  for (const L of ['zh', 'en']) assert.deepEqual(TEXT[L].nav.map(n => n[0]), ['goals', 'films', 'lesson', 'slides', 'lab', 'challenges', 'quiz', 'python', 'mistakes', 'repro']);
});
test('quiz answers are valid', () => {
  for (const L of ['zh', 'en']) for (const q of TEXT[L].quiz) assert.ok(q.ok >= 0 && q.ok < q.a.length && q.why);
});
test('slides: 12, zh and en, every slide has notes', () => {
  const d = JSON.parse(readFileSync(new URL('../content/slides.json', import.meta.url)));
  assert.equal(d.slides.length, 12);
  for (const s of d.slides) for (const L of ['zh', 'en']) assert.ok(s[L].title && s[L].bullets.length && s[L].notes);
});
test('no outdated source claims in the lesson text', () => {
  for (const L of ['zh', 'en']) {
    const all = JSON.stringify(TEXT[L], (k, v) => (typeof v === 'function' ? String(v) : v));
    assert.ok(!/branch point|分支点|clock tree|时钟树|degree table/i.test(all), `${L}: leftover text from the template lesson`);
  }
});
