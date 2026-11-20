# Embroidery Table: every tool, and the order they ship

American Dream Network asked for all the tools other embroidery programs have (2026-11-20). This is the list, from a survey of ZigZag
(its README), Ink/Stitch, Hatch, Wilcom EmbroideryStudio, Embrilliance, Ricoma Chroma, Pulse/DG16, PE-Design and the
browser tools (Ember, Boldbobbin, DADE, StitchConsole); see RESEARCH.md for prices and sources. One pull request per
numbered group. Each: tests, screenshots looked at, stitches benchmarked against ZigZag when stitches change, and the
PR says what got worse.

Done: the engine, the page, the stitch timeline, per-object stitch settings, Layers and Stitch panels, the tool
strip (Select, Hand, Zoom, Fit, Turn, Mirror, Play), Transform (1), Measure, grid, rulers and units (2), Smart guides for moving and resizing (3; drawing
tools will use them when they come), Direct selection and lasso (4; the lasso picks one object, as there is no
multiple selection yet; curve handles come with the Pen), Lock, duplicate, copy, paste and delete (5; group and ungroup wait for
multiple selection), Shapes (6; drawn by dragging, not yet by a click for an exact size: type the size in Transform), Pen (7: corners, curves, close or end; not yet Curvature, adding and deleting points
on a finished path, or changing a corner to a smooth point), Path tools (9: unite, minus front, intersect, offset,
simplify, clean up specks; not yet exclude, round corners, outline stroke or the Knife), Angle tool (10), Start and end points, trim and stop after, reverse (11), Copy and paste style, eyedropper, select same style (12; one object at a time, as there is no
multiple selection yet), Fabric presets (13; the numbers other than Wilcom's pull compensation are not yet sewn), Test swatches (14; numbered in Layers, not yet lettered on the swatch), Density map view and needle points (29), Sewing order numbers, first and last stitch (30), Sort by colour and simplify design (26; colour grouping is greedy; the gap bridge is measured from where the needle is, so it seldom bites inside fills), Remove overlaps (27; 0.5 mm kept under the top object for every fabric), Stitch-file fixes (37; each turn of Rotate 90° is about the middle rounded to 0.1 mm), Save and open projects, autosave, offline (38; the page must have been opened online once for offline use), More formats (36: U01 and XXX; PEN not written: no published description, nothing in pyembroidery).

## A. Canvas
1. **Transform**: move, resize and rotate objects by dragging (handles, Shift keeps proportions or 15° steps),
   arrow keys nudge, a Transform panel (X, Y, W, H, angle), undo and redo of every change.
2. **Measure** (distance, angle, width, height, snapping to points), mm grid, rulers, mm / in / cm units.
3. **Smart guides**: snap to other objects' edges, centres and the hoop while moving and drawing.
4. **Direct selection and lasso**: move single points and handles of an outline; select by drawing round.
5. **Lock**, duplicate, delete, group and ungroup; copy and paste objects.

## B. Drawing
6. **Shapes**: rectangle (round corners), ellipse, polygon, star, line; click for an exact size.
7. **Pen** (corners and curves), **Curvature**, add and delete points, corner and smooth points.
8. **Brush** (paints a satin at a width) and **Blob brush** (paints a fill).
9. **Path tools**: unite, minus front, intersect, exclude; offset, simplify, round corners, outline stroke,
   clean up (specks under 1 mm, extra points); **Knife** to cut a fill so each part has its own angle.

## C. Stitch settings
10. **Angle tool**: drag across a fill to set its rows.
11. **Start and end points** to drag on the outline; trim or stop after an object; reverse direction.
12. **Copy and paste stitch settings**, eyedropper, select same stitch type.
13. **Fabric presets** (twill, piqué, fleece, cap, towel, knit) that set pull compensation, density, underlay.
14. **Test swatches**: one setting stepped across a grid, lettered, to sew and compare.
15. **Separate pull compensation per side**, lock stitch choice (none, back and forth, triangle).

## D. Stitch types
16. **Satin styles**: even zigzag, lean, S-stitch, zig-zag top stitch, several threads across a column.
17. **Contour and spiral fill**, **ripple**.
18. **Satin from a filled shape** (bars, rings, letters: columns by the shape's middle line).
19. **Blanket (E-stitch)** and **appliqué** (placement, tack-down, cover).
20. **Guided fill** (rows follow a drawn line) and **meander**.
21. **Gradient and blended fills**.
22. **Motif runs and pattern fills**.
23. **Redwork** (each line sewn twice, no jumps), **manual stitches**.
24. **Cross-stitch** and **tartan**.
25. **Cutwork** and **3D puff** settings.

## E. Design
26. **Sort by colour** (fewer changes, keeps what must stay on top), **simplify design** (merge alike threads,
    remove specks, sew across short gaps).
27. **Remove overlaps**: nothing sewn under a fill that covers it.
28. **Split across hoops** (multi-hooping) with registration marks.
29. **Density map** view and needle points view.
30. **Sewing order numbers** on the canvas, first and last stitch markers.

## F. Lettering
31. **Text tool** with built-in open-licence fonts and size ranges, then TrueType fonts (opentype.js).
32. **Text on an arc**, monograms.

## G. Images
33. **Image trace** (PNG, JPEG, WebP): colours, detail, speck size, remove background, snap to threads, then
    confirm each region's stitch.
34. **Photo stitch** (later; low priority).

## H. Threads and files
35. **Thread palettes**: Brother, Janome, own palettes, thread kits; Madeira, Isacord, Robison-Anton after a
    licence check; Threads panel (sewing order or by colour).
36. **More formats**: U01, XXX, PEN.
37. **Stitch-file fixes**: merge short stitches, add final trim and locks, delete and reorder colour blocks.
38. **Save and open projects**, autosave, offline install.
39. **Stitch-out video / GIF**.

## I. Machines
40. **Your own machines and hoops**; run-time calibration from one timed run.
41. **Send to machine** where an open protocol exists (Brother Skitch over Bluetooth, as ZigZag does).

Left out on purpose: one-click auto-digitizing (experienced embroiderers reject it; image trace is guided instead)
and an AI assistant (the main embroidery forum bans AI-built tools; it would cost trust).
