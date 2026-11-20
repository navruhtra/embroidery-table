# Embroidery Table benchmark

Two checks. The first is a gate that CI runs on every change. The
second is a comparison with another free program, run by hand.
**Nothing here has been sewn on a machine**: these are file and model
checks, not sew-outs.

## The gate: an independent reader

```bash
npm run setup:bench   # once: pyembroidery 1.5.1 in .venv/ (Python 3)
npm run benchmark
```

- `benchmark/referee.py` reads each file in `test-files/` with
  pyembroidery 1.5.1 (MIT). It prints every command as
  `[x, y, command]` in 0.1 mm, y down, plus the thread colours.
- `benchmark/make-expected.mjs` writes, for each file, the command
  count, the counts of stitches, jumps, trims, stops and colour
  changes, the threads, and a SHA-256 of the full command list. The
  result goes to `tests/expected/reference.json`.
- `npm run benchmark` then fails if that file changed. After a change
  to the test files, run it and commit the new reference in the same
  pull request.
- The unit tests (`tests/formats.test.mjs`, `tests/u01xxx.test.mjs`)
  read the same files with our readers. The test fails unless every
  command and colour matches the reference.

The referee imports nothing from `src/`, so a change to the tool
cannot change how the tool is judged. Change it only in its own pull
request.

The nine files are Tajima DST (2), Brother PES (2), Melco EXP (2),
Janome JEF, Barudan U01 and Singer XXX. Their sources and licences
are in `test-files/SOURCES.md`.

## The comparison: ZigZag

`benchmark/zigzag.mjs` sends the same art through ZigZag 0.1.6
(zigzag.diy, Apache-2.0) and through this engine. ZigZag is not
bundled. Build its CLI from source, then:

```bash
ZIGZAG=/path/to/zigzag node benchmark/zigzag.mjs [outDir]
```

- Both sides use ZigZag's "standard" fabric values: fill spacing
  0.25 mm, no fill pull compensation, satin pull 0.15 mm.
- The designs are in `benchmark/zigzag-designs.mjs`: letter K,
  satin S, 30 islands in one fill, a badge, a comb and a plate with
  five holes.
- Output per design: the SVG fed to ZigZag, both DST files, a
  side-by-side picture (needs Playwright), and a table.
- The table has stitches, cuts and thread layers. For our side, cuts
  are counted beyond colour changes and the last one. For ZigZag, it
  is ZigZag's own `info` count.

The last results are in the README (Tests and benchmark). Fewer
stitches and cuts is better only if coverage holds. Thread layers are
the check on that.

## Known gaps

- No sew-out has been measured. Coverage, run time and thread use are
  models.
- ZigZag was one week old when compared. Its numbers may change.
- No paid program (Hatch, Wilcom, PE-Design) has been run against
  this one. See COMPARISON.md.
