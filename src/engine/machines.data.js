// Machine profiles: what each embroidery machine reads, its fields and hoops, limits, speed and how it trims.
// Compiled 2026-11-20 from manufacturer manuals, spec sheets, dealers and forums (docs/MACHINES.md has the full
// report and sources). Every value carries a confidence in `confidence`; null means not found. Values marked medium
// or low, and all trim/colour-change timings, are to be checked on real machines.

export const MACHINES = [
 {
  "id": "brother-5x7-se2000-pe900",
  "brand": "Brother",
  "model": "SE2000 / PE900 / SE1900 / PE800 (5x7 single-needle family)",
  "class": "home",
  "needles": 1,
  "maxSpm": 850,
  "maxSpmCap": null,
  "formats": [
   "PES",
   "PHC",
   "DST",
   "PEN"
  ],
  "preferredFormat": "PES",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": 500000,
  "maxColorChanges": null,
  "trim": {
   "method": "command"
  },
  "hoops": [
   {
    "name": "5x7",
    "wMm": 130,
    "hMm": 180
   },
   {
    "name": "4x4",
    "wMm": 100,
    "hMm": 100
   }
  ],
  "transfer": [
   "USB flash drive (Type A, FAT32, 32 GB or less recommended)",
   "Wireless LAN on W-models (SE2000, PE900) via Artspira / Design Database Transfer"
  ],
  "software": [
   "Artspira (iOS/Android; imports PES, PHC, PHX, DST up to 10 MB with Artspira+)",
   "Design Database Transfer (Windows)",
   "PE-DESIGN 11 (Windows)"
  ],
  "docs": [
   "https://support.brother.com/g/s/hf/htmldoc/hsm/om/888p5x/en/10_01.html",
   "https://support.brother.com/g/s/hf/htmldoc/hsm/om/888p5x/en/07_03_07.html"
  ],
  "confidence": {
   "formats": "high",
   "hoops": "medium",
   "speed": "high",
   "limits": "medium",
   "trim": "medium"
  },
  "notes": "Brother online manual 888-P5x family: data types .pes .phc .dst .pen; up to 500,000 stitches per pattern; machine memory 2 MB or 20 patterns; files saved by the machine become .phc; DST shows Brother default colour order. File and folder names: A-Z a-z 0-9 hyphen underscore recommended. Jump-stitch trim is by length (5-50 mm in 5 mm steps, ON by default) on models with the function; older models (SE1900, PE800) have no jump trim (unconfirmed per model). The online manual does not name its models; hoop list is from product pages. Colour-change limit not stated for home models (PR series: 127)."
 },
 {
  "id": "brother-4x4-se700-pe545",
  "brand": "Brother",
  "model": "SE700 / SE630 / PE545 / PE535 (4x4 single-needle family)",
  "class": "home",
  "needles": 1,
  "maxSpm": null,
  "maxSpmCap": null,
  "formats": [
   "PES",
   "PHC",
   "DST"
  ],
  "preferredFormat": "PES",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "command"
  },
  "hoops": [
   {
    "name": "4x4",
    "wMm": 100,
    "hMm": 100
   }
  ],
  "transfer": [
   "USB flash drive (FAT32)",
   "Wireless LAN on SE700 / PE545 / SE630 via Artspira"
  ],
  "software": [
   "Artspira",
   "Design Database Transfer (Windows)"
  ],
  "docs": [
   "https://support.brother.com/g/s/hf/htmldoc/hsm/om/888p5x/en/10_01.html",
   "https://support.brother.com/g/s/hf/htmldoc/hsm/om/888p5x/en/07_03_07.html"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "high",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Not confirmed from a model-specific manual in this pass. Forum reports: a design even 1 mm over 100 x 100 mm is not listed at all; newer PES versions fail on old machines, so write an old PES version (v1 is the safest; v6 is widely accepted). No automatic jump trim on most 4x4 models: unconfirmed per model."
 },
 {
  "id": "brother-6x10-nq-ns",
  "brand": "Brother",
  "model": "NQ1700E / NQ3550W / NS1750D / NS2850D (6x10 family)",
  "class": "home",
  "needles": 1,
  "maxSpm": 850,
  "maxSpmCap": null,
  "formats": [
   "PES",
   "PHC",
   "DST",
   "PEN"
  ],
  "preferredFormat": "PES",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "command"
  },
  "hoops": [
   {
    "name": "6x10",
    "wMm": 160,
    "hMm": 260
   },
   {
    "name": "5x7",
    "wMm": 130,
    "hMm": 180
   },
   {
    "name": "4x4",
    "wMm": 100,
    "hMm": 100
   }
  ],
  "transfer": [
   "USB flash drive (FAT32)",
   "Wireless LAN on current W-models"
  ],
  "software": [
   "Artspira",
   "Design Database Transfer (Windows)",
   "PE-DESIGN 11 (Windows)"
  ],
  "docs": [
   "https://support.brother.com/g/s/hf/htmldoc/hsm/om/888p5x/en/10_01.html",
   "https://support.brother.com/g/s/hf/htmldoc/hsm/om/888p5x/en/07_03_07.html"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "medium",
   "speed": "low",
   "limits": "low",
   "trim": "medium"
  },
  "notes": "Hoop sizes and 850 spm are from general product knowledge and retailer listings, not a manual opened in this pass: treat as unconfirmed. Formats assumed to match the current Brother home family."
 },
 {
  "id": "brother-stellaire-xj2-xe2",
  "brand": "Brother",
  "model": "Stellaire Innov-is XJ2 / XE2",
  "class": "home",
  "needles": 1,
  "maxSpm": 1050,
  "maxSpmCap": null,
  "formats": [
   "PES",
   "PHC",
   "PHX",
   "DST",
   "PEN"
  ],
  "preferredFormat": "PES",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "command"
  },
  "hoops": [
   {
    "name": "9.5x14",
    "wMm": 240,
    "hMm": 360
   },
   {
    "name": "9.5x9.5",
    "wMm": 240,
    "hMm": 240
   },
   {
    "name": "5x7",
    "wMm": 130,
    "hMm": 180
   },
   {
    "name": "4x4",
    "wMm": 100,
    "hMm": 100
   }
  ],
  "transfer": [
   "USB flash drive",
   "Wireless LAN (Design Database Transfer, Artspira, My Design Snap)"
  ],
  "software": [
   "Artspira",
   "Design Database Transfer (Windows)",
   "PE-DESIGN 11 (Windows)"
  ],
  "docs": [
   "https://www.brother-usa.com/home/sewing-embroidery"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "medium"
  },
  "notes": "Not verified against a manual in this pass: field, hoops and speed are unconfirmed (best recollection of Brother spec sheets). Formats assumed to match the Luminaire family."
 },
 {
  "id": "brother-luminaire-xp3",
  "brand": "Brother",
  "model": "Luminaire 3 Innov-is XP3 (also XP1 / XP2)",
  "class": "home",
  "needles": 1,
  "maxSpm": 1050,
  "maxSpmCap": null,
  "formats": [
   "PES",
   "PHC",
   "PHX",
   "DST",
   "PEN"
  ],
  "preferredFormat": "PES",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "command"
  },
  "hoops": [
   {
    "name": "10-5/8x16",
    "wMm": 272,
    "hMm": 408
   },
   {
    "name": "10-5/8x10-5/8",
    "wMm": 272,
    "hMm": 272
   },
   {
    "name": "5x7",
    "wMm": 130,
    "hMm": 180
   },
   {
    "name": "4x4",
    "wMm": 100,
    "hMm": 100
   }
  ],
  "transfer": [
   "USB flash drive",
   "SD card (XP manual mentions USB media or SD card)",
   "Wireless LAN (Design Database Transfer, Artspira)"
  ],
  "software": [
   "Design Database Transfer (Windows)",
   "Artspira",
   "PE-DESIGN 11 (Windows)",
   "My Design Center (built in)"
  ],
  "docs": [
   "https://download.brother.com/welcome/doch102491/xp3_omemb01usca_en.pdf",
   "https://cdn.shopify.com/s/files/1/0698/8958/9541/files/brother_luminaire_xp3_spec_sheet_1.pdf",
   "https://brother-usa.com/products/XP3"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "high",
   "speed": "high",
   "limits": "low",
   "trim": "medium"
  },
  "notes": "408 x 272 mm field and 1,050 spm confirmed on Brother pages; four frames confirmed on the spec sheet. The embroidery manual confirms .phx as the machine's save format and bPocket folder for saved files; the full Data Types list sits in a different manual volume that was not opened, so the PES/PHC/PHX/DST/PEN list is inferred from the PR680W manual. Jump stitch trim is set by length on screen."
 },
 {
  "id": "brother-skitch-pp1",
  "brand": "Brother",
  "model": "Skitch PP1",
  "class": "home",
  "needles": 1,
  "maxSpm": 400,
  "maxSpmCap": null,
  "formats": [
   "PES",
   "PHC",
   "PHX",
   "DST"
  ],
  "preferredFormat": "PES",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "none"
  },
  "hoops": [
   {
    "name": "Magnetic 4x4",
    "wMm": 100,
    "hMm": 100
   }
  ],
  "transfer": [
   "Wireless only, through the Artspira app (required to run the machine)"
  ],
  "software": [
   "Artspira (free tier sends app designs; Artspira+ subscription imports external PES/PHC/PHX/DST, 10 MB cap)"
  ],
  "docs": [
   "https://www.brother-usa.com/products/pp1",
   "https://support.brother.com/g/s/hf/mobileapp_info/artspira/plan/func1/en.html",
   "https://support.brother.com/g/s/hf/mobileapp_info/artspira/plan/func1_error/en.html"
  ],
  "confidence": {
   "formats": "high",
   "hoops": "high",
   "speed": "low",
   "limits": "medium",
   "trim": "low"
  },
  "notes": "No screen and no USB design loading: every file goes through Artspira. Import rejects files over 10 MB (error E11001), patterns that do not fit the hoop, and multi-position/jumbo/custom-size patterns. 400 spm is from retailer listings. Trim behaviour unconfirmed (set to none as the conservative assumption)."
 },
 {
  "id": "brother-pr1x-prs100",
  "brand": "Brother",
  "model": "PR1X / PRS100 (single-needle free-arm)",
  "class": "home",
  "needles": 1,
  "maxSpm": 1000,
  "maxSpmCap": null,
  "formats": [
   "PES",
   "PHC",
   "PHX",
   "DST",
   "PEN"
  ],
  "preferredFormat": "PES",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "command",
   "jumps": 3
  },
  "hoops": [
   {
    "name": "Extra-large (PR1X)",
    "wMm": 300,
    "hMm": 200
   },
   {
    "name": "PRS100 max 8x8",
    "wMm": 200,
    "hMm": 200
   },
   {
    "name": "Large",
    "wMm": 180,
    "hMm": 130
   },
   {
    "name": "Medium",
    "wMm": 100,
    "hMm": 100
   },
   {
    "name": "Small",
    "wMm": 60,
    "hMm": 40
   },
   {
    "name": "Cap frame",
    "wMm": 130,
    "hMm": 60,
    "cap": true
   }
  ],
  "transfer": [
   "USB flash drive",
   "Wireless LAN on PR1X"
  ],
  "software": [
   "PE-DESIGN 11 (Windows)",
   "Design Database Transfer (Windows)",
   "Artspira (PR1X)"
  ],
  "docs": [
   "https://download.brother.com/welcome/doch102803/882t52_om01eu_en.pdf"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "medium",
   "speed": "low",
   "limits": "low",
   "trim": "medium"
  },
  "notes": "Brother manual 882-T52 (identified as PR1X by frame list; model name not printed in the extracted text) lists frames 300x200, 180x130, 100x100, 60x40 plus PR-series optional frames. PRS100 8x8 field, 1,000 spm and the format list are unconfirmed here. Uses PR-series hoops and cap frame. With DST, jump-count trim setting as on the PR series (unconfirmed for this model)."
 },
 {
  "id": "brother-pr680w",
  "brand": "Brother",
  "model": "PR680W (also PR670E; same rules on PR655 / PR650e / PR620)",
  "class": "multi-needle",
  "needles": 6,
  "maxSpm": 1000,
  "maxSpmCap": 600,
  "formats": [
   "PES",
   "PHC",
   "PHX",
   "DST",
   "PEN"
  ],
  "preferredFormat": "PES",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": 500000,
  "maxColorChanges": 127,
  "trim": {
   "method": "command",
   "jumps": 3
  },
  "hoops": [
   {
    "name": "Extra-large",
    "wMm": 300,
    "hMm": 200
   },
   {
    "name": "Large",
    "wMm": 180,
    "hMm": 130
   },
   {
    "name": "Medium",
    "wMm": 100,
    "hMm": 100
   },
   {
    "name": "Small",
    "wMm": 60,
    "hMm": 40
   },
   {
    "name": "Quilt (opt)",
    "wMm": 200,
    "hMm": 200
   },
   {
    "name": "Border (opt)",
    "wMm": 300,
    "hMm": 100
   },
   {
    "name": "Sleeve (opt)",
    "wMm": 70,
    "hMm": 200
   },
   {
    "name": "Round 160 (opt)",
    "wMm": 160,
    "hMm": 160
   },
   {
    "name": "Round 130 (opt)",
    "wMm": 130,
    "hMm": 130
   },
   {
    "name": "Round 100 (opt)",
    "wMm": 100,
    "hMm": 100
   },
   {
    "name": "Clamp S (opt)",
    "wMm": 45,
    "hMm": 24
   },
   {
    "name": "Clamp M (opt)",
    "wMm": 100,
    "hMm": 100
   },
   {
    "name": "Compact 70 (opt)",
    "wMm": 70,
    "hMm": 41
   },
   {
    "name": "Compact 50 (opt)",
    "wMm": 50,
    "hMm": 50
   },
   {
    "name": "Compact 44 (opt)",
    "wMm": 44,
    "hMm": 38
   },
   {
    "name": "Compact vertical (opt)",
    "wMm": 33,
    "hMm": 75
   },
   {
    "name": "Cylinder (opt)",
    "wMm": 90,
    "hMm": 80
   },
   {
    "name": "Magnetic sash (opt, 300x200 usable)",
    "wMm": 300,
    "hMm": 200
   },
   {
    "name": "Cap frame PRCF",
    "wMm": 130,
    "hMm": 60,
    "cap": true
   },
   {
    "name": "Flat brim cap frame",
    "wMm": 130,
    "hMm": 60,
    "cap": true
   }
  ],
  "transfer": [
   "USB flash drive in the root (no folders created on the PC 'Removable Disk')",
   "USB cable to Windows PC (machine appears as Removable Disk; Windows 8.1/10 listed)",
   "Wireless LAN 802.11 b/g/n 2.4 GHz (no WPA Enterprise)",
   "Link function from PE-DESIGN (PES and PEN only)",
   "USB CD/DVD drive (read only)"
  ],
  "software": [
   "PE-DESIGN 11 (Windows; needed for Link)",
   "Design Database Transfer (Windows)",
   "My Stitch Monitor (iOS/Android)"
  ],
  "docs": [
   "https://download.brother.com/welcome/doch102285/884t23_om01en.pdf"
  ],
  "confidence": {
   "formats": "high",
   "hoops": "high",
   "speed": "high",
   "limits": "high",
   "trim": "high"
  },
  "notes": "From the PR680W operation manual (884-T23): data types .pes .phc .phx .dst .pen; pattern size up to 300 x 200 mm; .pes up to 500,000 stitches and 127 colour changes; 10 MB memory; speed 400-1,000 spm, 'depending on the embroidery frame, maximum is 600' (taken as the cap-frame limit); 400 spm recommended for some threads. DST: 'DST' setting converts N consecutive jump codes to a trim, N = 1-8, factory ON with N = 3, and N must match the file. Jump-trim length cannot be set for DST. Non-DST files: jump trim by length. 'Short Stitch Delete' 0-1 mm. DST shows Brother's default colour sequence, so needles must be assigned on screen (manual colour sequence)."
 },
 {
  "id": "brother-pr1055x",
  "brand": "Brother",
  "model": "Entrepreneur Pro X PR1055X (also PR1050X / PR1000e)",
  "class": "multi-needle",
  "needles": 10,
  "maxSpm": 1000,
  "maxSpmCap": 600,
  "formats": [
   "PES",
   "PHC",
   "PHX",
   "DST",
   "PEN"
  ],
  "preferredFormat": "PES",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": 500000,
  "maxColorChanges": 127,
  "trim": {
   "method": "command",
   "jumps": 3
  },
  "hoops": [
   {
    "name": "14x8 extra-large",
    "wMm": 360,
    "hMm": 200
   },
   {
    "name": "Large",
    "wMm": 180,
    "hMm": 130
   },
   {
    "name": "Medium",
    "wMm": 100,
    "hMm": 100
   },
   {
    "name": "Small",
    "wMm": 60,
    "hMm": 40
   },
   {
    "name": "Quilt (opt)",
    "wMm": 200,
    "hMm": 200
   },
   {
    "name": "Border (opt)",
    "wMm": 300,
    "hMm": 100
   },
   {
    "name": "Sleeve (opt)",
    "wMm": 70,
    "hMm": 200
   },
   {
    "name": "Round 160 (opt)",
    "wMm": 160,
    "hMm": 160
   },
   {
    "name": "Round 130 (opt)",
    "wMm": 130,
    "hMm": 130
   },
   {
    "name": "Round 100 (opt)",
    "wMm": 100,
    "hMm": 100
   },
   {
    "name": "Clamp S (opt)",
    "wMm": 45,
    "hMm": 24
   },
   {
    "name": "Clamp M (opt)",
    "wMm": 100,
    "hMm": 100
   },
   {
    "name": "Compact 70 (opt)",
    "wMm": 70,
    "hMm": 41
   },
   {
    "name": "Compact 50 (opt)",
    "wMm": 50,
    "hMm": 50
   },
   {
    "name": "Compact 44 (opt)",
    "wMm": 44,
    "hMm": 38
   },
   {
    "name": "Compact vertical (opt)",
    "wMm": 33,
    "hMm": 75
   },
   {
    "name": "Cylinder (opt)",
    "wMm": 90,
    "hMm": 80
   },
   {
    "name": "Cap frame PRCF",
    "wMm": 130,
    "hMm": 60,
    "cap": true
   },
   {
    "name": "Wide cap frame PRPCF1",
    "wMm": 360,
    "hMm": 60,
    "cap": true
   }
  ],
  "transfer": [
   "USB flash drive (2 host ports)",
   "USB cable to Windows PC",
   "Wireless LAN",
   "Link function from PE-DESIGN 11"
  ],
  "software": [
   "PE-DESIGN 11 (Windows)",
   "Design Database Transfer (Windows)",
   "My Stitch Monitor",
   "My Design Center (built in)"
  ],
  "docs": [
   "https://www.sewingmachinesplus.com/media/products/Brother/pr1055x/specs.pdf",
   "https://www.brother-usa.com/products/pr1055x",
   "https://www.brother.ca/en/p/PRPCF1"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "high",
   "speed": "medium",
   "limits": "medium",
   "trim": "medium"
  },
  "notes": "10 needles, 14 x 8 in field, 1,000 spm, wireless and frame set confirmed on Brother's spec sheet; wide cap frame 60 x 360 mm confirmed on Brother Canada (fits PR1000/PR1050X/PR1055X only). Formats, 500,000-stitch and 127-colour limits and the DST jump setting are carried over from the PR680W manual because the PR1055X manual (884-T15) could not be opened (ManualOwl returned 403). Cap speed unconfirmed."
 },
 {
  "id": "babylock-solaris-altair-home",
  "brand": "Baby Lock",
  "model": "Solaris Vision / Altair 2 / Aurora / Vesta and other Brother-built home models",
  "class": "home",
  "needles": 1,
  "maxSpm": 1050,
  "maxSpmCap": null,
  "formats": [
   "PES",
   "PHC",
   "PHX",
   "DST"
  ],
  "preferredFormat": "PES",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "command"
  },
  "hoops": [
   {
    "name": "Solaris 10-5/8x16",
    "wMm": 272,
    "hMm": 408
   },
   {
    "name": "Altair 9.5x14",
    "wMm": 240,
    "hMm": 360
   },
   {
    "name": "6-1/4x10-1/4",
    "wMm": 160,
    "hMm": 260
   },
   {
    "name": "5x7",
    "wMm": 130,
    "hMm": 180
   },
   {
    "name": "4x4",
    "wMm": 100,
    "hMm": 100
   }
  ],
  "transfer": [
   "USB flash drive",
   "Wireless LAN (Design Database Transfer; IQ Intuition apps)"
  ],
  "software": [
   "Design Database Transfer (Windows)",
   "Palette 11 (Windows; Baby Lock's PE-DESIGN)",
   "IQ Intuition Positioning / Monitoring apps"
  ],
  "docs": [
   "https://babylock.com/machines/embroidery"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "medium"
  },
  "notes": "Baby Lock home embroidery machines are Brother-built siblings (Solaris = Luminaire, Altair = Stellaire, etc.); treat each as the matching Brother profile. Not verified against Baby Lock manuals in this pass. A Reddit report notes a Baby Lock setting that trims jumps over 5 mm, over 10 mm, or never (distance-based)."
 },
 {
  "id": "babylock-alliance",
  "brand": "Baby Lock",
  "model": "Alliance (BNAL) single-needle free-arm",
  "class": "home",
  "needles": 1,
  "maxSpm": 1000,
  "maxSpmCap": null,
  "formats": [
   "PES",
   "PHC",
   "DST"
  ],
  "preferredFormat": "PES",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "command",
   "jumps": 3
  },
  "hoops": [
   {
    "name": "8x8",
    "wMm": 200,
    "hMm": 200
   },
   {
    "name": "4x4",
    "wMm": 100,
    "hMm": 100
   },
   {
    "name": "Cap frame (PR type)",
    "wMm": 130,
    "hMm": 60,
    "cap": true
   }
  ],
  "transfer": [
   "USB flash drive",
   "USB cable to PC"
  ],
  "software": [
   "Palette 11 (Windows)"
  ],
  "docs": [
   "https://babylock.com/alliance"
  ],
  "confidence": {
   "formats": "low",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Sibling of Brother PRS100. All values unconfirmed in this pass (no manual opened)."
 },
 {
  "id": "babylock-valiant",
  "brand": "Baby Lock",
  "model": "Valiant BMV10 (also Venture BMVT10)",
  "class": "multi-needle",
  "needles": 10,
  "maxSpm": 1000,
  "maxSpmCap": 600,
  "formats": [
   "PES",
   "PHC",
   "PHX",
   "DST"
  ],
  "preferredFormat": "PES",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": 500000,
  "maxColorChanges": 127,
  "trim": {
   "method": "command",
   "jumps": 3
  },
  "hoops": [
   {
    "name": "7-7/8x14",
    "wMm": 200,
    "hMm": 360
   },
   {
    "name": "5-1/8x7-1/8",
    "wMm": 130,
    "hMm": 180
   },
   {
    "name": "4x4",
    "wMm": 100,
    "hMm": 100
   },
   {
    "name": "1-1/2x2-3/8",
    "wMm": 40,
    "hMm": 60
   },
   {
    "name": "14x14 (opt)",
    "wMm": 360,
    "hMm": 360
   },
   {
    "name": "Cap frame",
    "wMm": 130,
    "hMm": 60,
    "cap": true
   },
   {
    "name": "Wide cap frame",
    "wMm": 360,
    "hMm": 60,
    "cap": true
   }
  ],
  "transfer": [
   "USB flash drive (3 USB ports)",
   "USB cable to PC",
   "Palette 'command center' link for up to 4 machines"
  ],
  "software": [
   "Palette 9 or later (Windows)"
  ],
  "docs": [
   "https://stonybrooksewandvac.com/wp-content/uploads/2019/05/valiant_spec_web.pdf",
   "https://babylock.com/valiant"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "high",
   "speed": "high",
   "limits": "medium",
   "trim": "medium"
  },
  "notes": "Baby Lock spec sheet: 10 needles, 1,000 spm, four hoops (200x360, 130x180, 100x100, 40x60), optional 360x360 hoop, 3 USB. Brother PR1050X/PR1055X sibling: formats, stitch/colour limits, cap speed and the DST jump-count setting are inferred from the Brother PR680W manual."
 },
 {
  "id": "babylock-array",
  "brand": "Baby Lock",
  "model": "Array BNAR6 (6-needle)",
  "class": "multi-needle",
  "needles": 6,
  "maxSpm": 1000,
  "maxSpmCap": 600,
  "formats": [
   "PES",
   "PHC",
   "PHX",
   "DST"
  ],
  "preferredFormat": "PES",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": 500000,
  "maxColorChanges": 127,
  "trim": {
   "method": "command",
   "jumps": 3
  },
  "hoops": [
   {
    "name": "7-7/8x11-3/4",
    "wMm": 200,
    "hMm": 300
   },
   {
    "name": "5-1/8x7-1/8",
    "wMm": 130,
    "hMm": 180
   },
   {
    "name": "4x4",
    "wMm": 100,
    "hMm": 100
   },
   {
    "name": "1-1/2x2-3/8",
    "wMm": 40,
    "hMm": 60
   },
   {
    "name": "Cap frame",
    "wMm": 130,
    "hMm": 60,
    "cap": true
   }
  ],
  "transfer": [
   "USB flash drive",
   "Wireless LAN",
   "USB cable to PC"
  ],
  "software": [
   "Palette 11 (Windows)",
   "Design Database Transfer (Windows)"
  ],
  "docs": [
   "https://babylock.com/array"
  ],
  "confidence": {
   "formats": "low",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Treated as the Brother PR680W sibling; nothing here was checked against a Baby Lock document. Unconfirmed."
 },
 {
  "id": "janome-mc550e",
  "brand": "Janome",
  "model": "Memory Craft 550E / 550E LE",
  "class": "home",
  "needles": 1,
  "maxSpm": 860,
  "maxSpmCap": null,
  "formats": [
   "JEF",
   "JEF+",
   "JPX",
   "DST"
  ],
  "preferredFormat": "JEF",
  "maxStitchMm": 12.7,
  "minStitchMm": null,
  "maxStitchesPerFile": 200000,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "RE36b",
    "wMm": 200,
    "hMm": 360
   },
   {
    "name": "SQ20b",
    "wMm": 200,
    "hMm": 200
   },
   {
    "name": "RE20b",
    "wMm": 140,
    "hMm": 200
   },
   {
    "name": "SQ14b",
    "wMm": 140,
    "hMm": 140
   },
   {
    "name": "RE28b (opt)",
    "wMm": 200,
    "hMm": 280
   },
   {
    "name": "RE10b (opt)",
    "wMm": 100,
    "hMm": 40
   }
  ],
  "transfer": [
   "USB flash drive formatted by the machine (designs go in the EMB\\Embf folder the machine creates)",
   "USB cable 'Direct PC Link' (Windows)"
  ],
  "software": [
   "Embroidery Editor (Windows, bundled)",
   "Artistic Digitizer (Windows and macOS)",
   "AcuStitch (PC)",
   "AcuDesign app (iOS/Android; needs a Wi-Fi model or USB)"
  ],
  "docs": [
   "https://www.thesewingstudio.co.uk/cdn/shop/files/janome-MC550e-specification.pdf",
   "https://janome.com/machines/embroidery/memory-craft-550e",
   "https://www.janome.com/wp-content/uploads/2024/10/formatting-your-usb-stick-for-first-time-use-550e.pdf"
  ],
  "confidence": {
   "formats": "high",
   "hoops": "high",
   "speed": "high",
   "limits": "medium",
   "trim": "low"
  },
  "notes": "Spec sheet (UK dealer copy of Janome's): 400-860 spm, .JEF .JEF+ .JPX .DST, max 200 x 360 mm, max 200,000 stitches per design, 4 MB built-in memory, USB key, Direct PC Link. US pages list JEF/JEF+/JPX and do not mention DST: test DST on a US unit. Third-party guides report trouble with sticks over 4 GB (unconfirmed). 12.7 mm is the JEF record limit, not a stated machine limit. How JEF trims are honoured needs a bench test."
 },
 {
  "id": "janome-mc500e",
  "brand": "Janome",
  "model": "Memory Craft 500E (also 400E)",
  "class": "home",
  "needles": 1,
  "maxSpm": 860,
  "maxSpmCap": null,
  "formats": [
   "JEF",
   "JEF+",
   "JPX",
   "DST"
  ],
  "preferredFormat": "JEF",
  "maxStitchMm": 12.7,
  "minStitchMm": null,
  "maxStitchesPerFile": 200000,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "RE28b",
    "wMm": 200,
    "hMm": 280
   },
   {
    "name": "SQ20b",
    "wMm": 200,
    "hMm": 200
   },
   {
    "name": "RE20b",
    "wMm": 140,
    "hMm": 200
   },
   {
    "name": "SQ14b",
    "wMm": 140,
    "hMm": 140
   }
  ],
  "transfer": [
   "USB flash drive formatted by the machine (designs go in the EMB\\Embf folder the machine creates)",
   "USB cable 'Direct PC Link' (Windows)"
  ],
  "software": [
   "Embroidery Editor (Windows)",
   "Artistic Digitizer (Windows and macOS)"
  ],
  "docs": [
   "https://janome.com/wp-content/uploads/2024/10/formatting-your-usb-stick-for-first-time-use-500e.pdf",
   "https://www.janome.com/create-learn/janome-embroidery-formats/"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "medium",
   "speed": "medium",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Same platform as the 550E with a 200 x 280 mm field. Values other than the EMB folder rule are inferred from the 550E sheet (Janome's own pages returned 403 to our fetcher). 400E field is 200 x 200 mm."
 },
 {
  "id": "janome-mb7",
  "brand": "Janome",
  "model": "MB-7 (also MB-7e)",
  "class": "multi-needle",
  "needles": 7,
  "maxSpm": 800,
  "maxSpmCap": null,
  "formats": [
   "JEF",
   "JEF+",
   "DST"
  ],
  "preferredFormat": "JEF",
  "maxStitchMm": 12.7,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "M1",
    "wMm": 240,
    "hMm": 200
   },
   {
    "name": "M2",
    "wMm": 126,
    "hMm": 110
   },
   {
    "name": "M3",
    "wMm": 50,
    "hMm": 50
   }
  ],
  "transfer": [
   "USB flash drive",
   "USB cable to PC"
  ],
  "software": [
   "Artistic Digitizer (Windows and macOS)",
   "Digitizer MBX (Windows)"
  ],
  "docs": [
   "https://janome.com/wp-content/uploads/2024/01/mb7-info-sheet.pdf",
   "https://www.janome.com/product/mb-7/"
  ],
  "confidence": {
   "formats": "high",
   "hoops": "high",
   "speed": "high",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Janome info sheet: 7 needles, up to 800 spm, max 9.4 x 7.9 in (retailers give 238 x 200 mm), formats .jef+ .jef .dst, USB transfer, Tajima-compatible hoops, 'programmable jump thread trimming' (so trim-on-jump is a machine setting; count unconfirmed). No cap speed published. Needle assignment is set on the RCS screen."
 },
 {
  "id": "janome-mb4s",
  "brand": "Janome",
  "model": "MB-4S / MB-4Se (4-needle)",
  "class": "multi-needle",
  "needles": 4,
  "maxSpm": 800,
  "maxSpmCap": null,
  "formats": [
   "JEF",
   "JEF+",
   "DST"
  ],
  "preferredFormat": "JEF",
  "maxStitchMm": 12.7,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "M1",
    "wMm": 240,
    "hMm": 200
   },
   {
    "name": "M2",
    "wMm": 126,
    "hMm": 110
   },
   {
    "name": "M3",
    "wMm": 50,
    "hMm": 50
   }
  ],
  "transfer": [
   "USB flash drive",
   "USB cable to PC"
  ],
  "software": [
   "Artistic Digitizer",
   "Digitizer MBX (Windows)"
  ],
  "docs": [
   "https://www.janome.com/machines/embroidery/"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Not checked against a Janome document in this pass; values mirror the MB-7. Designs with more than 4 colours need manual rethread stops. Unconfirmed."
 },
 {
  "id": "elna-expressive-830l",
  "brand": "Elna",
  "model": "eXpressive 830L / 850 / 860 (Janome-built)",
  "class": "home",
  "needles": 1,
  "maxSpm": 860,
  "maxSpmCap": null,
  "formats": [
   "JEF",
   "JEF+",
   "DST"
  ],
  "preferredFormat": "JEF",
  "maxStitchMm": 12.7,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "RE28b",
    "wMm": 200,
    "hMm": 280
   },
   {
    "name": "SQ20b",
    "wMm": 200,
    "hMm": 200
   },
   {
    "name": "RE20b",
    "wMm": 140,
    "hMm": 200
   },
   {
    "name": "SQ14b",
    "wMm": 140,
    "hMm": 140
   }
  ],
  "transfer": [
   "USB flash drive formatted by the machine (designs go in the EMB\\Embf folder the machine creates)",
   "USB cable 'Direct PC Link' (Windows)"
  ],
  "software": [
   "Artistic Digitizer",
   "Embroidery Editor (Windows)"
  ],
  "docs": [
   "https://www.janome.com/create-learn/janome-embroidery-formats/"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Janome's format page calls JEF 'the default format for all Janome/Elna embroidery machines'. Hoops and speed assume the 830L is the MC500E sibling: unconfirmed."
 },
 {
  "id": "bernina-7-series",
  "brand": "Bernina",
  "model": "7 Series (735 / 770 QE PLUS / 790 PLUS / 790 PRO)",
  "class": "home",
  "needles": 1,
  "maxSpm": 1000,
  "maxSpmCap": null,
  "formats": [
   "EXP",
   "DST",
   "PES",
   "PEC",
   "JEF",
   "SEW",
   "PCS",
   "XXX"
  ],
  "preferredFormat": "EXP",
  "maxStitchMm": 12.7,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "command"
  },
  "hoops": [
   {
    "name": "Small",
    "wMm": 72,
    "hMm": 50
   },
   {
    "name": "Medium",
    "wMm": 100,
    "hMm": 130
   },
   {
    "name": "Large Oval",
    "wMm": 145,
    "hMm": 255
   },
   {
    "name": "Midi",
    "wMm": 165,
    "hMm": 265
   },
   {
    "name": "Maxi",
    "wMm": 210,
    "hMm": 400
   },
   {
    "name": "Jumbo (790 PRO / 8 series)",
    "wMm": 260,
    "hMm": 400
   }
  ],
  "transfer": [
   "USB stick, FAT32 (small sticks, 2-16 GB, are the reliable choice)",
   "WiFi transfer from BERNINA Embroidery Software 9 on PRO / WiFi models",
   "USB cable from software on older artista models"
  ],
  "software": [
   "BERNINA Embroidery Software 9 (Windows)",
   "ARTlink 9 (free, Windows)",
   "BERNINA Toolbox (Windows and macOS)",
   "BERNINA CutWork (Windows)",
   "BERNINA Stitchout app (WiFi models)"
  ],
  "docs": [
   "https://support.oesd.com/article/64-how-do-i-use-exp-format-with-my-bernina-machine",
   "https://weallsew.com/saving-and-sending-designs-to-your-embroidery-machine/",
   "https://www.bernina.com/b790pro"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "OESD (Bernina's design house): B990, 830, 7-series and 580 'need the EXP format'; a 'BERNINA USB EXP' is three same-named files: .EXP (stitches), .INF (thread colours), .BMP (preview). A bare Melco EXP loads with default colours. Bernina's site lists EXP, DST, PES, PEC, JEF, SEW, PCS, XXX for its machines (search summary; not opened). FAT32 requirement confirmed by a Bernina staff reply on WeAllSew. Hoop sizes and 1,000 spm are from memory of Bernina accessory listings: unconfirmed. macOS leaves '._' ghost files that show as broken designs."
 },
 {
  "id": "bernina-5-series",
  "brand": "Bernina",
  "model": "5 Series (535 / 570 QE / 590)",
  "class": "home",
  "needles": 1,
  "maxSpm": null,
  "maxSpmCap": null,
  "formats": [
   "EXP",
   "DST",
   "PES",
   "PEC",
   "JEF",
   "SEW",
   "PCS",
   "XXX"
  ],
  "preferredFormat": "EXP",
  "maxStitchMm": 12.7,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "command"
  },
  "hoops": [
   {
    "name": "Small",
    "wMm": 72,
    "hMm": 50
   },
   {
    "name": "Medium",
    "wMm": 100,
    "hMm": 130
   },
   {
    "name": "Large Oval",
    "wMm": 145,
    "hMm": 255
   },
   {
    "name": "Midi (590)",
    "wMm": 165,
    "hMm": 265
   },
   {
    "name": "Maxi (590)",
    "wMm": 210,
    "hMm": 400
   }
  ],
  "transfer": [
   "USB stick, FAT32 (small sticks, 2-16 GB, are the reliable choice)",
   "WiFi transfer from BERNINA Embroidery Software 9 on PRO / WiFi models",
   "USB cable from software on older artista models"
  ],
  "software": [
   "BERNINA Embroidery Software 9 (Windows)",
   "ARTlink 9 (free, Windows)",
   "BERNINA Toolbox (Windows and macOS)",
   "BERNINA CutWork (Windows)",
   "BERNINA Stitchout app (WiFi models)"
  ],
  "docs": [
   "https://support.oesd.com/article/64-how-do-i-use-exp-format-with-my-bernina-machine",
   "https://weallsew.com/saving-and-sending-designs-to-your-embroidery-machine/",
   "https://www.bernina.com/b790pro"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Same file rules as the 7 Series. Hoop compatibility per model is unconfirmed."
 },
 {
  "id": "bernina-8-series-990",
  "brand": "Bernina",
  "model": "880 PLUS / 990",
  "class": "home",
  "needles": 1,
  "maxSpm": null,
  "maxSpmCap": null,
  "formats": [
   "EXP",
   "DST",
   "PES",
   "PEC",
   "JEF",
   "SEW",
   "PCS",
   "XXX"
  ],
  "preferredFormat": "EXP",
  "maxStitchMm": 12.7,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "command"
  },
  "hoops": [
   {
    "name": "Jumbo",
    "wMm": 260,
    "hMm": 400
   },
   {
    "name": "Maxi",
    "wMm": 210,
    "hMm": 400
   },
   {
    "name": "Midi",
    "wMm": 165,
    "hMm": 265
   },
   {
    "name": "Large Oval",
    "wMm": 145,
    "hMm": 255
   },
   {
    "name": "Medium",
    "wMm": 100,
    "hMm": 130
   },
   {
    "name": "Small",
    "wMm": 72,
    "hMm": 50
   }
  ],
  "transfer": [
   "USB stick, FAT32 (small sticks, 2-16 GB, are the reliable choice)",
   "WiFi transfer from BERNINA Embroidery Software 9 on PRO / WiFi models",
   "USB cable from software on older artista models"
  ],
  "software": [
   "BERNINA Embroidery Software 9 (Windows)",
   "ARTlink 9 (free, Windows)",
   "BERNINA Toolbox (Windows and macOS)",
   "BERNINA CutWork (Windows)",
   "BERNINA Stitchout app (WiFi models)"
  ],
  "docs": [
   "https://support.oesd.com/article/64-how-do-i-use-exp-format-with-my-bernina-machine",
   "https://weallsew.com/saving-and-sending-designs-to-your-embroidery-machine/",
   "https://www.bernina.com/b790pro"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "OESD names the B990 and 830 as EXP machines. The 990's largest hoop and speeds were not confirmed in this pass."
 },
 {
  "id": "bernina-e16-pro",
  "brand": "Bernina",
  "model": "E 16 PRO (Melco-built)",
  "class": "multi-needle",
  "needles": 16,
  "maxSpm": 1400,
  "maxSpmCap": null,
  "formats": [
   "EXP",
   "DST",
   "PES",
   "PEC",
   "JEF",
   "SEW",
   "PCS",
   "XXX"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "Max field (unconfirmed: 400x350 or 410x393)",
    "wMm": 400,
    "hMm": 350
   },
   {
    "name": "Wide-angle cap frame",
    "wMm": 360,
    "hMm": 82,
    "cap": true
   }
  ],
  "transfer": [
   "USB stick (standard and USB-C per dealer guide)",
   "Network link of several machines (details unconfirmed)"
  ],
  "software": [
   "BERNINA Embroidery Software 9 (Windows)",
   "On-board touchscreen control (no PC needed, unlike Melco OS)"
  ],
  "docs": [
   "https://bernina.com/en-US/E16-us",
   "https://melco.zendesk.com/hc/en-us/articles/32485763955597-Machine-Technical-Specifications"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "low",
   "speed": "high",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Bernina page: 16 needles, 1,400 spm. Field size conflicts between sources (400 x 350 mm, 16.1 x 15.5 in, others): unconfirmed. Cap field 360 x 82 mm from one retailer, matching Melco's wide-angle cap frame. Format list is Bernina's general list, not E16-specific. Melco hosts the E16 spec article (403 to our fetcher)."
 },
 {
  "id": "husqvarna-designer-epic",
  "brand": "Husqvarna Viking",
  "model": "Designer Epic 2 / Epic 3 (also Designer Ruby 90, Sapphire 85)",
  "class": "home",
  "needles": 1,
  "maxSpm": null,
  "maxSpmCap": null,
  "formats": [
   "VP3",
   "VP4",
   "VIP",
   "HUS",
   "SHV",
   "DHV",
   "PES",
   "PEC",
   "PCS",
   "XXX",
   "SEW",
   "JEF",
   "EXP",
   "10o",
   "DST"
  ],
  "preferredFormat": "VP3",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "command"
  },
  "hoops": [
   {
    "name": "Regal",
    "wMm": 465,
    "hMm": 260
   },
   {
    "name": "Imperial",
    "wMm": 360,
    "hMm": 260
   },
   {
    "name": "Crown",
    "wMm": 260,
    "hMm": 200
   },
   {
    "name": "Jewel",
    "wMm": 240,
    "hMm": 150
   },
   {
    "name": "Splendid Square",
    "wMm": 120,
    "hMm": 120
   },
   {
    "name": "Mega Turnable (opt, turned)",
    "wMm": 450,
    "hMm": 450
   }
  ],
  "transfer": [
   "USB stick",
   "WiFi with mySewnet cloud account",
   "mySewnet 'Send to machine' from software"
  ],
  "software": [
   "mySewnet Embroidery Software (Windows and macOS, subscription)",
   "mySewnet app / cloud",
   "mySewnet Library"
  ],
  "docs": [
   "https://softwarehelp.mysewnet.com/MSM/120/Embroidery/Topics/File_Formats.htm",
   "https://www.sewingmachinesplus.com/media/products/viking/designer-epic/manual.pdf",
   "https://manualslib.com/manual/1754406/Husqvarna-Viking-Designer-Epic.html"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "medium",
   "speed": "low",
   "limits": "low",
   "trim": "medium"
  },
  "notes": "mySewnet software officially loads and exports VP4, VP3, VIP, HUS, SHV, PEC, PES (v2-11), XXX, JEF, SEW, EXP, PCS, DST, 10*. The machine-side list (SHV, DHV, VP3, VIP, HUS, PEC, PES, PCS, XXX, SEW, JEF, EXP, 10*, DST) is recalled from the Designer Epic user guide 'File Formats' section; the PDF download was corrupt, so treat it as unconfirmed. Regal hoop 465 x 260 mm and Mega Turnable 450 x 450 mm confirmed by search summaries of Singer/Viking pages; other hoop sizes from memory. VP3 keeps thread colours; DST does not."
 },
 {
  "id": "pfaff-creative-icon-2",
  "brand": "Pfaff",
  "model": "creative icon 2 (also creative ambition / expression 720 with unit)",
  "class": "home",
  "needles": 1,
  "maxSpm": null,
  "maxSpmCap": null,
  "formats": [
   "VP3",
   "VP4",
   "VIP",
   "HUS",
   "SHV",
   "DHV",
   "PES",
   "PEC",
   "PCS",
   "XXX",
   "SEW",
   "JEF",
   "EXP",
   "10o",
   "DST"
  ],
  "preferredFormat": "VP3",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "command"
  },
  "hoops": [
   {
    "name": "creative Grand Dream",
    "wMm": 360,
    "hMm": 260
   },
   {
    "name": "creative Supreme",
    "wMm": 260,
    "hMm": 200
   },
   {
    "name": "creative 120 Square",
    "wMm": 120,
    "hMm": 120
   },
   {
    "name": "Grand Metal turnable (opt, unconfirmed)",
    "wMm": 360,
    "hMm": 350
   }
  ],
  "transfer": [
   "USB stick",
   "WiFi with mySewnet cloud account"
  ],
  "software": [
   "mySewnet Embroidery Software (Windows and macOS)",
   "mySewnet app / cloud"
  ],
  "docs": [
   "https://softwarehelp.mysewnet.com/MSM/120/Embroidery/Topics/File_Formats.htm"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "medium"
  },
  "notes": "Same SVP Worldwide platform as Husqvarna Viking: VP3 native, same reader list assumed. Hoop sizes unconfirmed (no Pfaff document opened)."
 },
 {
  "id": "singer-se9180",
  "brand": "Singer",
  "model": "SE9180 / SE9185",
  "class": "home",
  "needles": 1,
  "maxSpm": 700,
  "maxSpmCap": null,
  "formats": [
   "VP3",
   "DST",
   "PES"
  ],
  "preferredFormat": "VP3",
  "maxStitchMm": null,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "command"
  },
  "hoops": [
   {
    "name": "170x100",
    "wMm": 170,
    "hMm": 100
   },
   {
    "name": "240x150 (model-dependent, unconfirmed)",
    "wMm": 240,
    "hMm": 150
   },
   {
    "name": "100x100 (opt)",
    "wMm": 100,
    "hMm": 100
   },
   {
    "name": "40x40 (opt)",
    "wMm": 40,
    "hMm": 40
   }
  ],
  "transfer": [
   "WiFi with mySewnet account",
   "USB stick"
  ],
  "software": [
   "mySewnet Embroidery Software (Windows and macOS)",
   "mySewnet app"
  ],
  "docs": [
   "https://www.singer.com/se9180-sewing-and-embroidery-machine"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "SVP Worldwide platform (mySewnet). Singer's retail copy lists VP3, DST and PES transfer; one blog claims JEF/PES/DST instead. Sources conflict on which model ships the 240 x 150 hoop; 700 spm (SE9180) and 450 spm (SE9185) are from a single blog. All unconfirmed against the manual."
 },
 {
  "id": "singer-legacy-se300",
  "brand": "Singer",
  "model": "Legacy SE300 / SE340",
  "class": "home",
  "needles": 1,
  "maxSpm": 700,
  "maxSpmCap": null,
  "formats": [
   "XXX",
   "DST"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "none"
  },
  "hoops": [
   {
    "name": "Large",
    "wMm": 260,
    "hMm": 150
   },
   {
    "name": "Small",
    "wMm": 100,
    "hMm": 100
   }
  ],
  "transfer": [
   "USB stick"
  ],
  "software": [
   "Singer Futura / third-party converters"
  ],
  "docs": [
   "https://www.singer.com/support"
  ],
  "confidence": {
   "formats": "low",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "From memory only (XXX and DST via USB; 260 x 150 mm hoop). Unconfirmed: verify with the manual before shipping a profile."
 },
 {
  "id": "singer-futura-xl400",
  "brand": "Singer",
  "model": "Futura XL-400 / XL-420 / XL-550 / XL-580",
  "class": "home",
  "needles": 1,
  "maxSpm": 600,
  "maxSpmCap": null,
  "formats": [
   "FHE",
   "XXX",
   "DST",
   "PES",
   "JEF",
   "HUS",
   "EXP"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "none"
  },
  "hoops": [
   {
    "name": "Large",
    "wMm": 250,
    "hMm": 150
   },
   {
    "name": "Small",
    "wMm": 100,
    "hMm": 100
   }
  ],
  "transfer": [
   "USB cable tethered to a PC running Futura software; the machine has no stand-alone design loading"
  ],
  "software": [
   "Singer Futura software (Windows; older Mac builds existed)"
  ],
  "docs": [
   "https://www.singer.com/support"
  ],
  "confidence": {
   "formats": "low",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "From memory only: the Futura line stitches only while tethered to its PC software, which imports common formats. Formats, hoop and speed all unconfirmed. Our tool can only hand these users a DST/PES to import."
 },
 {
  "id": "ricoma-em1010",
  "brand": "Ricoma",
  "model": "EM-1010 (also Creator EM-1010)",
  "class": "multi-needle",
  "needles": 10,
  "maxSpm": 1000,
  "maxSpmCap": null,
  "formats": [
   "DST",
   "DSB"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "Max field",
    "wMm": 310,
    "hMm": 210
   },
   {
    "name": "220-degree cap system (size unconfirmed)",
    "wMm": null,
    "hMm": null,
    "cap": true
   }
  ],
  "transfer": [
   "USB memory stick",
   "Network-ready (LAN) per brochure"
  ],
  "software": [
   "Chroma Inspire / Plus / Luxe (activation by serial number; 'Send to machine' function)"
  ],
  "docs": [
   "https://cdn.shopify.com/s/files/1/0222/3324/files/Ricoma_EM-1010_Brochure.pdf",
   "https://ricoma.com/products/em-1010-multi-needle-easy-to-use-embroidery-machine-for-startups"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "medium",
   "speed": "high",
   "limits": "medium",
   "trim": "low"
  },
  "notes": "Ricoma brochure: 10 needles, 1,000 spm, 7 in touch screen, memory 20,000,000 stitches or 200 designs, USB memory stick, max area 310 x 210 mm (12.2 x 8.3 in), 220-degree cap system. Ricoma's page for the TC-1501 says it 'reads multiple design formats such as DST, DSB, TBF and more'. No Ricoma operation manual could be opened (manuals.online 404), so trim-on-jump and colour-sequence parameters are unconfirmed; the Chinese-controller behaviour in profile generic-dahao-class is the best working assumption. Needle sequence is set at the panel for DST."
 },
 {
  "id": "ricoma-mt1501",
  "brand": "Ricoma",
  "model": "MT-1501 / Marquee 1501 (also MT-1502 two-head)",
  "class": "commercial",
  "needles": 15,
  "maxSpm": 1200,
  "maxSpmCap": null,
  "formats": [
   "DST",
   "DSB",
   "TBF"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "Max field",
    "wMm": 500,
    "hMm": 360
   },
   {
    "name": "Wide cap frame (size unconfirmed)",
    "wMm": null,
    "hMm": null,
    "cap": true
   }
  ],
  "transfer": [
   "USB",
   "LAN / Wi-Fi on newer panels (unconfirmed per build)"
  ],
  "software": [
   "Chroma Inspire / Plus / Luxe"
  ],
  "docs": [
   "https://ricoma.com/products/marquee-15-needle-commercial-embroidery-machine-with-10-1-touchscreen-panel",
   "https://support.ricoma.com/hc/en-us/article_attachments/38055008813587",
   "https://www.manualslib.com/brand/ricoma"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "medium",
   "speed": "high",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Ricoma pages: 1 head, 15 needles, 1,200 spm, max area 19.7 x 14.2 in (500 x 360 mm). Cap speed and memory unconfirmed (blogs give 1,000 spm caps and 20-50 million stitches). Ricoma's page for the TC-1501 says it 'reads multiple design formats such as DST, DSB, TBF and more'. No Ricoma operation manual could be opened (manuals.online 404), so trim-on-jump and colour-sequence parameters are unconfirmed; the Chinese-controller behaviour in profile generic-dahao-class is the best working assumption. Needle sequence is set at the panel for DST."
 },
 {
  "id": "ricoma-tc1501",
  "brand": "Ricoma",
  "model": "TC-1501 (also RCM-1501TC-7S)",
  "class": "commercial",
  "needles": 15,
  "maxSpm": 1200,
  "maxSpmCap": null,
  "formats": [
   "DST",
   "DSB",
   "TBF"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": 1000,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "Max field",
    "wMm": 520,
    "hMm": 350
   },
   {
    "name": "Cap frame (2 cap rings included; size unconfirmed)",
    "wMm": null,
    "hMm": null,
    "cap": true
   }
  ],
  "transfer": [
   "USB",
   "LAN"
  ],
  "software": [
   "Chroma"
  ],
  "docs": [
   "https://ricoma.com/products/marquee-15-needle-commercial-embroidery-machine-with-10-1-touchscreen-panel",
   "https://support.ricoma.com/hc/en-us/article_attachments/38055008813587",
   "https://www.manualslib.com/brand/ricoma"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "medium",
   "speed": "high",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Ricoma TC-1501-10S page (search summary): 1,200 spm, 520 x 350 mm, 15 needles, 11 hoops; the page contradicts itself on memory (20 million stitches / 200 designs vs 100 million / 1,000 designs, max 1,000 colour changes). Ricoma's page for the TC-1501 says it 'reads multiple design formats such as DST, DSB, TBF and more'. No Ricoma operation manual could be opened (manuals.online 404), so trim-on-jump and colour-sequence parameters are unconfirmed; the Chinese-controller behaviour in profile generic-dahao-class is the best working assumption. Needle sequence is set at the panel for DST."
 },
 {
  "id": "ricoma-cht2",
  "brand": "Ricoma",
  "model": "CHT2 series multi-head (CHT2-1502 to 1508)",
  "class": "commercial",
  "needles": 15,
  "maxSpm": 1000,
  "maxSpmCap": null,
  "formats": [
   "DST",
   "DSB",
   "TBF"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "Per-head field (unconfirmed)",
    "wMm": 500,
    "hMm": 450
   }
  ],
  "transfer": [
   "USB",
   "LAN"
  ],
  "software": [
   "Chroma"
  ],
  "docs": [
   "https://ricoma.com/collections/all"
  ],
  "confidence": {
   "formats": "low",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Nothing confirmed in this pass (speed and field from memory). Multi-head: all heads share one needle sequence; estimate time per run, not per piece."
 },
 {
  "id": "melco-emt16x",
  "brand": "Melco",
  "model": "EMT16X (also EMT16 Plus)",
  "class": "commercial",
  "needles": 16,
  "maxSpm": 1500,
  "maxSpmCap": 1200,
  "formats": [
   "OFM",
   "EXP",
   "CND",
   "DST"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": 0.4,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": 2
  },
  "hoops": [
   {
    "name": "XL hoop sew field",
    "wMm": 400,
    "hMm": 410
   },
   {
    "name": "Max pantograph field",
    "wMm": 500,
    "hMm": 430
   },
   {
    "name": "Wide-angle cap frame (270 deg)",
    "wMm": 360,
    "hMm": 82,
    "cap": true
   },
   {
    "name": "Conventional cap frame",
    "wMm": 152,
    "hMm": 70,
    "cap": true
   }
  ],
  "transfer": [
   "Ethernet to a Windows PC running Melco OS (the machine has no stand-alone control panel loading); Melco calls for a dedicated Ethernet adapter"
  ],
  "software": [
   "Melco OS (Windows 10 / 11, local admin rights)",
   "DesignShop v12 (Windows 10 / 11)",
   "Melco OS Flex / Fusion tablet interfaces on Summit (unconfirmed)"
  ],
  "docs": [
   "https://www.gpisupplies.com/cdn/shop/files/EMT16X-Brochure-web-1.pdf",
   "https://melco.com/melco-emt16x/",
   "https://melco.zendesk.com/hc/en-us/articles/360018337572-Supported-File-Types",
   "https://melco.zendesk.com/hc/en-us/articles/11964093610765-Adjusting-Jump-Stitches-for-Trim",
   "https://cdn.shopify.com/s/files/1/0364/3611/5594/files/DesignShop-v12-System-Requirements.pdf"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "high",
   "speed": "high",
   "limits": "low",
   "trim": "medium"
  },
  "notes": "Melco brochure: 16 needles; max sew field 19.7 x 16.9 in (500 x 430 mm) and 15.7 x 16.1 in (400 x 410 mm) with the XL hoop; wide-angle cap frame 14.1 x 3.25 in (360 x 82 mm); conventional cap frame 5.9 x 2.75 in (152 x 70 mm); 300-1,500 spm flats, 300-1,200 spm caps; Ethernet; automatic trimmer; 6 mm tails. Melco: OFM is the preferred type; Melco OS also loads expanded files (EXP, DST and others listed in the 'Supported File Types' article, which returned 403). For expanded files Melco software infers trims from consecutive jumps, default 2 (search summary of Melco's 'Adjusting Jump Stitches for Trim'). Colour sequence is assigned in Melco OS; DST/EXP carry no colours. Stitch length is 'only limited by hoop size' per the Bravo technical manual (Melco splits moves itself)."
 },
 {
  "id": "melco-summit",
  "brand": "Melco",
  "model": "Summit",
  "class": "commercial",
  "needles": 16,
  "maxSpm": 1500,
  "maxSpmCap": 1200,
  "formats": [
   "OFM",
   "EXP",
   "CND",
   "DST"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": 0.4,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": 2
  },
  "hoops": [
   {
    "name": "XL hoop sew field (assumed as EMT16X)",
    "wMm": 400,
    "hMm": 410
   },
   {
    "name": "Wide-angle cap frame",
    "wMm": 360,
    "hMm": 82,
    "cap": true
   }
  ],
  "transfer": [
   "Ethernet to a Windows PC running Melco OS (the machine has no stand-alone control panel loading); Melco calls for a dedicated Ethernet adapter"
  ],
  "software": [
   "Melco OS (Windows 10 / 11, local admin rights)",
   "DesignShop v12 (Windows 10 / 11)",
   "Melco OS Flex / Fusion tablet interfaces on Summit (unconfirmed)"
  ],
  "docs": [
   "https://melco.zendesk.com/hc/en-us/articles/360018337572-Supported-File-Types",
   "https://melco.zendesk.com/hc/en-us/articles/11964093610765-Adjusting-Jump-Stitches-for-Trim",
   "https://cdn.shopify.com/s/files/1/0364/3611/5594/files/DesignShop-v12-System-Requirements.pdf",
   "https://melco.com/"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "medium"
  },
  "notes": "Summit is the EMT16X successor; no Summit spec sheet was opened, so speeds and fields are assumed equal to the EMT16X: unconfirmed. Melco: OFM is the preferred type; Melco OS also loads expanded files (EXP, DST and others listed in the 'Supported File Types' article, which returned 403). For expanded files Melco software infers trims from consecutive jumps, default 2 (search summary of Melco's 'Adjusting Jump Stitches for Trim'). Colour sequence is assigned in Melco OS; DST/EXP carry no colours. Stitch length is 'only limited by hoop size' per the Bravo technical manual (Melco splits moves itself)."
 },
 {
  "id": "melco-amaya-bravo",
  "brand": "Melco",
  "model": "Amaya XT / XTS and Bravo",
  "class": "commercial",
  "needles": 16,
  "maxSpm": 1500,
  "maxSpmCap": 1200,
  "formats": [
   "OFM",
   "EXP",
   "CND",
   "DST"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": 0.4,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": 2
  },
  "hoops": [
   {
    "name": "Max field (unconfirmed)",
    "wMm": 410,
    "hMm": 390
   },
   {
    "name": "Wide-angle cap frame",
    "wMm": 360,
    "hMm": 82,
    "cap": true
   }
  ],
  "transfer": [
   "Ethernet to a Windows PC running Melco OS (the machine has no stand-alone control panel loading); Melco calls for a dedicated Ethernet adapter"
  ],
  "software": [
   "Amaya OS / Melco OS (Windows)",
   "Bravo OS (opens the same file types as Melco OS)",
   "DesignShop"
  ],
  "docs": [
   "https://www.melco-service.com/docs/BRAVO_Tech_Manual.pdf",
   "https://melco.zendesk.com/hc/en-us/articles/360018337572-Supported-File-Types",
   "https://melco.zendesk.com/hc/en-us/articles/11964093610765-Adjusting-Jump-Stitches-for-Trim"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "low",
   "speed": "medium",
   "limits": "low",
   "trim": "medium"
  },
  "notes": "Bravo technical manual: sew speed 300-1,000 spm (Bravo) and 300-1,100 spm (later Bravo); stitch length 'only limited by hoop size'; Ethernet to PC. Amaya XTS is commonly rated 1,500 spm (unconfirmed here). Older Amaya OS versions need older Windows; check the licence level. Melco: OFM is the preferred type; Melco OS also loads expanded files (EXP, DST and others listed in the 'Supported File Types' article, which returned 403). For expanded files Melco software infers trims from consecutive jumps, default 2 (search summary of Melco's 'Adjusting Jump Stitches for Trim'). Colour sequence is assigned in Melco OS; DST/EXP carry no colours. Stitch length is 'only limited by hoop size' per the Bravo technical manual (Melco splits moves itself)."
 },
 {
  "id": "tajima-tmez-sc1501",
  "brand": "Tajima",
  "model": "TMEZ-SC1501 (also TMEZ-KC multi-head)",
  "class": "commercial",
  "needles": 15,
  "maxSpm": 1200,
  "maxSpmCap": 1000,
  "formats": [
   "DST",
   "TBF",
   "TCF",
   "DSB",
   "DSZ"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": 3
  },
  "hoops": [
   {
    "name": "Max field",
    "wMm": 360,
    "hMm": 500
   },
   {
    "name": "Wide cap frame (270 deg)",
    "wMm": 360,
    "hMm": 75,
    "cap": true
   }
  ],
  "transfer": [
   "USB memory (folders supported; sort by name, time or registration order)",
   "LAN port with DG/ML by Pulse or Sidekick"
  ],
  "software": [
   "Tajima DG/ML by Pulse (Windows; needed for LAN input, bar-code loading and TCF messages)",
   "Tajima Writer PLUS (Windows, 64-bit)",
   "PulseID / Sidekick network option"
  ],
  "docs": [
   "https://tajima.com/?p=555",
   "https://cdn.shopify.com/s/files/1/0128/7162/files/TMEZ-SC_Catalogue.pdf",
   "https://www.tajima.com/?p=618",
   "https://silmaq.com.br/wp-content/uploads/downloads/MANUAIS/TAJIMA/Manual%20de%20Instru%C3%A7%C3%A3o/tmar-kc-tmar-vc-m-ar-20-e-2017-10.pdf"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "medium",
   "speed": "high",
   "limits": "low",
   "trim": "medium"
  },
  "notes": "Tajima page: 1 head, 15 needles, 1,200 rpm; dealers give a 360 x 500 mm field. The TMEZ catalogue PDF would not extract (missing CJK font maps). Format handling, Jump Convert and USB behaviour are taken from the TMAR-KC operation manual (same panel generation: unconfirmed for TMEZ). Cap speed 1,000 rpm is the TMAR Type 2 figure. DSB/DSZ reading is traditional on Tajima panels but was not seen in the manual text. DST carries no colours and no trim code: trims come from the machine's Jump Convert setting (No, or 1-9 consecutive jumps; the file's jump count must match). Needle sequence is set at the panel (needle bar selection) unless TBF+CT0/TCF is sent from Pulse software."
 },
 {
  "id": "tajima-tmbr2-tmbp-sc1501",
  "brand": "Tajima",
  "model": "TMBR2-SC1501 / TMBP-SC1501 (Hirsch single-head)",
  "class": "commercial",
  "needles": 15,
  "maxSpm": 1200,
  "maxSpmCap": 1000,
  "formats": [
   "DST",
   "TBF",
   "TCF",
   "DSB",
   "DSZ"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": 3
  },
  "hoops": [
   {
    "name": "Max field",
    "wMm": 360,
    "hMm": 500
   },
   {
    "name": "Wide cap frame",
    "wMm": 360,
    "hMm": 76,
    "cap": true
   }
  ],
  "transfer": [
   "USB memory (folders supported; sort by name, time or registration order)",
   "LAN port with DG/ML by Pulse or Sidekick"
  ],
  "software": [
   "Tajima DG/ML by Pulse (Windows; needed for LAN input, bar-code loading and TCF messages)",
   "Tajima Writer PLUS (Windows, 64-bit)",
   "PulseID / Sidekick network option"
  ],
  "docs": [
   "https://rbdigital.ca/products/tajima-tmbr2-sc1501-single-head-embroidery-machine",
   "https://impressionsmagazine.com/products/embroidery/hirsch-tajima-tmbp-sc1501/",
   "https://silmaq.com.br/wp-content/uploads/downloads/MANUAIS/TAJIMA/Manual%20de%20Instru%C3%A7%C3%A3o/tmbr-tmbp-m-br-bp08-p_2018-01.pdf",
   "https://silmaq.com.br/wp-content/uploads/downloads/MANUAIS/TAJIMA/Manual%20de%20Instru%C3%A7%C3%A3o/tmar-kc-tmar-vc-m-ar-20-e-2017-10.pdf"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "medium",
   "speed": "medium",
   "limits": "low",
   "trim": "medium"
  },
  "notes": "Hirsch/Impressions listing for the TMBP-SC1501: cap sewing area 3 x 14.2 in (about 76 x 360 mm). 1,200 spm and 360 x 500 mm from dealer pages. The TMBR/TMBP manual exists (Portuguese copy linked) but was not read. DST carries no colours and no trim code: trims come from the machine's Jump Convert setting (No, or 1-9 consecutive jumps; the file's jump count must match). Needle sequence is set at the panel (needle bar selection) unless TBF+CT0/TCF is sent from Pulse software."
 },
 {
  "id": "tajima-tmar-kc",
  "brand": "Tajima",
  "model": "TMAR-KC / TMAR-VC multi-head (Type 2)",
  "class": "commercial",
  "needles": 15,
  "maxSpm": 1100,
  "maxSpmCap": 1000,
  "formats": [
   "DST",
   "TBF",
   "TCF"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": 3
  },
  "hoops": [
   {
    "name": "Per-head field (model-dependent)",
    "wMm": 360,
    "hMm": 450
   },
   {
    "name": "Wide cap frame",
    "wMm": 360,
    "hMm": 75,
    "cap": true
   }
  ],
  "transfer": [
   "USB memory (folders supported; sort by name, time or registration order)",
   "LAN port with DG/ML by Pulse or Sidekick"
  ],
  "software": [
   "Tajima DG/ML by Pulse (Windows; needed for LAN input, bar-code loading and TCF messages)",
   "Tajima Writer PLUS (Windows, 64-bit)",
   "PulseID / Sidekick network option"
  ],
  "docs": [
   "https://silmaq.com.br/wp-content/uploads/downloads/MANUAIS/TAJIMA/Manual%20de%20Instru%C3%A7%C3%A3o/tmar-kc-tmar-vc-m-ar-20-e-2017-10.pdf",
   "https://www.tajima.com/wp-content/uploads/2024/04/TMAR-KC_TYPE2_E.pdf"
  ],
  "confidence": {
   "formats": "high",
   "hoops": "low",
   "speed": "high",
   "limits": "medium",
   "trim": "high"
  },
  "notes": "From the TMAR-KC/VC manual (2017-10): save formats T = DST, T2 = TBF (+ .CT0 colour-change sequence and start position, .DGF thumbnail), T3 = TCF (one file bundling TBF, CT0, DGF, CT1 presser-foot data); machine memory 40,000,000 stitches; file names up to 20 characters when writing, design name 8 characters; Jump Convert 'No, Yes 1-9J' (trims when jump codes continue more than the set count; manual example uses 6; factory default not stated); Auto Jump splits stitches longer than a set 2.0-9.9 mm; Jump Code Combine feeds consecutive jumps in one move; cap frame mode can rotate the design 180 degrees at the panel; writing to USB needs a password. Brochure: max 1,100 rpm, wide cap frame 1,000 rpm (900 rpm with +4 mm). Head interval and field depend on the variant. DST carries no colours and no trim code: trims come from the machine's Jump Convert setting (No, or 1-9 consecutive jumps; the file's jump count must match). Needle sequence is set at the panel (needle bar selection) unless TBF+CT0/TCF is sent from Pulse software."
 },
 {
  "id": "tajima-sai",
  "brand": "Tajima",
  "model": "SAI MDP-S0801C (200x300)S",
  "class": "multi-needle",
  "needles": 8,
  "maxSpm": 800,
  "maxSpmCap": null,
  "formats": [
   "DST",
   "TCF",
   "TBF"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": 3
  },
  "hoops": [
   {
    "name": "Large tubular (max field)",
    "wMm": 300,
    "hMm": 200
   },
   {
    "name": "Standard tubular",
    "wMm": 100,
    "hMm": 100
   },
   {
    "name": "Clamp frame",
    "wMm": 80,
    "hMm": 45
   },
   {
    "name": "Tubular goods frame",
    "wMm": 115,
    "hMm": 115
   },
   {
    "name": "Cap frame (depth 75; width unconfirmed)",
    "wMm": null,
    "hMm": 75,
    "cap": true
   }
  ],
  "transfer": [
   "USB memory",
   "LAN to Tajima Writer PLUS on a Windows PC"
  ],
  "software": [
   "Tajima Writer PLUS (bundled; Windows 7 or later, 64-bit only)"
  ],
  "docs": [
   "https://www.tajima.com/wp-content/uploads/2024/04/SAI_MDP-SC_E.pdf",
   "https://sai.tajima.com/en/function/index.html",
   "https://issuu.com/ajssalesteam/docs/sai_manual"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "medium",
   "speed": "high",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Tajima SAI sheet: 8 needles, max 800 stitches/min, file format '.dst, .tcf etc.', max area D 200 x W 300 mm, automatic trimmer, Writer PLUS included and network transfer from Writer. Jump Convert on SAI unconfirmed (assumed as other Tajima panels)."
 },
 {
  "id": "tajima-legacy-floppy",
  "brand": "Tajima",
  "model": "Legacy TME-DC / TMEG / TMFX / TFMX / NEO (TEJT-C) with floppy or early USB",
  "class": "commercial",
  "needles": null,
  "maxSpm": 1000,
  "maxSpmCap": null,
  "formats": [
   "DST",
   "DSB",
   "DSZ"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": 3
  },
  "hoops": [
   {
    "name": "Wide cap frame (TFMX manual)",
    "wMm": 360,
    "hMm": 78,
    "cap": true
   }
  ],
  "transfer": [
   "3.5 in floppy (720 KB / 1.44 MB) on older panels",
   "USB floppy emulator retrofits (one design set per virtual disk; 8.3 file names)",
   "USB memory on TFMX-era panels",
   "Serial / LAN to Pulse on some"
  ],
  "software": [
   "Tajima DG/ML by Pulse",
   "Any DST writer"
  ],
  "docs": [
   "https://silmaq.com.br/wp-content/uploads/downloads/MANUAIS/TAJIMA/Manual%20de%20Instru%C3%A7%C3%A3o/tfmx-c-m-mx45-e-2017-07.pdf",
   "https://www.manualslib.com/products/Tajima-Tfmx-13853124.html",
   "https://www.scribd.com/document/515789513/tejtiic",
   "https://manualmachine.com/tajima/tmedc/8322393-instruction-manual"
  ],
  "confidence": {
   "formats": "low",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "medium"
  },
  "notes": "TFMX and NEO manuals list 'Jump Convert' (trim by number of consecutive jump stitches) and 'Jump Code Combination'; values not read. Floppy sizes, emulator behaviour, DSB/DSZ reading and speeds are from general shop knowledge: unconfirmed. Safest output: DST, 8-character upper-case name, label in the header, no long file names."
 },
 {
  "id": "barudan-bekt-s1501cbiii",
  "brand": "Barudan",
  "model": "BEKT-S1501CBIII (Pro3 / K-series; also BEKY, BEKS multi-head)",
  "class": "commercial",
  "needles": 15,
  "maxSpm": 1300,
  "maxSpmCap": 1000,
  "formats": [
   "U01",
   "DSB",
   "DST"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.7,
  "minStitchMm": 0.1,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "Max field",
    "wMm": 360,
    "hMm": 500
   },
   {
    "name": "Cap frame",
    "wMm": 360,
    "hMm": 79,
    "cap": true
   }
  ],
  "transfer": [
   "2 USB ports",
   "LAN (Barudan LEM server watch folder)"
  ],
  "software": [
   "Barudan LEM Server (Windows)",
   "Wilcom EmbroideryStudio (writes FDR-3 .U03, .DSB, LEM watch folder)",
   "Barudan Design File Server"
  ],
  "docs": [
   "https://www.iigm.com/bekt-s1501cbiii-industrial-single-head-embroidery-machine.html",
   "https://wilcom.com/barudan",
   "https://edutechwiki.unige.ch/en/Embroidery_format_U%3F%3F"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "medium",
   "speed": "medium",
   "limits": "medium",
   "trim": "low"
  },
  "notes": "Retailer listing (search summary; the page later returned 404): 15 needles, 200-1,300 rpm tubular, 200-1,000 rpm cap, embroidery area 360 x 500 mm, cap frame 79 x 360 mm, stitch length 0.1-12.7 mm, LAN, 2 USB, 100 memory locations, 70 million stitches. A Messe Frankfurt sheet shows a variant with an 86 x 360 mm cap frame. Barudan's native stitch file is FDR (.U??, usually .U01; FDR-3 = .U03) with explicit needle numbers and trim; our DST output loses both, so the operator programs needles. Whether current Barudan panels trim DST on a jump count is unconfirmed."
 },
 {
  "id": "barudan-legacy",
  "brand": "Barudan",
  "model": "Legacy BENT / BEVT / BEXS / BEMS (Automat panel, CF card or floppy)",
  "class": "commercial",
  "needles": null,
  "maxSpm": 1000,
  "maxSpmCap": null,
  "formats": [
   "U01",
   "DSB",
   "DST"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [],
  "transfer": [
   "CompactFlash card: DST files must sit inside a folder whose name ends in .TFD (for example DST.TFD)",
   "Floppy on older units",
   "Serial (COM) / LEM network"
  ],
  "software": [
   "Barudan LEM Server",
   "Any DST writer"
  ],
  "docs": [
   "https://manualmachine.com/barudan/bevt/19718449-instruction-manual",
   "https://www.manualslib.com/manual/2108650/Barudan-Bexs.html",
   "https://embroideryhoopstore.com/blogs/articles/stop-fighting-your-barudan-load-dst-files-by-cf-card-free-up-the-60-000-stitch-memory-and-program-colors-without-getting-off-by-one"
  ],
  "confidence": {
   "formats": "low",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Shop guide (single source): older Automat panels only see DST files inside a *.TFD folder on the CF card; some have a 60,000-stitch memory ceiling; colour programming is 'off by one' because the first needle is selected separately and the list programs the changes (second colour first). BEVT and BEXS manuals exist on ManualMachine/ManualsLib but were not read."
 },
 {
  "id": "zsk-sprint-8",
  "brand": "ZSK",
  "model": "Sprint 8 (also Sprint 7 / 7XL, Racer)",
  "class": "commercial",
  "needles": 18,
  "maxSpm": 1200,
  "maxSpmCap": 1000,
  "formats": [
   "Z00",
   "DST",
   "DSB",
   "DSZ"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "Flat / border",
    "wMm": 460,
    "hMm": 310
   },
   {
    "name": "Tubular",
    "wMm": 400,
    "hMm": 300
   },
   {
    "name": "Cap",
    "wMm": 360,
    "hMm": 70,
    "cap": true
   }
  ],
  "transfer": [
   "3 USB ports",
   "LAN (RJ-45, Microsoft network shares)",
   "USB bar-code reader to pull designs from the network"
  ],
  "software": [
   "MY.ZSK production data system",
   "ZSK EPCwin / BasePac (Windows)"
  ],
  "docs": [
   "https://www.zsk.de/en/embroidery-machines/sprint/sprint8.php",
   "https://catalog.zsk.de/download/SPRINT%208%20-%20EN_online_10062021.pdf"
  ],
  "confidence": {
   "formats": "low",
   "hoops": "high",
   "speed": "high",
   "limits": "low",
   "trim": "low"
  },
  "notes": "ZSK page: 1 head, 18 needles, 1,200 rpm tubular/border, 1,000 rpm cap, fields 460 x 310 mm (standard), 400 x 300 mm (tubular), 360 x 70 mm (cap); T8 control: about 80 million stitches memory, 3 USB, 1 RJ-45, Microsoft network protocols, 14 languages. ZSK's page does not list readable codes: Z00 (ZSK TC), DST, DSB and DSZ are from general knowledge (unconfirmed). Needle assignment is entered at the T8; ZSK forum threads describe needle-change confusion with DST."
 },
 {
  "id": "happy-hcs3-1201-voyager",
  "brand": "Happy Japan",
  "model": "HCS3-1201 Voyager (also HCH-701 Journey, 7 needles)",
  "class": "multi-needle",
  "needles": 12,
  "maxSpm": 1000,
  "maxSpmCap": 850,
  "formats": [
   "TAP",
   "DST"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "Max field",
    "wMm": 290,
    "hMm": 285
   },
   {
    "name": "Wide cap frame (size unconfirmed)",
    "wMm": null,
    "hMm": null,
    "cap": true
   }
  ],
  "transfer": [
   "USB flash drive",
   "LAN / serial to Happy Link software"
  ],
  "software": [
   "Happy Link / HappyLAN (Windows)",
   "ColDesi DesignDeck (US dealer bundle)"
  ],
  "docs": [
   "https://shop.coldesi.com/collections/happy-emb-machines/products/happyjapan-hcs3-1201-voyager-embroidery-machine-hcs3-1201",
   "https://embroideres.com/helpcenter/articles/embroidery-formats-happy-machines",
   "https://manualshive.com/en/manual/happyjapan/hcr3/596090"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "low",
   "speed": "medium",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Dealer and guide pages: 12 needles, 1,000 spm flat, 850 spm caps, field 11.4 x 11.2 in (about 290 x 285 mm). TAP is Happy's native stitch format; DST is the common input. The broader reader list (DSB, DSZ, FDR, MEL/EXP, ZSK, DAT) is reported for the HCD3 by a third party. Jump-to-trim setting unconfirmed."
 },
 {
  "id": "happy-hcd3-1501",
  "brand": "Happy Japan",
  "model": "HCD3-1501 / HCR3 multi-head",
  "class": "commercial",
  "needles": 15,
  "maxSpm": 1200,
  "maxSpmCap": 1000,
  "formats": [
   "TAP",
   "DST",
   "DSB",
   "DSZ",
   "FDR",
   "EXP",
   "ZSK",
   "DAT"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "Max field (third-party)",
    "wMm": 520,
    "hMm": 400
   }
  ],
  "transfer": [
   "USB flash drive ports",
   "LAN to Happy Link"
  ],
  "software": [
   "Happy Link (Windows)"
  ],
  "docs": [
   "https://embroideres.com/helpcenter/articles/embroidery-formats-happy-machines",
   "https://manualshive.com/en/manual/happyjapan/hcr3/596090"
  ],
  "confidence": {
   "formats": "low",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "Third-party table (search summary; page returned 403): HCD3-1501 reads .tap, .dst, .dsb, .dsz, .fdr, .mel, .exp, .zsk, .dat from USB with a 400 x 520 mm area. Speeds unconfirmed. An HCR3 instruction book exists on ManualsHive (not read)."
 },
 {
  "id": "swf-kx-t1501",
  "brand": "SWF",
  "model": "KX-T1501 (also K-UH1506 and other K-series)",
  "class": "commercial",
  "needles": 15,
  "maxSpm": 1200,
  "maxSpmCap": null,
  "formats": [
   "DST",
   "DSB",
   "SST"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.7,
  "minStitchMm": 0.1,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "Flat field",
    "wMm": 520,
    "hMm": 360
   },
   {
    "name": "Cap field",
    "wMm": 360,
    "hMm": 75,
    "cap": true
   },
   {
    "name": "TRF 12 round",
    "wMm": 108,
    "hMm": 108
   },
   {
    "name": "TRF 15 round",
    "wMm": 137,
    "hMm": 137
   },
   {
    "name": "TRF 18 round",
    "wMm": 168,
    "hMm": 168
   },
   {
    "name": "Square 30x30",
    "wMm": 300,
    "hMm": 300
   },
   {
    "name": "Square 45x44",
    "wMm": 450,
    "hMm": 440
   }
  ],
  "transfer": [
   "USB",
   "LAN and Wi-Fi (SWNS network system)"
  ],
  "software": [
   "SWNS (SWF network system)",
   "Wilcom / Pulse via DST"
  ],
  "docs": [
   "https://signwarehouse.com/products/swf-kx-t1501-embroidery-machine",
   "https://signwarehouse.com/products/swf-mas-12-needle-embroidery-machine"
  ],
  "confidence": {
   "formats": "low",
   "hoops": "high",
   "speed": "high",
   "limits": "medium",
   "trim": "low"
  },
  "notes": "US dealer page: 15 needles, max 1,200 spm, flat area 520 x 360 mm, cap area 360 x 75 mm, memory 40 million stitches, stitch length 0.1-12.7 mm, design input via USB, SWNS with LAN and Wi-Fi, frames TRF 12/15/18 and 30x30 / 45x44 cm. Round-frame usable sizes are the dealer's inch figures converted. Formats are not listed on the page: DST/DSB/SST from general knowledge (unconfirmed). Trim-on-jump setting unconfirmed."
 },
 {
  "id": "swf-mas-12",
  "brand": "SWF",
  "model": "MAS-12 (also MAS-15)",
  "class": "multi-needle",
  "needles": 12,
  "maxSpm": 1000,
  "maxSpmCap": null,
  "formats": [
   "DST",
   "DSB"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": null,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": null
  },
  "hoops": [
   {
    "name": "Max field (unconfirmed)",
    "wMm": 460,
    "hMm": 300
   }
  ],
  "transfer": [
   "USB",
   "Wi-Fi (optional)"
  ],
  "software": [
   "SWF Smart Embroidery System (SES)"
  ],
  "docs": [
   "https://signwarehouse.com/products/swf-mas-12-needle-embroidery-machine"
  ],
  "confidence": {
   "formats": "low",
   "hoops": "low",
   "speed": "medium",
   "limits": "low",
   "trim": "low"
  },
  "notes": "12 needles and 1,000 spm from guides; memory figures conflict (4 vs 40 million stitches); field unconfirmed."
 },
 {
  "id": "avance-1501c",
  "brand": "Avance (ColDesi / Hirsch)",
  "model": "1501C (also 1201C)",
  "class": "commercial",
  "needles": 15,
  "maxSpm": 1200,
  "maxSpmCap": null,
  "formats": [
   "DST",
   "DSB"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": 0.1,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": 3
  },
  "hoops": [
   {
    "name": "Max field",
    "wMm": 560,
    "hMm": 360
   },
   {
    "name": "Wide cap frame 270 deg (size unconfirmed)",
    "wMm": null,
    "hMm": null,
    "cap": true
   }
  ],
  "transfer": [
   "USB port",
   "Wi-Fi"
  ],
  "software": [
   "ColDesi DesignDeck (Windows)",
   "Avance network software (Windows)"
  ],
  "docs": [
   "https://coldesi.com/avance-1501c-embroidery-machine",
   "https://help.coldesi.com/portal/en/kb/articles/color-change-will-not-work"
  ],
  "confidence": {
   "formats": "medium",
   "hoops": "medium",
   "speed": "high",
   "limits": "medium",
   "trim": "low"
  },
  "notes": "ColDesi page: 15 needles, max 1,200 spm, 22 x 14 in (560 x 360 mm), 800 designs or 100 million stitches, USB, Wi-Fi, 270-degree wide cap frame, minimum controllable stitch interval 0.1 mm. Controller is widely reported as Dahao (not stated on the page). ColDesi has a help article titled 'Color Change Will Not Work' (403). Chinese-controller behaviour documented in the Halo-100 manual (same controller family sold under many brands): reads Tajima binary (DSB), Tajima ternary (DST), Barudan FDR and ZSK from USB (root or directories); max 1,200 rpm; memory 100,000,000 stitches; single pattern up to 4,000,000 stitches; stitch range 0.1-12.7 mm; up to 3,000 colour changes; 'Convert Stop Code to Color' defaults to Yes; 'Long needle automatic jump' splits stitches over 12 mm (range 0-12.8); short-stitch filter 0-2 mm, default 0 (off); 'Trim on jumps' range 1-12 but the DEFAULT IS 'Always Jump' (no trim on jumps); trim lock stitches 0-2, default 1; the colour-change (needle) order must be keyed in at the panel."
 },
 {
  "id": "fortever-15-needle",
  "brand": "Fortever",
  "model": "FT-1501 class single-head (15 needles)",
  "class": "commercial",
  "needles": 15,
  "maxSpm": 1200,
  "maxSpmCap": null,
  "formats": [
   "DST",
   "DSB"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": 0.1,
  "maxStitchesPerFile": null,
  "maxColorChanges": null,
  "trim": {
   "method": "jumps",
   "jumps": 3
  },
  "hoops": [
   {
    "name": "Typical field (unconfirmed)",
    "wMm": 500,
    "hMm": 400
   }
  ],
  "transfer": [
   "USB",
   "Wi-Fi / LAN on newer Dahao panels (unconfirmed)"
  ],
  "software": [
   "Dahao EMCAD / network tools (Windows)",
   "Wilcom Dahao DHE export add-on"
  ],
  "docs": [
   "https://www.echidnasewing.com.au/assets/images/Machines/Embroidery-Machines/Halo-100/Halo-100-OperationManual-V3.pdf",
   "https://manuals.plus/category/dahao",
   "https://wilcom.com/barudan"
  ],
  "confidence": {
   "formats": "low",
   "hoops": "low",
   "speed": "low",
   "limits": "low",
   "trim": "low"
  },
  "notes": "No Fortever document was found. Every value is an assumption from the Chinese-controller class. Chinese-controller behaviour documented in the Halo-100 manual (same controller family sold under many brands): reads Tajima binary (DSB), Tajima ternary (DST), Barudan FDR and ZSK from USB (root or directories); max 1,200 rpm; memory 100,000,000 stitches; single pattern up to 4,000,000 stitches; stitch range 0.1-12.7 mm; up to 3,000 colour changes; 'Convert Stop Code to Color' defaults to Yes; 'Long needle automatic jump' splits stitches over 12 mm (range 0-12.8); short-stitch filter 0-2 mm, default 0 (off); 'Trim on jumps' range 1-12 but the DEFAULT IS 'Always Jump' (no trim on jumps); trim lock stitches 0-2, default 1; the colour-change (needle) order must be keyed in at the panel."
 },
 {
  "id": "generic-dahao-class",
  "brand": "Generic (Dahao-class controller: BAI, HSW, Smartstitch, Bonny, Halo, POOLIN, Yunfu, etc.)",
  "model": "12-15 needle single-head with BECS-type panel",
  "class": "commercial",
  "needles": 15,
  "maxSpm": 1200,
  "maxSpmCap": null,
  "formats": [
   "DST",
   "DSB",
   "U01",
   "DSZ"
  ],
  "preferredFormat": "DST",
  "maxStitchMm": 12.1,
  "minStitchMm": 0.1,
  "maxStitchesPerFile": 4000000,
  "maxColorChanges": 3000,
  "trim": {
   "method": "jumps",
   "jumps": 3
  },
  "hoops": [
   {
    "name": "Common field",
    "wMm": 500,
    "hMm": 400
   },
   {
    "name": "Common field (compact)",
    "wMm": 360,
    "hMm": 510
   }
  ],
  "transfer": [
   "USB flash drive (root or directories)",
   "Wi-Fi / LAN on newer panels"
  ],
  "software": [
   "Dahao DHE / network apps (Windows, Android)",
   "Wilcom EmbroideryStudio Dahao DHE export add-on",
   "Any DST writer"
  ],
  "docs": [
   "https://www.echidnasewing.com.au/assets/images/Machines/Embroidery-Machines/Halo-100/Halo-100-OperationManual-V3.pdf",
   "https://manuals.plus/category/dahao",
   "https://wilcom.com/barudan"
  ],
  "confidence": {
   "formats": "high",
   "hoops": "low",
   "speed": "high",
   "limits": "high",
   "trim": "high"
  },
  "notes": "Chinese-controller behaviour documented in the Halo-100 manual (same controller family sold under many brands): reads Tajima binary (DSB), Tajima ternary (DST), Barudan FDR and ZSK from USB (root or directories); max 1,200 rpm; memory 100,000,000 stitches; single pattern up to 4,000,000 stitches; stitch range 0.1-12.7 mm; up to 3,000 colour changes; 'Convert Stop Code to Color' defaults to Yes; 'Long needle automatic jump' splits stitches over 12 mm (range 0-12.8); short-stitch filter 0-2 mm, default 0 (off); 'Trim on jumps' range 1-12 but the DEFAULT IS 'Always Jump' (no trim on jumps); trim lock stitches 0-2, default 1; the colour-change (needle) order must be keyed in at the panel. Fields and needle counts vary by brand: confirm per machine. The manual read is for one brand's panel (Halo-100, 'JD series'); Dahao-branded BECS manuals exist on manuals.plus but could not be opened, so parameter names and defaults may differ."
 }
];
