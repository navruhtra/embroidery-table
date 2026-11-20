# Embroidery Table: machine facts for file writing, pre-flight and estimates

Research date: 20 November 2026. Web research only; no code or repository was changed.
Companion data: `src/engine/machines.data.js` (49 profiles).

## How to read this

- **Confirmed** means I read it in a manufacturer manual or spec sheet during this pass. The strongest sources were four documents read in full text: the Brother PR680W operation manual, the Tajima TMAR-KC/VC operation manual, Brother's online home-machine manual (888-P5x) and a Chinese-controller manual (Halo-100).
- **Unconfirmed** means the number comes from a dealer page, a blog, a search summary or general knowledge. Every such value is flagged in the tables and in each profile's `notes` and `confidence`.
- Many manufacturer pages blocked our fetcher (Melco support, Janome, ManualOwl, several dealer pages). Section (f) lists what could not be opened.
- Confidence levels: high = manufacturer document read; medium = manufacturer page summary, dealer spec sheet, or a sibling model's manual; low = blog, single source, or memory.

## Seven findings that change how we write files and estimate

1. **DST trims are a machine setting, and the defaults differ.** Brother PR: 3 consecutive jumps, adjustable 1-8, on by default (confirmed). Tajima: "Jump Convert", off or 1-9 (confirmed; default not stated). Melco software: 2 jumps (medium). Chinese controllers: range 1-12 but the **default is "Always Jump", which never trims** (confirmed for one panel). Our writer should emit a fixed, stated number of jumps per trim, and the report should print that number as a machine setting to check.
2. **Long travel moves create false trims.** DST moves are capped at 12.1 mm, so a 40 mm travel is four jump records. Any machine set to 3 will trim there whether we meant it or not. The estimator must count trims the way the target machine will, not the way the design intended.
3. **DST has no needle information, so every commercial machine needs a needle sequence keyed in.** Chinese controllers convert stop codes to colour changes by default (confirmed). Older Barudan panels are reported to program colours "off by one". The production report should print the colour order as a numbered needle plan.
4. **Brother's limits are exact and checkable:** 500,000 stitches and 127 colour changes per PES, pattern no larger than the frame, FAT32 stick, no PC-made folders on the PR's own drive, plain ASCII file names (confirmed).
5. **Bernina wants three files, not one:** `.EXP` + `.INF` (colours) + `.BMP` (preview) with the same base name. A bare EXP loads with wrong colours (confirmed by OESD).
6. **Machines split or reject long stitches differently.** Tajima "Auto Jump" splits anything over a set 2.0-9.9 mm; Chinese controllers jump at 12 mm by default; Barudan and SWF state a 0.1-12.7 mm stitch range; Melco says stitch length is limited only by the hoop. The format limit (DST 12.1 mm, EXP/JEF 12.7 mm) is the binding rule for our writer.
7. **Cap speed is lower and published only by some makers:** Melco 1,200 (vs 1,500 flat), Barudan 1,000 (vs 1,300), ZSK 1,000 (vs 1,200), Tajima TMAR 1,000 (vs 1,100), Happy 850 (vs 1,000), Brother PR 600 (vs 1,000). Use a cap-specific speed in estimates.

## (a) Summary table per model

"Write" is the format our engine should output (from the five it writes). "Max stitch mm" is the limit we should enforce: mostly the format's record limit, not a stated machine limit. "?" means unknown. Trims: "command" means the format carries a trim code the machine obeys; "jumps (n)" means the machine trims after n consecutive jump records.

