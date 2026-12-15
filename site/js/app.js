import {createPythonLab} from '../python-lab/python-lab.js';
// Page bootstrap: language, sections, live lesson figures and tables, lab, film player, challenges, quiz, slides,
// Python practice with a result picture. Every number on the page is computed by domain.js at load time.
import {prepareFixtures, lee, snapshotAt, validatePath, legacyPython, legacyBrowser, legacyWrapper, sourceTerminals, cellStr, key} from './domain.js';
import {Board, escapeText as E, legendHtml} from './board.js';
import {TEXT, REPO, SOURCE_URL} from './content.js';
import {createLab} from './lab.js';
import {createPlayer} from './player.js';
import {CHECKPOINTS, createTryMount} from './tryit.js';
import {CHALLENGES, grade} from './grade.js';

const params = new URLSearchParams(location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'zh';
const T = TEXT[lang];
document.documentElement.lang = T.lang;
document.title = `${T.title} · Detail Routing Lesson 04`;

async function data(path) { const r = await fetch(path); if (!r.ok) throw new Error(`${path} (HTTP ${r.status})`); return r.json(); }
const KEY = 'lee04';
const store = {
  get(k, d = {}) { try { return JSON.parse(localStorage.getItem(`${KEY}-${k}`) || 'null') ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`${KEY}-${k}`, JSON.stringify(v)); } catch { /* storage unavailable: state is per page view */ } },
};
const links = html => html.replace('href="REPO"', `href="${REPO}"`).replace('href="SOURCE_URL"', `href="${SOURCE_URL}"`);
const zh = lang === 'zh';
const SN = T.statusName;
const VERD = zh ? {oob: '出界', blocked: '障碍', seen: '已发现', enqueue: '入队'} : {oob: 'outside', blocked: 'blocked', seen: 'seen', enqueue: 'queued'};
const INVALID_CASE = {id: 'invalid', nx: 3, ny: 3, start: [0, 0], goal: [3, 0], blocked: [], rects: [], title: {zh: '终点出界', en: 'Goal outside the grid'}};

// ---------- lesson figures ----------
let figN = 0;
const firstK = (run, op) => run.events.findIndex(e => e.op === op);
function fig(F, kind) {
  const o = {width: 520, height: 400, lang, compact: true, id: `fig-${kind}-${++figN}`};
  const none = {dist: false, path: false, frontier: false, coords: true};
  if (kind === 'grid') return Board({maze: F.tiny, k: 0, show: none, header: false}, o);
  if (kind === 'blocked') return Board({maze: F.srcDetour, k: 0, show: none, header: false}, o);
  if (kind === 'moves') { const mm = {...F.open5, id: 'moves', start: [2, 2], goal: [4, 4]}; const run = lee(mm); return Board({maze: mm, run, k: firstK(run, 'expanded') + 1, header: false, show: {coords: true}}, o); }
  if (kind === 'layers') return Board({maze: F.tiny, show: {path: false, coords: true}, header: false}, o);
  if (kind === 'queue') { const run = lee(F.layerQ); const k = mixedK(run, F.layerQ); return Board({maze: F.layerQ, run, k, header: false, show: {coords: true}}, o); }
  if (kind === 'path') return Board({maze: F.tiny, show: {parents: true, coords: true}}, o);
  return Board({maze: F[kind]}, o);
}
function mixedK(run, m) {
  for (let k = 1; k <= run.events.length; k++) {
    const s = snapshotAt(run, k, m);
    if (s.lastOp === 'expanded' && new Set(s.queue.map(q => s.dist[q])).size > 1 && s.queue.length >= 3) return k;
  }
  return run.events.length;
}

