# Contributing

Thanks for helping. Issues and pull requests are welcome.

## Report a problem

Open an issue. Say which machine and format you used, and attach the
art or the stitch file if you can share it. A problem we can open
again is a problem we can fix. If a machine read a file wrongly, say
the machine's model and what it showed.

## Before you open a pull request

Run these in the repository root, after `npm run setup`. All must
pass.

```bash
npm test             # formats, stitch types, routing, SVG, machines, pre-flight, page logic
npm run setup:bench  # once: pyembroidery 1.5.1 in .venv/ (Python 3)
npm run benchmark    # pyembroidery reads test-files/ exactly as tests/expected/reference.json
npm run setup:e2e    # once: Playwright and its Chromium
npm run e2e          # the page at a phone and a desktop size
```

A change to a stitch type or to routing also shows its effect on the
sample design in the page, before and after. If it changes stitch
counts or cuts, run the ZigZag comparison (`benchmark/zigzag.mjs`) and
update the table in the README.

## One change per pull request

Keep a pull request to one feature or one fix, made from current
`main`. A pull request that does several things, or that conflicts
with `main`, will be asked to split.

`benchmark/referee.py` changes only in its own pull request, and
`tests/expected/reference.json` is re-recorded after it
(`node benchmark/make-expected.mjs`).

## Rules for code and data

- No new dependency without a reason in the pull request. Pin its
  version in `scripts/vendor-pins.mjs` and run
  `node scripts/notices.mjs` to add its hash and notice.
- Copy no code or data without a licence that lets us ship it under
  MIT. Name its source in NOTICE. GPL code (Ink/Stitch, libpes,
  potrace) is read for ideas only, never copied.
- A new test file needs its source and licence in
  `test-files/SOURCES.md`.
- Every run time, thread figure and machine value is a model until a
  machine sews it. Say so in the text.

## Licence

By contributing you agree that your work ships under the MIT licence
in LICENSE.
