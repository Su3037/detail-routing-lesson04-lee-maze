// Frame legibility check: render each cue of each film at the moment its last line is fully shown, save a still,
// and check the frame for overlapping SVG text, text outside its SVG, SVG text under 16.5 px, panel text running
// past the panel or into the caption, and a board overlapping the panel. Exit code 1 if any frame has an issue.
//   node scripts/check-frames.mjs [story,concise,advanced,lab] [zh,en] [outDir=build/frames]
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url)), prefix = '/detail-routing-lesson04-lee-maze/';
const [filmsArg = 'story,concise,advanced,lab', langsArg = 'zh,en', out = join(root, 'build/frames')] = process.argv.slice(2);
const require = createRequire(join(root, 'package.json'));
const {chromium} = require('playwright');
const {startServer} = await import(join(root, 'scripts/serve.mjs'));
const srv = await startServer({prefix});
const browser = await chromium.launch({args: ['--hide-scrollbars', '--font-render-hinting=none']});
mkdirSync(out, {recursive: true});
const report = [];
try {
  for (const film of filmsArg.split(',')) for (const lang of langsArg.split(',')) {
    const page = await browser.newPage({viewport: {width: 1920, height: 1080}});
    page.on('pageerror', e => report.push({film, lang, err: String(e)}));
    await page.goto(`${srv.url}render.html?film=${film}&lang=${lang}`);
    await page.waitForFunction(() => window.ready || window.renderError, null, {timeout: 60000});
    const segs = await page.evaluate(() => window.clock.segments.map(s => ({id: s.id, t: Math.max(s.start, (s.lines?.length ? s.lines[s.lines.length - 1].end : s.end) - 0.15), t0: s.start + 0.8})));
    for (const s of segs) for (const [tag, t] of [['end', s.t]]) {
      await page.evaluate(t => window.renderAt(t), t);
      const issues = await page.evaluate(() => {
        const out = [];
        const R = el => el.getBoundingClientRect();
        const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        for (const svg of document.querySelectorAll('.film-frame svg')) {
          const sr = R(svg), vb = svg.viewBox.baseVal, k = vb && vb.width ? sr.width / vb.width : 1;
          if (svg.closest('.walk-shot')) continue;
          const texts = [...svg.querySelectorAll('text')].filter(t => t.textContent.trim() && getComputedStyle(t).opacity !== '0');
          const boxes = texts.map(t => ({t, r: R(t)}));
          for (const {t, r} of boxes) {
            const fs = parseFloat(t.getAttribute('font-size')) * k;
            if (fs < 16.5) out.push(`small text ${fs.toFixed(1)}px: "${t.textContent}"`);
            if (r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1) out.push(`text outside svg: "${t.textContent}"`);
          }
          for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i].r, b = boxes[j].r, ov = inter(a, b);
            if (ov > 0.08 * Math.min(a.width * a.height, b.width * b.height)) out.push(`overlap: "${boxes[i].t.textContent}" × "${boxes[j].t.textContent}"`);
          }
        }
        const panel = document.querySelector('.film-frame .panel');
        const cap = document.querySelector('.film-frame .caption .main');
        const capTop = cap ? R(cap).top - 12 : 1080;
        if (panel) {
          const pr = R(panel);
          for (const el of panel.querySelectorAll('*')) {
            if (getComputedStyle(el).opacity === '0' || el.closest('.off')) continue;
            const r = R(el);
            if (!r.width || !r.height) continue;
            if (r.right > pr.right + 2) out.push(`panel overflow right: <${el.tagName.toLowerCase()} class="${el.className}"> ${Math.round(r.right - pr.right)}px "${el.textContent.slice(0, 40)}"`);
            if (r.bottom > capTop && el.children.length === 0) out.push(`panel into caption: "${el.textContent.slice(0, 40)}" bottom ${Math.round(r.bottom)} > ${Math.round(capTop)}`);
          }
          const boards = document.querySelector('.film-frame .boards, .film-frame .walk-stage');
          if (boards) { const br = R(boards); if (br.right > pr.left - 10 && !panel.classList.contains('full')) out.push(`boards overlap panel by ${Math.round(br.right - pr.left)}px`); }
        }
        const fr = document.querySelector('.film-frame');
        for (const el of fr.querySelectorAll('header *, .caption p')) { const r = R(el); if (r.right > 1920 || r.left < 0) out.push(`off-frame: ${el.textContent.slice(0, 40)}`); }
        return [...new Set(out)];
      });
      const file = join(out, `${film}-${lang}-${s.id}.jpg`);
      await page.screenshot({path: file, type: 'jpeg', quality: 85});
      report.push({film, lang, cue: s.id, t: +t.toFixed(2), issues});
    }
    await page.close();
  }
} finally { await browser.close(); await srv.close(); }
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1));
const bad = report.filter(r => r.err || r.issues?.length);
for (const r of bad) console.log(`${r.film}.${r.lang} ${r.cue ?? ''} ${r.err ?? ''}\n   ${(r.issues ?? []).join('\n   ')}`);
console.log(`${report.length} frames, ${bad.length} with issues`);
if (bad.length) process.exitCode = 1;