| Model | Class | Needles | Max spm (cap) | Reads | Write | Largest field mm; cap | Max stitch mm | Transfer | Trims | Conf. (formats / speed) |
|---|---|---|---|---|---|---|---|---|---|---|
| Brother SE2000 / PE900 / SE1900 / PE800 (5x7 single-needle family) | home | 1 | 850 | PES, PHC, DST, PEN | PES | 130x180 | ? | USB flash drive; Wireless LAN on W-models | command | high / high |
| Brother SE700 / SE630 / PE545 / PE535 (4x4 single-needle family) | home | 1 | ? | PES, PHC, DST | PES | 100x100 | ? | USB flash drive; Wireless LAN on SE700 / PE545 / SE630 via Artspira | command | medium / low |
| Brother NQ1700E / NQ3550W / NS1750D / NS2850D (6x10 family) | home | 1 | 850 | PES, PHC, DST, PEN | PES | 160x260 | ? | USB flash drive; Wireless LAN on current W-models | command | medium / low |
| Brother Stellaire Innov-is XJ2 / XE2 | home | 1 | 1050 | PES, PHC, PHX, DST, PEN | PES | 240x360 | ? | USB flash drive; Wireless LAN | command | medium / low |
| Brother Luminaire 3 Innov-is XP3 (also XP1 / XP2) | home | 1 | 1050 | PES, PHC, PHX, DST, PEN | PES | 272x408 | ? | USB flash drive; SD card; Wireless LAN | command | medium / high |
| Brother Skitch PP1 | home | 1 | 400 | PES, PHC, PHX, DST | PES | 100x100 | ? | Wireless only, through the Artspira app | none | high / low |
| Brother PR1X / PRS100 (single-needle free-arm) | home | 1 | 1000 | PES, PHC, PHX, DST, PEN | PES | 300x200; cap 130x60 | ? | USB flash drive; Wireless LAN on PR1X | command; DST: 3 jumps | medium / low |
| Brother PR680W (also PR670E; same rules on PR655 / PR650e / PR620) | multi-needle | 6 | 1000 (600) | PES, PHC, PHX, DST, PEN | PES | 300x200; cap 130x60 | ? | USB flash drive in the root; USB cable to Windows PC; Wireless LAN 802.11 b/g/n 2.4 GHz | command; DST: 3 jumps | high / high |
| Brother Entrepreneur Pro X PR1055X (also PR1050X / PR1000e) | multi-needle | 10 | 1000 (600) | PES, PHC, PHX, DST, PEN | PES | 360x200; cap 360x60 | ? | USB flash drive; USB cable to Windows PC; Wireless LAN | command; DST: 3 jumps | medium / medium |
| Baby Lock Solaris Vision / Altair 2 / Aurora / Vesta and other Brother-built home models | home | 1 | 1050 | PES, PHC, PHX, DST | PES | 272x408 | ? | USB flash drive; Wireless LAN | command | medium / low |
| Baby Lock Alliance (BNAL) single-needle free-arm | home | 1 | 1000 | PES, PHC, DST | PES | 200x200; cap 130x60 | ? | USB flash drive; USB cable to PC | command; DST: 3 jumps | low / low |
| Baby Lock Valiant BMV10 (also Venture BMVT10) | multi-needle | 10 | 1000 (600) | PES, PHC, PHX, DST | PES | 360x360; cap 360x60 | ? | USB flash drive; USB cable to PC; Palette 'command center' link for up to 4 machines | command; DST: 3 jumps | medium / high |
| Baby Lock Array BNAR6 (6-needle) | multi-needle | 6 | 1000 (600) | PES, PHC, PHX, DST | PES | 200x300; cap 130x60 | ? | USB flash drive; Wireless LAN; USB cable to PC | command; DST: 3 jumps | low / low |
| Janome Memory Craft 550E / 550E LE | home | 1 | 860 | JEF, JEF+, JPX, DST | JEF | 200x360 | 12.7 | USB flash drive formatted by the machine; USB cable 'Direct PC Link' | jumps (count ?) | high / high |
| Janome Memory Craft 500E (also 400E) | home | 1 | 860 | JEF, JEF+, JPX, DST | JEF | 200x280 | 12.7 | USB flash drive formatted by the machine; USB cable 'Direct PC Link' | jumps (count ?) | medium / medium |
| Janome MB-7 (also MB-7e) | multi-needle | 7 | 800 | JEF, JEF+, DST | JEF | 240x200 | 12.7 | USB flash drive; USB cable to PC | jumps (count ?) | high / high |
| Janome MB-4S / MB-4Se (4-needle) | multi-needle | 4 | 800 | JEF, JEF+, DST | JEF | 240x200 | 12.7 | USB flash drive; USB cable to PC | jumps (count ?) | medium / low |
| Elna eXpressive 830L / 850 / 860 (Janome-built) | home | 1 | 860 | JEF, JEF+, DST | JEF | 200x280 | 12.7 | USB flash drive formatted by the machine; USB cable 'Direct PC Link' | jumps (count ?) | medium / low |
| Bernina 7 Series (735 / 770 QE PLUS / 790 PLUS / 790 PRO) | home | 1 | 1000 | EXP, DST, PES, PEC, JEF, SEW, PCS, XXX | EXP | 260x400 | 12.7 | USB stick, FAT32; WiFi transfer from BERNINA Embroidery Software 9 on PRO / WiFi models; USB cable from software on older artista models | command | medium / low |
| Bernina 5 Series (535 / 570 QE / 590) | home | 1 | ? | EXP, DST, PES, PEC, JEF, SEW, PCS, XXX | EXP | 210x400 | 12.7 | USB stick, FAT32; WiFi transfer from BERNINA Embroidery Software 9 on PRO / WiFi models; USB cable from software on older artista models | command | medium / low |
| Bernina 880 PLUS / 990 | home | 1 | ? | EXP, DST, PES, PEC, JEF, SEW, PCS, XXX | EXP | 260x400 | 12.7 | USB stick, FAT32; WiFi transfer from BERNINA Embroidery Software 9 on PRO / WiFi models; USB cable from software on older artista models | command | medium / low |
| Bernina E 16 PRO (Melco-built) | multi-needle | 16 | 1400 | EXP, DST, PES, PEC, JEF, SEW, PCS, XXX | DST | 400x350; cap 360x82 | 12.1 | USB stick; Network link of several machines | jumps (count ?) | medium / high |
| Husqvarna Viking Designer Epic 2 / Epic 3 (also Designer Ruby 90, Sapphire 85) | home | 1 | ? | VP3, VP4, VIP, HUS, SHV, DHV, PES, PEC, PCS, XXX, SEW, JEF, EXP, 10o, DST | VP3 | 450x450 | ? | USB stick; WiFi with mySewnet cloud account; mySewnet 'Send to machine' from software | command | medium / low |
| Pfaff creative icon 2 (also creative ambition / expression 720 with unit) | home | 1 | ? | VP3, VP4, VIP, HUS, SHV, DHV, PES, PEC, PCS, XXX, SEW, JEF, EXP, 10o, DST | VP3 | 360x350 | ? | USB stick; WiFi with mySewnet cloud account | command | medium / low |
| Singer SE9180 / SE9185 | home | 1 | 700 | VP3, DST, PES | VP3 | 240x150 | ? | WiFi with mySewnet account; USB stick | command | medium / low |
| Singer Legacy SE300 / SE340 | home | 1 | 700 | XXX, DST | DST | 260x150 | 12.1 | USB stick | none | low / low |
| Singer Futura XL-400 / XL-420 / XL-550 / XL-580 | home | 1 | 600 | FHE, XXX, DST, PES, JEF, HUS, EXP | DST | 250x150 | 12.1 | USB cable tethered to a PC running Futura software; the machine has no stand-alone design loading | none | low / low |
| Ricoma EM-1010 (also Creator EM-1010) | multi-needle | 10 | 1000 | DST, DSB | DST | 310x210; cap ?x? | 12.1 | USB memory stick; Network-ready | jumps (count ?) | medium / high |
| Ricoma MT-1501 / Marquee 1501 (also MT-1502 two-head) | commercial | 15 | 1200 | DST, DSB, TBF | DST | 500x360; cap ?x? | 12.1 | USB; LAN / Wi-Fi on newer panels | jumps (count ?) | medium / high |
| Ricoma TC-1501 (also RCM-1501TC-7S) | commercial | 15 | 1200 | DST, DSB, TBF | DST | 520x350; cap ?x? | 12.1 | USB; LAN | jumps (count ?) | medium / high |
| Ricoma CHT2 series multi-head (CHT2-1502 to 1508) | commercial | 15 | 1000 | DST, DSB, TBF | DST | 500x450 | 12.1 | USB; LAN | jumps (count ?) | low / low |
| Melco EMT16X (also EMT16 Plus) | commercial | 16 | 1500 (1200) | OFM, EXP, CND, DST | DST | 500x430; cap 152x70 | 12.1 | Ethernet to a Windows PC running Melco OS | jumps (2) | medium / high |
| Melco Summit | commercial | 16 | 1500 (1200) | OFM, EXP, CND, DST | DST | 400x410; cap 360x82 | 12.1 | Ethernet to a Windows PC running Melco OS | jumps (2) | medium / low |
| Melco Amaya XT / XTS and Bravo | commercial | 16 | 1500 (1200) | OFM, EXP, CND, DST | DST | 410x390; cap 360x82 | 12.1 | Ethernet to a Windows PC running Melco OS | jumps (2) | medium / medium |
| Tajima TMEZ-SC1501 (also TMEZ-KC multi-head) | commercial | 15 | 1200 (1000) | DST, TBF, TCF, DSB, DSZ | DST | 360x500; cap 360x75 | 12.1 | USB memory; LAN port with DG/ML by Pulse or Sidekick | jumps (3) | medium / high |
| Tajima TMBR2-SC1501 / TMBP-SC1501 (Hirsch single-head) | commercial | 15 | 1200 (1000) | DST, TBF, TCF, DSB, DSZ | DST | 360x500; cap 360x76 | 12.1 | USB memory; LAN port with DG/ML by Pulse or Sidekick | jumps (3) | medium / medium |
| Tajima TMAR-KC / TMAR-VC multi-head (Type 2) | commercial | 15 | 1100 (1000) | DST, TBF, TCF | DST | 360x450; cap 360x75 | 12.1 | USB memory; LAN port with DG/ML by Pulse or Sidekick | jumps (3) | high / high |
| Tajima SAI MDP-S0801C (200x300)S | multi-needle | 8 | 800 | DST, TCF, TBF | DST | 300x200; cap ?x75 | 12.1 | USB memory; LAN to Tajima Writer PLUS on a Windows PC | jumps (3) | medium / high |
| Tajima Legacy TME-DC / TMEG / TMFX / TFMX / NEO (TEJT-C) with floppy or early USB | commercial | ? | 1000 | DST, DSB, DSZ | DST | ?; cap 360x78 | 12.1 | 3.5 in floppy; USB floppy emulator retrofits; USB memory on TFMX-era panels | jumps (3) | low / low |
| Barudan BEKT-S1501CBIII (Pro3 / K-series; also BEKY, BEKS multi-head) | commercial | 15 | 1300 (1000) | U01, DSB, DST | DST | 360x500; cap 360x79 | 12.7 | 2 USB ports; LAN | jumps (count ?) | medium / medium |
| Barudan Legacy BENT / BEVT / BEXS / BEMS (Automat panel, CF card or floppy) | commercial | ? | 1000 | U01, DSB, DST | DST | ? | 12.1 | CompactFlash card; Floppy on older units; Serial | jumps (count ?) | low / low |
| ZSK Sprint 8 (also Sprint 7 / 7XL, Racer) | commercial | 18 | 1200 (1000) | Z00, DST, DSB, DSZ | DST | 460x310; cap 360x70 | 12.1 | 3 USB ports; LAN; USB bar-code reader to pull designs from the network | jumps (count ?) | low / high |
| Happy Japan HCS3-1201 Voyager (also HCH-701 Journey, 7 needles) | multi-needle | 12 | 1000 (850) | TAP, DST | DST | 290x285; cap ?x? | 12.1 | USB flash drive; LAN / serial to Happy Link software | jumps (count ?) | medium / medium |
| Happy Japan HCD3-1501 / HCR3 multi-head | commercial | 15 | 1200 (1000) | TAP, DST, DSB, DSZ, FDR, EXP, ZSK, DAT | DST | 520x400 | 12.1 | USB flash drive ports; LAN to Happy Link | jumps (count ?) | low / low |
| SWF KX-T1501 (also K-UH1506 and other K-series) | commercial | 15 | 1200 | DST, DSB, SST | DST | 450x440; cap 360x75 | 12.7 | USB; LAN and Wi-Fi | jumps (count ?) | low / high |
| SWF MAS-12 (also MAS-15) | multi-needle | 12 | 1000 | DST, DSB | DST | 460x300 | 12.1 | USB; Wi-Fi | jumps (count ?) | low / medium |
| Avance 1501C (also 1201C) | commercial | 15 | 1200 | DST, DSB | DST | 560x360; cap ?x? | 12.1 | USB port; Wi-Fi | jumps (3) | medium / high |
| Fortever FT-1501 class single-head (15 needles) | commercial | 15 | 1200 | DST, DSB | DST | 500x400 | 12.1 | USB; Wi-Fi / LAN on newer Dahao panels | jumps (3) | low / low |
| Generic 12-15 needle single-head with BECS-type panel | commercial | 15 | 1200 | DST, DSB, U01, DSZ | DST | 500x400 | 12.1 | USB flash drive; Wi-Fi / LAN on newer panels | jumps (3) | high / high |

