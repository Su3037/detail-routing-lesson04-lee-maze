# Verification · 验证记录

Every result below was produced by running the command shown, in the cloud build environment on 2026-12-15
(Node 22.23.5, Playwright 1.63.0 / Chromium headless shell 1243, FFmpeg 6.1.1, Python 3.13; voice and ASR in a
Python 3.12 venv). Nothing was skipped unless it says so. Reports: `build/*.json` (not committed; regenerate with
the commands). The machine-readable media manifest is `site/media/*.render.json` (frames, clock hash, audio
sources, source-file hashes, tool versions).

## Summary

| Command | Result |
|---|---|
| `node --test tests/*.test.mjs` | **37 / 37** pass |
| `python3 -m pytest -q tests/` | **5 / 5** pass |
| `node tests/browser.mjs` (local server under `/detail-routing-lesson04-lee-maze/`) | **21 / 21** pass |
| `node tests/browser-python.mjs` | **8 / 8** pass |
| `node scripts/check-media.mjs` | **151 / 151** pass |
| `python3 scripts/voice/asr_check.py` (Whisper small) | mean character error zh 0.276, word error en 0.014 (see note) |
| Deployed site (`su3037.github.io`) | **not verified from the build machine**: its network policy blocks that host. The `pages` workflow's `verify` job runs `tests/browser.mjs --base <live URL>` and `tests/browser-python.mjs` against the deployment once Pages is enabled (`docs/handoff-state.md`). |
| `sh scripts/clean-rebuild.sh` | clean rebuild OK: every rebuilt output (data, clocks, captions, Python bundle, zip) is identical to the committed one, unit tests pass in the clean clone, and the re-rendered advanced.zh 40–44 s matches the committed film at PSNR 55.9 dB. The CI `Data build is reproducible` step repeats the data part on every push |

## Films

| Film | Kind | zh | en | Audio |
|---|---|---|---|---|
| 科普 story | music | 3:09.8 (5695 frames) | 3:09.8 (5695) | "We Never (Remix)", Hi Noise / 秋成 (private file, not committed) |
| 精讲 concise | voice | 3:58.6 (7158) | 3:35.9 (6477) | Qwen3-TTS serena / VoxCPM2 over the original score |
| 进阶 advanced | reading | 2:46.3 (4990) | 2:46.3 (4990) | original score |
| 实验演示 lab | voice | 1:50.9 (3326) | 1:38.9 (2966) | same voices; screenshots of the real page (`scripts/record-walk.mjs`) |

## Feature → file → test matrix

