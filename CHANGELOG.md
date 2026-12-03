# Changelog

What changed in the Embroidery Table, in plain words, newest first.
Versions follow semantic versioning; the number lives in src/version.js.

## Unreleased

- Inches is now the first and default unit (in, mm, cm). Millimetres and centimetres are still there.

## 0.1.0 (2026-11-20)

First public release. It holds every change since the tool's first
code on 2026-11-19, grouped by the day each change was made (Pacific
time).

[Full release notes](releases/0.1.0.md)

### 2026-11-20

- Own repository: the Separation Table stylesheet is downloaded at a
  pinned commit and checked by SHA-256 (`npm run setup`), with
  NOTICE, THIRD-PARTY-NOTICES.md, a release check and CI
- Barudan U01 and Singer XXX, read and written
- Save and open a whole project; autosave; works offline once loaded
- Fixes for a loaded stitch file: merge short stitches, add the final
  trim and missing locks, recolour or reorder a colour, turn or mirror
- Remove overlaps: lower fills are cut away under what covers them

### 2026-11-19

- Group colours and simplify a design
- Ripple and meander fill styles
- Sewing order numbers; first and last stitch shown
- Density view and needle points
- Test swatches
- Fabric presets
- Contour fill by distance map; an even appliqué tack-down
- Copy and paste a style, eyedropper, select same
- Start and end points, trim after, stop after, reverse
- Angle tool, path tools, pen and shapes
- Appliqué, with machine stops
- Lock, duplicate, copy, paste and delete
- Direct selection and lasso; smart guides
- A stitch style per shape, with every setting
- Measure, grid, rulers and units
- Real-thread view and garment colours
- Move, resize, rotate, and undo
- Tool strip and docked panels
- Edit the art's stitches
- The page, with a stitch timeline
- Pre-flight check and job sheet
- Machine profiles for 49 machines
- SVG import and a command-line converter
- Hidden travel routing, tested against ZigZag
- Running, satin and tatami fill, and compile
- Machine formats (DST, PES, PEC, EXP, JEF, VP3) and the production
  report