function workedTable(m) {
  const run = lee(m), rows = [];
  let row = null;
  const qstr = q => q.map(k => `(${k})`).join(' ');
  run.events.forEach((e, i) => {
    if (e.op === 'pop') row = {cell: e.cell, d: e.d, ch: {}, q: '', goal: false};
    else if (e.op === 'check' && row) row.ch[e.dir] = e.verdict === 'enqueue' ? `${VERD.enqueue} ${cellStr(e.cell)}=${e.d}` : VERD[e.verdict];
    else if (e.op === 'expanded' && row) { row.q = qstr(snapshotAt(run, i + 1, m).queue); rows.push(row); row = null; }
    else if (e.op === 'goal' && row) { row.goal = true; rows.push(row); row = null; }
  });
  const th = T.workedHead.map(h => `<th>${E(h)}</th>`).join('');
  const body = rows.map(r => `<tr${r.goal ? ' class="goalrow"' : ''}><td><b>${E(cellStr(r.cell))}</b></td><td>${r.d}</td>${r.goal ? `<td colspan="4">${zh ? '终点出队：停止，沿父格回溯' : 'goal popped: stop and trace back'}</td><td>—</td>` : ['+x', '-x', '+y', '-y'].map(d => `<td class="${(r.ch[d] ?? '').startsWith(VERD.enqueue) ? 'okc' : 'muted'}">${E(r.ch[d] ?? '')}</td>`).join('') + `<td class="mono">${E(r.q)}</td>`}</tr>`).join('');
  return `<div class="table-wrap"><table class="contrib trace"><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function casesTable(F) {
  const ids = ['open5', 'wallGap', 'unreachable', 'same', 'sameBlocked', 'twoWays', 'invalid'];
  const rows = ids.map(id => {
    const m = id === 'invalid' ? INVALID_CASE : F[id], r = lee(m, {trace: false});
    return `<tr><td>${E(m.title[lang])}</td><td><span class="st st-${r.status}">${E(SN[r.status])}</span></td><td>${r.steps ?? '—'}</td><td>${E(T.casesNote[id] ?? '')}</td></tr>`;
  }).join('');
  return `<div class="table-wrap"><table class="contrib"><thead><tr>${T.casesHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function costTable(F) {
  const rows = ['tiny', 'open5', 'wallGap', 'srcDetour', 'layerQ', 'transfer', 'fresh', 'story'].map(id => {
    const m = F[id], r = lee(m), lp = legacyPython(m);
    const checks = r.events.filter(e => e.op === 'check').length;
    return `<tr><td>${E(m.title[lang])}</td><td>${m.nx * m.ny}</td><td>${r.discovered}</td><td>${r.expanded}</td><td>${checks}</td><td>${lp.copies ?? '—'}</td></tr>`;
  }).join('');
  return `<div class="table-wrap"><table class="contrib"><thead><tr>${T.costHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function sourceTable(src) {
  const t = sourceTerminals(src);
  const rows = Object.entries(src.placement).map(([id, p]) => `<tr><td><b>${E(id)}</b></td><td>(${p.x}, ${p.y})</td><td>${E(cellStr(t[id].raw))}</td><td>${E(cellStr(t[id].cell))}</td><td>${t[id].nudged ? `<b class="badc">${zh ? '是' : 'yes'}</b>` : (zh ? '否' : 'no')}</td></tr>`).join('');
  return `<div class="table-wrap"><table class="contrib"><thead><tr>${T.sourceHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function legacyCell(m, out, wrapper = false) {
  if (!out.path) return lee(m, {trace: false}).status === 'found' ? `<span class="badc">None${zh ? '（其实有路）' : ' (a path exists)'}</span>` : `<span class="muted">None</span>`;
  const v = validatePath(m, out.path);
  const s = out.path.length - 1;
  if (wrapper && out.fallback) return `<span class="badc">${zh ? '直连 [起点, 终点]' : 'direct [start, goal]'}${v.legal ? '' : (zh ? '（非法）' : ' (illegal)')}</span>`;
  if (!v.legal) return `<span class="badc">${zh ? `返回 ${s} 步：本应是“${SN[lee(m, {trace: false}).status]}”` : `returns ${s} steps; should be "${SN[lee(m, {trace: false}).status]}"`}</span>`;
  return v.optimal ? `${s} ${zh ? '步' : 'steps'}` : `<span class="badc">${s} ${zh ? '步（不是最短）' : 'steps (not shortest)'}</span>`;
}
function auditTable(F) {
  const rows = ['srcStraight', 'srcDetour', 'sameBlocked', 'unreachable', 'sourceEF', 'layerQ'].map(id => {
    const m = F[id], r = lee(m, {trace: false});
    const mine = r.status === 'found' ? `${r.steps} ${zh ? '步' : 'steps'}` : SN[r.status];
    return `<tr><td>${E(m.title[lang])}</td><td><b>${E(mine)}</b></td><td>${legacyCell(m, legacyPython(m))}</td><td>${legacyCell(m, legacyBrowser(m))}</td><td>${legacyCell(m, legacyWrapper(m), true)}</td></tr>`;
  }).join('');
  return `<ul>${T.audit.map(([a, b]) => `<li><b>${E(a)}</b>: ${E(b)}</li>`).join('')}</ul>
  <div class="table-wrap"><table class="contrib"><thead><tr>${T.auditHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function partBody(id, F, src) {
  const P = arr => arr.map(p => `<p>${p}</p>`).join('');
  const big = (view, nid) => Board(view, {width: 760, height: 520, lang, compact: true, id: nid});
  if (id === 'why') return P(T.why);
  if (id === 'terms') return `<div class="defs">${T.terms.map(d => `<article class="def"><div class="fig">${fig(F, d.fig)}</div><h4>${d.term}</h4><p>${d.text}</p></article>`).join('')}</div>${legendHtml(lang)}`;
  if (id === 'algo') return `<p>${T.algoIntro}</p><pre class="code">${E(T.pseudo)}</pre><ul>${T.pseudoNotes.map(n => `<li>${n}</li>`).join('')}</ul>`;
  if (id === 'worked') return `<p>${T.workedIntro}</p><div class="fig worked-fig">${Board({maze: F.tiny, show: {parents: true}}, {width: 560, height: 440, lang, compact: true, id: 'fig-worked'})}<p class="small muted">${E(T.layersCaption)}</p></div>${workedTable(F.tiny)}<p class="callout">${T.workedNote}</p>`;
  if (id === 'proof') { const run = lee(F.layerQ); return `${P(T.proofText)}<div class="fig wide-fig">${big({maze: F.layerQ, run, k: mixedK(run, F.layerQ)}, 'fig-proof')}</div>`; }
  if (id === 'cost') return `${P(T.costText)}${costTable(F)}`;
  if (id === 'cases') return `<p>${T.casesIntro}</p>${casesTable(F)}`;
  if (id === 'source') return `<p>${T.sourceIntro}</p><div class="fig-row"><div class="fig">${Board({maze: F.sourceEF}, {width: 600, height: 440, lang, compact: true, id: 'fig-source'})}</div>${sourceTable(src)}</div><p class="callout">${T.sourceNote}</p>`;
  if (id === 'audit') return `<p>${T.auditIntro}</p>${auditTable(F)}`;
  if (id === 'limits') return P(T.limitsText);
  return '';
}

// ---------- challenges ----------
function challengeCard(ch) {
  const c = T.ch[ch.id], ui = T.chUi;
  const opts = k => Array.isArray(ch.radio) ? ch.radio : ch.radio?.[k];
  const field = k => {
    const o = opts(k);
    if (o) return `<fieldset><legend>${E(c.labels[k])}</legend>${o.map(v => `<label><input type="radio" name="${ch.id}-${k}" value="${v}"> ${E(T.opt[v])}</label>`).join('')}</fieldset>`;
    return `<label class="numfield">${E(c.labels[k])} <input type="text" name="${ch.id}-${k}" autocomplete="off" spellcheck="false"></label>`;
  };
  return `<article class="challenge" id="${ch.id}" data-id="${ch.id}">
    <header><h3>${E(c.title)}</h3><span class="tag cat">${E(T.cat[ch.category])}</span><span class="tag diff d${ch.difficulty}">${E(T.diff[ch.difficulty])}</span><span class="tag progress" data-k="progress"></span></header>
    <p class="goal"><b>${ui.goal}:</b> ${E(c.goal)}</p><p>${c.prompt}</p>
    <form>${ch.fields.map(field).join('')}
      <div class="ch-actions">${ch.kind === 'state' ? `<button type="button" data-a="start">${ui.start}</button>` : ''}<button type="submit" class="primary">${ui.check}</button><button type="button" data-a="hint">${ui.hint1}</button><button type="button" data-a="answer">${ui.showAnswer}</button><button type="reset">${ui.retry}</button></div>
    </form>
    <div class="ch-hints" data-k="hints"></div><div class="ch-result" data-k="result" aria-live="polite"></div></article>`;
}

function wireChallenges(root, fixtures, lab) {
  const progress = store.get('progress');
  const drafts = store.get('drafts');
  const paint = () => root.querySelectorAll('.challenge').forEach(el => {
    const p = progress[el.dataset.id];
    const badge = el.querySelector('[data-k="progress"]');
    badge.textContent = p?.done ? (p.studied ? T.chUi.studied : T.chUi.independent) : T.chUi.notYet;
    badge.className = `tag progress ${p?.done ? (p.studied ? 'studied' : 'indep') : ''}`;
  });
  root.querySelectorAll('.challenge').forEach(el => {
    const ch = CHALLENGES.find(c => c.id === el.dataset.id), c = T.ch[ch.id];
    let hintLevel = 0;
    const form = el.querySelector('form');
    const answers = () => {
      const out = {};
      for (const k of ch.fields) {
        const inputs = [...form.querySelectorAll(`[name="${ch.id}-${k}"]`)];
        out[k] = inputs[0]?.type === 'radio' ? (inputs.find(i => i.checked)?.value ?? null) : (inputs[0]?.value ?? '');
      }
      return out;
    };
    // restore drafts (survive a language switch or reload)
    for (const [k, v] of Object.entries(drafts[ch.id] ?? {})) {
      const inputs = [...form.querySelectorAll(`[name="${ch.id}-${k}"]`)];
      if (inputs[0]?.type === 'radio') inputs.forEach(i => { i.checked = i.value === v; });
      else if (inputs[0]) inputs[0].value = v ?? '';
    }
    form.addEventListener('input', () => { drafts[ch.id] = answers(); store.set('drafts', drafts); });
    form.addEventListener('change', () => { drafts[ch.id] = answers(); store.set('drafts', drafts); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const isState = ch.kind === 'state';
      const active = isState && lab.activeChallenge() === ch.id;
      const g = grade(ch.id, {state: active ? lab.getState() : null, answers: answers(), fixtures, ops: active ? lab.ops() : {}});
      const names = {lab: zh ? '先点“在实验台中开始”，在实验台里完成' : 'press “Start in the lab” and do it there', ...(c.labels ?? {}), ...(c.check ?? {})};
      const res = el.querySelector('[data-k="result"]');
      if (g.pass) {
        progress[ch.id] = {...(progress[ch.id] ?? {}), done: true, studied: Boolean(progress[ch.id]?.sawAnswer)};
        store.set('progress', progress);
        res.className = 'ch-result ok';
        res.innerHTML = `<b>${T.chUi.pass}</b> ${E(c.explain)}`;
      } else {
        res.className = 'ch-result bad';
        res.innerHTML = `<b>${T.chUi.fail}</b> ${g.checks.map(x => `<span class="${x.ok ? 'okc' : 'badc'}">${x.ok ? '✓' : '✗'} ${E(names[x.key] ?? x.key)}${x.got !== undefined && x.got !== null && !x.ok ? ` (${E(x.got)})` : ''}</span>`).join(' ')}`;
      }
      paint();
    });
    form.addEventListener('reset', () => {
      el.querySelector('[data-k="result"]').textContent = ''; hintLevel = 0; el.querySelector('[data-k="hints"]').innerHTML = '';
      const hb = el.querySelector('[data-a="hint"]'); hb.textContent = T.chUi.hint1; hb.disabled = false;
      delete drafts[ch.id]; store.set('drafts', drafts);
      if (ch.kind === 'state' && lab.activeChallenge() === ch.id) lab.setup(ch);
    });
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'start') { lab.setup(ch); document.getElementById('lab').scrollIntoView(); }
      if (a === 'hint' && hintLevel < 2) {
        el.querySelector('[data-k="hints"]').innerHTML += `<p class="hint">${hintLevel === 0 ? T.chUi.hint1 : T.chUi.hint2}: ${E(c.hints[hintLevel])}</p>`;
        hintLevel++;
        e.target.textContent = T.chUi.hint2;
        e.target.disabled = hintLevel >= 2;
      }
      if (a === 'answer') {
        progress[ch.id] = {...(progress[ch.id] ?? {}), sawAnswer: true}; store.set('progress', progress);
        el.querySelector('[data-k="hints"]').innerHTML += `<p class="answer">${E(c.answer)}</p>`;
        paint();
      }
    });
  });
  paint();
}

function wireQuiz(root) {
  root.querySelectorAll('.quiz-item').forEach((el, i) => el.addEventListener('change', e => {
    const q = T.quiz[i], pick = Number(e.target.value);
    const fb = el.querySelector('.fb');
    fb.className = `fb ${pick === q.ok ? 'ok' : 'bad'}`;
    fb.textContent = `${pick === q.ok ? '✓' : '✗'} ${q.why}`;
  }));
}

function wireSlides(root, manifest) {
  const slides = manifest?.[lang] ?? manifest?.zh;
  if (!slides?.length) { root.querySelector('.slide-view').textContent = '—'; return; }
  let i = 0;
  const show = () => {
    const s = slides[i];
    root.querySelector('.slide-img').src = s.img; root.querySelector('.slide-img').alt = s.title;
    root.querySelector('.slide-notes-text').textContent = s.notes;
    root.querySelector('.slide-page').textContent = T.page(i + 1, slides.length);
  };
  root.querySelector('[data-a="prev"]').addEventListener('click', () => { i = Math.max(0, i - 1); show(); });
  root.querySelector('[data-a="next"]').addEventListener('click', () => { i = Math.min(slides.length - 1, i + 1); show(); });
  show();
}

// ---------- Python result picture: the paths the learner's lee_maze returned, drawn and checked independently ----------
function pyViz(root, fixtures) {
  const V = T.pyViz;
  const draw = (result, stale = false) => {
    const viz = result?.viz;
    if (!viz) { root.innerHTML = `<h4>${E(V.title)}</h4><p class="muted">${E(result ? V.bad : V.none)}</p>`; return; }
    const cards = Object.entries(viz).map(([mid, v]) => {
      const m = fixtures[mid];
      if (!m) return '';
      const ok = v && typeof v === 'object' && !v.error && (v.path === null || Array.isArray(v.path));
      if (!ok) return `<div class="pyviz-card bad"><h5>${E(m.title[lang])}</h5><p class="badc">${E(V.bad)}${v?.error ? `: ${E(v.error)}` : ''}</p></div>`;
      const chk = validatePath(m, v.path), refStatus = lee(m, {trace: false}).status;
      let verdict, good;
      if (v.path === null) { good = refStatus !== 'found'; verdict = `${E(V.none2)} · ${good ? '✓ ' + E(V.noneOk) : '✗ ' + E(V.noneBad)}`; }
      else {
        good = chk.optimal;
        const iss = chk.issues.filter(x => x.kind !== 'repeat' || !chk.legal);
        verdict = `${chk.legal ? (chk.optimal ? '✓ ' + E(V.legal) + ' · ' + E(V.optimal) : '✗ ' + E(V.legal) + ' · ' + E(V.long)) : '✗ ' + E(V.illegal)} · ${E(V.steps)} ${chk.steps} · ${E(V.ref)} ${chk.shortest ?? '—'}`
          + (iss.length ? `<br>${iss.slice(0, 6).map(x => `${x.index >= 0 ? E(V.step(x.index)) + ': ' : ''}${E(V.issue[x.kind] ?? x.kind)}`).join(' · ')}${iss.length > 6 ? ' …' : ''}` : '');
      }
      if (refStatus !== 'found' && Array.isArray(v.path)) { good = false; verdict = `✗ ${E(V.fakePath)}`; }
      const svg = Board({maze: m, k: 0, show: {dist: false, path: false, frontier: false, coords: true}, header: false, student: {path: v.path, check: chk}}, {width: 520, height: 400, lang, compact: true, id: `pyviz-${mid}`});
      let tr = '';
      if (Array.isArray(v.pops)) {
        const ds = v.pops.map(Number), mono = ds.every((d, i) => i === 0 || d >= ds[i - 1]);
        tr = `<p class="small">${E(V.trace)} ${mono ? E(V.traceOk(ds.length)) : E(V.traceBad)}</p>`;
      }
      return `<div class="pyviz-card ${good ? 'ok' : 'bad'}"><h5>${E(m.title[lang])}</h5>${svg}<p class="${good ? 'okc' : 'badc'}">${verdict}</p>${tr}</div>`;
    }).join('');
    root.innerHTML = `<h4>${E(V.title)}</h4>${stale ? `<p class="python-stale">${E(V.stale)}</p>` : ''}<p class="small muted">${E(V.replay)}</p><div class="pyviz-grid">${cards}</div>`;
  };
  draw(null);
  let last = null;
  return {result(r) { last = r; draw(r); }, stale() { if (last) draw(last, true); }};
}

const sec = (id, no, title, intro, body, cls = '') => `<section id="${id}" class="section ${cls}"><div class="wrap">
  <div class="section-head"><div><p class="eyebrow">${no} / ${E(T.nav.find(n => n[0] === id)?.[1] ?? '')}</p><h2>${title}</h2></div>${intro ? `<p>${intro}</p>` : ''}</div>${body}</div></section>`;
const BRAND = '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M5 21V13H13V5H21" fill="none" stroke="#0f6b5c" stroke-width="2"/><rect x="2" y="18" width="6" height="6" fill="#946a17"/><rect x="18" y="2" width="6" height="6" fill="#0f6b5c"/><rect x="13" y="15" width="6" height="6" fill="#1b2320" opacity=".35"/></svg>';

function wireNav() {
  const navLinks = [...document.querySelectorAll('.module-nav a')];
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle('active', a.hash === `#${en.target.id}`));
  }), {rootMargin: '-45% 0px -50% 0px'});
  navLinks.forEach(a => { const el = document.querySelector(a.hash); if (el) io.observe(el); });
}

async function main() {
  const app = document.getElementById('app');
  app.textContent = T.loading;
  const [fx, films] = await Promise.all([data('data/fixtures.json'), data('data/films/index.json')]);
  const slidesManifest = await data('slides/manifest.json').catch(() => null);
  const fixtures = prepareFixtures(fx);
  const src = fx.source;
  const other = zh ? 'en' : 'zh';
  app.innerHTML = `
  <a class="skip" href="#main">${zh ? '跳到正文' : 'Skip to content'}</a>
  <header class="topbar"><div class="wrap"><a class="brand" href="./${lang === 'en' ? '?lang=en' : ''}">${BRAND}<span class="brand-name">Routing · Lesson 04</span><span class="brand-sub">${E(T.title)}</span></a>
    <nav class="topnav" aria-label="${zh ? '页面' : 'Page'}"><a href="#films">${E(T.nav[1][1])}</a><a href="#lab">${E(T.nav[4][1])}</a><a href="#challenges">${E(T.nav[5][1])}</a><a href="${REPO}">GitHub</a></nav>
    <div class="lang-switch" role="group" aria-label="Language">${zh ? '<span aria-current="true" lang="zh-CN">中文</span><a href="?lang=en" lang="en" data-lang-switch>EN</a>' : '<a href="?lang=zh" lang="zh-CN" data-lang-switch>中文</a><span aria-current="true" lang="en">EN</span>'}</div></div></header>
  <nav class="module-nav" aria-label="${zh ? '本课各部分' : 'Sections'}"><div class="wrap">${T.nav.map(([id, l, n]) => `<a href="#${id}"><span>${n}</span>${E(l)}</a>`).join('')}</div></nav>
  <main id="main">
  <header class="mod-hero"><div class="wrap"><div><p class="eyebrow">${E(T.eyebrow)}</p><h1>${E(T.title)}</h1><p class="sub">${E(T.heroSub)}</p><p class="byline">${E(T.meta)}</p></div>
    <aside class="factbox"><dl>${T.facts.map(([k, v]) => `<dt>${E(k)}</dt><dd>${E(v)}</dd>`).join('')}</dl></aside></div></header>
  ${sec('goals', '01', T.outcomesTitle, '', `<div class="grid-2"><div><ol class="objectives">${T.outcomes.map(o => `<li>${o}</li>`).join('')}</ol></div>
    <div><h3>${T.problemTitle}</h3><div class="problem">${T.problem.map(([k, v]) => `<div><b>${E(k)}</b><p>${E(v)}</p></div>`).join('')}</div></div></div>`)}
  ${sec('films', '02', T.filmsTitle, T.filmsIntro, '<div data-k="player"></div>', 'dark')}
  ${sec('lesson', '03', T.lessonTitle, '', `<div class="lesson-layout"><nav class="lesson-toc">${T.parts.map(([id, t], i) => `<a href="#${id}"><span>03.${i + 1}</span>${E(t)}</a>`).join('')}</nav>
    <div class="prose wide">${T.parts.map(([id, t], i) => `<div class="lesson-part" id="${id}"><span class="part-no">03.${i + 1}</span><h3>${t}</h3>${partBody(id, fixtures, src)}</div>`).join('')}</div></div>`)}
  ${sec('slides', '04', T.slidesTitle, `${T.slidesIntro} <a href="slides/lee-maze-slides.${lang}.pdf">${T.slidesPdf}</a> · <a href="slides/lee-maze-slides.${lang}.pptx">${T.slidesPptx}</a>`,
    `<div class="slides slide-view"><div class="slide-bar"><button type="button" class="btn small" data-a="prev">${T.prev}</button><span class="pageno slide-page"></span><button type="button" class="btn small" data-a="next">${T.next}</button></div>
     <div class="slide-stage"><img class="slide-img" alt="" width="1600" height="900"></div><div class="slide-notes"><h4>${zh ? '讲稿' : 'Notes'}</h4><p class="slide-notes-text"></p></div></div>`)}
  ${sec('lab', '05', T.labTitle, T.labIntro, '<div data-k="lab" class="lab"></div>', 'dark')}
  ${sec('challenges', '06', T.challengesTitle, T.challengesIntro, `<div class="challenges">${CHALLENGES.map(challengeCard).join('')}</div>`)}
  ${sec('quiz', '07', T.quizTitle, '', T.quiz.map((q, i) => `<fieldset class="quiz-item"><legend><span>${String(i + 1).padStart(2, '0')}</span> ${E(q.q)}</legend>${q.a.map((a, j) => `<label><input type="radio" name="quiz-${i}" value="${j}"> ${E(a)}</label>`).join('')}<p class="fb" aria-live="polite"></p></fieldset>`).join(''))}
  ${sec('python', '08', T.pythonTitle, T.pythonIntro, `<div data-python-lab></div><div class="pyviz" data-k="pyviz" aria-live="polite"></div><details class="offline-practice"><summary>${zh ? '离线练习与下载（可选）' : 'Offline practice and download (optional)'}</summary><ol class="objectives">${T.pythonSteps.map(s => `<li>${s}</li>`).join('')}</ol><p class="btn-row"><a class="btn" href="downloads/lee-maze-python.zip" download>${T.pythonDownload}</a></p><p class="small muted">${T.pythonNote}</p></details>`)}
  ${sec('mistakes', '09', T.mistakesTitle, '', `<div class="mistakes">${T.mistakes.map(([a, b]) => `<div class="mistake"><h4>${a}</h4><p>${b}</p></div>`).join('')}</div>
    <div class="limits"><h3>${T.limitsTitle}</h3><ul class="prose">${T.limits.map(l => `<li>${l}</li>`).join('')}</ul></div>`)}
  ${sec('repro', '10', T.reproTitle, '', `<div class="grid-2"><div class="prose">${T.repro.map(p => `<p>${links(p)}</p>`).join('')}</div><div><h3>${T.sourcesTitle}</h3><ul class="credits-list">${T.sources.map(s => `<li>${links(s)}</li>`).join('')}</ul></div></div>`)}
  </main>
  <footer class="footer"><div class="wrap"><p>${T.footer}</p><p><a href="${REPO}">GitHub</a> · <a href="?lang=${other}" data-lang-switch>${T.switchTo}</a></p></div></footer>`;
  const savedLab = store.get('lab', null);
  const lab = createLab(app.querySelector('[data-k="lab"]'), {fixtures, text: T, lang, onChange: l => store.set('lab', l.save?.() ?? null)});
  if (savedLab) lab.restore(savedLab);
  window.leeLab = lab; // exposed for the browser tests
  window.leePlayer = createPlayer(app.querySelector('[data-k="player"]'), {fixtures, films, text: T, lang, lab, checkpoints: {defs: CHECKPOINTS, mountTry: createTryMount(fixtures), storeKey: KEY}});
  wireChallenges(app.querySelector('#challenges'), fixtures, lab);
  wireQuiz(app.querySelector('#quiz'));
  wireSlides(app.querySelector('#slides'), slidesManifest);
  wireNav();
  // Keep the reader's place when switching language.
  app.querySelectorAll('[data-lang-switch]').forEach(a => a.addEventListener('click', () => {
    store.set('lab', lab.save());
    const c = window.leePlayer.current();
    if (c) store.set('film', {film: c.film, vlang: c.vlang, t: c.t, cue: c.state.cueId});
    const nearest = [...document.querySelectorAll('section.section')].find(s => s.getBoundingClientRect().bottom > 80);
    if (nearest) a.href = `${a.getAttribute('href').split('#')[0]}#${nearest.id}`;
  }));
  const viz = pyViz(app.querySelector('[data-k="pyviz"]'), fixtures);
  window.leePyViz = viz;
  await createPythonLab(app.querySelector('[data-python-lab]'), {lang, onResult: r => viz.result(r), onEdit: () => viz.stale()});
  await window.leePlayer.ready.catch(e => console.error(e));
  // Resume the film where the reader was before a language switch (same film, same cue, same time).
  const savedFilm = store.get('film', null);
  if (savedFilm?.film) {
    store.set('film', null);
    await window.leePlayer.load(savedFilm.film, savedFilm.vlang).catch(() => {});
    const v = window.leePlayer.video;
    const seek = () => { v.currentTime = savedFilm.t + 0.001; };
    if (v.readyState >= 1) seek(); else v.addEventListener('loadedmetadata', seek, {once: true});
  }
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
  window.appReady = true;
}

main().catch(e => {
  document.getElementById('app').innerHTML = `<p class="fatal">${E(T.loadError)}${E(String(e.message ?? e))}</p>`;
  window.appError = String(e);
  console.error(e);
});