| Feature | Files | Executed check |
|---|---|---|
| Hand-checked 4 × 3 example (7 steps, path, 10 discovered, 9 expanded, dist/parent values) | `site/js/domain.js`, `fixtures/lee-fixtures.json` | `domain.test` "hand-checked small example"; `browser.mjs` worked-table check |
| Every fixture vs stated expectation and the independent oracle | `domain.js` (`oracleSteps`) | `domain.test` "every fixture …" |
| Source corrections (straight 3, detour 5, nudged E/F, blocked start = goal) | `domain.js`, `tools/fixtures_src.py` | `domain.test`, `legacy.test` (recorded source probes) |
| Invalid inputs never searched | `domain.js` `validate` | `domain.test` "statuses" |
| Property tests: BFS = oracle, legal optimal paths, each cell queued once, ≤ 4V checks, FIFO distance order | `domain.js` | `domain.test` (400 + 300 random mazes, fast-check) |
| Seeded cross-language agreement (status, steps, expanded, exact path) on 300 mazes incl. all four statuses | `domain.js`, `exercises/python/reference/lee_reference.py` | `crosslang.test` |
| Metamorphic: mirroring keeps length; a new blockage never shortens; off-path blockage changes nothing | `domain.js` | `crosslang.test` |
| Trace replay of partial states | `snapshotAt` | `domain.test` "snapshotAt …"; `browser.mjs` single steps |
| Path validation per issue kind | `validatePath` | `domain.test`; `browser-python.mjs` (blocked step marked) |
| Wrong variants (DFS 16 vs 8, visit-on-pop more pushes) | `dfsPath`, `leeVisitOnPop` | `domain.test` |
| Upstream views reproduce executed source probes; wrapper fallback illegal; copies ≫ V | `legacyPython/Browser/Wrapper` | `legacy.test` |
| Lab: run, step, layer, edit voids search + explanation, undo, keyboard, comparison view | `site/js/lab.js` | `browser.mjs` lab checks |
| Endpoint dragging | `lab.js` pointer handlers | exercised by `scripts/record-walk.mjs` (w06 shows the goal moved to (3, 1), 6 steps); a geometry mismatch that broke dragging was found here and fixed |
| Challenges graded from state / answers, multi-solution, transfer | `site/js/grade.js` | `grade.test` (10 tests); `browser.mjs` c4, c5 (incl. budget lock), c7 |
| Checkpoints: real cues, bilingual, valid answers, recomputed facts, Try it mazes exist | `site/js/tryit.js` | `checkpoints.test` |
| Checkpoint flow: reach → pause → wrong answer (no continue) → right → Continue → seek past unsolved returns to it → disable | `checkpoints.js`, `tryit.js` | `browser.mjs` "film checkpoint …" |
| Frame → lab takeover (same cue, maze, search position) and exact return | `timeline.js` `labHandoff`, `lab.js` `load`, `player.js` | `browser.mjs` "try this frame …" |
| Language switch keeps lab maze; Python draft survives reload + switch | `app.js`, `python-lab.js` | `browser.mjs`, `browser-python.mjs` |
| Layout at 1440 / 1024 / 390 px, ten sections, no horizontal overflow, no page errors | `site/index.html`, `site/css/site.css` | `browser.mjs`; style-lock screenshots |
| Python: starter TODO; no-blockage bug, stack bug, fallback path all fail; reference 35 / 35 with 6 correct picture cards; traceback; infinite loop stopped and recovered | `exercises/python/*`, `scripts/build-python-lab.py`, `app.js` `pyViz` | `browser-python.mjs`; `test_python.py` (four planted bugs caught by `check.py`) |
| Films: codec, frame count = clock × 30, duration, decode, audio present, captions/chapters, source hashes, decoded frames vs fresh `renderAt` (PSNR ≈ 40 dB) | `scripts/render.mjs`, `site/render.html` | `check-media.mjs` |
| Slides: 12 pages with visible page numbers, zh + en; 12 slides with notes in the source | `tools/slides_src.py`, `site/js/slides.js` | `check-media.mjs`, `content.test` |
| zh/en content parity; no leftover template text | `site/js/content.js` | `content.test` |
| Font coverage of every CJK character used | `scripts/subset_fonts.py` | ad-hoc fontTools check: 0 missing (was 159 before re-subsetting) |

## Issues found and fixed during verification

- The inherited font subsets lacked 159 characters used here (迷、宫、墙、障、队 …). Fonts were re-subset before any
  final film or slide was rendered.
- The lab's click geometry did not use the same maximum cell size as its drawing, so dragging an endpoint missed
  on small mazes. Fixed; the lab walkthrough was recorded after the fix.
- Undo after "run to the end" undid the run instead of the last edit; stepping no longer creates undo entries.
- The Python result picture called a correct `None` on a blocked start = goal wrong; it now compares with the
  lesson's own status.

## Known limitations

- ASR note: Whisper returns traditional characters for much of the Chinese narration (e.g. 實驗台 for 实验台) and
  mishears a few terms (拍桑 for Python), which inflates the zh character error; the en round trip is near
  perfect. This is an automatic screen, not a listening test.
- The deployment itself must be checked by the `verify` job or by opening the site; it could not be opened here.
- MP4 files are not byte-reproducible across platforms or encoder builds; decoded frames match `renderAt` in the
  pinned environment.
