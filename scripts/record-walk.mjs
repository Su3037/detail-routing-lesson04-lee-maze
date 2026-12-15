// Record the lab walkthrough: drive the real page with Playwright and save one screenshot per step, with the
// pointer position at that moment. The film (scene "walk" in site/js/timeline.js) draws these screenshots, a
// cursor gliding between the recorded positions, and a click ring, so the walkthrough shows the actual site.
//   node scripts/record-walk.mjs            -> site/data/walk/<lang>.json + site/data/walk/<lang>-wNN-K.jpg
// Shots record only what the page really showed; nothing is painted in afterwards.
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync, readdirSync, rmSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {startServer} from './serve.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUT = join(ROOT, 'site/data/walk');
const VIEW = {w: 1440, h: 810};
const FOCUS_MIN = 760;
const REF_PY = readFileSync(join(ROOT, 'exercises/python/reference/' + readdirSync(join(ROOT, 'exercises/python/reference')).find(f => f.endsWith('.py'))), 'utf8');

async function record(browser, url, lang) {
  const ctx = await browser.newContext({viewport: {width: VIEW.w, height: VIEW.h}, deviceScaleFactor: 2, reducedMotion: 'reduce', locale: lang === 'zh' ? 'zh-CN' : 'en-US'});
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`${url}?lang=${lang}`);
  await page.waitForFunction(() => window.appReady === true || window.appError, null, {timeout: 30000});
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({content: '*{caret-color:transparent!important} .skip{display:none}'});
  const shots = {};
  let cursor = [VIEW.w / 2, VIEW.h / 2];
  const center = async sel => {
    let b = await page.locator(sel).first().boundingBox();
    if (b && (b.y + b.height > VIEW.h - 10 || b.y < 120)) { await page.evaluate(s => window.scrollBy(0, document.querySelector(s).getBoundingClientRect().top - 420), sel); await page.waitForTimeout(120); b = await page.locator(sel).first().boundingBox(); }
    if (!b) throw new Error(`no box for ${sel}`);
    const c = [b.x + b.width / 2, b.y + b.height / 2];
    if (c[0] < 0 || c[1] < 0 || c[0] > VIEW.w || c[1] > VIEW.h) throw new Error(`${sel} is off screen at ${c}`);
    return c;
  };
  const top = async (sel, offset = 132) => { await page.evaluate(([s, o]) => { const el = document.querySelector(s); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - o); }, [sel, offset]); await page.waitForTimeout(120); };
  // focus: the part of the page the film zooms into (union of the named elements and the pointer, 16:9, at least
  // FOCUS_MIN wide so the zoom stays below about 1.9x). The screenshot itself is always the whole viewport.
  const focusOf = async sels => {
    const boxes = [];
    for (const sel of sels) { const b = await page.locator(sel).first().boundingBox().catch(() => null); if (b) boxes.push(b); }
    boxes.push({x: cursor[0] - 40, y: cursor[1] - 40, width: 80, height: 80});
    const x0 = Math.max(0, Math.min(...boxes.map(b => b.x)) - 28), y0 = Math.max(0, Math.min(...boxes.map(b => b.y)) - 28);
    const x1 = Math.min(VIEW.w, Math.max(...boxes.map(b => b.x + b.width)) + 28), y1 = Math.min(VIEW.h, Math.max(...boxes.map(b => b.y + b.height)) + 28);
    const w = Math.min(VIEW.w, Math.max(FOCUS_MIN, x1 - x0, (y1 - y0) * VIEW.w / VIEW.h)), h = w * VIEW.h / VIEW.w;
    const fx = Math.min(VIEW.w - w, Math.max(0, (x0 + x1) / 2 - w / 2)), fy = Math.min(VIEW.h - h, Math.max(0, (y0 + y1) / 2 - h / 2));
    return [fx, fy, w, h].map(v => Math.round(v));
  };
  const shot = async (cue, at, {click = false, focus = []} = {}) => {
    await page.waitForTimeout(150);
    (shots[cue] ??= []);
    const k = shots[cue].length;
    const name = `${lang}-${cue}-${k}.jpg`;
    await page.screenshot({path: join(OUT, name), type: 'jpeg', quality: 84});
    shots[cue].push({img: `data/walk/${name}`, at, cursor: cursor.map(v => Math.round(v)), click, focus: await focusOf(focus)});
  };
  const point = async (sel, {clickIt = true} = {}) => { cursor = await center(sel); await page.mouse.move(...cursor); if (clickIt) await page.mouse.click(...cursor); };
  const cell = (x, y) => `#lab [data-cell="${x},${y}"]`;
  const side = async () => top('#lab .lab-controls', 126);
  const press = async (a, cue, at, focus) => { await point(`#lab [data-a="${a}"]`); await shot(cue, at, {click: true, focus}); };

  // w01: the lab on the small example, search not started yet
  await side();
  await page.evaluate(() => { window.leeLab.loadMaze('tiny'); });
  await page.click('#lab [data-a="restart"]');
  cursor = await center('#lab .lab-board svg'); await page.mouse.move(...cursor);
  await shot('w01', 0, {focus: ['#lab .lab-board', '#lab .lab-total']});
  cursor = await center('#lab .lab-code'); await page.mouse.move(...cursor);
  await shot('w01', 0.55, {focus: ['#lab .lab-code', '#lab .lab-queue']});
  // w02: one operation at a time; the pseudocode line and the explanation follow
  for (let i = 0; i < 3; i++) await press('step', 'w02', 0.08 + i * 0.28, ['#lab .lab-code', '#lab [data-a="step"]']);
  // w03: a whole layer at a time
  for (let i = 0; i < 2; i++) await press('layer', 'w03', 0.1 + i * 0.4, ['#lab .lab-board', '#lab [data-a="layer"]']);
  // w04: run to the end, then show the parent arrows
  await press('all', 'w04', 0.08, ['#lab .lab-board', '#lab .lab-total']);
  await point('#lab [data-k="spar"]'); await shot('w04', 0.55, {click: true, focus: ['#lab .lab-board', '#lab [data-k="spar"]']});
  // w05: add a blockage on the path of the "two shortest routes" maze; the search restarts; run it again
  await page.evaluate(() => { window.leeLab.loadMaze('twoWays'); });
  await page.click('#lab [data-a="all"]');
  await point(cell(2, 2)); await shot('w05', 0.08, {click: true, focus: ['#lab .lab-board', '#lab .lab-status']});
  await press('all', 'w05', 0.5, ['#lab .lab-board', '#lab .lab-why']);
  // w06: drag the goal of the small example, then wall it in: no path
  await page.evaluate(() => { window.leeLab.loadMaze('tiny'); });
  await page.click('#lab [data-a="all"]');
  const g0 = await center(cell(3, 0)), g1 = await center(cell(3, 1));
  cursor = g0; await page.mouse.move(...cursor); await shot('w06', 0.05, {focus: ['#lab .lab-board']});
  await page.mouse.down(); await page.mouse.move(...g1, {steps: 8}); cursor = g1; await page.mouse.up();
  await page.click('#lab [data-a="all"]');
  await shot('w06', 0.3, {focus: ['#lab .lab-board', '#lab .lab-total']});
  await point(cell(2, 2)); await page.click('#lab [data-a="all"]'); await shot('w06', 0.62, {click: true, focus: ['#lab .lab-board', '#lab .lab-total']});
  // w07: undo, take a snapshot, change one cell, compare side by side
  await press('undo', 'w07', 0.05, ['#lab [data-a="undo"]', '#lab .lab-total']);
  await page.click('#lab [data-a="all"]');
  await press('snap', 'w07', 0.3, ['#lab [data-a="snap"]', '#lab .lab-status']);
  await point(cell(3, 2)); await page.click('#lab [data-a="all"]');
  await top('#lab .lab-compare', 300);
  cursor = await center('#lab .lab-compare'); await page.mouse.move(...cursor);
  await shot('w07', 0.6, {focus: ['#lab .lab-compare']});
  await page.evaluate(() => { window.leeLab.loadMaze('tiny'); });
  // w08: take over a film frame: pick a chapter of the concise film, open that frame in the lab, and go back
  await top('#films', 90);
  const chap = '#films [data-seek][data-cue="k03"]';
  await page.evaluate(async () => { window.leePlayer.checkpoints.setEnabled(false); await window.leePlayer.load('concise', document.documentElement.lang.startsWith('zh') ? 'zh' : 'en').catch(() => {}); });
  await page.evaluate(s => { const b = document.querySelector(s); const t = Number(b.dataset.seek) + 9; b.dataset.seek = String(t); b.click(); }, chap);
  await page.waitForTimeout(300);
  cursor = await center('#films [data-a="try"]'); await page.mouse.move(...cursor);
  await shot('w08', 0.05, {focus: ['#films [data-a="try"]', '#films .video-wrap']});
  await page.mouse.click(...cursor); await page.waitForTimeout(400);
  await side();
  cursor = await center('#lab .lab-banner'); await page.mouse.move(...cursor);
  await shot('w08', 0.4, {click: true, focus: ['#lab .lab-banner', '#lab .lab-board']});
  await point('#lab .lab-banner [data-a="back"]', {clickIt: false}); await shot('w08', 0.72, {focus: ['#lab .lab-banner']});
  // w09: challenges, then the Python practice and its result picture
  await top('#challenges', 140);
  cursor = await center('#c1 h3'); await page.mouse.move(...cursor); await shot('w09', 0.05, {focus: ['#c1']});
  // a finished solution is typed in (the reference, as a correct learner answer would be), tested, and drawn
  await top('#python', 140);
  await page.fill('#python [data-py="editor"]', REF_PY);
  cursor = await center('#python [data-py="test"]'); await page.mouse.move(...cursor);
  await shot('w09', 0.32, {focus: ['#python [data-py="editor"]', '#python [data-py="test"]']});
  await page.evaluate(() => { document.querySelector('.python-lab').dataset.state = 'pending'; });
  await page.mouse.click(...cursor);
  await page.waitForFunction(() => ['pass', 'fail', 'incomplete', 'error'].includes(document.querySelector('.python-lab').dataset.state), null, {timeout: 180000});
  await shot('w09', 0.45, {click: true, focus: ['#python [data-py="test"]', '#python .python-summary']});
  await top('#python [data-k="pyviz"]', 160);
  cursor = await center('#python [data-k="pyviz"] svg'); await page.mouse.move(...cursor); await shot('w09', 0.66, {focus: ['#python [data-k="pyviz"]']});
  if (errors.length) throw new Error(`page errors while recording ${lang}: ${errors.join(' | ')}`);
  await ctx.close();
  return {viewport: VIEW, lang, shots};
}

mkdirSync(OUT, {recursive: true});
for (const f of readdirSync(OUT)) rmSync(join(OUT, f));
const srv = await startServer({prefix: '/detail-routing-lesson04-lee-maze/'});
const browser = await chromium.launch({args: ['--hide-scrollbars', '--font-render-hinting=none']});
try {
  for (const lang of ['zh', 'en']) {
    const data = await record(browser, srv.url, lang);
    writeFileSync(join(OUT, `${lang}.json`), JSON.stringify(data, null, 1));
    console.log(`${lang}: ${Object.values(data.shots).flat().length} shots`);
  }
} finally { await browser.close(); await srv.close(); }
