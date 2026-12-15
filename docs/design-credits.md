# Design credits

The techniques below were adopted in the author's earlier lessons from other open EDA lessons (reviewed 2026-12-07 at
pinned commits; see the CTS Lesson 07 and Buffering Lesson 03 repositories) and are carried forward here. Ideas only:
no file, asset or character from those repositories is copied. The one MIT source (GateUltra/vlsi-course-director)
inspired the render contract (see `NOTICE.md`). No new peer review was performed for this lesson.

| Source (commit) | Technique | Learning problem it solves here | What was built for Lee | Acceptance check |
|---|---|---|---|---|
| xingguangyaoyu/eda-CTS-lesson05 (`fe6efff`) | predict → measure → diagnose → repair | Learners guess a route from the picture; they should commit to a prediction first | c1 predict the next wavefront, c2 compute distances and a parent, c3 diagnose a path through a wall, c5 repair a cut-off maze | `tests/grade.test.mjs` |
| xingguangyaoyu/eda-buffering-lesson04 (`1479eab`) | constraint grading, several valid answers, fresh transfer | One answer key rewards memorising one tie-break | c5 accepts any single removal with a short enough route (three cells work); c7 treats tied paths as equally right; c8 accepts any shortest path on a new maze | `tests/grade.test.mjs` |
| GateUltra/placement-coordinator (`a9e4fd1`) | take over the explanation, return to the bookmark | A paused frame should become something the learner can run further | "Open this frame in the lab" passes the frame's maze and search position (partial searches labelled), "Back to the film" restores film, language and time | `tests/browser.mjs` |
| GateUltra/vlsi-course-director (`4e21dc5`, MIT) | one domain, one board, cue clocks, random-access rendering | Film, lab and slide numbers must never disagree | `domain.js` → `board.js` → `timeline.js`/`scene.js` draws lab, film frames and slide figures | `scripts/check-media.mjs` |
| FanqinZeng/eda-congestion-lesson05 (`a58cfda`) | source-semantics audit; real browser CPython | The source's examples and helpers disagree; learners must see which rule is taught | `docs/source-audit.md`, the live audit table, the lab's upstream comparison menu; Pyodide practice with an independent checker | `tests/legacy.test.mjs`, `tests/browser-python.mjs` |
| thy031/legalization_overlap_removal (`e8cfde7`) | visible stages, separate counterexamples | BFS is invisible if only the final path is shown | single-step lab with pseudocode line, queue strip and neighbour verdicts; DFS and visit-on-pop counterexamples | `tests/browser.mjs`, `tests/domain.test.mjs` |
| Capeur/eda-congestion-module-lab6 (`831c422`) | short navigable parts, hand-checked goldens | Long pages lose beginners | ten numbered lesson parts with a sticky contents list; the 4 × 3 example checked by hand | `tests/domain.test.mjs` |
