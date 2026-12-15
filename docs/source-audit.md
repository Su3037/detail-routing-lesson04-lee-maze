# Source audit

Source: `yongfu-li/eda-learning` at `003bcd49e3794e6cfd2680181cdbd347d673ad07` (CC BY 4.0), read-only.
Files read: `courses/learn_routing/module02-01-lee-maze/{README.md, EXAMPLES.md, CHECKLIST.md, slides.md, quiz.json,
outline.yaml, assets/STEPS.md}`, `courses/learn_routing/common/{solvers.py, drutil.py, tiny_dr.json, test_solvers.py}`,
`platform/assets/detailed-routing-core.js` (`neighbors4`, `leeMaze`), and the routing wrappers that call them.
Executed probes of the source's own `lee_maze` and the extracted pure JS functions were recorded on 2026-12-15 in the
task pack (`research/source-probes.json`); `tests/legacy.test.mjs` reproduces them with this lesson's comparison views.
No source code is copied into this repository; the comparison views are independent rewrites of the audited behaviour.

| # | Source says / does | What actually happens | This lesson | Evidence |
|---|---|---|---|---|
| 1 | `EXAMPLES.md`: (4,1)→(7,1) "detours around" the blockage (5,2,2,2) | The rectangle covers rows y = 2 and 3 only (half-open). Row y = 1 is free; both the Python and the JS return the straight 3-step path. | Shown as a correction (lesson 03.8–03.9, advanced film a01–a02, checkpoint "claim", slide 10). The genuine detour is (4,2)→(7,2): 5 steps. | probe `source-claimed-detour`, `actual-detour`; `tests/legacy.test.mjs`, `tests/domain.test.mjs` |
| 2 | `lee_maze` / `leeMaze` test `start == goal` before checking blockages | A blocked start = goal returns `[start]`, a "successful" 0-step path through a blockage | Validate first; status `blocked-endpoint` | probe `blocked-identical`; c6; advanced a07; checkpoint "same" |
| 3 | Python `lee_maze` uses the passed `blocked` list; browser `neighbors4` also skips a global rectangle list | The same maze can give different answers in the two implementations | One explicit obstacle set; the hidden-rectangle behaviour appears only in the lab's comparison menu | `tests/legacy.test.mjs` (layerQ: lesson 8 steps, browser view None) |
| 4 | Module README mentions avoiding occupied cells | The core Lee helper never reads track usage or capacity (`track_capacity` is 1 in `tiny_dr.json`, 2 in some browser defaults) | Capacity ≠ blockage; occupied cells are blocked only if listed. Capacity-aware search is a later lesson | lesson 03.8 note, mistakes list |
| 5 | `route_single(..., mode='lee')` and similar wrappers fall back to a direct `[a, b]` (or an L) when Lee fails | The fallback may cross blockages and skip cells; it looks like a routed wire | Failure stays failure (`unreachable`); the wrapper view draws the fallback as a red dashed line labelled illegal | `tests/legacy.test.mjs`; lab compare; slide 11 |
| 6 | Queue entries carry whole paths (`path + [nb]`); JS dequeues with `shift()` | Correct results, but work grows with path length × queue size; `shift()` is linear | Parent map + head index (JS) / `deque` (Python). The cost table measures copied cells (e.g. 181 on the 12 × 8 detour, 1 456 on the 16 × 9 maze) | `tests/legacy.test.mjs` copies test; lesson 03.6 |
| 7 | `tiny_dr.json` places E (5, 3), F (6, 3) inside the blockage; the placement helper nudges pins to a free neighbour | Endpoints move silently | The nudge is shown in a table (E → (4, 3), F → (7, 3)) before running E–F (5 steps). The small fixtures never move endpoints | `sourceTerminals` test in `tests/domain.test.mjs` |
| 8 | Source returns as soon as the goal is discovered | Equivalent for BFS on unit costs | The lesson stops when the goal is popped (pseudocode line 7) and says so; either convention gives the same length | `docs/algorithm.md` |

## Smoke assertions treated as evidence, not goldens

`test_solvers.py` checks that a path exists and has the right endpoints; it does not check that the path is
shortest or legal, and it would accept the blocked start = goal shortcut. This lesson's expectations come from the
independent oracle and hand-checked small examples instead.
