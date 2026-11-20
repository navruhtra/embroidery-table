"""Referee: pyembroidery (MIT) reads an embroidery file and prints its commands as JSON.

Usage: python3 -I benchmark/referee.py FILE [FILE...]
Output per file: {"stitches": [[x, y, cmd], ...], "threads": ["#rrggbb", ...]} with pyembroidery's commands
(0 stitch, 1 jump, 2 trim, 3 stop, 4 end, 5 colour change) in 0.1 mm, y down.
"""
import json, sys
import pyembroidery

out = {}
for path in sys.argv[1:]:
    p = pyembroidery.read(path)
    out[path] = {
        "stitches": [[int(round(s[0])), int(round(s[1])), s[2] & 0xFF] for s in p.stitches],
        "threads": ["#%06x" % (t.color & 0xFFFFFF) for t in p.threadlist],
    }
json.dump(out, sys.stdout)