Hoop lists with every size are in the JSON (`hoops`). Cap frames carry `cap: true`.

## (b) Each brand's file and transfer notes

### Brother (home, PR multi-needle) and Baby Lock

**Formats (confirmed).** PR680W manual: `.pes .phc .phx .dst .pen`. Home manual (888-P5x): `.pes .phc .dst .pen`. `.phc`/`.phx` are the machine's own save formats (a file saved at the machine is renamed to `.phx` on the PR680W and `.phc` on home models). `.pen` is Brother's purchased-design format. Third-party data "may cause this machine to malfunction" is Brother's standing warning.

**Limits (confirmed, PR680W).** `.pes` up to 500,000 stitches and 127 colour changes; pattern up to 300 x 200 mm; 10 MB memory. Error 58 says data over 500,000 stitches cannot be displayed. The home manual gives 500,000 stitches per pattern and 2 MB or 20 patterns of memory; it gives no colour limit.

**DST handling (confirmed, PR680W; the same text is in the PR620, PR650, PR655, PR670E and PR1000 manuals).**
- DST shows "our default thread color sequence"; the operator reassigns colours.
- The "DST" setting converts N sequential jump codes to a trim. N is 1-8. Factory setting: ON, N = 3. "You need to set the jump number same as the number that was used when the particular Tajima data was created."
- With N = 3, two sequential jumps are sewn as a feed stitch, not trimmed.
- Jump-trim length cannot be set for DST. For PES, jump stitches are trimmed by length; the home manual gives 5-50 mm in 5 mm steps.
- "Short Stitch Delete" removes stitches below a set 0-1 mm.

**Speed (confirmed).** PR680W: 400-1,000 spm; "depending on the embroidery frame, maximum is 600" (cap frame); 400 spm advised for weak threads. Home 5x7 family: 850 spm. Luminaire XP3: 1,050 spm.

**Hoops (confirmed, PR680W manual, mm W x H).** 300x200, 180x130, 100x100, 60x40; optional quilt 200x200, border 300x100, sleeve 70x200, round 160/130/100, clamp S 45x24, clamp M 100x100, compact 70x41 / 50x50 / 44x38 / 33x75, cylinder 90x80, magnetic sash 360x200 (300x200 usable), cap frame 130x60, flat-brim cap frame 130x60. PR1055X adds 360x200 and the wide cap frame 360x60 (Brother Canada).

**Transfer (confirmed).**
- USB flash drive. Home models: Type A, FAT32, 32 GB or less recommended.
- PR over USB cable: the machine mounts as "Removable Disk"; do not create folders there. Windows 8.1 and 10 are the listed systems.
- Wireless LAN: 802.11 b/g/n, 2.4 GHz only, no WPA/WPA2 Enterprise.
- Link (PE-DESIGN to PR): PES and PEN only.
- File and folder names: letters, digits, hyphen, underscore recommended.
- Artspira import (Artspira+): PES, PHC, PHX, DST; 10 MB cap; rejects multi-position, jumbo and custom-size patterns. Skitch PP1 works only through Artspira.

**Software.** PE-DESIGN 11 (Windows), Design Database Transfer (Windows), Artspira (iOS/Android), My Stitch Monitor. Baby Lock: Palette (PE-DESIGN rebrand), IQ Intuition apps.

**Docs.**
- PR680W manual: https://download.brother.com/welcome/doch102285/884t23_om01en.pdf
- Home manual, specifications: https://support.brother.com/g/s/hf/htmldoc/hsm/om/888p5x/en/10_01.html
- Home manual, jump trim: https://support.brother.com/g/s/hf/htmldoc/hsm/om/888p5x/en/07_03_07.html
- Luminaire XP3 embroidery manual: https://download.brother.com/welcome/doch102491/xp3_omemb01usca_en.pdf
- PR1X manual (882-T52): https://download.brother.com/welcome/doch102803/882t52_om01eu_en.pdf
- PR1055X spec sheet: https://www.sewingmachinesplus.com/media/products/Brother/pr1055x/specs.pdf
- PR1055X manual exists (884-T15) at https://www.manualowl.com/m/Brother%20International/PR1055X/Manual/606125 but returned 403.
- Artspira import rules: https://support.brother.com/g/s/hf/mobileapp_info/artspira/plan/func1/en.html
- Baby Lock Valiant sheet: https://stonybrooksewandvac.com/wp-content/uploads/2019/05/valiant_spec_web.pdf

