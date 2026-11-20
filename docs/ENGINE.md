# How the engine works

## The design

`src/engine/pattern.js`. A design is a list of `[x, y, command]` at absolute positions, in 0.1 mm, y down.
Commands: stitch, jump, trim, stop, end, colour change (numbered as pyembroidery's, so tests compare directly).
Threads are one per colour block.

## Formats

`src/engine/formats/`. Each reader walks the file's steps into the design; each writer first runs `prepare()`
(rounds to 0.1 mm, splits steps longer than the format allows, ends with END), then encodes.

| Format | Step limit | Y | Trim | Colours |
|---|---|---|---|---|
| DST | 12.1 mm (balanced ternary, 3 bytes) | up | 3 jumps that cancel; read: 3+ jumps after sewing | none (optional TC lines) |
| EXP | 12.7 mm (signed byte pairs) | up | 80 80 | none |
| JEF | 12.7 mm | up | optional 80 02 00 00 x3; read: jump over 3 mm | Janome palette index |
| PES / PEC | 204.7 mm (7 or 12 bit) | down | flag on a long step | Brother palette index |
| VP3 | 25.5 mm stitch, 320 mm move | down | 80 03 | exact RGB |

Readers match pyembroidery's interpretation, including when a run of jumps means a cut (`interpolateTrims`) and
when a change to the same thread means a stop (PES).

One fix over pyembroidery: VP3 stores colour blocks relative to the design centre; pyembroidery's writer can
store a half-unit centre, which puts later colours 0.1 mm off when read. Here the centre is a whole 0.1 mm.

## Report

`src/engine/stats.js`, all parameters in `DEFAULTS`:

- Run time = stitches / spm (800) + 5 s per colour change + 3 s per trim + 30 s per stop + one stitch time per
  jump.
- Thread = the sewn path length per colour (`threadFactor` scales it for take-up and bobbin).
- Long stitches > 12.1 mm, short < 0.3 mm.
- Coverage: sewn thread length per 2 mm cell, as layers at 0.4 mm row spacing; warn at 5, high at 7.
- Hoop fit against common hoops (rotation allowed).
- Quote: per thousand stitches, with a minimum and optional per colour change.

## Stitch types

`src/engine/stitches/`, all lengths in 0.1 mm.

- **Running** (`run.js`): needle points about `length` (2.5 mm) apart by arc length, always on turns over 25°.
  Triple sews each stitch forward, back, forward.
- **Tatami fill** (`fill.js`): rings are cleaned (repeated and collinear points dropped). The shape is split into
  islands by nesting depth (unless rings cross, then it stays whole), and each island is planned as edge walks,
  underlay row sections and top row sections. Rows are cut by the shape's edges (even-odd), lengthened by pull
  compensation; penetrations sit on a grid `length` apart that shifts a third of a stitch each row. Row pieces
  join a section when they overlap the previous row and the link between them is short and stays on the shape
  (tested on cached scanlines). The edge walk is each ring moved 0.8 mm into the material, direction tested per
  vertex, checked every 1 mm and kept only where it stays well inside; it is dropped where the shape is too
  narrow. Optional `minStitch` folds very short row turns into the row's last stitch.
- **Satin** (`satin.js`): rails are paired point by point (a centre line gives both from the same points,
  mitred at corners; given rails are paired by walking both together). Rungs are placed `spacing` apart along
  whichever rail is longer at that place, so stitches stay square round bends; spacing opens on narrow columns
  and tightens slightly on wide ones. Where needle points crowd on the inside of a curve, short stitches stop part
  way (every 2nd most, every 4th less, every 8th to the rail). Swings over 7 mm are split, split points cycling
  through three positions. Underlay by width: none under 1.5 mm, centre under 4 mm, contour under 7 mm, contour
  and zigzag above.

## Routing

`src/engine/route.js`. Every piece's footprint (cells within 0.2 mm of its stitches, on a 0.25 mm grid) is
counted before sewing and taken off as it is sewn. A travel from the needle to the next start is: a straight line
if every cell on it is still to be covered; else an A* search over covered cells, preferring cells 0.5 mm in from
the covered edge, bounded to an ellipse round the two ends (2.5x the straight line plus 8 mm) and 30,000 cells;
the path is straightened and sewn as stitches of up to 3 mm. The start may first cross up to 1.2 mm of just-sewn
rows. Within one object the way may be up to 300 mm; between objects 50 mm.

## Compile

`src/engine/compile.js`. Objects become pieces: a fill's islands each with edge walks, underlay sections and top
sections; a satin or run, one piece sewable from either end (a satin reversed by reversing its rails, so the
underlay still goes first). For each group the order is chosen with the router: every order and direction up to
4 pieces, every first piece then nearest-reachable up to 6, else nearest-reachable; fewest cuts, then shortest
travel. Route answers are cached by which pieces are sewn. Where no hidden way exists: lock, cut, jump, lock.
Empty objects are skipped; a satin without a numeric width is refused; designs over 1 m are refused before
planning. `onCut` reports each cut (from, to, object, group).
