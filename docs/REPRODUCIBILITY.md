# Reproducibility · 复现

All commands run from the repository root. Paths are project-relative. The only private input is the music of the
科普 film, which is read from `MUSIC_WENEVER` (the older name `CTS_MUSIC_WENEVER` also works) (or `/mnt/project-files/private-music/wenever.m4a`) and never committed.
The narration takes are committed, so rebuilding the films needs no TTS.

## 0. Environment

| Tool | Version used for the committed outputs | Needed for |
|---|---|---|
| Node.js | 22.23 | everything in JS (tests, clocks, renderer, slides) |
| Playwright (npm) | 1.63.0, pinned in `package.json` / `package-lock.json` | browser tests, frame rendering, slides |
| Chromium | Playwright's headless shell build 1243 (`chromium.version()` is recorded in each `*.render.json`) | same |
| FFmpeg / ffprobe | 6.1 (Ubuntu 24.04 package) | encoding and media checks |
| Python | 3.11+ (3.9+ is enough for the exercises); a 3.12 venv for the voice (CPU only, about 2 minutes per take on 4 cores) | Python tests, PPTX, zip, voice |
| pytest / hypothesis / python-pptx / pypdf / numpy | `requirements-dev.txt` | Python tests, PPTX, PDF check, soundtrack mix |
| fontTools + brotli | 4.x (only to re-subset fonts) | `scripts/subset_fonts.py` |

Clean setup on a new machine (network step, run once):

```sh
npm ci                                   # installs playwright@1.63.0 from the lockfile
npx playwright install --with-deps chromium
pip install -r requirements-dev.txt
sudo apt-get install ffmpeg              # or your OS's FFmpeg 6.x
```

Fonts are **committed** as subsets in `site/fonts/` (SIL OFL 1.1, licences beside them), so no font download is
needed for any build below. Only when lesson text gains new characters: `sh scripts/fetch-fonts.sh` (network;
checks the npm tarball SHA-256 in `media-source/fonts.sha256`) then `python3 scripts/subset_fonts.py`.

## 1. Static website

The site is plain static files in `site/` (no bundler). Serve it with any static server:

```sh
node scripts/serve.mjs 8800 /detail-routing-lesson04-lee-maze/   # same subpath as GitHub Pages, with HTTP Range for video
# or: python3 -m http.server -d site 8800      # root path also works (all links are relative)
```

GitHub Pages publishes `site/` unchanged (`.github/workflows/pages.yml`).

## 2. Data, film clocks, captions, grading

```sh
python3 tools/fixtures_src.py          # -> fixtures/lee-fixtures.json (hand-checked asserts inside)
python3 tools/films_src.py             # -> content/films/{story,concise,advanced,lab}.json
python3 tools/slides_src.py            # -> content/slides.json
node tools/py_cases.mjs                # -> exercises/python/fixtures/cases.json (expected statuses from domain.js + hand goldens)
node scripts/build.mjs --no-slides     # fixtures -> site/data, clocks + VTT + chapters + transcripts, Python bundle and zip
npm test                               # node --test tests/*.test.mjs  +  pytest tests/
```

`scripts/build-films.mjs` builds three clock kinds: **reading** (advanced; one clock per language from the
caption length), **music** (story; cues pinned to times in the track), **voice** (concise, lab; one clock per
language from the measured take durations). Each clock records the script's SHA-256. Without voice takes the build
fails; `--draft` writes provisional clocks that the final player and renderer refuse.

### Upstream comparison probes

`tests/legacy.test.mjs` checks this project's independent re-implementations of the source course's Python
`lee_maze`, browser `leeMaze` and routing-wrapper fallback (`legacyPython`, `legacyBrowser`, `legacyWrapper` in
`site/js/domain.js`) against the outputs recorded by executing the source's own functions (task pack,
`research/source-probes.json`). They are comparison views only and never grade anything.

### Voice takes (offline)

```sh
python3.12 -m venv ~/tts/venv && ~/tts/venv/bin/pip install torch qwen-tts voxcpm soundfile transformers
~/tts/venv/bin/python scripts/voice/render-voice.py --lang zh   # Qwen3-TTS serena
~/tts/venv/bin/python scripts/voice/render-voice.py --lang en   # VoxCPM2, reference media-source/voice/ref-en.wav
~/tts/venv/bin/python scripts/voice/asr_check.py                # Whisper-small round trip -> media-source/voice/asr.json
node scripts/build-films.mjs                                    # measures every take and rebuilds the voice clocks
```

Only lines whose spoken text changed are re-synthesised (SHA-256 in `media-source/voice/spoken.<lang>.json`).
Choice of voice: `docs/voice-casting.md`.

## 3. Stills and the lab walkthrough recording

```sh
node scripts/render.mjs --film story --lang zh --stills          # one still per cue -> build/stills/
node scripts/record-walk.mjs                                     # screenshots of the real page -> site/data/walk/
```

## 4. Full films

```sh
export MUSIC_WENEVER=/path/to/wenever.m4a     # only for the story film; the track is not in the repository
for f in story concise advanced lab; do for l in zh en; do node scripts/render.mjs --film $f --lang $l --full --workers 4; done; done
node scripts/check-media.mjs          # ffprobe, decode, audio, VTT, decoded-frame vs renderAt, slide PDFs
```

How a frame is made: `site/render.html?film=<id>&lang=<zh|en>` loads the fixtures, script, clock (and the walk
recording for the lab film), waits for fonts and images, then exposes `window.renderAt(t)`. The renderer calls it
for `t = frameIndex / 30` (random access, any order, several pages in parallel), screenshots 1920×1080, and FFmpeg
encodes H.264 (yuv420p, faststart). `scripts/mix_audio.py` builds the soundtrack from the same clock and it is
muxed as AAC. `*.render.json` records frame count, fps, clock hash, the audio sources and their SHA-256, the
SHA-256 of every source file, tool versions and page errors. A browser screen recording is never used.

**What is promised.** In the pinned environment the semantic state for a time is the same in any call order, and
decoded MP4 frames match a fresh `renderAt` of the same t (`scripts/check-media.mjs`). **Not promised:**
byte-identical MP4 files across operating systems, Chromium builds or encoder versions, or bit-identical voice
takes across PyTorch builds (the takes are committed, so rebuilding the films does not need the TTS).

## 5. Slides and exports

```sh
node scripts/build-slides.mjs         # site/slides/lee-maze-slides.{zh,en}.pdf, slide JPGs, manifest
python3 scripts/build_pptx.py         # site/slides/lee-maze-slides.{zh,en}.pptx (editable text, notes, page numbers)
python3 scripts/build-python-zip.py   # site/downloads/lee-maze-python.zip
```

## 6. Clean-checkout rebuild

```sh
sh scripts/clean-rebuild.sh   # clones HEAD into a temp dir, rebuilds data and slides, compares them, runs the tests,
                              # re-renders a 4-second range of advanced.zh and compares it with the committed film (PSNR)
```

## 7. Tests

```sh
npm test                                   # unit: model, grading, content parity, JS/Python cross-check, Python track
node tests/browser.mjs                     # page, lab, challenges, film hand-off, language switch, mobile
node tests/browser-python.mjs              # real in-browser Python (starter, wrong, reference, traceback, timeout, draft)
node tests/browser.mjs --base https://su3037.github.io/detail-routing-lesson04-lee-maze/        # against the deployment
SITE_URL=https://su3037.github.io/detail-routing-lesson04-lee-maze/ node tests/browser-python.mjs
node scripts/check-media.mjs               # encoded media
```