Confidence: high for PR680W and the home family's file rules; medium for PR1055X, Valiant and Luminaire format lists (inferred from siblings); low for Stellaire, NQ, Alliance and Array details.

### Janome and Elna

- **Formats.** MB-7: `.jef+ .jef .dst` (Janome info sheet, confirmed). MC550E: `.JEF .JEF+ .JPX .DST` (dealer copy of the spec sheet); Janome's US page lists JEF/JEF+/JPX only. JEF+ is the machine-editable variant; JPX carries a background image (AcuFil / Cutwork).
- **Limits.** MC550E: 200,000 stitches per design, 4 MB memory, 400-860 spm. MB-7: 800 spm. JEF records are one signed byte per axis, so 12.7 mm per move.
- **Hoops (mm).** MC550E: RE36b 200x360, SQ20b 200x200, RE20b 140x200, SQ14b 140x140; optional RE28b 200x280, RE10b 100x40. MB-7: M1 240x200 (9.4 x 7.9 in; retailers say 238x200), M2 126x110, M3 50x50; takes Tajima-type hoops.
- **Transfer.** USB stick formatted in the machine, which creates an `EMB` folder (with `Embf` inside on most models); designs outside it are not listed. Third-party guides report trouble above 4 GB (unconfirmed). "Direct PC Link" by USB cable.
- **Trims.** MB-7 lists "programmable jump thread trimming", so trimming on jumps is a machine setting. The count is unconfirmed.
- **Software.** Artistic Digitizer (Windows and macOS), Embroidery Editor (Windows), AcuStitch, AcuDesign app, Digitizer MBX.
- **Docs.** MB-7 sheet: https://janome.com/wp-content/uploads/2024/01/mb7-info-sheet.pdf . MC550E sheet: https://www.thesewingstudio.co.uk/cdn/shop/files/janome-MC550e-specification.pdf . Janome's USB-format guides and format page exist but returned 403: https://www.janome.com/wp-content/uploads/2024/10/formatting-your-usb-stick-for-first-time-use-550e.pdf and https://www.janome.com/create-learn/janome-embroidery-formats/ .

Confidence: high for MB-7 and MC550E headline specs; low for trim behaviour, MB-4S and Elna.

### Bernina (5, 7, 8 series, 990, E 16 PRO)

- **Formats.** OESD: the B990, 830, 7-series and 580 "need the EXP format". A "BERNINA USB EXP" is three files: `.EXP` (stitches), `.INF` (thread colours), `.BMP` (preview). A plain Melco EXP has no colours. Bernina's site lists EXP, DST, PES, PEC, JEF, SEW, PCS, XXX as readable (search summary). ART is a software format; current machines do not need it.
- **USB.** FAT32 is required (Bernina staff reply on WeAllSew). Small sticks (2-16 GB) are advised. Firmware updates also need an empty FAT32 stick. macOS "._" files appear as broken designs.
- **WiFi.** 790 PRO and other PRO models take designs from BERNINA Embroidery Software 9 over WiFi.
- **Hoops (mm, unconfirmed).** Small 72x50, Medium 100x130, Large Oval 145x255, Midi 165x265, Maxi 210x400, Jumbo 260x400.
- **E 16 PRO.** 16 needles and 1,400 spm (Bernina page). Built by Melco. Field size conflicts across sources; cap field 360x82 mm from one retailer.
- **Software.** BERNINA Embroidery Software 9 (Windows only), ARTlink (free, Windows), Toolbox (Windows/macOS), CutWork.
- **Docs.** https://support.oesd.com/article/64-how-do-i-use-exp-format-with-my-bernina-machine , https://weallsew.com/saving-and-sending-designs-to-your-embroidery-machine/ , https://www.bernina.com/b790pro , https://bernina.com/en-US/E16-us . Bernina's software help pages for machine files returned 404.

Confidence: high for the three-file rule and FAT32; medium for the reader list; low for hoops and speeds.

### Husqvarna Viking, Pfaff and Singer (SVP Worldwide, mySewnet)

- **Formats.** mySewnet software loads and exports VP4, VP3, VIP, HUS, SHV, PEC, PES (versions 2-11), XXX, JEF, SEW, EXP, PCS, DST and Toyota 10* (confirmed, mySewnet help). Machines are VP3-native. The Designer Epic guide's "File Formats" section lists the machine's readers; the PDF was corrupt, so the machine list in the JSON is from memory.
- **Hoops.** Designer Epic: Regal 465x260; optional Mega Turnable 450x450 (confirmed in search summaries). Others unconfirmed.
- **Transfer.** USB stick, or WiFi through a mySewnet cloud account.
- **Singer.** SE9180/SE9185 use mySewnet; Singer lists VP3, DST and PES. Futura models stitch only while tethered to PC software (from memory, unconfirmed).
- **Docs.** https://softwarehelp.mysewnet.com/MSM/120/Embroidery/Topics/File_Formats.htm ; Epic manual (corrupt download): https://www.sewingmachinesplus.com/media/products/viking/designer-epic/manual.pdf ; https://www.singer.com/se9180-sewing-and-embroidery-machine .

Confidence: high for the software's format list; medium for VP3 as the write target; low for speeds, Pfaff hoops and all Singer details.

### Ricoma

- **Confirmed (EM-1010 brochure).** 10 needles, 1,000 spm, 310x210 mm, 20,000,000 stitches or 200 designs, USB stick, 7 in panel, 220-degree cap system, network-ready.
- **Medium.** MT-1501: 15 needles, 1,200 spm, 500x360 mm. TC-1501: 1,200 spm, 520x350 mm, "DST, DSB, TBF and more", up to 1,000 colour changes; the page contradicts itself on memory.
- **Chroma.** The Chroma quick reference (Ricoma support) lists open/save formats including Tajima DST/DSB/DSZ, Melco EXP, Barudan DAT/U01, Toyota 10o, Happy TAP, plus a "Send to machine" function and a machine tab that sets "the tolerance for jumps and trim". Activation is by serial number online, or with a site key offline.
- **Not found.** Trim-on-jump parameter, cap speed, hoop list, USB limits. No operation manual could be opened.
- **Docs.** https://cdn.shopify.com/s/files/1/0222/3324/files/Ricoma_EM-1010_Brochure.pdf , https://support.ricoma.com/hc/en-us/article_attachments/38055008813587 (Chroma guide), https://www.manualslib.com/brand/ricoma (manuals exist; not read).

Confidence: high for EM-1010 headline specs; low for everything about file handling.

### Melco (EMT16X, Summit, Amaya, Bravo)

