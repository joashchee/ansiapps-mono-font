#!/usr/bin/env python3
"""One-off: write data/unicode-names.json (code point -> Unicode name) and
data/cp437.json from Python's unicodedata. Facts, not artwork. Run by hand;
the build itself never runs Python and needs no network."""
import json, unicodedata, sys
ranges = [(0x20,0x7E),(0xA0,0x24F),(0x2B0,0x2FF),(0x300,0x36F),(0x370,0x3FF),(0x400,0x52F),(0x590,0x5FF),
          (0x1E00,0x1EFF),(0x2000,0x206F),(0x2070,0x209F),(0x20A0,0x20CF),(0x2100,0x214F),(0x2150,0x218F),
          (0x2190,0x21FF),(0x2200,0x22FF),(0x2300,0x23FF),(0x2400,0x243F),(0x2460,0x24FF),(0x2500,0x257F),
          (0x2580,0x259F),(0x25A0,0x25FF),(0x2600,0x26FF),(0x2700,0x27BF),(0x2800,0x28FF),(0x2B00,0x2BFF),
          (0xFB00,0xFB06),(0x1FB00,0x1FBFF)]
names = {}
for a,b in ranges:
    for cp in range(a,b+1):
        try: names[cp] = unicodedata.name(chr(cp))
        except ValueError: pass
json.dump({"unicode_version": unicodedata.unidata_version, "names": {f"{k:04X}":v for k,v in names.items()}},
          open("data/unicode-names.json","w"), indent=0, sort_keys=True)
cp = {b: ord(bytes([b]).decode("cp437")) for b in range(256)}
json.dump({f"{b:02X}": f"{u:04X}" for b,u in cp.items()}, open("data/cp437.json","w"), indent=0, sort_keys=True)
print(len(names), "names, unicode", unicodedata.unidata_version)
