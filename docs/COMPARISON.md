# How Embroidery Table compares

Embroidery Table makes and checks machine embroidery files in the
browser. It does not drive a machine. This page says what was
measured against what, and what was not. The full market research,
with prices and sources, is in RESEARCH.md (section c).

## Measured here

| Against | Kind | Result |
|---|---|---|
| pyembroidery 1.5.1 (MIT) | Open-source file reader and writer | On the nine test files, every command and colour reads the same. 42 of 42 file × format pairs that we wrote read the same in pyembroidery, plus 20 of 20 for U01 and XXX. |
| ZigZag 0.1.6 (Apache-2.0) | Free digitizer, same SVG art | Fewer stitches on 5 of 6 designs. Cuts equal or fewer on all 6 (e.g. plate with 5 holes: 1 against 6). Thread layers within 0.5 of ZigZag's. See BENCHMARK.md and the README table. |

## Not measured

- **Paid digitizers:** Hatch, Wilcom EmbroideryStudio, Brother
  PE-Design, Embrilliance, Ricoma Chroma, Pulse and Melco
  DesignShop. They are Windows-only or dealer-sold, and none was run
  here. No head-to-head number exists.
- **Ink/Stitch:** it is GPL-3.0. It was read for ideas only, never
  copied, and it was not run against this tool.
- **Browser tools:** Ember, Boldbobbin, DADE and StitchConsole. Not
  run.
- **Sew-outs:** nothing has been sewn on a machine yet.

## What Embroidery Table does that most of these do not

- Free, in the browser, on any computer, with nothing uploaded.
- Machine files with no sign-in and no paywall.
- A pre-flight check on any customer's stitch file: ready, needs
  edits, or re-digitize, with each fault ringed.
- 49 machine profiles, which write trims the way each machine
  expects.
- A job sheet with needles, threads, hoop and run time.

## What the paid programs do that Embroidery Table does not

- Auto-digitizing from a photo or a bitmap (Embroidery Table needs
  SVG art).
- Built-in lettering fonts.
- Multi-hooping, and thread-brand charts.
- Years of sew-outs behind their default values.
