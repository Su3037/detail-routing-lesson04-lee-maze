# Mechanism continuity

Every mechanism of the latest baselines (CTS Lesson 07 `cf5c06b`, Buffering Lesson 03 `bd29731`) is kept, and each
is wired to Lee-specific code and an executed check. "Inherited" means the generic file was reused unchanged;
"new" means it was written for this lesson.

| Mechanism | Generic part (inherited) | Lee-specific part (new) | Executed check |
|---|---|---|---|
| Page shell, ten sections, deep links, language switch | `site/index.html`, `site/css/site.css`, nav in `app.js` | all section content in `site/js/content.js`; live tables in `app.js` (`workedTable`, `casesTable`, `costTable`, `sourceTable`, `auditTable`) | `tests/browser.mjs` (sections, overflow at 1440/1024/390, language switch), `tests/content.test.mjs` |
| Shared deterministic drawing | render contract (`render.html`, `scripts/render.mjs`) | `domain.js` (BFS, trace, oracle), `board.js` (maze board), `timeline.js` + `scene.js` (cues, panels) | `tests/domain.test.mjs`, `scripts/check-media.mjs` (decoded frame vs `renderAt`) |
| Four films with captions, chapters, transcripts | `player.js`, `build-films.mjs`, `mix_audio.py` | `tools/films_src.py` scripts and scenes; offline narration takes | `scripts/check-media.mjs` |
| In-film checkpoints (pause at cue end, wrong-answer hint, retry, continue, seek gating, opt-out, solved list) | `site/js/checkpoints.js` | `CHECKPOINTS` in `site/js/tryit.js` (11 questions over four films), answers recomputed | `tests/checkpoints.test.mjs`, `tests/browser.mjs` checkpoint flow |
| Try it panel beside the question | mount API in `checkpoints.js` | `createTryMount` in `tryit.js`: a private maze copy with layer/step/run, toggles, variants, DFS comparison, tie comparison | `tests/checkpoints.test.mjs` (mazes exist), browser check |
| Frame-to-lab takeover and exact return | player hand-off and bookmark | `labHandoff()` in `timeline.js` passes the maze and event index `k` (partial searches are labelled); `lab.load()` | `tests/browser.mjs` "try this frame … back returns" |
| Lab with state-dependent explanations | layout, undo/redo, snapshot pattern | `lab.js`: step / expand / layer / run, pseudocode line, queue strip, verdict per neighbour, edit explanations, compare panel, upstream views, keyboard cursor, numeric endpoints | `tests/browser.mjs` lab checks |
| Challenges graded from state, multi-solution, transfer | card UI, hints, progress badges | `grade.js` c1–c8 (c5 accepts three repairs; c8 accepts any shortest path) | `tests/grade.test.mjs`, `tests/browser.mjs` c4/c5/c7 |
| Real in-browser Python with result picture | `site/python-lab/` (Pyodide worker, Run/Test/Stop, timeout, drafts, import/export, reference study) | `exercises/python/*` (starter, reference, independent checker), runner `_viz` in `build-python-lab.py`, `pyViz` in `app.js` | `tests/test_python.py` (incl. four planted bugs), `tests/browser-python.mjs` |
| Slides: PDF + PPTX + web viewer with notes | `build-slides.mjs`, `build_pptx.py`, slide viewer | `tools/slides_src.py`, `site/js/slides.js` (figures from the model) | `tests/content.test.mjs` (12 slides with notes) |
| Upstream comparison views | — | `legacyPython`, `legacyBrowser`, `legacyWrapper` | `tests/legacy.test.mjs` (recorded source probes) |
