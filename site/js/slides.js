// Slide deck renderer: each slide is HTML with a figure drawn by the shared Board() from the fixtures.
import {prepareFixtures, lee, snapshotAt, legacyWrapper} from './domain.js';
import {Board, escapeText as E, THEME} from './board.js';
import {TEXT} from './content.js';

let figN = 0;
/** k for a named moment of the run: start (nothing searched), end, mixed (queue holds d and d + 1), or a fraction. */
export function slideK(run, m, at) {
  const n = run.events.length;
  if (at === 'start') return 0;
  if (at === 'end' || at === undefined) return n;
  if (at === 'mixed') {
    for (let k = 1; k <= n; k++) { const s = snapshotAt(run, k, m); if (s.lastOp === 'expanded' && s.queue.length >= 3 && new Set(s.queue.map(q => s.dist[q])).size > 1) return k; }
    return n;
  }
  const k = Math.round(n * at);
  const i = run.events.findIndex((e, j) => j >= k && e.op === 'expanded');
  return i >= 0 ? i + 1 : n;
}

export function slideFigure(fixtures, spec, lang) {
  const m = fixtures[spec.maze], run = lee(m);
  const view = {maze: m, run, k: slideK(run, m, spec.at), show: spec.show ?? {}, header: spec.at === 'start' ? false : undefined};
  if (spec.extra === 'wrapper') { const w = legacyWrapper(m); if (w.fallback) view.extraPath = {path: w.path, color: THEME.rose, dash: '10 8'}; }
  return Board(view, {width: 680, height: 600, lang, compact: true, maxCell: 140, id: `slide-fig-${spec.maze}-${++figN}`});
}

export function renderDeck(root, {fixtures, slides, lang}) {
  const n = slides.length;
  root.innerHTML = slides.map((s, i) => {
    const t = s[lang];
    const fig = s.fig ? `<div class="s-fig">${slideFigure(fixtures, s.fig, lang)}</div>` : s.code ? `<pre class="s-code">${E(TEXT[lang].pseudo)}</pre>` : '';
    return `<section class="slide ${i === 0 ? 'title-slide' : ''}" data-i="${i + 1}"><h1>${E(t.title)}</h1><div class="s-body"><ul>${t.bullets.map(b => `<li>${E(b)}</li>`).join('')}</ul>${fig}</div>
      <footer><span>Detail Routing Lesson 04 · ${lang === 'zh' ? 'Lee 迷宫布线' : 'Lee maze routing'}</span><span class="pn">p${i + 1}/${n}</span></footer></section>`;
  }).join('');
}

export async function boot() {
  const lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'zh';
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  const [fx, deck] = await Promise.all([fetch('data/fixtures.json').then(r => r.json()), fetch('data/slides.json').then(r => r.json())]);
  renderDeck(document.getElementById('deck'), {fixtures: prepareFixtures(fx), slides: deck.slides, lang});
  await document.fonts.ready;
  window.deck = deck; window.slidesReady = true;
}
