// End-to-end browser checks on the built site (served under the Pages subpath).
//   node tests/browser.mjs
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync} from 'node:fs';
import {startServer} from '../scripts/serve.mjs';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');

const bi = process.argv.indexOf('--base');
const srv = bi > 0 ? {url: process.argv[bi + 1], close: async () => {}} : await startServer({prefix: '/detail-routing-lesson04-lee-maze/'});
const browser = await chromium.launch();
const results = [];
const check = async (name, fn) => { try { await fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, e.message]); } };
try {
  for (const [lang, width] of [['zh', 1440], ['en', 1024], ['zh', 390]]) {
    const page = await browser.newPage({viewport: {width, height: 900}});
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('response', r => { if (r.status() >= 400 && !/\.mp4$/.test(r.url())) errors.push(`HTTP ${r.status()} ${r.url()}`); });
    await page.goto(`${srv.url}?lang=${lang}`);
    await page.waitForFunction(() => window.appReady || window.appError, null, {timeout: 60000});
    await check(`${lang}@${width}: loads with no errors`, async () => { assert.equal(await page.evaluate(() => window.appError ?? null), null); assert.deepEqual(errors, []); });
    await check(`${lang}@${width}: ten sections in order`, async () => {
      assert.deepEqual(await page.$$eval('main > section', s => s.map(x => x.id)), ['goals', 'films', 'lesson', 'slides', 'lab', 'challenges', 'quiz', 'python', 'mistakes', 'repro']);
    });
    await check(`${lang}@${width}: no horizontal page overflow`, async () => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    });
    if (width !== 1440) { await page.close(); continue; }
    await check('lesson tables are computed: worked trace ends at the goal with distance 7', async () => {
      assert.match(await page.textContent('#worked tr.goalrow'), /\(3, 0\)\s*7/);
      assert.equal(await page.locator('#worked table.trace tbody tr').count(), 10);
    });
    await check('lab: run to the end gives 7 steps on the small example', async () => {
      await page.evaluate(() => window.leeLab.loadMaze('tiny'));
      await page.click('#lab [data-a="all"]');
      const s = await page.evaluate(() => window.leeLab.snapshotState());
      assert.equal(s.status, 'found'); assert.equal(s.path.length - 1, 7);
    });
    await check('lab: single steps replay the trace; the queue never mixes more than two distances', async () => {
      await page.click('#lab [data-a="restart"]');
      for (let i = 0; i < 25; i++) await page.click('#lab [data-a="step"]');
      const s = await page.evaluate(() => window.leeLab.snapshotState());
      assert.equal(s.k, 25); assert.equal(s.partial, true);
      const ds = s.queue.map(q => s.dist[q]); assert.ok(Math.max(...ds) - Math.min(...ds) <= 1);
    });
    await check('lab: clicking a cell adds a wall, voids the search and explains the change', async () => {
      await page.click('#lab [data-a="all"]');
      await page.click('#lab [data-cell="2,2"]');
      const st = await page.evaluate(() => window.leeLab.getState());
      assert.ok(st.maze.blocked.some(c => c[0] === 2 && c[1] === 2)); assert.equal(st.k, 0);
      await page.click('#lab [data-a="all"]');
      assert.equal(await page.evaluate(() => window.leeLab.snapshotState().status), 'unreachable');
      assert.ok((await page.textContent('#lab [data-k="why"]')).length > 10 || (await page.textContent('#lab [data-k="status"]')).length > 10);
      await page.click('#lab [data-a="undo"]');
      assert.ok(!(await page.evaluate(() => window.leeLab.getState().maze.blocked.some(c => c[0] === 2 && c[1] === 2))));
    });
    await check('lab: keyboard moves the cursor and toggles a wall', async () => {
      await page.evaluate(() => window.leeLab.loadMaze('open5'));
      await page.focus('#lab [data-k="board"]');
      await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter');
      assert.ok(await page.evaluate(() => window.leeLab.getState().maze.blocked.length === 1));
    });
    await check('lab: upstream wrapper comparison is shown but never changes the lesson result', async () => {
      await page.evaluate(() => { window.leeLab.loadMaze('unreachable'); window.leeLab.setLegacy('wrapper'); });
      await page.click('#lab [data-a="all"]');
      assert.equal(await page.evaluate(() => window.leeLab.snapshotState().status), 'unreachable');
      assert.match(await page.textContent('#lab [data-k="legacyOut"]'), /\[|直连|direct|wrapper|包装/);
      await page.evaluate(() => window.leeLab.setLegacy(''));
    });
    await check('challenge c4: graded from the lab, not from the answer alone', async () => {
      await page.fill('#c4 [name="c4-steps"]', '5'); await page.fill('#c4 [name="c4-first"]', '(4,1)');
      await page.click('#c4 button[type="submit"]');
      assert.match(await page.textContent('#c4 [data-k="result"]'), /✗/);
      await page.click('#c4 [data-a="start"]');
      await page.click('#lab [data-a="all"]');
      await page.click('#c4 button[type="submit"]');
      assert.match(await page.textContent('#c4 [data-k="result"]'), /通过|Passed/);
    });
    await check('challenge c5: one removed wall repairs the maze (any of several cells)', async () => {
      await page.click('#c5 [data-a="start"]');
      await page.click('#lab [data-cell="3,2"]');
      await page.click('#c5 button[type="submit"]');
      assert.match(await page.textContent('#c5 [data-k="result"]'), /通过|Passed/);
      await page.click('#lab [data-cell="3,1"]');
      assert.match(await page.textContent('#lab [data-k="status"]'), /不允许|does not allow/);
    });
    await check('challenge c7: wrong answer explained', async () => {
      for (const [k, v] of [['A', 'shortest'], ['B', 'long'], ['C', 'long'], ['D', 'illegal']]) await page.check(`#c7 [name="c7-${k}"][value="${v}"]`);
      await page.click('#c7 button[type="submit"]');
      assert.match(await page.textContent('#c7 [data-k="result"]'), /✗/);
    });
    await check('film checkpoint: stops at the question, resumes only after a correct answer', async () => {
      const st = await page.evaluate(async () => {
        localStorage.removeItem('lee04-ckpt');
        const P = window.leePlayer; P.checkpoints.reset(); P.checkpoints.setEnabled(true); await P.load('concise', 'zh');
        const clock = await fetch('data/films/concise.clock.zh.json').then(r => r.json());
        const seg = clock.segments.find(s => s.id === 'k03');
        await new Promise(r => { P.video.addEventListener('seeked', r, {once: true}); P.video.currentTime = seg.start + 1; setTimeout(r, 3000); });
        await new Promise(r => setTimeout(r, 400));
        return {active: P.checkpoints.active?.id, paused: P.video.paused};
      });
      assert.deepEqual(st, {active: 'corner', paused: true});
      assert.ok(await page.isVisible('.ckpt-card'));
      assert.ok(await page.isVisible('.try-panel .try-board svg'));
      const ans = await page.evaluate(() => window.leePlayer.checkpoints.points().find(p => p.id === 'corner').answer);
      await page.click(`.ckpt [data-opt="${ans === 0 ? 1 : 0}"]`);
      assert.ok(!(await page.isVisible('.ckpt [data-ck-a="go"]')), 'no continue after a wrong answer');
      assert.match(await page.textContent('.ckpt-fb'), /还不对/);
      await page.click(`.ckpt [data-opt="${ans}"]`);
      assert.ok(await page.isVisible('.ckpt [data-ck-a="go"]'));
      await page.click('.ckpt [data-ck-a="go"]');
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => window.leePlayer.checkpoints.active), null);
      // jumping past the next unanswered question returns to it
      const next = await page.evaluate(async () => {
        const P = window.leePlayer; P.video.pause();
        await new Promise(r => { P.video.addEventListener('seeked', r, {once: true}); P.video.currentTime = P.video.duration - 2; setTimeout(r, 3000); });
        await new Promise(r => setTimeout(r, 400));
        return P.checkpoints.active?.id;
      });
      assert.equal(next, 'queue');
      await page.evaluate(() => window.leePlayer.checkpoints.setEnabled(false));
    });
    await check('film: try this frame hands the exact frame to the lab, and back returns', async () => {
      const ok = await page.evaluate(async () => {
        const P = window.leePlayer; await P.load('concise', 'zh');
        const clock = await fetch('data/films/concise.clock.zh.json').then(r => r.json());
        const seg = clock.segments.find(s => s.id === 'k06');
        await new Promise(r => { P.video.addEventListener('seeked', r, {once: true}); P.video.currentTime = seg.start + 1; setTimeout(r, 3000); });
        return P.current().state.cueId;
      });
      assert.equal(ok, 'k06');
      await page.click('#films [data-a="try"]');
      assert.ok(await page.isVisible('#lab [data-k="banner"]'));
      await page.click('#lab [data-a="back"]');
      await page.waitForTimeout(400);
      assert.ok(Math.abs(await page.evaluate(() => window.leePlayer.video.currentTime) - (await page.evaluate(async () => (await fetch('data/films/concise.clock.zh.json').then(r => r.json())).segments.find(s => s.id === 'k06').start + 1))) < 0.2);
    });
    await check('language switch keeps the lab maze', async () => {
      await page.evaluate(() => window.leeLab.loadMaze('fresh'));
      await page.click('.lang-switch a');
      await page.waitForFunction(() => window.appReady, null, {timeout: 60000});
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
      assert.equal(await page.evaluate(() => window.leeLab.run().steps), 12);
    });
    await page.close();
  }
} finally { await browser.close(); await srv.close(); }
for (const r of results) console.log(r.join('  '));
mkdirSync('build', {recursive: true});
writeFileSync('build/browser-report.json', JSON.stringify({base: srv.url, when: new Date().toISOString(), results: results.map(([status, name, detail]) => ({status, name, detail}))}, null, 1));
if (results.some(r => r[0] === 'FAIL')) process.exit(1);
