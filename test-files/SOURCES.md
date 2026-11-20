# Test files

From Embroidermodder (https://github.com/Embroidermodder/Embroidermodder, zlib licence), downloaded 2026-09-29/30
for the American Dream Network site's file reader and copied here:

- `Star.DST` (test/Star.DST), `shamrockin.dst` (data/samples/shamrockin.dst): Tajima.
- `Star.pes`, `Star.JEF`, `Star.EXP`: the same star as Brother, Janome and Melco files (test/).
- `Embroidermodder.PES`, `Embroidermodder.EXP`: lettering (test/).

Written by pyembroidery 1.5.1 (MIT) for this project, 2026-11-20, so the U01 and XXX readers are checked against
files we did not write: `Star.u01` (Barudan) and `Star.xxx` (Singer), from `Star.DST` with two threads (#000000,
#ff2020) added, by `pyembroidery.write(pattern, path)`.

Expected readings are pyembroidery 1.5.1's, in `tests/expected/reference.json`.
