<picture>
  <source media="(prefers-color-scheme: dark)" srcset="src/assets/brand/header-dark.svg">
  <img src="src/assets/brand/header-light.svg" alt="Embroidery Table" width="640">
</picture>

# Embroidery Table

Free, open-source machine embroidery files in your browser: turn SVG art into stitches, write the file your machine
reads, and catch problems before the machine does.

**[Open Embroidery Table](https://americandreamnetwork.us/tools/embroidery/machine-embroidery/embroidery-table)**
· MIT License · © American Dream Network

Version 0.1.0 · [Changelog](CHANGELOG.md) · [Release notes](releases/0.1.0.md)

## What it does

Drop SVG art and the Embroidery Table plans the stitches: fills, satins and running stitch, sewn in an order that
hides travel and needs few cuts. Pick your machine from 49 profiles and it writes the file that machine reads (DST,
PES, PEC, EXP, JEF or VP3), checks it the way a production shop does before sewing, and prints a job sheet for the
operator. Drop a customer's stitch file instead and it reads it, shows it and checks it as it is. Nothing is
uploaded: the art stays in your browser tab, and the page works offline once loaded.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
  <img src="docs/screenshot-light.png" alt="Embroidery Table: the sample logo stitched in thread on the canvas, the tool strip at its left, the Layers, Design, Transform, Path and Stitch panels at the right" width="840">
</picture>

## Features

### The page

`src/index.html`, four steps, all in the browser (nothing is uploaded):

1. **Design**: drop SVG art (sized in mm, on a fabric, fill rows as the fabric, light, standard or dense) or a stitch file (DST, PES, PEC, EXP,
   JEF, VP3, U01, XXX) to check it as it is. "Try the sample logo" loads `src/samples/logo.svg`.
   **Save project** writes a `.embtable.json` file: the SVG as loaded and every choice on it (edits, sewing order,
   copies, drawn shapes, size, turn, mirror, fabric, the design options, the machine, cap, garment colour, file
   name and notes), or for a stitch file its stitches and threads as they are after any fixes. **Open project** (or
   dropping the file) puts it back and stitches the art again (`src/project.js`; a project from a newer page is
   refused with a reason). The current design is also **autosaved** to IndexedDB a moment after each change; on the
   next visit it comes back with "Restored your last design" and a **Discard** button. Every storage call is
   wrapped, so a private window or blocked storage just means no autosave. **Offline**: a web manifest
   (`manifest.webmanifest`, installable) and a small service worker (`sw.js`) scoped to the page's own folder
   (`/embroidery-table/`): network first, every file it fetches kept, and the kept copies served with no network.
   The page sends the worker the files it has loaded (engine, vendor, stylesheet), so the worker holds no file list
   that could go stale. The site's CSP allows it (`worker-src 'self' blob:`; no `manifest-src`, so `default-src
   'self'` applies). The site's own `/sw.js` has scope `/`; this one's narrower scope wins for the tool's pages.
2. **Machine**: brand and model from the 49 profiles, flat or cap: the file it gets, needles, speed, the hoop the
   design goes in, run time and how it trims.
3. **Pre-flight**: the file written for the machine, read back, and checked against it: the verdict, each fault, and
   **Show** to ring the spots on the design. For a loaded stitch file (not art), a **Fix** section: merge short
   stitches (under the machine's minimum, `enforceMinStitch`), add the final trim (not for PES/PEC, which can't
   store one), add missing locks at piece ends (the pre-flight's own lock test; 0.6 mm back and forth, twice), and
   for the colour block chosen: recolour, sew earlier or later, or delete; and rotate 90° or mirror the whole file.
   Each fix makes a new Pattern (`src/engine/fixes.js`), writes and checks it again, and Undo (or ⌘Z) takes back
   the last. Star.DST for a Tajima: needs edits (73 short stitches, no final trim) to ready in three fixes.
4. **Files**: the machine file (Bernina: EXP + INF), any other format, the job sheet (HTML, prints or saves as PDF)
   and an SVG preview.

**Tools and panels**, laid out like Photoshop and ZigZag. A slim **tool strip** on the canvas's edge: Select (V),
Hand (H, drag to move the view), Zoom in and out (+ and −, or the mouse wheel about the pointer), Fit (0), Turn left
and right ([ and ]), Mirror (M) and Play the stitch-out (Space). **Measure** (I): drag between two points for the
distance, angle, width and height; the ends snap to needle and outline points (Shift: 45° steps); the reading stays
until the next drag or Esc. **Grid** (G) and **Rulers** (R) from the design's top-left, and **Units** (mm, cm or in,
remembered) for the rulers, the measure, the Transform panel and the size badge. **Smart guides** (U, on by
default and remembered; hold Alt to move freely): while an object is moved or resized its edges and centre snap to
the other objects' edges and centres and to the design's centre, within 6 px, and magenta lines show what it snapped
to (`src/guides.js`). **Direct selection** (A): tap an object to show its outline points and drag a point to move it
(kept in the art's own coordinates, `edits[i].points`, so it stays put when the design is turned or resized).
**Lasso** (Q): draw round an object to pick it: the topmost object wholly inside the loop, or else the topmost whose
middle is inside; then the Select tool is in hand to move it. **Lock** (the padlock on each Layers row): a locked
object can't be picked on the design, moved, nudged or reshaped (it can still be picked in Layers to change its
stitches). **Duplicate** (⌘D, 1 mm down and right), **Copy** and **Paste** (⌘C, ⌘V, each paste 2 mm further on) and
**Delete** (Delete key, or the buttons under Layers): a copy is the art object again with its own edits, sewn right
after the one it came from (`copies` in art.js); Delete removes a copy and stops sewing one of the art's own objects.
**Shapes** (S): rectangle (round corners, set in mm), ellipse, polygon (sides), star (points) and line, chosen in the
bar over the canvas, drawn by dragging (Shift: square, circle or 45° line; Alt: from the centre), snapping to smart
guides, in the thread colour in the bar (the picked object's to start). A shape is a fill and a line a running stitch,
sewn last; they are kept in the art's coordinates (`added` in art.js, `src/shapes.js`), so they turn and resize with
the art, and Delete removes them. **Pen** (P): click for corners and drag for curves (the handles pull out either
side); click the first point to close the path into a fill, or press Enter or Esc to end it as a running stitch
(Backspace takes back the last point; another tool ends it as a line). **Angle** (/): drag a line across a tatami fill
and its rows follow the line on screen (Shift: 15° steps); faint rows across the fill and the angle it sets show as
you drag. The angle is kept in the art's own frame (`edits[i].settings.angle`, from `rowAngleFor` in art.js), so the
rows still turn with the object when it is turned or mirrored later. **Start and end points**: the picked object shows a
green point where its stitches start and a red one where they end (with Select or Direct selection); drag either
along its outline to choose (a ring marks one set by hand; "Reset start and end" in the Stitch panel). A line starts
from the end nearest the start point, a closed line starts at the point itself, a fill starts at the island and edge
nearest it and ends in the island and rows nearest the end point (where both are on one island of several, the start
wins). Kept in the art's coordinates (`edits[i].start`, `edits[i].end`). The Stitch panel also has **Trim after**,
**Stop after** and, for lines, satins and outlines, **Reverse direction** (an open line sewn from its drawn end, a
closed one the other way round; a start or end point set on an open line chooses its direction instead). **Copy style**
and **Paste style** (Stitch panel): how an object is sewn, its style and the settings set for it, onto the picked one
(refused, with a note, where the shape can't take that style: a line can't be a tatami fill); **Select same** picks
the next object in sewing order sewn the same way (same style, every setting the same; round to the top).
**Eyedropper** (E): with an object picked, click another to give the picked one its thread colour and style; Alt-click
gives the picked one's to the one clicked (`styleOf`, `withStyle`, `sameStyle` in art.js). **Fabric** (step 1):
Standard / twill, Piqué / polo knit, Fleece, Structured cap, Unstructured cap, Towel or Jersey / thin knit (remembered).
Each sets design-wide defaults under every object's own settings: pull compensation, fill row spacing and underlay,
satin spacing and underlay type (`FABRICS` and `designDefaults` in art.js). A Fill rows choice other than "As the
fabric" wins for fill row spacing; the job sheet's Fabric line is filled in. Pull compensation is Wilcom's guideline
(0.20 mm drill or cotton, 0.35 mm T-shirt, 0.40 mm fleece); the spacings and underlay types are our judgement from
Wilcom's directions of change, not yet sewn (see the comment in art.js). Standard / twill is the engine's own
defaults, so it sews as before. **Test swatches** (Stitch panel, folded): pick an object, a
setting (any number the style has), from, to and steps (2 to 25); Make swatches sews copies of the object in rows 3 mm
apart, each with its value, and stops sewing the rest of the design (tick it back in Layers, or Undo), so the file
exported is the swatch sheet. Each is named in Layers ("Swatch 2: Pull comp 0.2 mm"); lettered labels wait for
lettering (`src/swatches.js`; the copies are named copies in `withCopies`). The **Path** panel, for the picked fill:
**Unite**, **Minus front** (the one sewn first less the one sewn after it) and **Intersect** with a second fill chosen
in the panel (the result replaces both, sewn where the first was); **Offset** (a new fill so far outside it, or inside
for less than 0, sewn under it); **Simplify** (points within 0.2 mm of the outline dropped; lines too); and **Clean up
specks** (every object under 1 mm both ways taken out). The booleans are polygon-clipping (MIT), vendored in
`src/vendor/` (see NOTICE); the rest is `src/paths.js`. Two **panels** docked on the right (under the
workspace on a phone), each folding at its header:

- **Layers**: the art's objects in sewing order, top sewn first, each with a box to sew it or not and arrows to sew it
  earlier or later.
- **Design**: the colour changes the design has now; **Group colours** reorders the objects to cut thread changes
  without breaking layering: an object moves earlier only past objects it doesn't overlap (each object's footprint:
  a fill's shape, a satin's centre line widened by its width, a run 0.4 mm wide; overlap is a polygon-clipping
  intersection over 0.01 mm²), the note says the count before and after (the feature test logo: 7 to 2), and it is
  one undo step. **Simplify design…** (a dialog): merge threads that look alike down to N (the two nearest by
  redmean join, the one covering less ground takes the other's colour, as colour edits); take out objects under X mm
  both ways; and sew across gaps under Y mm with a straight running stitch instead of a cut. The gap is a compile
  option (`bridge` in compile.js, off by default): where the needle would cut and jump to the next piece of the same
  thread and the jump is Y mm or less, it sews there; `meta.bridged` counts the cuts saved and the panel shows it.
  The gap is measured from where the needle is, so it rarely bites inside fills (the needle ends on the far side of
  an island); lines and small pieces gain most. `src/design.js`. **Remove overlaps** (a box, off by default, one
  undo step): fill hidden under an object sewn later, of any colour, is not sewn. Each fill (tatami or contour)
  loses, by a polygon-clipping difference before compile (`removeOverlaps` in art.js, a wrapper on `artObjects`'s
  result), the ground later objects cover less 0.5 mm, so 0.5 mm of it stays under the top object's edge: a fill on
  top covers its shape shrunk 0.5 mm, a satin its centre line offset by width/2 less 0.5 mm each side, an E-stitch
  its prongs. A running stitch (0.4 mm) is narrower than the margin and takes nothing. A fill left with nothing is
  not sewn. The feature test logo: 3,097 stitches to 3,043.
- **Stitch**: for the object picked (in Layers, or by tapping it on the design, where it is outlined; Esc lets go)
  its stitch type (a filled shape as a fill or an outline, a stroke as a satin or a running stitch), its thread (with
  the nearest Brother thread), and its settings: fill angle, row spacing, stitch length, pull compensation and
  underlay; satin width, spacing, pull compensation, underlay (auto, none, centre, contour, zigzag) and short
  stitches; running stitch length and triple.

- **Styles**: each shape picks how it is sewn. A filled shape: Fill (tatami), Contour fill (rings following the
  outline inward, sewn as one spiral when the part has no holes), Ripple (the same rings, 2.5 mm apart, light),
  Meander (one wandering quilting line: a seeded maze over the shape, its walls walked and bent into a curve), Satin border (a satin column round the outline),
  Outline (running stitch), Blanket (E-stitch, prongs into the shape) or Appliqué (placement line, stop to lay the
  fabric, tack-down 0.6 mm inside it, stop to trim, satin cover; the stops are written as each format allows: a
  stop in PES, a same-thread colour break in JEF, DST, EXP and VP3, which the machine pauses at). A stroke: Satin column, Running stitch,
  E-stitch or Manual stitches (every point a needle point). Cross-stitch and tartan are in the menu as coming. **Every setting** of each style is in the panel: the common ones, and under "Show advanced
  settings" the rest (fill stagger, shortest end piece, fold of short turns, underlay inset, row spacing and stitch
  length; satin auto spacing, underlay inset, zigzag underlay spacing, split length; running stitch corner angle;
  E-stitch side). A setting changed from its default keeps showing, with a dot.
- **Transform**: drag the picked object to move it (Shift: straight or 45°), its corner handles to resize it
  (proportions kept; Shift stretches), its side handles to stretch it, and the round handle above it to turn it
  (Shift: 15° steps). Arrow keys nudge 0.1 mm (Shift: 1 mm); Delete stops sewing it. The panel shows and sets X, Y,
  W, H (keep proportions) and angle. A fill's rows turn with its object. Moving an object never rescales the rest.
- **Undo and redo** (⌘Z, ⇧⌘Z or ⌃Y, and the strip): every change that plans the stitches again is a step.

Each change plans the stitches again. The full list of tools still to come, in order, is `docs/TOOLS.md`. Not yet
(ZigZag has them): drawing tools, lettering, image tracing, start and
end points, density map.

**Real thread.** The Thread view draws each stitch as thread lit from the top left: a soft shadow on the cloth, the
thread's body, and a highlight on its lit side, with the ends stopping short where the needle goes in. It is drawn in
sewing order, so underlay lies under the top stitches. Pick the garment colour under the views (natural, white,
black, navy, heather grey, red, khaki, forest); the cloth has a faint weave. Zoomed far out it falls back to plain
lines. The method is the common one (ZigZag's studio draws thread the same way); the code is our own.

The workspace shows the design in thread, its path (jumps dashed red, cuts as crosses), in its hoop, or its
**density**: each 2 mm square tinted by the layers of thread in it, as the report counts them (`densityMap` in
stats.js): light and mid blue for 1 to 3 and 3 to 5 layers, amber from 5 (dense, check on the fabric) and red from 7
(too dense), with a key under the views and the layers read out on hover. **Needle points** (N, on the tool strip,
remembered) draws a dot at every stitch in any view, up to the timeline's point. **Sewing order** (O, on the tool
strip, remembered) numbers each object where its stitches start, with its number in Layers (a stitch file's colour
blocks instead), and flags the design's first stitch (green) and last stitch (red) (`src/order.js`). On a computer
whose window is too short for the tool strip in one column, it goes on in a second. There is also a
**timeline** slider (with play) that draws the design up to any point of the sewing order, with the needle marked
and the stitch, colour and cuts so far. Art is stitched in a worker (`src/worker.js`, `src/art.js`), so the page
stays responsive. 

### The engine

- **Read** Tajima DST, Brother PES (any version's PEC block) and PEC, Melco EXP, Janome JEF, Pfaff/Viking VP3,
  Barudan U01 (any `.U00`-`.U99`) and Singer XXX.
- **Write** all eight. Steps longer than a format allows are split; trims are written the way each machine expects
  (a cancelling jump run in DST, a command elsewhere); thread colours go to the nearest Brother or Janome palette
  thread in PES and JEF, and exact RGB in VP3 and XXX. U01 holds no colours: each colour block gets the next needle
  (1, 2, ..., as pyembroidery numbers them), and reading, the needle set before anything is sewn is dropped and each
  later one is a colour change. XXX has no stop: a stop is written as a colour change in the same thread. Both are
  ported from pyembroidery 1.5.1 (`u01.js`, `xxx.js`). Brother's PEN is not written: it is Brother's format for
  designs it sells, with no published description and nothing in pyembroidery to port.
- **Report** (`src/engine/stats.js`): stitches, jumps, trims, colour changes, size, thread per colour, run time,
  long and short stitches, thread coverage (dense areas), hoop fit, and a per-thousand-stitch quote.
- **Preview** (`src/engine/render.js`): the design as SVG in its thread colours.
- **Stitch types** (`src/engine/stitches/`): running (single or triple), satin (two rails or a centre line and
  width; centre, contour or zigzag underlay chosen by width; pull compensation; swings over 7 mm split) and
  tatami fill (any angle, 0.4 mm rows, 3 mm staggered stitches, holes and concave shapes, edge-walk and cross
  underlay, pull compensation).
- **SVG in** (`src/engine/svg.js`): filled shapes become fills, strokes 1 mm or wider satin at the stroke's width,
  thinner strokes running stitch, in document order (ZigZag's rules). Paths (all commands; curves and arcs
  flattened to 0.03 mm), rect, circle, ellipse, line, polyline, polygon; nested groups and transforms; styles and
  inheritance; even-odd and nonzero; viewBox and mm/cm/in/pt/px units. No DOM needed. Not yet: text (convert to
  paths), clip paths, masks, `<use>`, CSS classes; gradients use their first colour.
- **Machine profiles** (`src/engine/machines.js`, data in `machines.data.js`): 49 machines (Brother, Baby Lock,
  Janome, Elna, Bernina, Husqvarna Viking, Pfaff, Singer, Ricoma, Melco, Tajima, Barudan, ZSK, Happy, SWF, Avance,
  Fortever, generic Dahao-controller machines). For each: the formats it reads, hoops and cap frames, speed flat and
  on caps, per-file stitch and colour-change limits, how it trims, how files get onto it, its software and manuals,
  and a confidence per value. Per machine the table writes the right file (trims as that machine's jump count in
  DST; Bernina's EXP with its INF colour file; 8-character file names), picks the hoop, estimates run time at its
  speed, and checks the design against it: per-file limits, hoop or cap fit, long and short stitches for that
  machine, rethreads on single-needle machines, no trimmer, the DST needle order to key in, and long travel that a
  jump-trimming machine would cut. Research: `docs/MACHINES.md`; user needs: `docs/RESEARCH.md`.
- **Pre-flight** (`src/engine/preflight.js`): the checks a production shop runs before sewing (from a Melco shop's
  own list): stitches under the machine's minimum (0.4 mm default) or over its maximum, more jumps after a trim than
  allowed, no final trim, sewn pieces without locks at both ends, tiny pieces between trims, too many needle holes
  in one spot, dense areas; for customer files, size, colours, safe scaling (±10%), hoop or cap fit and machine
  limits; for caps, the 2.25 in height and bottom-up, centre-out order. Every fault lists where it is (mm), and a
  verdict: ready, needs edits, or re-digitize. Run on the file as written, so it sees what the machine sees.
  `enforceMinStitch` (prepare.js) merges stitches under a minimum; our exports for a machine use it, so our files
  pass (the test logo at 0.4 mm for a Melco: ready).
- **Job sheet** (`src/engine/jobsheet.js`): one printable HTML page (no scripts): preview, size, stitches, colour
  sequence with needle numbers (a colour keeps its needle) and the nearest Brother or Janome thread, thread per
  colour, bobbin (an assumption, shown as one), trims, machine, hoop, run time for the quantity, the pre-flight
  verdict and faults, the machine settings to check, and setup fields (fabric, stabiliser, placement, needle,
  thread weight).
- **Command line** (`src/cli/convert.mjs`): `node src/cli/convert.mjs art.svg -o logo.dst -o logo.pes` (machine
  files convert too) and prints the production report; `--machine <id> [--cap]` writes that machine's file(s) and
  its report (`-d dir` for the files); `--preflight` checks a file; `--jobsheet sheet.html [--qty 24]` writes the
  job sheet; `--machines` lists the ids; `EMB_TRIMS=1` lists each cut and why.
- **Compile** (`src/engine/compile.js`): objects in sewing order to a machine design. Fills are split into
  islands, each sewn whole. Travel between pieces of one thread goes hidden under stitching still to come
  (`src/engine/route.js`); the order of pieces is chosen to need the fewest cuts. Lock stitches go only where the
  thread is cut. `onCut` reports where each cut is and why. An object can carry `start` and `end` points, `reverse`,
  `trimAfter` and `stopAfter`; `meta.objects` records where each object's first and last stitches are.

## Workflows

- **Art to machine.** Draw or export the art as SVG from Illustrator, Inkscape or Affinity (text converted to
  paths). Drop it, set the size, pick the fabric and the machine, fix what pre-flight marks, then download the
  machine file and copy it to a FAT32 USB stick (8-character file names, the safest on every machine).
- **Check a customer's file.** Drop the DST, PES or other stitch file. The table reads it as the machine will and
  says whether it is ready, needs edits, or should be re-digitized, with each fault ringed on the design.
- **Shop floor.** Print the job sheet: colour sequence with needle numbers, threads, hoop, run time for the
  quantity, and the setup fields the operator fills in.
- **Batch, from the command line.** `npm run convert -- art.svg -o logo.dst --machine <id>` writes the same files
  and report without a browser.

## Run it locally

Node 22. Nothing else to install for the page and the tests.

```bash
npm run setup   # download the pinned stylesheet; checks every vendored file against src/vendor.sha256
npm start       # http://localhost:8377
npm test        # the unit tests
```

## Tests and benchmark

`npm test` (Node 22, nothing to install). 235 tests:

- Each reader against an independent reader, pyembroidery 1.5.1: on the nine real files in `test-files/`, every
  command (position and type) and every thread colour is identical (SHA-256 of the command list in
  `tests/expected/reference.json`).
- Each writer, by reading its output back: every original stitch is sewn, in order; colour changes and stops
  are kept. Also checked once by pyembroidery reading what we write (42 of 42 file x format pairs, from the first
  seven files and six formats, read the same as our reader; `benchmark/referee.py`). U01 and XXX: 20 of 20 (the nine test files and the compiled logo, in
  each). `Star.u01` and `Star.xxx` were written by pyembroidery, so the readers are checked on files we did not
  write (`test-files/SOURCES.md`).
- DST encodes every step from -121 to 121; long stitches and jumps split to each format's limit; trims survive.
- The report on synthetic designs with known answers.
- Stitch types by geometry: every fill penetration on the shape (within pull compensation), every point 1 mm
  inside covered within one row spacing, holes left empty, stitch lengths within limits; satin swings on the
  rails 0.4 mm apart; compiled designs write and read back in every format.
- SVG import: units, nested transforms, arcs (a two-arc circle has the circle's area), cubic peaks, relative
  moves, stitch type by paint, styles and hidden elements, colours, both fill rules, and a feature test file
  (`test-files/art/logo-features.svg`) whose stitched size matches ZigZag's to 0.1 mm.
- Machines: every profile gets a format written here and its export reads back with every stitch; trims as each
  machine's jump count (Melco 2, Tajima 3); Bernina EXP + INF (pyembroidery reads our INF's colours back);
  limits, hoop choice, cap speed and time, rethreads, no-trimmer and long-travel checks.
- Pre-flight: a clean design is ready; each fault is found and located; DST's split records for a straight move
  are not a fault; cap height; customer DST facts; minimum-stitch merge; our logo passes a Melco pre-flight;
  needle plan; the job sheet's content and escaping.
- Routing: routes stay on covered ground; routing never adds cuts; regression tests for each issue found in the
  ZigZag test round (islands, bullseye, dense turns, letter K, satin on an S, reversed satin, bad input, VP3 far
  from the origin).

### Benchmark: against ZigZag

`benchmark/zigzag.mjs` sends the same SVG art through ZigZag 0.1.6 (zigzag.diy, Apache-2.0, built from source)
and through this engine set to ZigZag's standard fabric values, and draws both. On the designs in
`benchmark/zigzag-designs.mjs` (cuts: ours beyond colour changes and the last; ZigZag's own `info` count):

| design | stitches ours / ZigZag | cuts ours / ZigZag | thread layers ours / ZigZag |
|---|---|---|---|
| letter K | 807 / 887 | 0 / 0 | 2.3 / 2.3 |
| satin S | 505 / 476 | 0 / 0 | 2.9 / 2.7 |
| 30 islands in one fill | 5073 / 5228 | 29 / 29 | 2.6 / 2.2 |
| badge (fills, satins, 3 colours) | 5833 / 6123 | 1 / 2 | 2.7 / 3.2 |
| comb (many sections) | 8873 / 9134 | 4 / 7 | 2.6 / 2.3 |
| plate with 5 holes | 7566 / 8072 | 1 / 6 | 2.5 / 2.3 |

Six test agents also compared letters, islands and narrow necks, satin edge cases, layering, 400 fuzzed inputs
and large designs; their findings are fixed and covered by `tests/fixes.test.mjs`.

### Benchmark gate in CI

`npm run setup:bench` (once: pyembroidery 1.5.1 in `.venv/`), then `npm run benchmark`: pyembroidery reads every
file in `test-files/` again and the result must equal `tests/expected/reference.json`. After changing test files, run
it and commit the new reference. The ZigZag comparison above needs ZigZag built from source and is run by hand
(`node benchmark/zigzag.mjs`).

### In a browser

`npm run setup:e2e` (once: Playwright and its Chromium), then `npm run e2e`: the page at a phone and a desktop size
loads its stylesheet, stitches the sample, downloads a machine file, has no sideways scroll and reports no error.

## Status

The engine, the page and the machine profiles work and are tested; the readers match pyembroidery on real files,
and the stitches are compared with ZigZag's. Run time, thread use and the coverage thresholds are models. **Nothing
here has been sewn on a machine yet**: test a new design on scrap first. The tools still to come, in order, are in
[docs/TOOLS.md](docs/TOOLS.md).

## More

- [docs/ENGINE.md](docs/ENGINE.md): how the engine works: formats, report, stitch types, routing, compile.
- [docs/BENCHMARK.md](docs/BENCHMARK.md): the referee, the ZigZag comparison and how to run both.
- [docs/COMPARISON.md](docs/COMPARISON.md): against the paid and free embroidery programs.
- [docs/MACHINES.md](docs/MACHINES.md): the machine research behind the 49 profiles.
- [docs/RESEARCH.md](docs/RESEARCH.md): what embroiderers ask for, with sources.
- [docs/TOOLS.md](docs/TOOLS.md): the tools still to come.
- [docs/RELEASE.md](docs/RELEASE.md): how a release is made.
- [CONTRIBUTING.md](CONTRIBUTING.md).

## Known limits

- Run time and thread use are models (`DEFAULTS` in stats.js), not measured on a machine.
- Coverage thresholds (warn 5, high 7 layers of thread per 2 mm cell) are set above what the sample designs reach;
  they are not yet checked against sew-outs.
- PES is written as version 1 (what machines read); PE-Design's later object data is not written.
- Compile time: most designs take 10-100 ms; a design with several fills whose sections can't all be reached
  hidden (the benchmark badge) takes about 0.9 s, spent on travel searches that fail. ZigZag takes 15-50 ms.
- A satin whose curve is tighter than half its width folds its inner rail (ZigZag doesn't handle this either).
- Satin has no "even" zigzag yet (ZigZag's default, where the stitch over and the stitch back slant alike).
- Where rings of one fill cross each other, the fill is sewn as one part (even-odd rows stay exact) and a few
  stitches can land up to 0.4 mm outside near the crossings.
- Lower fills are sewn in full under what covers them unless Remove overlaps is ticked; the 0.5 mm kept under is
  one figure for every fabric, not yet sewn out. Colours are sewn in drawing
  order until Group colours is pressed; it is a greedy order (two ways tried), not a proven fewest.
- Machine profiles: about a third rest on manufacturer documents read in full; the rest are medium or low
  confidence per value (in each profile). Jump-trim counts for Ricoma, Happy, SWF, ZSK and Barudan are not known
  (the report says to set the machine to 3). Colour-change and trim seconds are assumptions by machine class.
  Bernina's .BMP preview is not written. `docs/MACHINES.md` lists 14 things to test on real machines.
- Pre-flight thresholds are one shop's and trade guidance (0.4 mm minimum, 2 jumps after a trim, 12 holes in a
  0.5 mm spot, 2.25 in caps); a shop sets its own. The cap-order check is a heuristic on piece centres. Lock
  stitches are now 0.6 mm (was 0.4) so they survive a 0.4-0.5 mm machine minimum.
- Nothing here has been sewn on a machine yet.

## Credits and license

MIT. The format code is ported from pyembroidery (MIT). Some methods follow ZigZag (Apache-2.0); the code is written
fresh. Test files are from Embroidermodder (zlib). See NOTICE.
The ADN name and logo are not licensed for reuse.
Third-party licences are in NOTICE and THIRD-PARTY-NOTICES.md. GPL, AGPL and non-commercial code is left out on
purpose.
