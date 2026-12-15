# Handoff state

Last updated during the build session of 2026-12-15 (see `git log` for the exact commit).

## Done

- Model, fixtures, oracle, trace replay, upstream comparison views (`site/js/domain.js`, `fixtures/`).
- Lesson page (zh + en), lab, Try it panel, 11 in-film checkpoints, 8 challenges, quiz, slides (12, PDF + PPTX),
  Python practice (35 cases, independent checker, result picture).
- Fonts re-subset for the new characters.
- Docs: assignment, source audit, model spec, algorithm, outline + glossary, style lock with screenshots,
  mechanism continuity, design credits, reproducibility, verification, presentation (zh), submission draft.

## Publishing

- Repository: `Su3037/detail-routing-lesson04-lee-maze` (public; it existed empty when the work was pushed).
- GitHub Pages must be enabled once by the owner: Settings → Pages → Source: **GitHub Actions**. The build
  environment cannot change repository settings; until this is on, the `pages` workflow fails at
  `configure-pages`. After enabling, re-run the `pages` workflow (or push any commit). Its `verify` job runs the
  browser tests against the live URL.
- The build environment cannot open `su3037.github.io` (network policy), so the deployed site was verified only
  by the `verify` job in GitHub Actions, not from the build machine.

## Not done / deliberately left

- The submission message (`docs/submission-draft.md`) has **not** been posted on the teacher's issue #72.
- No blind listening test of the synthetic narration (only the automatic ASR round trip).

## How to continue

See `docs/REPRODUCIBILITY.md`. Typical edit loop: change `tools/*_src.py` or `site/js/*`, run
`node scripts/build.mjs`, `npm test`, `node tests/browser.mjs`, re-render affected films with
`node scripts/render.mjs --film <id> --lang <zh|en> --full`, then `node scripts/check-media.mjs`.