- **Confirmed (EMT16X brochure).** 16 needles; 500x430 mm maximum field, 400x410 mm with the XL hoop; wide-angle cap frame 360x82 mm (270 degrees); conventional cap frame 152x70 mm; 300-1,500 spm flats, 300-1,200 spm caps; Ethernet.
- **Control.** Melco machines run from Melco OS on a Windows PC over Ethernet. Melco's requirements document lists Windows 10 and 11, local admin rights, and a dedicated Ethernet adapter (medium: read as a search summary).
- **Formats.** OFM is the preferred type; EXP is Melco's expanded format; DST also loads (Wilcom and Melco pages). The full list is in Melco's "Supported File Types" article (403).
- **Trims.** For expanded files Melco software treats consecutive jumps as a trim; the default is 2 (search summary of Melco's article). The Bravo manual says stitch length is "only limited by hoop size".
- **Docs.** https://www.gpisupplies.com/cdn/shop/files/EMT16X-Brochure-web-1.pdf , https://www.melco-service.com/docs/BRAVO_Tech_Manual.pdf , https://melco.zendesk.com/hc/en-us/articles/360018337572-Supported-File-Types (403), https://melco.zendesk.com/hc/en-us/articles/11964093610765-Adjusting-Jump-Stitches-for-Trim (403), https://cdn.shopify.com/s/files/1/0364/3611/5594/files/DesignShop-v12-System-Requirements.pdf .

Confidence: high for EMT16X fields and speeds; medium for the 2-jump default and Windows needs; low for Summit and Amaya specifics.

### Tajima (TMEZ, TMBR, TMBP, TMAR, SAI, legacy)

**Confirmed from the TMAR-KC/VC manual (October 2017):**
- Save and load formats: T = DST (ternary), T2 = TBF (binary) with companion `.CT0` (colour-change sequence, start position) and `.DGF` (thumbnail), T3 = TCF (one file bundling TBF, CT0, DGF and CT1 presser-foot settings).
- Machine memory 40,000,000 stitches. File names up to 20 characters when writing; design name 8 characters. USB folders are supported.
- **Jump Convert:** "trim thread and move the frame to next stitch when jump codes continue more than the set times". Range: No, or Yes 1-9. The manual's example sets 6. The factory default is not stated.
- **Auto Jump:** stitches longer than a set 2.0-9.9 mm are sewn as jumps, split (A) or batch (B).
- **Jump Code Combine:** feeds consecutive jumps in one frame move.
- **Auto Color Change** uses the needle bar selection keyed in at the panel; with it off the machine stops at each colour-change code.
- LAN input needs DG/ML by Pulse (or Sidekick). Writing designs to USB needs a password.
- Cap frame mode can rotate the design 180 degrees at the panel.
- Speed: 1,100 rpm maximum; wide cap frame 1,000 rpm (900 rpm at +4 mm) per the Type 2 brochure.

**Other models.** TMEZ-SC1501: 15 needles, 1,200 rpm (Tajima), 360x500 mm (dealers). TMBP-SC1501: cap area 3 x 14.2 in (Hirsch listing). Tajima's frame page: cap frame up to 360 mm wide, 270 degrees. SAI: 8 needles, 800 spm, 200x300 mm, ".dst, .tcf etc.", Writer PLUS over network (Windows 7 or later, 64-bit only).

**Legacy.** TFMX and NEO manuals list Jump Convert and Jump Code Combination. Floppy drives and USB floppy emulators are common on older heads (unconfirmed details). DSB and DSZ reading was not seen in the manual text.

**Docs.**
- TMAR manual: https://silmaq.com.br/wp-content/uploads/downloads/MANUAIS/TAJIMA/Manual%20de%20Instru%C3%A7%C3%A3o/tmar-kc-tmar-vc-m-ar-20-e-2017-10.pdf
- TFMX-C manual: https://silmaq.com.br/wp-content/uploads/downloads/MANUAIS/TAJIMA/Manual%20de%20Instru%C3%A7%C3%A3o/tfmx-c-m-mx45-e-2017-07.pdf
- TMBR/TMBP manual (Portuguese, not read): https://silmaq.com.br/wp-content/uploads/downloads/MANUAIS/TAJIMA/Manual%20de%20Instru%C3%A7%C3%A3o/tmbr-tmbp-m-br-bp08-p_2018-01.pdf
- TMAR-KC Type 2 brochure: https://www.tajima.com/wp-content/uploads/2024/04/TMAR-KC_TYPE2_E.pdf
- SAI sheet: https://www.tajima.com/wp-content/uploads/2024/04/SAI_MDP-SC_E.pdf ; SAI manual (not read): https://issuu.com/ajssalesteam/docs/sai_manual
- TMEZ catalogue (text would not extract): https://cdn.shopify.com/s/files/1/0128/7162/files/TMEZ-SC_Catalogue.pdf

Confidence: high for TMAR file and trim behaviour; medium that TMEZ and TMBR behave the same; low for legacy floppy details.

### Barudan

- **Medium (retailer listing).** BEKT-S1501CBIII: 15 needles, 200-1,300 rpm tubular, 200-1,000 rpm cap, 360x500 mm, cap frame 79x360 mm, stitch length 0.1-12.7 mm, LAN, 2 USB, 100 memory locations, 70 million stitches.
- **Formats.** Native stitch file is FDR, written as `.U??` (usually `.U01`; FDR-3 is `.U03`), which holds needle numbers, trims and fast/slow codes. Wilcom lists FDR-3 `.U03` and `.DSB`, and saves into the Barudan LEM server watch folder. "FDR" as a file extension was not confirmed; the files are `.U??`.
- **Legacy (single blog).** Automat panels read DST from a CF card only inside a folder named `*.TFD`; some have a 60,000-stitch memory; colour programming starts with the second colour.
- **Docs.** https://wilcom.com/barudan , https://edutechwiki.unige.ch/en/Embroidery_format_U%3F%3F , manuals (not read): https://manualmachine.com/barudan/bevt/19718449-instruction-manual and https://www.manualslib.com/manual/2108650/Barudan-Bexs.html .

Confidence: medium for speeds and fields; low for file-handling rules.

### ZSK

- **Confirmed (ZSK page).** Sprint 8: 18 needles; 1,200 rpm tubular and border, 1,000 rpm cap; fields 460x310, tubular 400x300, cap 360x70 mm. T8 panel: about 80 million stitches, 3 USB, 1 RJ-45, Microsoft network protocols, USB bar-code reader support.
- **Not found.** ZSK does not publish its readable code list on the product page. `.Z00` (ZSK TC), DST, DSB and DSZ are unconfirmed. `.Z01` was not found in any source.
- **Docs.** https://www.zsk.de/en/embroidery-machines/sprint/sprint8.php , catalogue (not read): https://catalog.zsk.de/download/SPRINT%208%20-%20EN_online_10062021.pdf .

### Happy Japan

- **Medium.** HCS3-1201 Voyager: 12 needles, 1,000 spm flat, 850 spm cap, field about 290x285 mm.
- **Formats.** TAP is native; DST is the usual input. A third-party table gives the HCD3-1501 reader list as TAP, DST, DSB, DSZ, FDR, MEL, EXP, ZSK, DAT.
- **Docs.** Dealer page returned 404 on fetch: https://shop.coldesi.com/collections/happy-emb-machines/products/happyjapan-hcs3-1201-voyager-embroidery-machine-hcs3-1201 . HCR3 instruction book (not read): https://manualshive.com/en/manual/happyjapan/hcr3/596090 .

### SWF

- **Medium (US dealer).** KX-T1501: 15 needles, 1,200 spm, 520x360 mm, cap 360x75 mm, 40 million stitches, stitch length 0.1-12.7 mm, USB, LAN and Wi-Fi (SWNS). MAS-12: 12 needles, 1,000 spm.
- **Not found.** Readable formats and trim settings.
- **Docs.** https://signwarehouse.com/products/swf-kx-t1501-embroidery-machine .

### Avance, Fortever and Chinese generics

**Confirmed for one controller (Halo-100 manual, a "JD series" panel of the Dahao class):**
- Reads Tajima binary (DSB), Tajima ternary (DST), Barudan FDR and ZSK from USB, in the root or in directories.
- 1,200 rpm; 100,000,000 stitches memory; 4,000,000 stitches per pattern; stitch range 0.1-12.7 mm; 3,000 colour changes.
- "Convert Stop Code To Color": default Yes.
- "Long needle automatic jump stitch length": default 12 (range 0-12.8 mm).
- "Short needle automatic filter": 0-2 mm, default 0.
- **"Trim on jumps": range 1-12, default "Always Jump" (no trim).**
- "Lock Stitches Of Trim": 0-2, default 1.
- The colour-changing order (needle list) is typed in at the panel for each design.

**Avance 1501C (ColDesi page, confirmed).** 15 needles, 1,200 spm, 560x360 mm, 800 designs or 100 million stitches, USB, Wi-Fi, 270-degree cap frame, 0.1 mm minimum interval.

**Fortever.** No document found. Wilcom sells a "Dahao DHE" export add-on, so Dahao panels also accept a native DHE file.

**Docs.** https://www.echidnasewing.com.au/assets/images/Machines/Embroidery-Machines/Halo-100/Halo-100-OperationManual-V3.pdf , https://coldesi.com/avance-1501c-embroidery-machine , Dahao manuals index (pages 404 on fetch): https://manuals.plus/category/dahao .

Confidence: high that this class defaults to no trim on jumps for the panel read; medium that Dahao BECS panels match; low for Fortever.

### Cap-frame systems

| System | Sewing field mm (W x H) | Cap speed | Source | Confidence |
|---|---|---|---|---|
| Brother PR cap frame (PRCF, flat-brim) | 130 x 60 | 600 spm class | PR680W manual | High |
| Brother wide cap frame PRPCF1 (PR1000/PR1050X/PR1055X) | 360 x 60 | unconfirmed | Brother Canada | High (size) |
| Tajima wide cap frame | 360 x about 75 (TFMX manual: 360 x 78), 270 degrees | 1,000 rpm (TMAR Type 2) | Tajima pages, manual | Medium |
| Hirsch Tajima TMBP-SC1501 | about 360 x 76 (3 x 14.2 in) | unconfirmed | Impressions listing | Medium |
| Melco wide-angle / conventional | 360 x 82 / 152 x 70 | 1,200 spm | EMT16X brochure | High |
| Barudan | 360 x 79 (variant 360 x 86) | 1,000 rpm | Retailer, trade-fair sheet | Medium |
| ZSK Sprint 8 | 360 x 70 | 1,000 rpm | ZSK | High |
| SWF KX-T1501 | 360 x 75 | unconfirmed | Dealer | Medium |
| Ricoma EM-1010 | 220-degree system; size unconfirmed | unconfirmed | Brochure | Low |
| Avance 1501C | 270-degree; size unconfirmed | unconfirmed | ColDesi | Low |
| Tajima SAI | depth 75; width unconfirmed | unconfirmed | SAI sheet | Low |

Tajima's cap mode can rotate the design 180 degrees at the panel, so a file must not be pre-rotated for Tajima unless the shop turns that off. Other brands' handling is a test item.

## (c) Cross-brand compatibility: what to write, and what breaks

### What to write for each machine

| Target | Write | Extra rules |
|---|---|---|
| Brother and Baby Lock, home | PES, an old version (forum advice: v6 or earlier; exact versions per model unconfirmed) | Fit the model's largest frame exactly; under 500,000 stitches; ASCII name; FAT32 |
| Brother PR, Baby Lock multi-needle | PES | 127 colour changes or fewer; if the shop insists on DST, write 3 jumps per trim and print "DST setting: ON, 3" |
| Brother Skitch PP1 | PES | 100 x 100 mm; under 10 MB; user needs Artspira+ to import |
| Janome, Elna | JEF | Correct hoop code; 200,000 stitches or fewer on the 550E; tell the user to put it in `EMB/Embf` |
| Bernina home | EXP + INF + BMP, same base name | FAT32 stick; if we cannot write INF/BMP, say colours will be wrong |
| Husqvarna Viking, Pfaff, Singer SE9180 | VP3 | Keeps colours |
| Melco, Bernina E16 | DST (or EXP) | Colours are assigned in Melco OS; 2 jumps already trims |
| Tajima, Barudan, ZSK, Happy, SWF, Ricoma, Avance, Fortever, generics | DST | 8-character upper-case name; 3 jumps per trim; print the needle plan and the jump-count setting |

### DST header and record rules (format facts, medium-high confidence)

- Header is 512 bytes: `LA:` label (16 characters, name of 8 or fewer advised), `ST:` 7-digit stitch count (so 9,999,999 at most), `CO:` 3-digit colour-change count (999 at most), `+X -X +Y -Y` extents in 0.1 mm, `AX AY` end offset, `MX MY`, `PD`. Padded with spaces. Many readers reject a file without a well-formed header.
- Records move at most 121 units (12.1 mm) per axis. Longer moves must be split.
- DST has no colour data and no trim code. Colour change and stop are the same record. Machines do not read thread colours from `TC` lines; that convention is software-only (no machine manual mentions it).
- EXP and JEF records are one signed byte per axis (12.7 mm). PES/PEC long records reach 204.7 mm. U01 holds explicit needle numbers; TBF holds explicit trims and needle numbers.

### What breaks

1. **Jump count mismatch.** A file written with 2 jumps per trim will not trim on a Brother PR at its default 3. A file with 3 will not trim on a Tajima set to 6 or on a Chinese controller left at "Always Jump". Brother states this outright.
2. **Travel moves that look like trims.** Any travel over 24.2 mm becomes 3 or more DST jumps. Either accept the trim, or route travel as stitches under earlier fill.
3. **Colours.** DST and bare EXP load in each machine's default colour order (Brother states this). Operators mis-thread from screen colours.
4. **Stop versus colour change.** Chinese controllers turn every stop into a colour change by default, so an applique stop consumes a needle slot. Tajima with Auto Color Change off stops at every colour code.
5. **Needle list length.** The operator keys one entry per colour change. Merged consecutive same-colour blocks shift the list; older Barudan panels are reported off by one.
6. **Oversize by a millimetre.** Brother home machines do not list a design larger than the frame; forum users report a 141 x 139 mm design rejected on a 140 x 140 mm limit.
7. **PES versions.** Old machines cannot read newer PES versions; forums recommend re-saving as an older version.
8. **Stick format.** exFAT and NTFS sticks, and sticks over 32 GB, fail on Brother home and Bernina machines.
9. **Folders.** Brother PR: no PC-made folders on its own drive. Janome: only the `EMB` folder. Old Barudan: only `*.TFD` folders. Tajima and Chinese panels accept folders.
10. **Long stitches.** Tajima Auto Jump (2.0-9.9 mm) and the Chinese 12 mm rule turn long satin stitches into jumps, which can then trip the jump-count trim.
11. **Short stitches.** Chinese panels drop "empty" stitches by default; Brother PR can delete stitches under a set length. Stitch counts on the panel may not match ours.
12. **Cap rotation.** Tajima rotates 180 degrees in cap mode; a pre-rotated file sews upside down.

## (d) Recommended machine-profile defaults for our engine

These are engine defaults, not manufacturer specifications. Documented values are marked.

| Setting | Home single-needle | Multi-needle (Brother PR, Janome MB, Ricoma EM, SAI) | Commercial |
|---|---|---|---|
| Output format | PES / JEF / VP3 / EXP by brand | PES (Brother, Baby Lock), JEF (Janome), DST (others) | DST |
| Minimum stitch | 0.4 mm | 0.4 mm | 0.3 mm (panels resolve 0.1 mm: documented for Barudan, SWF, Avance, Chinese class) |
| Maximum stitch before we split | 12.1 mm for DST, 12.7 mm for EXP/JEF; 7 mm advised for satin on home machines | 12.1 mm (DST) | 12.1 mm (DST); warn above 9.9 mm for Tajima Auto Jump |
| Trim method | Format trim command | Command for PES; 3 jumps for DST (Brother default, documented) | 3 jumps; report must name the setting. Melco trims at 2 (so 3 is safe). Chinese class: warn that the default is no trim |
| Shortest jump we trim | 5 mm (Brother's lowest setting, documented) | 5 mm | 3-5 mm, shop choice |
| Run speed for estimates | 65% of maximum (about 550 spm at 850) | 700-800 spm | 800-900 flats; 600-750 caps |
| Maximum speed | Per profile `maxSpm` | Per profile | Per profile; use `maxSpmCap` for caps |
| Trim seconds | 8 | 7 | 6 |
| Colour-change seconds | 90 (manual rethread) | 8 | 7 |
| Per-file checks | Stitches 500,000 or fewer (Brother, documented); 200,000 (Janome 550E); fits largest hoop | 127 colour changes (Brother PR, documented) | 999 colour changes and 9,999,999 stitches (DST header fields); 4,000,000 stitches (Chinese class, documented) |

Trim and colour-change seconds are carried from the earlier research range (3-12 s for trims, 5-9 s for colour changes on multi-needle). No manufacturer publishes them; they need timing on real machines.

For a cap job, use the cap field from the profile, the cap speed, and keep the earlier cap rules (centre-out, bottom-up).

The JSON keeps to the requested fields. `minStitchMm` holds a documented panel resolution where one exists and is null otherwise. `maxStitchMm` holds the limit to enforce for the preferred format.

## (e) Gaps that need hands-on testing

1. Tajima factory default for Jump Convert on TMEZ, TMBR and SAI, and whether TMEZ's panel matches the TMAR manual.
2. Whether Ricoma, Happy, SWF, ZSK and current Barudan panels trim DST on a jump count, the default count, and the parameter name.
3. Dahao-branded BECS panels: confirm "Trim on jumps" default and "Convert Stop Code To Color" on a real Avance, BAI or Fortever.
4. Janome: how the 550E and MB-7 honour JEF trim records, whether the US 550E reads DST, and the real USB size limit.
5. Bernina: whether a machine accepts our EXP without INF and BMP, the INF layout, and whether DST or PES import is better for colours.
6. Brother: which PES versions each generation accepts, colour-change limit on home models, and the PR1055X manual's limits.
7. Husqvarna Viking and Pfaff: the machine-side reader list and stitch limits from a readable manual; speed.
8. Cap handling per brand: who rotates 180 degrees, and real cap-frame fields for Ricoma, Avance and SAI.
9. Real trim and colour-change seconds per machine class, and actual speed on wide satin and on caps.
10. USB limits no manual states: maximum files per folder, name length, and folder depth on Tajima, Ricoma and Chinese panels.
11. Whether any machine reads colours from DST `TC` lines (no evidence that any does).
12. Legacy transfer: floppy emulators on old Tajima heads and CF `.TFD` folders on old Barudans.
13. Melco: confirm the 2-jump default and whether Melco OS reads PES or JEF directly.
14. Singer Futura and Legacy models: formats and hoops from the manuals.

## (f) Sources

### Manufacturer documents read in full text
- Brother PR680W operation manual (884-T23): https://download.brother.com/welcome/doch102285/884t23_om01en.pdf
- Brother home online manual 888-P5x, specifications and jump trim: https://support.brother.com/g/s/hf/htmldoc/hsm/om/888p5x/en/10_01.html , https://support.brother.com/g/s/hf/htmldoc/hsm/om/888p5x/en/07_03_07.html
- Brother Luminaire XP3 embroidery manual: https://download.brother.com/welcome/doch102491/xp3_omemb01usca_en.pdf
- Brother 882-T52 manual (PR1X): https://download.brother.com/welcome/doch102803/882t52_om01eu_en.pdf
- Tajima TMAR-KC/VC manual, 2017-10: https://silmaq.com.br/wp-content/uploads/downloads/MANUAIS/TAJIMA/Manual%20de%20Instru%C3%A7%C3%A3o/tmar-kc-tmar-vc-m-ar-20-e-2017-10.pdf
- Tajima TFMX-C manual, 2017-07: https://silmaq.com.br/wp-content/uploads/downloads/MANUAIS/TAJIMA/Manual%20de%20Instru%C3%A7%C3%A3o/tfmx-c-m-mx45-e-2017-07.pdf
- Halo-100 operation manual V3 (Chinese controller): https://www.echidnasewing.com.au/assets/images/Machines/Embroidery-Machines/Halo-100/Halo-100-OperationManual-V3.pdf
- Melco Bravo technical manual: https://www.melco-service.com/docs/BRAVO_Tech_Manual.pdf
- Ricoma Chroma quick reference: https://support.ricoma.com/hc/en-us/article_attachments/38055008813587

### Spec sheets and product pages read
- Brother PR1055X spec sheet: https://www.sewingmachinesplus.com/media/products/Brother/pr1055x/specs.pdf
- Brother Luminaire XP3 spec sheet: https://cdn.shopify.com/s/files/1/0698/8958/9541/files/brother_luminaire_xp3_spec_sheet_1.pdf
- Brother Skitch PP1: https://www.brother-usa.com/products/pp1
- Brother wide cap frame PRPCF1: https://www.brother.ca/en/p/PRPCF1
- Baby Lock Valiant: https://stonybrooksewandvac.com/wp-content/uploads/2019/05/valiant_spec_web.pdf
- Janome MB-7: https://janome.com/wp-content/uploads/2024/01/mb7-info-sheet.pdf
- Janome MC550E: https://www.thesewingstudio.co.uk/cdn/shop/files/janome-MC550e-specification.pdf
- Tajima SAI: https://www.tajima.com/wp-content/uploads/2024/04/SAI_MDP-SC_E.pdf
- Tajima TMAR-KC Type 2: https://www.tajima.com/wp-content/uploads/2024/04/TMAR-KC_TYPE2_E.pdf
- Tajima frames: https://www.tajima.com/?p=618
- Ricoma EM-1010 brochure: https://cdn.shopify.com/s/files/1/0222/3324/files/Ricoma_EM-1010_Brochure.pdf
- Melco EMT16X brochure and page: https://www.gpisupplies.com/cdn/shop/files/EMT16X-Brochure-web-1.pdf , https://melco.com/melco-emt16x/
- ZSK Sprint 8: https://www.zsk.de/en/embroidery-machines/sprint/sprint8.php
- SWF KX-T1501: https://signwarehouse.com/products/swf-kx-t1501-embroidery-machine
- Avance 1501C: https://coldesi.com/avance-1501c-embroidery-machine
- mySewnet file formats: https://softwarehelp.mysewnet.com/MSM/120/Embroidery/Topics/File_Formats.htm
- Wilcom on Barudan and Dahao DHE: https://wilcom.com/barudan
- Wilcom trim functions: https://docs.wilcom.com/embroiderystudio/27/en/OnlineHelp/Setup/machines/machines-4.htm
- OESD on Bernina EXP: https://support.oesd.com/article/64-how-do-i-use-exp-format-with-my-bernina-machine
- WeAllSew on exporting and FAT32: https://weallsew.com/saving-and-sending-designs-to-your-embroidery-machine/

### Format references
- DST: https://edutechwiki.unige.ch/en/Embroidery_format_DST
- Barudan U??: https://edutechwiki.unige.ch/en/Embroidery_format_U%3F%3F
- pyembroidery README: https://github.com/EmbroidePy/pyembroidery

### Read only as search summaries (not opened)
- Brother Artspira import and error codes: https://support.brother.com/g/s/hf/mobileapp_info/artspira/plan/func1/en.html , https://support.brother.com/g/s/hf/mobileapp_info/artspira/plan/func1_error/en.html
- Brother PR620 manual, DST page: https://www.manualslib.com/manual/22136/Brother-Pr-620.html?page=166
- Ricoma Marquee/MT-1501: https://ricoma.com/products/marquee-15-needle-commercial-embroidery-machine-with-10-1-touchscreen-panel
- Tajima TMEZ-SC: https://tajima.com/?p=555
- Hirsch Tajima TMBP-SC1501: https://impressionsmagazine.com/products/embroidery/hirsch-tajima-tmbp-sc1501/
- Bernina E 16 PRO and 790 PRO: https://bernina.com/en-US/E16-us , https://www.bernina.com/b790pro
- Melco DesignShop v12 requirements: https://cdn.shopify.com/s/files/1/0364/3611/5594/files/DesignShop-v12-System-Requirements.pdf
- Singer SE9180: https://www.singer.com/se9180-sewing-and-embroidery-machine
- Reddit r/Machine_Embroidery thread on trimming between letters (mirror): https://red.127.pp.ua/r/Machine_Embroidery/comments/1kabyqp/does_not_trim_between_letters/mqn1zzn/?context=3
- QuiltingBoard, Brother SE400 loading problems: https://www.quiltingboard.com/showthread.php?p=8197802
- Embroideres forum, machine does not recognise a design: https://forum.embroideres.com/articles.html/articles/my-embroidery-machine-doesn%E2%80%99t-recognize-a-design-what-am-i-to-do-r304
- Pulse community, jumps from PXF to DST: https://community.pulsemicro.com/topic2250-jump-stitches-going-from-pxf-to-dst.aspx

### Blogs used with caution (single source, low confidence)
- Barudan CF card and colour programming: https://embroideryhoopstore.com/blogs/articles/stop-fighting-your-barudan-load-dst-files-by-cf-card-free-up-the-60-000-stitch-memory-and-program-colors-without-getting-off-by-one
- Bernina 790 PRO USB guide: https://embroideryhooping.com/blogs/articles/bernina-790-pro-usb-file-formats-load-dst-exp-pes-fast-and-beat-the-mac-pink-squiggles-trap
- DST jump threads explainer: https://artapli.shop/blogs/embroidery-technical-reference/why-dst-files-create-long-jump-threads-on-commercial-embroidery-machines
- Several hoop-vendor blogs (Maggie Frames, MagneticHoop, HoopTalent) appeared in search summaries for speeds and fields; none is relied on alone.

### Exists but could not be opened
- Melco support articles (403): https://melco.zendesk.com/hc/en-us/articles/32485763955597-Machine-Technical-Specifications , https://melco.zendesk.com/hc/en-us/articles/360018337572-Supported-File-Types , https://melco.zendesk.com/hc/en-us/articles/11964093610765-Adjusting-Jump-Stitches-for-Trim
- Janome USB and format pages (403): https://www.janome.com/wp-content/uploads/2024/10/formatting-your-usb-stick-for-first-time-use-550e.pdf , https://www.janome.com/create-learn/janome-embroidery-formats/
- Brother PR1055X manual on ManualOwl (403): https://www.manualowl.com/m/Brother%20International/PR1055X/Manual/606125
- Husqvarna Viking Designer Epic manual (corrupt PDF): https://www.sewingmachinesplus.com/media/products/viking/designer-epic/manual.pdf
- Tajima TMEZ-SC catalogue (no extractable text): https://cdn.shopify.com/s/files/1/0128/7162/files/TMEZ-SC_Catalogue.pdf
- Tajima NEO (TEJT-C) manual on Scribd (would not load): https://www.scribd.com/document/515789513/tejtiic
- Dahao BECS manuals (404): https://manuals.plus/category/dahao
- Ricoma MT-1502 manual (404): https://manuals.online/ricoma/sewing-machine/mt-1502/user-manual/u79m
- Happy and Barudan format tables (403): https://embroideres.com/helpcenter/articles/embroidery-formats-happy-machines , https://embroideres.com/helpcenter/articles/embroidery-formats-barudan-equipment
- Barudan BEKT-S1501CBIII retailer page (404 on fetch): https://www.iigm.com/bekt-s1501cbiii-industrial-single-head-embroidery-machine.html
- ColDesi help, "Color Change Will Not Work" (403): https://help.coldesi.com/portal/en/kb/articles/color-change-will-not-work
- Bernina software help, machine files (404): https://softwarehelp.bernina.com/en/MainHelp/PART_Processing/machine_files/Machine_Files.htm
