// Real in-browser Python (Pyodide, self-hosted) on the lesson page: starter = TODO, a wrong implementation fails
// and the picture shows the mismatch, the reference passes and the picture matches, an infinite loop is stopped
// by the timeout, and the draft survives a reload.
//   node tests/browser-python.mjs            (local build)   SITE_URL=https://.../ node tests/browser-python.mjs
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {startServer} from '../scripts/serve.mjs';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');

const srv = process.env.SITE_URL ? {url: process.env.SITE_URL, close: async () => {}} : await startServer({prefix: '/detail-routing-lesson04-lee-maze/'});
const ref = readFileSync(new URL('../exercises/python/reference/lee_reference.py', import.meta.url), 'utf8');
const wrong = ref.replace('if 0 <= nb[0] < nx and 0 <= nb[1] < ny and nb not in blocked:', 'if 0 <= nb[0] < nx and 0 <= nb[1] < ny:');
const stack = ref.replace('cur = queue.popleft()', 'cur = queue.pop()');
const fallback = ref.replace('return {"status": "unreachable", "path": None', 'return {"status": "unreachable", "path": [start, goal]');
if (wrong === ref || stack === ref || fallback === ref) throw new Error('mutation did not apply');
const browser = await chromium.launch();
const results = [];
const check = async (name, fn) => { try { await fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, e.message.split('\n')[0]]); } };
try {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
  const page = await ctx.newPage();
  await page.goto(`${srv.url}?lang=en#python`);
  await page.waitForFunction(() => window.appReady, null, {timeout: 60000});
  const ed = '[data-py="editor"]';
  const state = () => page.evaluate(() => document.querySelector('.python-lab').dataset.state);
  const runTests = async () => {
    await page.evaluate(() => { document.querySelector('.python-lab').dataset.state = 'pending'; });
    await page.click('[data-py="test"]');
    await page.waitForFunction(() => ['pass', 'fail', 'incomplete', 'error'].includes(document.querySelector('.python-lab').dataset.state), null, {timeout: 120000});
    return state();
  };
  await check('starter: every case is TODO', async () => {
    assert.equal(await runTests(), 'incomplete');
    assert.match(await page.textContent('[data-k="pyviz"]'), /not implemented/);
  });
  await check('no blockage check: tests fail and the picture marks the blocked step', async () => {
    await page.fill(ed, wrong);
    assert.equal(await runTests(), 'fail');
    const t = await page.textContent('[data-k="pyviz"]');
    assert.match(t, /illegal/); assert.match(t, /on a blockage/);
  });
  await check('stack instead of queue: legal but not shortest is caught', async () => {
    await page.fill(ed, stack);
    assert.equal(await runTests(), 'fail');
    assert.match(await page.textContent('[data-k="pyviz"]'), /not shortest/);
  });
  await check('fallback path on failure is caught as a fake path', async () => {
    await page.fill(ed, fallback);
    assert.equal(await runTests(), 'fail');
    assert.match(await page.textContent('[data-k="pyviz"]'), /there is no path/i);
  });
  await check('reference: all 35 pass and every picture card is correct', async () => {
    await page.fill(ed, ref);
    assert.equal(await runTests(), 'pass');
    assert.match(await page.textContent('.python-summary'), /35 \/ 35/);
    assert.equal((await page.$$('.pyviz-card.ok')).length, 6);
    assert.equal((await page.$$('.pyviz-card.bad')).length, 0);
  });
  await check('traceback is shown for a runtime error', async () => {
    await page.fill(ed, 'def f():\n    return 1 / 0\nf()\n');
    await page.click('[data-py="run"]');
    await page.waitForFunction(() => document.querySelector('.python-lab').dataset.state === 'error', null, {timeout: 60000});
    assert.match(await page.textContent('[data-py="output"]'), /ZeroDivisionError/);
  });
  await check('infinite loop is stopped by the timeout and Python recovers', async () => {
    await page.fill(ed, 'while True:\n    pass\n');
    await page.click('[data-py="run"]');
    await page.waitForFunction(() => document.querySelector('.python-lab').dataset.state === 'error', null, {timeout: 120000});
    await page.fill(ed, 'print(6 * 7)\n');
    await page.click('[data-py="run"]');
    await page.waitForFunction(() => /42/.test(document.querySelector('[data-py="output"]').textContent), null, {timeout: 120000});
  });
  await check('draft survives a reload and a language switch', async () => {
    await page.fill(ed, '# my draft\nprint(1)\n');
    await page.dispatchEvent(ed, 'input');
    await page.goto(`${srv.url}?lang=zh#python`);
    await page.waitForFunction(() => window.appReady, null, {timeout: 60000});
    assert.equal(await page.inputValue(ed), '# my draft\nprint(1)\n');
  });
  await ctx.close();
} finally { await browser.close(); await srv.close(); }
for (const r of results) console.log(r.join('  '));
mkdirSync('build', {recursive: true});
writeFileSync('build/browser-python-report.json', JSON.stringify({base: srv.url, results}, null, 1));
if (results.some(r => r[0] === 'FAIL')) process.exit(1);
