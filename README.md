# Detail Routing Lesson 04 · Lee 迷宫布线 · Lee maze routing

**Site (after the repository is made public and Pages is enabled):** <https://su3037.github.io/detail-routing-lesson04-lee-maze/> ·
English: <https://su3037.github.io/detail-routing-lesson04-lee-maze/?lang=en> · Python: <https://su3037.github.io/detail-routing-lesson04-lee-maze/#python>

A self-contained teaching module for **Lee maze routing**, breadth-first search on an unweighted four-neighbour
grid: module `module02-01-lee-maze` (displayed lesson 04) of the open course
[yongfu-li/eda-learning](https://github.com/yongfu-li/eda-learning), rebuilt as a standalone lesson in the author's
course house style.

一个关于 **Lee 迷宫布线（网格上的广度优先搜索）** 的完整教学模块，沿用作者课程的统一风格。同一套 JS 网格模型和同一个
SVG 绘图代码，同时画出网页讲义、实验台、四部影片的每一帧和课件的每一张图。

## What is in it · 内容

| Part | Where |
|---|---|
| Lesson page (Chinese first, full English edition), ten numbered sections: goals, films, lesson, slides, lab, challenges, quiz, Python, mistakes, sources | `site/index.html`, text in `site/js/content.js` |
| Algorithm first: contract, terms with figures, 11-line pseudocode explained line by line, a live execution table of the 4 × 3 example, correctness and termination, a cost table, four statuses, the source instance, an audit of the original code | lesson section 03 (`#algo`, `#worked`, `#proof`, …) |
| Four code-drawn films, each in zh and en: 科普 (cut to the author's music), 精讲 (narrated), 进阶 (silent reading film), 实验演示 (narrated walkthrough of the real page); captions, chapters, transcripts; 11 in-film questions with a Try it panel; "Open this frame in the lab" and "Back to the film" | `site/media/`, `site/js/player.js`, `site/js/tryit.js` |
| Lab: step one operation / expand one cell / finish a layer / run; highlighted pseudocode line, queue strip, neighbour verdicts; walls and endpoints by click, drag, keyboard or typed coordinates; every edit voids the search and is explained; snapshot before/after; upstream comparison views | `site/js/lab.js` |
| 8 graded challenges (predict, compute, diagnose, execute, repair with several answers, classify, compare ties, transfer) and an 8-question quiz | `site/js/grade.js` |
| Slides: 12 pages, PDF + editable PPTX with notes, zh and en | `site/slides/` |
| Online Python (self-hosted Pyodide): `neighbors4`, `reconstruct_path`, `lee_maze`, `validate_path`, `report`; 35 cases; the paths your code returns are drawn and checked step by step by an independent judge | `exercises/python/`, `site/python-lab/` |

The model: one explicit obstacle set (cells + half-open rectangles); neighbour order +x, −x, +y, −y (tie-break
only); validate, then blocked endpoints, then start = goal; FIFO with head index, mark when queued, stop when the
goal is popped; statuses `invalid`, `blocked-endpoint`, `found`, `unreachable`; no fallback paths. O(V + E) time,
O(V) space. Small example: 4 × 3, (0,0) → (3,0), walls (1,0), (1,1): 7 steps. Corrected source example:
(4,1) → (7,1) is a straight 3-step path; the real detour is (4,2) → (7,2), 5 steps (`docs/source-audit.md`).

## Quick start

```bash
npm ci
npm test                              # unit tests: JS + Python (pytest)
node scripts/serve.mjs 8800           # http://localhost:8800/detail-routing-lesson04-lee-maze/
node tests/browser.mjs                # end-to-end page tests
node tests/browser-python.mjs         # real in-browser Python
```

Full rebuild (data, clocks, captions, slides, Python bundle) and film rendering: `docs/REPRODUCIBILITY.md`.

## Architecture

`domain.js` (validate, BFS with a compact trace, oracle, path validation) → `board.js` (one SVG maze board) →
`timeline.js` + `scene.js` (film state at time t) → `render.html` (`renderAt(t)`, frame i at t = i / 30) →
`scripts/render.mjs` (Playwright + FFmpeg). The lab, the lesson figures and the slide figures call the same
`Board()`; a film frame hands its maze and search position to the lab through `labHandoff`.

## Documentation

`docs/assignment.md` · `docs/source-audit.md` · `docs/model-spec.md` · `docs/algorithm.md` · `docs/outline.md` ·
`docs/style-lock.md` · `docs/mechanism-continuity.md` · `docs/design-credits.md` · `docs/REPRODUCIBILITY.md` ·
`docs/verification.md` · `docs/handoff-state.md` · `docs/submission-draft.md` · `docs/presentation-zh.md` ·
`docs/voice-casting.md`

## Licence and credits

Code: MIT (`LICENSE`). Lesson content (text, captions, films, slides, figures): CC BY 4.0 (`LICENSE-CONTENT.md`).
Adapted from yongfu-li/eda-learning (CC BY 4.0, commit `003bcd4`) with modifications listed in
`docs/source-audit.md`. Fonts SIL OFL 1.1; Pyodide MPL-2.0; narration Qwen3-TTS and VoxCPM2 (Apache-2.0). The
story film's music, "We Never (Remix)" by Hi Noise / 秋成, is used by the owner, credited, not covered by CC BY and
not in the repository. Third-party details: `THIRD_PARTY_NOTICES.md`, `NOTICE.md`.
