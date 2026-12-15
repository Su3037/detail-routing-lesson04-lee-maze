// In-film checkpoints and the "Try it" side panel.
// A checkpoint sits at the end of one cue (`after`), so the question comes just before the film gives the answer.
// Its time comes from the clock of the version on screen, so it lands on the same moment in the zh and en cuts.
// While checkpoints are on, playback stops at the first unanswered one, and seeking past it returns there:
// the film continues only after a correct answer. The side panel holds a small interactive model for the
// question on screen, built from the same domain code as the lab, so the viewer can try the idea before answering.
import {escapeText as E} from './board.js';

const UI = {
  zh: {kicker: (i, n) => `思考题 ${i} / ${n}`, pause: '先停一下，想一想', wrong: '还不对。可以在右边的小实验里试一试，再选一次。', wrongNarrow: '还不对。可以在下面的小实验里试一试，再选一次。',
    right: '答对了！', go: '继续播放', rewatch: '重看这一段', toggle: '播放时弹出思考题', tryTitle: '动手试一试', tryHint: '改一改、点一点，验证你的想法。', list: '本片的思考题', solved: '已答对', open: '未作答',
    locked: '先答完前面的思考题，才能跳到后面。'},
  en: {kicker: (i, n) => `Checkpoint ${i} of ${n}`, pause: 'Pause and think', wrong: 'Not quite. Try it in the panel on the right, then choose again.', wrongNarrow: 'Not quite. Try it in the panel below, then choose again.',
    right: 'Correct!', go: 'Continue', rewatch: 'Rewatch this part', toggle: 'Pause for questions', tryTitle: 'Try it yourself', tryHint: 'Change things and watch the result to check your idea.', list: 'Checkpoints in this film', solved: 'answered', open: 'not yet answered',
    locked: 'Answer the earlier checkpoint first to jump past it.'},
};
const ts = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function createCheckpoints({stage, toggleHost, video, lang, defs, mountTry, storeKey}) {
  const ui = UI[lang];
  const load = () => { try { return new Set(JSON.parse(localStorage.getItem(`${storeKey}-ckpt`) || '[]')); } catch { return new Set(); } };
  const save = () => { try { localStorage.setItem(`${storeKey}-ckpt`, JSON.stringify([...solved])); } catch { /* per page view */ } };
  const solved = load();
  let enabled = (() => { try { return localStorage.getItem(`${storeKey}-ckpt-on`) !== '0'; } catch { return true; } })();
  let film = null, points = [], active = null, shownTry = null, tryApi = null;

  const wrap = stage.querySelector('.video-wrap');
  const card = document.createElement('div');
  card.className = 'ckpt'; card.hidden = true; card.setAttribute('role', 'dialog'); card.setAttribute('aria-labelledby', 'ckpt-q');
  wrap.append(card);
  const panel = document.createElement('aside');
  panel.className = 'try-panel'; panel.setAttribute('aria-label', ui.tryTitle);
  panel.innerHTML = `<header><p class="try-kicker">${ui.tryTitle}</p><h3 data-k="try-title"></h3><p class="try-hint">${ui.tryHint}</p></header><div class="try-body" data-k="try-body"></div>
    <div class="try-list"><h4>${ui.list}</h4><ol data-k="try-list"></ol></div>`;
  stage.append(panel);
  const label = document.createElement('label');
  label.innerHTML = `<input type="checkbox" data-k="ckpt-on"${enabled ? ' checked' : ''}> ${ui.toggle}`;
  toggleHost.prepend(label);
  label.querySelector('input').addEventListener('change', e => {
    enabled = e.target.checked;
    try { localStorage.setItem(`${storeKey}-ckpt-on`, enabled ? '1' : '0'); } catch { /* per page view */ }
    if (!enabled) close();
  });

  const key = p => `${film}.${p.id}`;
  const isSolved = p => solved.has(key(p));
  const narrow = () => !matchMedia('(min-width: 1100px)').matches;

  function setFilm(filmId, clock) {
    close();
    film = filmId;
    points = (defs[filmId] ?? []).map((d, i) => {
      const seg = clock.segments.find(s => s.id === d.after);
      return seg ? {...d, n: i + 1, t: Math.max(seg.start, seg.end - 0.05), replay: seg.start} : null;
    }).filter(Boolean);
    shownTry = null;
    renderList();
    tick(video.currentTime || 0);
  }

  function renderList() {
    panel.querySelector('[data-k="try-list"]').innerHTML = points.map(p => `<li><button type="button" data-ck="${p.id}" class="${isSolved(p) ? 'done' : ''}${active === p ? ' on' : ''}">
      <span class="ck-n">${p.n}</span><span class="ck-t">${E(p.short[lang])}</span><span class="ck-s" title="${isSolved(p) ? ui.solved : ui.open}">${ts(p.t)}${isSolved(p) ? ' ✓' : ''}</span></button></li>`).join('');
  }

  // The panel shows the checkpoint on screen, else the next unanswered one ahead, else the last one passed.
  function chooseTry(t) {
    if (active) return active;
    return points.find(p => p.t >= t - 0.01) ?? points[points.length - 1] ?? null;
  }
  function showTry(p) {
    if (p === shownTry) return;
    shownTry = p;
    tryApi?.destroy?.();
    const body = panel.querySelector('[data-k="try-body"]');
    panel.querySelector('[data-k="try-title"]').textContent = p ? p.try.title[lang] : '';
    body.innerHTML = '';
    tryApi = p ? mountTry(body, p.try, lang) : null;
    panel.hidden = !p;
    renderList();
  }

  function open(p) {
    active = p;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    video.pause();
    if (Math.abs(video.currentTime - p.t) > 0.02) video.currentTime = p.t;
    card.innerHTML = `<div class="ckpt-card"><p class="ckpt-kicker">${ui.kicker(p.n, points.length)} · ${ui.pause}</p>
      <h3 id="ckpt-q">${E(p.q[lang])}</h3>
      <div class="ckpt-opts">${p.options.map((o, j) => `<button type="button" data-opt="${j}"><span class="ck-letter">${'ABCD'[j]}</span><span>${E(o[lang])}</span></button>`).join('')}</div>
      <p class="ckpt-fb" aria-live="polite"></p>
      <div class="ckpt-actions"><button type="button" class="btn small" data-ck-a="rewatch">${ui.rewatch}</button><button type="button" class="btn primary" data-ck-a="go" hidden>${ui.go} ▶</button></div></div>`;
    card.hidden = false;
    wrap.classList.add('has-ckpt');
    if (isSolved(p)) reveal(p);
    showTry(p);
    card.querySelector('[data-opt]')?.focus({preventScroll: true});
  }
  function reveal(p) {
    card.querySelectorAll('[data-opt]').forEach(b => { b.disabled = true; if (Number(b.dataset.opt) === p.answer) b.classList.add('right'); });
    const fb = card.querySelector('.ckpt-fb');
    fb.className = 'ckpt-fb ok';
    fb.innerHTML = `<b>${ui.right}</b> ${E(p.explain[lang])}`;
    const go = card.querySelector('[data-ck-a="go"]');
    go.hidden = false; go.focus({preventScroll: true});
  }
  function close() {
    active = null;
    card.hidden = true; card.innerHTML = '';
    wrap.classList.remove('has-ckpt');
    renderList();
  }

  card.addEventListener('click', e => {
    const p = active;
    if (!p) return;
    const b = e.target.closest('[data-opt]');
    if (b && !b.disabled) {
      const j = Number(b.dataset.opt);
      if (j === p.answer) { solved.add(key(p)); save(); reveal(p); renderList(); return; }
      b.disabled = true; b.classList.add('wrong');
      const fb = card.querySelector('.ckpt-fb');
      fb.className = 'ckpt-fb bad';
      fb.textContent = `${p.hints?.[j]?.[lang] ? p.hints[j][lang] + ' ' : ''}${narrow() ? ui.wrongNarrow : ui.wrong}`;
      return;
    }
    const a = e.target.closest('[data-ck-a]')?.dataset.ckA;
    if (a === 'go') { const t = p.t; close(); video.currentTime = t + 0.06; video.play().catch(() => {}); }
    if (a === 'rewatch') { const t = p.replay; close(); video.currentTime = t + 0.001; video.play().catch(() => {}); }
  });
  panel.addEventListener('click', e => {
    const b = e.target.closest('[data-ck]');
    if (!b) return;
    const p = points.find(q => q.id === b.dataset.ck);
    const blocker = enabled && points.find(q => !isSolved(q) && q.t < p.t - 0.01 && q !== p);
    if (blocker) { open(blocker); return; }
    close();
    video.currentTime = p.t; // jump straight to the question
  });
  video.addEventListener('play', () => { if (active && !isSolved(active)) { video.pause(); } else if (active) close(); });

  // Called on every frame while playing, and after every seek.
  function tick(t) {
    if (!film) return;
    if (enabled && !active) {
      const due = points.find(p => !isSolved(p) && t >= p.t - 0.001);
      if (due) { open(due); return; }
    }
    if (active && Math.abs(t - active.t) > 0.3 && !video.seeking) {
      // The viewer moved away (back) while the card was up: drop it until they reach it again.
      if (t < active.t) close();
    }
    showTry(chooseTry(t));
  }
  return {setFilm, tick, get active() { return active; }, solve: id => { const p = points.find(q => q.id === id); if (p) { solved.add(key(p)); save(); } },
    reset: () => { solved.clear(); save(); renderList(); }, points: () => points, setEnabled: v => { label.querySelector('input').checked = v; label.querySelector('input').dispatchEvent(new Event('change')); }};
}
