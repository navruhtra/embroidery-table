# Embroidery Table: user needs, standards and competitor research

Research date: 20 November 2026. Web research only. Sources are linked by ID; the full list is at the end.

## How to read this

- **Confidence** is high (several primary sources agree), moderate (one primary source, or several secondary ones), or low (one secondary source, vendor blog, or a search-engine summary I could not open).
- **Reddit** blocks direct fetches. Threads were read through the Arctic Shift archive API, so scores and comment text are as archived. Links point to the original Reddit URLs.
- **YouTube** view counts are as shown on 20 November 2026. Transcripts are YouTube's own captions (often auto-generated), so numbers quoted from them can contain caption errors; I flag the suspicious ones.
- **Could not access:** T-Shirt Forums (redirects to a host outside the session's network), Capterra and G2 review pages (403; only search summaries), Trustpilot pages (search summary only), Amazon, App Store and Etsy seller forums, Facebook user groups, Madeira USA density guide (503), embroideres.com forum (403), the Gunold "I Hate Hats" PDF (binary only), the paid NNEP 2026 pricing report (only the press coverage). Nothing from those is quoted as if read.

## Three findings that change the plan

1. **The main embroidery subreddit banned "vibe-coded" digitizing software ten days ago.** On 10 November 2026 r/Machine_Embroidery moderators announced that AI-built auto-digitizers will be removed and their posters banned (430 points, 141 comments) [R1]. A July 2026 rule already banned unsolicited software promotion [R5]. The top comment, from a ten-year shop owner, sets the bar: the author must actually embroider and must have sewn the files on real garments. Embroidery Table cannot be launched there as "a new free AI digitizer". It needs sew-out proof and embroiderer credibility first. Confidence: high.
2. **A free browser-based digitizer is no longer a gap.** Ember (since 2022, claims 45k+ users), Boldbobbin, DADE, StitchConsole, Stitchist, Embrowser, EmbroidAI and SewFlow all exist [W1–W4, Y7, R5]. What none of them is: fully open-source under a permissive licence, free for machine-file export with no account, and built around a production check and a quote. Confidence: high on the crowding, moderate on the "none of them" (I did not test each product).
3. **A real commercial shop has already written the spec for a production pre-flight check.** ZigZag issue #15 (13–15 November 2026), from a shop running a Melco Summit, lists the exact checks they run on every file and the faults that block production [G1]. It is the best single requirements document found. Confidence: high.

---

## (a) Top 15 user needs and complaints

Ranked by how often and how strongly they appear across Reddit, GitHub, trade press and YouTube.

| # | Need or complaint | What people say | Evidence | Confidence |
|---|---|---|---|---|
| 1 | **Auto-digitizing looks good on screen and sews badly.** | Shop owner: tools trace the art, fill every colour and stop. Stitch type must depend on width at sewing size; outlines must sew after what is under them; colours need overlap; pull compensation and underlay change with fabric. An ES2026 user calls the auto tools "trash except for basic things". A common verdict: a starting point, never a finished file. One tester's rooster came out as 67 colour blocks (66 thread changes) where Ink/Stitch needed 7. | [R1] [R2] [R3] [R9] [Y7] [W5] | High |
| 2 | **Software price, paid upgrades and licence friction.** | Hatch 4 Digitizer is $1,199 and the Hatch 3 to 4 update is $299; one buyer was asked to pay again two months after buying; a long-time owner has spent more on upgrades than on the original. Wilcom subscriptions stop working when they lapse. PE-Design dongle loss means repurchase. Hatch "Valid License" errors are mentioned. | [W6] [R10] [W7] [W8] [W9] [R4] | High |
| 3 | **Users distrust subscriptions and cloud lock-in; they want to own the tool and run it offline.** | The first question to a new web tool was "one-time or subscription?" (25 points). "Subscriptions for software is such a scam" (11 points). People want local, no-internet use. ZigZag itself exists because a $300 machine needed a subscription app (743 points on Hacker News). | [R6] [R7] [R1] [W10] | High |
| 4 | **Steep learning curve, above all in Ink/Stitch.** | "Inkstitch made me rage quit so many times"; "Inkstitch made me want to cry"; six hours failing to turn letter fills into satin. Most-commented Ink/Stitch issues are install, "extension not showing", Params not opening, and documentation. Paid users say buying software does not teach digitizing. | [R11] [R12] [G2] [R4] | High |
| 5 | **Puckering, gaps and density problems.** | Among the most frequent help threads (48, 31, 26, 25 comments). Causes named: too much density, missing underlay, no pull compensation, wrong stabiliser; also machine faults that look like digitizing faults. | [R13] [Y2] [Y5] [W5] | High |
| 6 | **Small lettering and caps.** | Repeated threads. Advice: 60-weight thread, 65/9 needle, drop underlay on tiny letters, raise pull compensation, do not over-tighten density, text under about 0.35 in "gets sketchy" on caps. Auto tools fill small text with tatami instead of satin. | [R14] [Y4] [W11] [W12] | High |
| 7 | **Too many trims and jumps; poor pathing.** | The commercial shop got 27 trims from ZigZag against 10 in a hand-built file. A redwork post titled "9,000 stitches, 3 trims" scored 376. An Embrilliance user could not get help digitizing without jump stitches. Trim time is dead time in production. | [G1] [R15] [R4] [Y2] [W13] | High |
| 8 | **No clear way to price work.** | "How much would you charge?" is posted constantly. Answers split between $1 per 1,000 stitches with a minimum, per-hooping prices, and hourly targets. NNEP's 2026 survey of 545 shops found most have "pricing blind spots" and many have not calculated production cost in a year. | [R16] [R17] [R18] [W14] [W15] [Y3] | High |
| 9 | **Mac and cross-platform support.** | Hatch 4 and Wilcom are Windows only; Hatch needs Parallels on Apple Silicon, which users call a deal-breaker, sluggish and "painful". Embrilliance wins buyers for being native Mac. | [W6] [W7] [R10] [R11] [R6] | High |
| 10 | **File conversion, resizing and customer-supplied files.** | DST stores no colours and no objects; a Barudan shop says DST files are "too unstable" beyond about ±10% scale and customers keep changing sizes. Print-on-demand firms refuse stitch files outright. A new ZigZag bug put PES stitches off-centre against the preview. Hoop-fit errors confuse users. | [R6] [W16] [W17] [G3] [W18] | High |
| 11 | **Fine control of underlay, pull compensation, locks and minimum stitch length.** | Cheap tools often lacked any underlay feature. The Melco shop needs a minimum stitch length (machine drops stitches under 0.4 mm), lock type and length, per-object satin angle, and two-rail satin input. | [R9] [G1] | High |
| 12 | **Lettering: built-in embroidery fonts and TrueType conversion.** | Hatch is chosen for font conversion; ZigZag lists pre-digitized fonts as "not yet"; the shop's biggest remaining gap is automatic splitting of letters into satin columns. Ink/Stitch's lettering work is among its largest feature threads. | [G1] [G4] [G2] [R4] | High |
| 13 | **Trustworthy preview, simulation and a printable job sheet.** | The most up-voted open Ink/Stitch request is exporting the stitch simulation; its PDF print-out was the second most discussed issue ever (106 comments). YouTube tutorials teach reading the simulator for trims and running a test swatch. But users also warn that previews hide real faults. | [G2] [G5] [Y5] [Y6] [R1] | High |
| 14 | **Lost work and rough edges in new web tools.** | Reviewers hit no autosave in Ember and in Boldbobbin, a stuck import dialog, SVG landing off the hoop, export gated behind sign-in. | [Y8] [Y9] [R7] [R6] | Moderate |
| 15 | **Thread colour and thread weight handling.** | DST has no colours, so colour match cannot even be scored for some tools. Ink/Stitch has an open request for thread-weight support since 2021 and ships manufacturer palettes; ZigZag lists "60+ thread brands" as a gap. | [Y7] [G2] [G4] [W19] | Moderate |

Other signals worth noting:

- **Splitting designs for small hoops** has been an open Ink/Stitch request since 2018 [G2]. Hatch sells "one-click multi-hooping" [W6].
- **Hostility to software marketing.** Embroiderers say they are "sold to every single day by digitizers" [R5].
- **AI assistants inside paid software do not impress.** Hatch 4 and EmbroideryStudio 2026 both added a documentation chatbot; a Hatch owner says it "doesn't really move the needle" [R10] [W20].

---

## (b) Standards and numbers

No ISO or industry-body standard for embroidery digitizing quality was found. Thread ticket numbers are a trade convention, and Amann states embroidery ticket numbers do not follow a strict international standard [W21]. ASTM D3823 covers sewing-thread ticket numbers, not embroidery [W21]. Everything below is trade practice. Treat each value as a default to test, not a rule.

### File formats

| Item | Value | Source | Confidence |
|---|---|---|---|
| DST header | 512 bytes, space-padded; fields LA, ST, CO, ±X, ±Y, AX, AY, MX, MY, PD; rare extensions AU, CP, TC | [W18] | High |
| DST body | 3-byte records, ternary steps 1/3/9/27/81, so at most ±121 units (12.1 mm) per record | [W18] | High |
| DST colours | None stored; colour change is a control code only | [W18] [Y7] | High |
| DST trims | No trim code; machines infer a trim from a run of jumps (often 3, up to 5) | [W18] | High |
| DST quirk | Wilcom-written files have one extra byte (0x1A), so (size − 512) mod 3 = 1 | [W18] | Moderate |
| Machines read header | Some machines use ST and extents for progress and hoop checks, so write them correctly | [W18] | Moderate |
| Format references | EduTechWiki format pages; KDE Liberty "Tajima Ternary"; achatina.de technical notes; pyembroidery (MIT) source; libpes (GPL-3.0) for PES/PEC | [W18] [O1] [O2] | High |
| No vendor-published spec | DST, PES, JEF, VP3, EXP are documented by reverse engineering only | [W18] | Moderate |

### Stitch geometry

| Item | Value | Source | Confidence |
|---|---|---|---|
| Minimum stitch length | 0.5 mm is the "red zone", 1.0 mm safe, 1.5 mm comfortable | Embroidery Legacy [Y1] | Moderate |
| Machine minimum | Melco Summit drops stitches under 0.4 mm; the shop sets 0.6 mm | [G1] | Moderate (one shop) |
| Maximum stitch length | 12.1 mm; longer triggers a trim or jump | [Y1] [W18] | High |
| Stitch length on wearables | Keep to 5–7 mm; 7–12.1 mm only for non-wearables | [Y1] | Moderate |
| Satin minimum width | About 1.0 mm (not narrower than the needle); 0.8 mm for experts; 1.5 mm "safe" | Freeman/ASI [W11]; PI World (search summary) [W22]; [Y1] [Y6] | Moderate |
| Narrow satin in practice | 0.9 mm sews well on fleece, so warnings should depend on fabric | [G1] | Low (one shop) |
| Satin maximum width | 7–9 mm in practice; Wilcom says lettering works best under 7 mm; mySewnet gives 10 mm; machines cap near 12 mm | Romero Threads [Y6]; [W22] | Moderate |
| Wilcom width classes | "Lettering" if a 2 mm circle does not fit; "wide satin" if a 4 mm circle fits | Wilcom docs [W23] | High |
| Satin spacing (density) | 0.4 mm typical; Wilcom auto-spacing example 0.4 mm on a 4 mm column | Wilcom [W24]; Ricoma [Y4] | Moderate |
| Tatami spacing | 0.38 mm "common setting" | Wilcom blog, via search summary [W24] | Low |
| Tight density example | 0.3 on a polo in Chroma (tutorial choice, not a norm) | Ricoma [Y10] | Low |
| Pull compensation, absolute | Drill/cotton 0.20 mm; T-shirt 0.35 mm; fleece/jumper 0.40 mm; lettering 0.2–0.3 mm | Wilcom docs [W25] | High (as Wilcom's guideline) |
| Pull compensation, relative | 2–10% (EduTechWiki); Chroma 120–130% normal and 150% for small cap letters | [W26] [Y4] | Low to moderate |
| Pull compensation, caption caution | An Embroidery Legacy caption says auto pull comp ranges "2 mm to 4 mm"; this is almost certainly 0.2–0.4 mm | [Y5] | Low |
| Underlay by width | Thin columns: centre run only; wider: edge run, then zigzag, then double zigzag with edge run | Romero Threads [Y6] | Moderate |
| Underlay on tiny letters | Remove it or use centre walk only; avoid edge walk | [W11] [Y4] | Moderate |
| Fabric direction of change | Fleece: more pull comp, wider spacing, heavy underlay. Piqué: slightly looser, extra edge and zigzag. Stretch knit: more pull comp, extra zigzag. Cap: tighter, strong edge | Wilcom auto-fabric docs (qualitative only) [W23] | Moderate |

### Lettering, thread and needles

| Item | Value | Source | Confidence |
|---|---|---|---|
| Minimum text height, rule of thumb | 0.25 in (about 6.4 mm); Freeman says column width matters more than height | [W11] [W22] | Moderate |
| Stricter platform rules | Fourthwall: capitals at least 0.3 in; Printify: text 0.25 in, lines 0.05 in | Search summaries [W22] | Low |
| Small text on caps | Under 0.35 in "gets sketchy" | Reddit commenter [R14] | Low |
| What experts achieve | 5 mm lettering shown by a 20-year digitizer; Ink/Stitch's smallest font is rated from 2.8 mm (60-weight thread) | [R19] [W27] | Moderate |
| Serif or script fonts | Sew poorly under about 0.5 in | Freeman [W11] | Moderate |
| Standard thread and needle | 40-weight with 75/11 | [W11] [W26] | High |
| Fine detail | 60-weight with 65/9 or 70/10 | [W11] [W26] [R14] | High |
| Heavy thread | 30-weight with 90/14 | [W26] | Moderate |
| Share of 40-weight | Over 80% of embroidery thread worldwide (Amann estimate) | [W21] | Low |

### Caps

| Item | Value | Source | Confidence |
|---|---|---|---|
| Maximum design height | 2.25 in rule of thumb; some frames allow 2.5 in | Freeman/ASI [W12] | High |
| Low-profile, unstructured | Under 1.8 in | Gunold presentation, search summary only [W22] | Low |
| Visors | 1.5 in | [W12] | Moderate |
| A shop's own limit | 55 mm | Reddit post [R20] | Low |
| Sequence | Bottom-up and centre-out | [W12] | High |
| Centre seam | Small text across the seam distorts; add pull compensation or enlarge | [W12] | Moderate |

### Production time

| Item | Value | Source | Confidence |
|---|---|---|---|
| Base formula | Stitches ÷ stitches per minute | [Y3] [W13] | High |
| Planning throughput | 18,000–20,000 stitches per hour per head (conservative; includes stops) | Impressions, 2014 [W28] | Moderate (old) |
| Running speeds used in examples | 600 spm (home), 650–850 spm (shop examples), about 1,000 spm (Melco) | [W13] [Y3] [Y11] | Moderate |
| Rated maximums | 1,200 spm (Ricoma MT-1501), 1,500 spm (Melco EMT16X) | Retailer pages, search summary [W13] | Low |
| Wide satin slowdown | A machine set to 1,000 spm dropped to about 600 on 6 mm satin | Retailer blog, search summary [W13] | Low |
| Trim time | 3–4 s (Wilcom); 6–10 s and 8–12 s in other sources | Search summary [W13] | Low to moderate |
| Trim as stitch-equivalent | 120 stitches (Embroidery Legacy) or 250 stitches (Pendergraft) | [W13] [Y3] | Moderate |
| Colour change | About 5–9 s on multi-needle; 1–3 min rethreading on single-needle | Search summary [W13] | Low |
| Multi-head stop time | Wilcom's example: 16 heads × 6 s each | Wilcom docs [W13] | Moderate |

### Pricing (US)

| Item | Value | Source | Confidence |
|---|---|---|---|
| Classic rule | $1 per 1,000 stitches | [Y3] [Y12] [R16] | High |
| Example trade rate | $1.50 per 1,000 | Impressions 2014; NNEP/Graphics Pro 2026 [W28] [W15] | High |
| Typical quoted range | $1–$3 per 1,000 | Several guides, search summary [W29] | Moderate |
| Minimums | $10 per piece (Reddit); $15–$17 "to turn the machine on" (Melco video, US South); $25 shop minimum (Reddit); $7.50 per piece and $17.50 per order (2014 example) | [R16] [R17] [Y11] [W28] | Moderate |
| Hourly targets | $50 per hour profit (Ricoma starter target); $85 per hour (one shop) | [Y12] [R18] | Moderate |
| Volume discounts | 5% at 12, 10% at 24, 15% at 50, 20% at 100+ (one shop) | [R16] | Low |
| Digitizing fee to customer | $20–$25 for a left-chest logo; $50 over 5 in | [R17] [R18] | Moderate |
| Digitizing cost to shop | About $10 per design outsourced; $10–$30 flat (Printify); $1–$5 on Etsy and Fiverr at the low end | [R17] [W5] [W29] | Moderate |
| Why stitch-count pricing fails | A 48-polo order priced at $31.25 each by stitch count should be about $64 each once 20 hours of labour and a 35% margin are included | Jennifer Cox, NNEP [W15] | High (as an argument) |
| Industry state | 545 shops surveyed; most price with "blind spots" | NNEP 2026 [W14] | Moderate (press coverage only) |

---

## (c) Competitor matrix

Prices are as found in November 2026. "SS" means the figure came from a search summary or third-party listing, not the vendor page.

| Product | Price | Platform | Key features and claims | Top praise | Top complaints |
|---|---|---|---|---|---|
| **Hatch Embroidery 4** (Wilcom) | Digitizer $1,199, or $99 × 13 months; Composer $699, or $45 × 16. Perpetual. Hatch 3 to 4 update $299 [W6] | Windows 11 only; Parallels on Mac | 130 fonts, auto-digitize, Colour PhotoStitch, Multi Blend, multi-hooping, Stitch Player, "Answers" AI assistant, 30-day trial of all levels [W6] | Intuitive, large training library, FlexPay; "simplified everything" after Ink/Stitch [R4] [R11] | Paid upgrades soon after purchase; slow start-up and licence errors; painful on Mac; AI chat unimpressive [R10] [W8] |
| **Wilcom EmbroideryStudio 2026** | Decorating $790 per year (reseller); Designing full licence $3,999 (reseller, SS) [W7] | Windows only | Four levels; auto-fabric presets; separate pull comp per side; Redwork; streamlined design-plus-worksheet export; "Wilcom Answers" AI; CorelDRAW bundled [W20] [W7] | Industry standard; precise control. G2 4.7 from 5 reviews; Capterra 5.0 from 6 (SS, tiny samples) [W30] | "Very expensive"; learning curve; subscription lapses lose access; auto tools "trash" for anything complex [W30] [W7] [R3] |
| **Embrilliance StitchArtist** | Level 1 $179, Level 2 $389, Level 3 $699 (sale $169/$369/$649). One-time [W31] | Mac and Windows native | Modular levels; BX fonts; no auto-digitizing in Level 1 (SS) | Mac native, buy in stages, runs on several computers [R4] [R7] | Dated interface; poor answers on avoiding jump stitches; lettering sewed worse than Hatch for one user [R4] |
| **Brother PE-Design 11** | About $1,450–$2,425 at US retailers (SS) [W9] | Windows; USB dongle | Brother-centred digitizing and lettering | Not researched in depth | Dongle: lose it and you pay full price again [W9] |
| **Ricoma Chroma** | Inspire $559.99 sale ($799.99 regular) on the US store; Plus and Luxe higher; subscription variants (SS; sources conflict) [W32] | Windows; cloud licensing (SS) | Auto-digitize in all tiers; automatic push-pull compensation only in Luxe [Y13] | Bundled with Ricoma machines; many free tutorials | Feature gating by tier; training hard to use for detailed questions (one EU store review, SS) [W32] |
| **Tajima DG16 by Pulse** | Dealer quote only | Windows | Four grades; Illustrator and CorelDRAW import | Not found | Cannot import SVG, so one user keeps Adobe just for that [R6] |
| **Melco DesignShop 12** | Dealer quote; lettering level $599 as a bundle line (SS) [W32] | Windows; Melco Cloud login | Tied to Melco machines | Not found | Not found |
| **Embroidery Legacy Digitizing** | Not confirmed | Windows and Mac (users report it on MacBook) | John Deer's education-led product | "Opens within a minute", simpler interface, more screen space than Hatch [R10] | Not found |
| **Ink/Stitch 3.3** | Free, GPL-3.0 | Windows, Mac, Linux (Inkscape extension) | 93 fonts, many stitch types, PDF print-out, thread palettes, reads about 40 formats and writes about 10 [W19] [W27] | Free, capable, real community; good for DST-first workflows [R8] | Learning curve and install problems; no direct image auto-digitize; satin conversion "picky" [R11] [R12] [G2] |
| **ZigZag 0.1.6** | Free, Apache-2.0 | Mac, Windows; Linux from source | 11 stitch types, SVG import, image trace, lettering, digitizing checks, density map, fabric presets, HTML worksheet, MCP server for AI agents, Bluetooth to Brother Skitch [G4] | 975 GitHub stars in a week; fast maintainer response to the Melco shop [G1] | One week old; AI-built; PES offset bug; 27 trims vs 10; no built-in fonts, multi-hooping or broad thread brands yet [G1] [G3] [G4] |
| **Ember** | Free tier; Pro $9.99 per month | Browser | Free: all manual tools, 23 fonts, 5 private projects, commercial use. Pro: auto-digitize, click-to-stitch, custom fonts, redwork. Claims 45k+ users [W1] | "Easy to figure out", recommended often on Reddit [Y8] [R4] | No autosave seen by reviewer; cannot flip an image; subscription for auto features [Y8] |
| **Boldbobbin** | Free for non-commercial without machine-file export; Pro $21 per month or $1,500 lifetime [W2] | Browser, Windows, Mac, iPad | Auto-digitize, photostitch, density analysis, PDF run sheets, stitch-out video export; founder has an ETH Zurich PhD in the field [W2] [R6] | Clean modern design; reviewer's favourite free tool [Y9] | Export requires sign-in and Pro; stuck import dialog; early users hit non-working buttons [Y9] [R6] |
| **DADE** | Free core; paid tiers from $2.99 for more colours and larger images [W3] [R2] | Browser | Rule-based (not AI) image-to-stitch; says it is for flat art only, not photos or fine lettering | Honest scope; surprisingly good on simple art [R2] | Flat same-direction fills; 5-colour free limit [R2] [W3] |
| **StitchConsole** | Free with 10 image conversions; Pro for more [W4] | Browser | Run, satin, fill, lettering, simulation, ten export formats | Mac users welcome it | SVG landed off the hoop; post removed by mods after a paywall complaint [R7] |
| **Stitchist** | One free auto-digitized design, then $50 one-time [Y7] | Browser | Image auto-digitize; publishes its own comparison tests | Best coverage in its own test (self-published) | 67 colour blocks on a detailed image [Y7] |
| **EmbroidAI, SewFlow** | Free DST only (EmbroidAI); SewFlow download needs a paid plan [Y7] | Browser | Image-to-stitch converters | No account needed (EmbroidAI) | Letters rendered as thin outlines; download paywall [Y7] |
| **Wilcom Workspace Estimator / TrueSizer Web** | Subscription; pricing not confirmed | Browser | Stitch-count estimate from artwork with a PDF estimate; view, resize, recolour files [W33] | Used inside DecoNetwork for quoting | Paid; not open |
| **Shop systems** (Printavo, ShopVOX, DecoNetwork, YoPrint) | ShopVOX from $109 per month plus $19 per user (SS) [W33] | Web | Stitch-count pricing matrices, job sheets with barcodes, file storage; none digitizes or checks stitch files | Not researched | Not researched |

Claims users dispute:

- **"One-click auto-digitize."** Disputed almost universally by experienced users [R1] [R3] [R9].
- **"Realistic preview."** Shop owners say previews hide every fault that matters [R1].
- **"Free."** Mods removed StitchConsole's post over a paywalled feature [R7]; Boldbobbin's free plan cannot export machine files [W2]; SewFlow's download is paid [Y7].
- **"Perpetual licence."** Hatch is perpetual, but owners report paying repeatedly for version updates [R10] [W8].
- **Push-pull automation.** In Chroma it is reserved for the top tier [Y13].

---

## (d) Open-source tools

GPL code must not be copied into an MIT project. Reading it to understand an approach and then writing an independent implementation is fine; copying structure line by line is not.

| Project | Licence | Status | What to reuse or learn |
|---|---|---|---|
| **pyembroidery** (EmbroidePy) | MIT | Last push May 2024; reads 40 formats, writes 10 | Safe to port. The best permissive reference for DST, PES/PEC, JEF, EXP, VP3, U01, XXX encoders and decoders, and for edge cases (PES versions, Barudan needle sets). Also EmbroideryIO (Java, MIT) [O1] |
| **libembroidery / Embroidermodder** | Zlib | Active (Nov 2026) | Permissive C library covering many formats; includes thread-brand tables. Good second reference to cross-check our readers and writers [O3] |
| **ZigZag** | Apache-2.0 | Very active; one week public | Compatible with MIT with attribution and notice. Study its planner (overlap removal, travel routing, cap order), digitizing checks, density map, fabric presets and HTML worksheet. Its issue tracker is a live feed of real requirements [G4] [G1] |
| **Ink/Stitch** | GPL-3.0 | Active; v3.3.0 July 2026 | Ideas only. Auto-route satin, redwork routing (each path sewn exactly twice), fill underlay defaults, stroke-to-satin minimum width, lettering model with per-font size ranges, PDF print-out fields. Its fonts repo has no single licence; check each font [W27] [O4] |
| **libpes** (frno7) | GPL-3.0 | 2024 | Ideas only; a careful PES/PEC decoder to check our understanding against [O2] |
| **PEmbroider** | GPL-3.0 plus Anti-Capitalist Software License | 2025 | Do not reuse. Explicitly bars commercial embroidery software. Its hatching ideas are documented publicly [O5] |
| **embroidery-streamlines** (Liu et al.) | MPL-2.0 | Research prototype | File-level copyleft; usable as a separate module if kept in its own files. Method: streamline fills that follow a user-set direction field per region [O6] |
| **stitch_generator** (bastanja) | MIT | Active (Oct 2026) | Python stitch-pattern generators; reusable ideas and code for decorative and motif stitches [O3] |
| **stitch.js** (stitchables) | MIT | 2024 | JavaScript computational embroidery; relevant to a browser engine [O3] |
| **embroidery-viewer** (leomurca), **html5-embroidery** | MIT | 2025, 2015 | Browser viewers; reference for canvas rendering of stitch files [O3] |
| **respira** | Apache-2.0 | 2026 | Brother Skitch PP1 Bluetooth protocol, if direct-send ever matters [O3] |
| **vtracer** (visioncortex) | MIT | Active; 7.5k stars | Best permissive colour image tracer; has WASM builds. First choice for image import [O7] |
| **imagetracerjs** | Unlicense | 2023 | Public-domain JavaScript tracer; simple fallback [O7] |
| **potrace** and ports | GPL-2.0 | — | Do not bundle. Ideas only [O7] |
| **autotrace** | GPL-2.0 | Active | Do not bundle; notable for centre-line tracing, which matters for run stitches and thin satin [O7] |
| **opentype.js** | MIT | Active | Parse TrueType and OpenType outlines in the browser for lettering [O7] |
| **hersheytextjs** | MIT | 2023 | Single-line (stroke) fonts; a quick route to small run-stitch lettering [O7] |
| **Thread colour databases** | Unclear | — | No clearly licensed open database was found. Ink/Stitch ships manufacturer palettes as GIMP .gpl files but its docs state no licence for them; pyembroidery ships no brand palettes. Colour values and catalogue numbers are facts, but each manufacturer's chart is its own publication. Build our own table from manufacturer-published charts and get a legal read before shipping brand names [W19] [O1] |

Research papers found:

- Liu, Piovarči, Hafner, Charrondière, Bickel, "Directionality-Aware Design of Embroidery Patterns", Computer Graphics Forum (Eurographics) 2023 [O6].
- "StitchOver: Technical Embroidery on Seamed Fabrics", arXiv 2609.08311 (2026): seam-aware paths; notes that Wilcom and Hatch assume one material across a design [O8].
- "OriStitch", arXiv 2412.02891 (2024): greedy nearest-path ordering to cut travel [O8].
- "One-shot Embroidery Customization via Contrastive LoRA Modulation", SIGGRAPH Asia 2025: image generation, not stitch planning [O8].
- Older auto-digitizing work is mostly in patents (for example US6947808), not papers [O8].

---

## (e) YouTube findings

The most-watched content is old, beginner-level and tutorial-led. Recent review content is small. Views as of 20 November 2026.

| Video | Channel | Views | Age | What it teaches or says |
|---|---|---|---|---|
| [NEVER PAY FOR EMBROIDERY FILES AGAIN](https://www.youtube.com/watch?v=wglpFe1FGt8) | MrJayBusch | 1.33M | 14 y | Title alone shows the oldest demand: free do-it-yourself digitizing. Transcript not pulled |
| [DIGITIZE And Create EMBROIDERY Files - Easily AND For FREE](https://www.youtube.com/watch?v=y0VODhYvq3s) | MrJayBusch | 921k | 14 y | Same. Transcript not pulled |
| [EVERYTHING you Need to Start Machine Embroidery](https://www.youtube.com/watch?v=9y6Es6l52Us) | Embroidery Legacy | 473k | 2 y | Not pulled |
| [Learn How To Digitize Designs For Embroidery Machines](https://www.youtube.com/watch?v=5MtR6l00VMQ) | NeverDenyMe | 454k | 6 y | Not pulled |
| [Embrilliance Essentials Tutorial](https://www.youtube.com/watch?v=NuE71bocILE) | Angela Jasmina | 408k | 6 y | Not pulled |
| [How to Use Inkscape & Ink/Stitch Part 1](https://www.youtube.com/watch?v=mPaGwjwpzWc) | Project Anonymous | 369k | 5 y | Not pulled. The top Ink/Stitch tutorial; shows the size of the free-tool audience |
| [Embroidery Digitizing 101](https://www.youtube.com/watch?v=qoZg1c6UwEI) | Embroidery Legacy | 274k | 4 y | [Y1] Stitch-length zones (0.5 / 1.0 / 1.5 mm), 12.1 mm maximum, 5–7 mm on wearables, "production-friendly" means no needless jumps and trims |
| [The Do's & Don'ts of Digitizing](https://www.youtube.com/watch?v=73xW_Av0qYE) | Ricoma TV | 116k | 3 y | [Y2] Density too high causes breaks and puckering; too low shows fabric. Embed trims to avoid dragged jumps. Says customers pay $20–$60 for a simple digitized design |
| [How to Price Your Embroidery](https://www.youtube.com/watch?v=PuF5hAdYlNo) | Ricoma TV | 65k | 7 y | [Y12] $1 per 1,000 is "flawed"; price from a target profit per hour ($50) divided by pieces per hour |
| [The Ultimate Embroidery Cheat Sheet](https://www.youtube.com/watch?v=n2s8V8Zaois) | Romero Threads | 61k | 4 y | [Y6] Read the simulator for trim markers and tie-offs; satin 1.5 mm minimum, 7–9 mm maximum; underlay ladder by width |
| [4 Tips to Master Small Letters on Caps](https://www.youtube.com/watch?v=P4nluzCf-xs) | Ricoma TV | 62k | 5 y | [Y4] Space letters, remove underlay, raise pull comp to 150%, density 0.4 |
| [Comparing Auto Digitizing to Manual](https://www.youtube.com/watch?v=3E4_dl6cZV0) | Ricoma TV | 45k | 5 y | [Y10] Even the vendor's demo fixes the auto result by hand: border widths, sew order, merging objects to cut trims, removing underlay, resetting density, then a test sew |
| [Do You NEED Embroidery Software?](https://www.youtube.com/watch?v=oMPQdmp83Vo) | Sewing Report | 47k | 2 y | Transcript pulled but not analysed in detail |
| [Ink/Stitch Params Settings Overview](https://www.youtube.com/watch?v=8HKrLML1mIY) | Project Anonymous | 41k | 4 y | Transcript pulled but not analysed in detail |
| [Testing and Reviewing Ember](https://www.youtube.com/watch?v=aV45vVuB9SQ) | ImeThings | 33k | 1 y | [Y8] Easy without a tutorial; easier than Ink/Stitch; no flip; no autosave seen |
| [How to EASILY FIX These Digitizing Mistakes](https://www.youtube.com/watch?v=bhju-sCb8sg) | Embroidery Legacy | 26k | 1 y | [Y5] Gaps come from missing pull compensation; shows outline inset at 0%, 50% and 100% of overlap |
| ["I Test" For Embroidery](https://www.youtube.com/watch?v=p6V2U9pcDT4) | Romero Threads | 19k | 5 y | [Y14] Sew a test letter "I" swatch to tune density and underlay for a fabric before the real job |
| [How to Price Embroidery Jobs - Per Stitch vs Per Hour](https://www.youtube.com/watch?v=CiNPk2gMLCY) | Corey Pendergraft | 14k | 4 y | [Y3] Calculator: add 250 stitch-equivalents per trim, divide by 850 spm, then price by hourly rate. 10,000 stitches + 5 trims = 13 min 24 s |
| [Pricing your Embroidery with your Melco](https://www.youtube.com/watch?v=AmQW8rWDEdo) | Melco Minutes | 11k | 1 y | [Y11] About 1,000 spm; $15–$17 minimum; price garment and embroidery separately; keep the machine running and trim later |
| [Push and Pull Compensation Explained](https://www.youtube.com/watch?v=9Yaz3BRAU9M) | Chroma | 5k | 1 y | [Y13] Automatic compensation is a Luxe-tier feature; Inspire users adjust by hand |
| [Boldbobbin Review](https://www.youtube.com/watch?v=x0LKyhQHVIU) | ImeThings | 4.5k | 6 mo | [Y9] Favourite of three free tools reviewed; clean; import bug; sign-in to export |
| [I Tested 4 Free Auto Digitizers](https://www.youtube.com/watch?v=QEq6fQIm4BU) | Stitchist | 249 | 1 mo | [Y7] Vendor-made but discloses method: same images, read the real stitches, score coverage and colour match. A reusable benchmark design |

What creators praise: ease of first use, a modern interface, working on Mac, being free, good training videos. What they criticise: auto-digitizing as a finished product, lost work, paywalled export, tier gating.

The pre-sew workflow that tutorials teach, in order:

1. Choose the fabric first, then set density, underlay and pull compensation for it.
2. Watch the stitch simulation; look for trim markers and tie-offs.
3. Check sew order: backgrounds first, outlines last, overlaps under borders.
4. Merge same-colour objects to remove trims.
5. Sew a test swatch on the real fabric and adjust.

---

## (f) Prioritized features and requirements

**D** marks a differentiator: something no free tool found does well today. Evidence IDs point to sections above.

### Priority 1: the production side (the planned moat)

| # | Feature | Evidence | D |
|---|---|---|---|
| 1 | **Pre-flight check on any uploaded machine file.** Flags: stitches under a set minimum (default 0.5 mm, machine profile can override, e.g. 0.4 mm Melco); stitches over 12.1 mm; more than N jumps after a trim; file not ending on a trim; pieces without locks at both ends; very short pieces between trims; too many needle holes in one spot; excess density; satin narrower or wider than fabric-aware limits. Each fault links to its place in the design | [G1] (a-5, a-7, a-11) | **D** |
| 2 | **Machine profiles.** Minimum stitch length, trim behaviour, maximum jumps after trim, hoop list (with custom hoops), speed, trim and colour-change seconds, number of heads. Ship Melco, Tajima, Barudan, Brother, Ricoma starters and let shops edit them | [G1] [W13] | **D** |
| 3 | **Honest run-time estimate.** Stitches ÷ speed, plus trims × trim time, plus colour changes × change time, with slower speed on wide satin and long stitches. Show assumptions and let the shop calibrate from one timed run | [W13] [Y3] [W28] | **D** |
| 4 | **Order-based quote, not only price per 1,000.** Inputs: quantity, heads, hooping and trimming minutes, labour rate, garment cost, target margin, minimum charge, digitizing fee, volume breaks. Show the $/1,000 figure beside the cost-plus figure so shops see the gap | [W15] [W14] [R16–R18] [Y12] | **D** |
| 5 | **Printable and shareable job sheet.** Image, size, stitch count, colour sequence with thread brand and code, thread length per colour, bobbin estimate, trims, hoop, fabric and stabiliser notes, run time, placement. PDF and a link | [G2] [W20] [W2] (a-13) | Partly (Ink/Stitch has a PDF; Boldbobbin's is paid) |
| 6 | **Customer-file intake report.** For a supplied DST or PES: real size, stitch count, density map, colour count, what scaling is safe (warn beyond about ±10%), missing colours, hoop and cap-frame fit, and a plain "ready / needs edits / re-digitize" verdict | [R6] [W16] [W17] (a-10) | **D** |
| 7 | **Cap check.** Height against 2.25 in (configurable), sequence bottom-up and centre-out, small text across the centre seam, density and underlay suited to structured caps | [W12] [Y4] [R14] | **D** |

### Priority 2: trust and adoption

| # | Feature | Evidence | D |
|---|---|---|---|
| 8 | **Works with no account, no upload and offline.** Process files in the browser; installable; export never paywalled; state the licence and "no subscription" plainly | [R1] [R6] [R7] (a-3) | **D** (with open source) |
| 9 | **Autosave and local project files.** | [Y8] [Y9] (a-14) | No |
| 10 | **Published sew-out gallery and test files.** Every release sewn on twill, piqué, fleece and a structured cap, with photos and the files. Without this the community will not look at it | [R1] [R5] | **D** |
| 11 | **Round-trip correctness for all five formats.** Centre and extents, header stitch counts, trims as jump runs in DST, colours in PES and VP3. Test against files written by Wilcom, Hatch and Ink/Stitch | [G3] [W18] | No |
| 12 | **Thread colour mapping.** Assign brand and code (Madeira, Isacord, Robison-Anton) to colours, including for DST via a sidecar; nearest-match from RGB; thread weight per colour | [G2] [G4] [W19] (a-15) | Partly |

### Priority 3: digitizing quality

| # | Feature | Evidence | D |
|---|---|---|---|
| 13 | **Fabric presets that change real parameters.** Pull compensation (start from Wilcom's 0.20 / 0.35 / 0.40 mm), density, underlay type by column width, and narrow-satin thresholds per fabric | [W25] [W23] [G1] [R1] | No (parity) |
| 14 | **Width-driven stitch type.** Choose run, satin or fill from the shape's width at sewing size; never fill small text with tatami | [R1] [W5] | Partly |
| 15 | **Automatic satin column splitting for lettering**, with user-drawn split lines, marked rails, per-object angle and two-rail SVG input | [G1] (a-12) | **D** if done well |
| 16 | **Trim reduction as a first-class goal.** Travel under later stitching, group same-colour objects, show trim count and "trims saved"; even zigzag steps; locks configurable | [G1] [R15] [Y10] | Partly |
| 17 | **Sequencing and overlap.** Outlines after fills, overlap under borders, colour-change minimisation that does not break registration | [R1] [Y7] [Y5] | No |
| 18 | **Minimum stitch enforcement.** Merge or skip short stitches instead of only flagging them | [G1] [Y1] | No |
| 19 | **Lettering.** Start with a few well-tested built-in fonts with stated size ranges; then TrueType conversion through opentype.js; warn under the size limit and suggest 60-weight thread | [W27] [W11] [R14] | No |
| 20 | **Guided image and SVG import, not one-click.** Trace with vtracer, show regions, let the user confirm stitch type, angle and order per region; say plainly what it is not for (photos, gradients, fine text) | [R3] [W3] [R2] | Partly |

### Priority 4: later

| # | Feature | Evidence |
|---|---|---|
| 21 | Stitch simulation with export to video or GIF, and a density heat map | [G2] [G4] |
| 22 | Split a design across hoops | [G2] [W6] |
| 23 | U01 (Barudan) and XXX export | [R6] [W2] |
| 24 | Contour, appliqué, redwork, cross-stitch; then 3D puff, which draws the largest tutorial audiences after basics | (e) |
| 25 | Stitch-to-object sidecar file on export so a checker can point to the source object | [G1] |
| 26 | Thread stock list and "thread needed for this order" totals | (g) gap |

Requirements that are not features:

- **Positioning.** Lead with "check, report and quote any embroidery file, free and open", not with auto-digitizing. Do not describe it as AI [R1] [R5].
- **Do not post it to r/Machine_Embroidery without messaging the moderators first** and without sew-out evidence; self-promotion and AI-built tools are bannable there [R1] [R5].
- **Licence hygiene.** Port from MIT, Zlib and Apache sources only; record provenance per module [O1–O7].
- **Units.** Millimetres by default with an inches toggle; this has been an open Ink/Stitch request since 2019 [G2].

---

## (g) Gaps and claims to test ourselves

Not established by this research:

1. **Density by fabric in numbers.** Only Wilcom's pull-compensation table and qualitative fabric rules were confirmed. Madeira's density guide could not be opened. Sew our own matrix (spacing 0.35 to 0.50 mm on twill, piqué, fleece, cap) before publishing defaults.
2. **Trim and colour-change seconds per machine.** Sources range from 3 to 12 seconds per trim. Time real machines at partner shops.
3. **Wide-satin slowdown.** One retailer test only. Measure speed against stitch length on at least two machines.
4. **Per-1,000 prices by region and job type.** The NNEP report is paid ($95) and was not read. Buy it, or survey ADN's own shops.
5. **Thread inventory needs.** Almost no discussion was found. Ask shops directly whether they want it.
6. **Multi-head scheduling.** Only vendor documentation; no user complaints found. Ask shops.
7. **Review-site sentiment.** G2 and Capterra samples are five or six reviews and were seen only in search summaries. Amazon, App Store, Etsy and Facebook groups were not reachable. Treat competitor "top complaints" as Reddit-led.
8. **Forum coverage.** T-Shirt Forums and embroideres.com could not be read; they hold much of the commercial-shop discussion.
9. **Thread palette licensing.** No clear licence found for any brand palette. Needs a legal check.
10. **Competitor behaviour.** I did not run Ember, Boldbobbin, DADE, StitchConsole or Stitchist. Free-tier limits come from their own pages and one reviewer.

Claims to test before we repeat them:

- "Our travel routing cuts trims." Benchmark against the Melco shop's case: 27 trims (ZigZag 0.1.2), 18 (0.1.5), 10 (hand-built) [G1].
- "Our files pass a commercial pre-flight." Zero stitches under 0.4 mm; no more than two jumps after a trim; ends on a trim; locks at both ends [G1].
- "Our run-time estimate is accurate." Target within 10% of timed runs on three machines.
- "Round-trip is lossless enough." Read and rewrite Wilcom, Hatch, Ink/Stitch and ZigZag files; compare stitch positions, centre and extents (the ZigZag PES bug shows how this fails) [G3].
- "Small text sews." 5 mm and 6.4 mm capitals in 40- and 60-weight on piqué and a structured cap [R19] [W11].
- "Auto-digitize is usable as a starting point." Run the Stitchist method (same images, read real stitches, score coverage, colour match and colour-change count) against Ink/Stitch, Ember and ZigZag [Y7].
- The DST Wilcom extra-byte quirk and "trim after 3 jumps" behaviour, on real machines [W18].

---

## Sources

### Reddit (r/Machine_Embroidery, via Arctic Shift archive)

- [R1] [All vibe-coded digitizing software will be removed and users will be banned](https://www.reddit.com/r/Machine_Embroidery/comments/1xslk2m/), 10 Nov 2026
- [R2] [Auto-digitize has gotten surprisingly good](https://www.reddit.com/r/Machine_Embroidery/comments/1x7ppye/), Oct 2026
- [R3] [How powerful is auto-digitizing nowadays?](https://www.reddit.com/r/Machine_Embroidery/comments/1wcyw6s/), Sep 2026
- [R4] [Talk me into or out of Hatch digitizer](https://www.reddit.com/r/Machine_Embroidery/comments/1s4p6ls/), Mar 2026
- [R5] [Embroidery software posts (mod rule)](https://www.reddit.com/r/Machine_Embroidery/comments/1un4pli/), Jul 2026
- [R6] [I built a modern embroidery design software (Boldbobbin)](https://www.reddit.com/r/Machine_Embroidery/comments/1s82t4r/), Mar 2026; and [browser-based digitizing tool (StitchConsole)](https://www.reddit.com/r/Machine_Embroidery/comments/1ukrt3v/), Jul 2026
- [R7] [Digitising softwares pricing](https://www.reddit.com/r/Machine_Embroidery/comments/1rsiea9/), Mar 2026; StitchConsole thread as above
- [R8] [What's your favorite digitizing software](https://www.reddit.com/r/Machine_Embroidery/comments/1k68ix1/), Apr 2025 (search summary only)
- [R9] [Pros: how much of digitizing is skill vs software?](https://www.reddit.com/r/Machine_Embroidery/comments/1hk2rzt/), Dec 2024
- [R10] [Hatch 4: worth upgrading again from Hatch 3?](https://www.reddit.com/r/Machine_Embroidery/comments/1ta958k/), May 2026
- [R11] [Thoughts on Hatch](https://www.reddit.com/r/Machine_Embroidery/comments/1wec5wr/), Sep 2026
- [R12] [Digitizing Software Help - Inkscape](https://www.reddit.com/r/Machine_Embroidery/comments/1q4955x/), Jan 2026; [Software suggests to convert files](https://www.reddit.com/r/Machine_Embroidery/comments/1xfeeh7/), Oct 2026
- [R13] Puckering threads: [patches](https://www.reddit.com/r/Machine_Embroidery/comments/1v24jre/) (Jul 2026), [tired of puckering](https://www.reddit.com/r/Machine_Embroidery/comments/1u3sy3y/) (Jun 2026), [solved after technician visit](https://www.reddit.com/r/Machine_Embroidery/comments/1trb1pa/) (May 2026)
- [R14] [Small lettering on caps](https://www.reddit.com/r/Machine_Embroidery/comments/1qskojv/), Feb 2026
- [R15] [Redwork, 9,000 Stitches, 3 Trims](https://www.reddit.com/r/Machine_Embroidery/comments/1s3il19/), Mar 2026 (title and score only)
- [R16] [How much do you charge for embroidery?](https://www.reddit.com/r/Machine_Embroidery/comments/1vk0e1h/), Aug 2026
- [R17] [Custom embroidery pricing advice](https://www.reddit.com/r/Machine_Embroidery/comments/1j0vdgz/), Mar 2025
- [R18] [How do you quote the pricing](https://www.reddit.com/r/Machine_Embroidery/comments/1rlduo2/), Mar 2026
- [R19] [5mm lettering on a 4-year-old Chinese machine](https://www.reddit.com/r/Machine_Embroidery/comments/1weeagk/), Sep 2026
- [R20] [Hat design, height restriction 55 mm](https://www.reddit.com/r/Machine_Embroidery/comments/1etn1g8/), Aug 2024 (title only)

### GitHub

- [G1] [ZigZag issue #15: feedback from a commercial shop (Melco Summit)](https://github.com/simpsoka/zigzag/issues/15), 13–15 Nov 2026
- [G2] [Ink/Stitch issues](https://github.com/inkstitch/inkstitch/issues), sorted by reactions and comments via the GitHub search API: #3954, #1677, #1416, #182, #497, #18, #142, #153, #2338
- [G3] [ZigZag issue #25: PES export places stitches incorrectly](https://github.com/simpsoka/zigzag/issues/25), fixed in 0.1.6
- [G4] [ZigZag README](https://github.com/simpsoka/zigzag)
- [G5] [Ink/Stitch issue #3954: capture embroidery simulation](https://github.com/inkstitch/inkstitch/issues/3954)

### YouTube (captions pulled unless noted)

- [Y1] [Embroidery Digitizing 101](https://www.youtube.com/watch?v=qoZg1c6UwEI), Embroidery Legacy
- [Y2] [The Do's & Don'ts of Digitizing](https://www.youtube.com/watch?v=73xW_Av0qYE), Ricoma TV
- [Y3] [Per Stitch vs Per Hour](https://www.youtube.com/watch?v=CiNPk2gMLCY), Corey Pendergraft
- [Y4] [4 Tips to Master Small Letters on Caps](https://www.youtube.com/watch?v=P4nluzCf-xs), Ricoma TV
- [Y5] [How to EASILY FIX These Digitizing Mistakes](https://www.youtube.com/watch?v=bhju-sCb8sg), Embroidery Legacy
- [Y6] [The Ultimate Embroidery Cheat Sheet](https://www.youtube.com/watch?v=n2s8V8Zaois), Romero Threads
- [Y7] [I Tested 4 Free Auto Digitizers](https://www.youtube.com/watch?v=QEq6fQIm4BU), Stitchist (vendor-made)
- [Y8] [Testing and Reviewing Ember](https://www.youtube.com/watch?v=aV45vVuB9SQ), ImeThings
- [Y9] [Boldbobbin Review](https://www.youtube.com/watch?v=x0LKyhQHVIU), ImeThings
- [Y10] [Comparing Auto Digitizing to Manual](https://www.youtube.com/watch?v=3E4_dl6cZV0), Ricoma TV
- [Y11] [Pricing your Embroidery with your Melco](https://www.youtube.com/watch?v=AmQW8rWDEdo), Melco Minutes
- [Y12] [How to Price Your Embroidery](https://www.youtube.com/watch?v=PuF5hAdYlNo), Ricoma TV
- [Y13] [Push and Pull Compensation Explained - Inspire vs Luxe](https://www.youtube.com/watch?v=9Yaz3BRAU9M), Chroma
- [Y14] ["I Test" For Embroidery](https://www.youtube.com/watch?v=p6V2U9pcDT4), Romero Threads

### Web

- [W1] [Ember](https://emberdesign.net)
- [W2] [Boldbobbin](https://www.boldbobbin.com)
- [W3] [DADE](https://dade-app.com)
- [W4] [StitchConsole](https://www.stitchconsole.com/)
- [W5] [Printify: embroidery digitizer vs software](https://printify.com/knowledge-hub/embroidery-digitizer-vs-software-for-pod-sellers/), Jul 2026
- [W6] [Hatch pricing](https://hatchembroidery.com/pricing); [Hatch upgrade FAQ](https://hatchembroidery.com/faq/upgrades)
- [W7] [Wilcom EmbroideryStudio Decorating 2026 at Swing Design](https://www.swingdesign.com/collections/all/products/wilcom-embroiderystudio-decorating-digitizing-software-2026-annual-subscription); [Wilcom: upgrade vs subscription](https://wilcom.com/resources/blog/upgrade-vs-subscription)
- [W8] [Trustpilot: hatchembroidery.com](https://www.trustpilot.com/review/hatchembroidery.com) (one review; search summary)
- [W9] PE-Design 11 retailer pages: [Sewing Machines Plus](https://sewingmachinesplus.com/products/bro-pe-design-11), [eBay reviews](https://www.ebay.com/p/931670668) (search summary)
- [W10] [It's FOSS: ZigZag](https://itsfoss.com/news/zigzag-embroidery-software/), 14 Nov 2026; Hacker News item 50470488
- [W11] [ASI: Keep Your Small Letters Crisp](https://members.asicentral.com/news/how-to/may-2018/keep-your-small-letters-crisp/), Steve Freeman, 2018
- [W12] [ASI: Hat Tricks, Embroidery Digitizing for Caps](https://members.asicentral.com/news/how-to/march-2018/hat-tricks-embroidery-digitizing-for-caps/), Steve Freeman, 2018
- [W13] Run-time sources: [Embroidery Legacy: how long does embroidery take](https://embroiderylegacy.com/how-long-does-embroidery-take/); [Wilcom runtime settings](https://docs.wilcom.com/embroiderystudio/e4/en/MainHelp/Setup/hardware/Configure_machine_runtime_settings.htm); [Wilcom low stitch-count designs](https://wilcom.com/resources/blog/high-impact-low-stitch-count-designs); retailer blogs via search summary
- [W14] [Impressions: NNEP State of Embroidery Pricing 2026](https://impressionsmagazine.com/news/nnep-state-of-the-embroidery-industry-pricing-practices-report/169749/), Jun 2026
- [W15] [Graphics Pro: Stop pricing stitches & start pricing orders](https://cahaba-media-group.foleon.com/graphics-pro/june2026/pricing-stitches), Jennifer Cox, Jun 2026
- [W16] [InkSoft idea board: sizing for .dst files](https://ideas.inksoft.com/posts/p/sizing-for-dst-files) (search summary)
- [W17] [Printify: what is digitization](https://help.printify.com/hc/en-us/articles/4483629986321-What-is-digitization) (search summary)
- [W18] [EduTechWiki: Embroidery format DST](https://edutechwiki.unige.ch/en/Embroidery_format_DST); [KDE Liberty: Tajima Ternary](https://community.kde.org/Projects/Liberty/File_Formats/Tajima_Ternary)
- [W19] [Ink/Stitch thread colour docs](https://inkstitch.org/docs/thread-color/); [Ink/Stitch file formats](https://inkstitch.org/docs/file-formats)
- [W20] [Wilcom EmbroideryStudio 2026](https://www.wilcom.com/e42)
- [W21] [Amann: ticket numbers](https://www.amann.com/knowledgehub/amann-wiki/sewing-thread-numbering-explained-tex-nm-denier-and-ticket-numbers/ticket-numbers/); [ASTM D3823](https://store.astm.org/d3823-24.html) (search summary)
- [W22] Text and cap size guides via search summary: [PI World](https://www.piworld.com/embroidery-digitizing-tips-on-creating-designs-with-letters/all), [Printify](https://help.printify.com/hc/en-us/articles/4483608843921-How-do-I-prepare-my-design-for-embroidery), [Fourthwall](https://help.fourthwall.com/create-and-sell-products/best-practices/embroidery-best-practices.md), [Wilcom fonts](https://help.wilcom.com/portal/en/kb/articles/embroidery-fonts-printing-fonts), [Gunold "I Hate Hats"](https://s3.amazonaws.com/assets.itemextend.com/gunoldusa/media/documents/Presentation_-_I_Hate_Hats.pdf)
- [W23] [Wilcom: about auto fabrics](https://docs.wilcom.com/embroiderystudio/28/en/OnlineHelp/Digitizing/properties/properties-9.htm)
- [W24] [Wilcom: stitch spacing or density](https://wilcom.com/resources/blog/stitch-spacing-or-density)
- [W25] [Wilcom: apply automatic pull compensation](https://docs.wilcom.com/embroiderystudio/28/en/OnlineHelp/Quality/stabilizing/stabilizing-17.htm)
- [W26] [EduTechWiki: Embroidery concepts](https://edutechwiki.unige.ch/en/Embroidery_concepts)
- [W27] [Ink/Stitch font library](https://inkstitch.org/fonts/font-library/); [satin column docs](https://inkstitch.org/docs/stitches/satin-column/)
- [W28] [Impressions: Pricing Practices for Embroidery](https://impressionsmagazine.com/embroidery/production/pricing-practices-for-embroidery/), Deborah Jones, 2014
- [W29] Price guides via search summary: [Printful](https://www.printful.com/blog/how-to-price-embroidered-products), [Fash](https://fash.com/costs/embroidery-cost), [Thumbtack](https://www.thumbtack.com/p/embroidery-cost)
- [W30] [G2: EmbroideryStudio e4](https://g2.com/products/embroiderystudio-e4/reviews); [Capterra: EmbroideryStudio](https://www.capterra.com/p/89453/EmbroideryStudio/) (search summary; direct fetch blocked)
- [W31] [Embrilliance StitchArtist prices](https://embrilliance.com/product-category/embrilliance-software/stitchartist)
- [W32] [Ricoma Chroma](https://ricoma.com/products/chroma); [Melco DesignShop 12](https://info.melco.com/designshop12) (search summaries)
- [W33] [Wilcom Workspace Estimator](https://wilcom.com/workspace/estimator); [Printavo](https://www.printavo.com/blog/embroidery-management-software); [YoPrint](https://www.yoprint.com/embroidery-software); [DecoNetwork](https://www.deconetwork.com/embroidery) (search summaries)

### Open source and papers

- [O1] [pyembroidery](https://github.com/EmbroidePy/pyembroidery) (MIT); [EmbroideryIO](https://github.com/EmbroidePy/EmbroideryIO) (MIT)
- [O2] [libpes](https://github.com/frno7/libpes) (GPL-3.0)
- [O3] [libembroidery](https://github.com/Embroidermodder/libembroidery) (Zlib); [stitch_generator](https://github.com/bastanja/stitch_generator) (MIT); [stitch.js](https://github.com/stitchables/stitch.js) (MIT); [embroidery-viewer](https://github.com/leomurca/embroidery-viewer) (MIT); [respira](https://github.com/jhbruhn/respira) (Apache-2.0). Licences as reported by the GitHub API on 20 Nov 2026
- [O4] [Ink/Stitch](https://github.com/inkstitch/inkstitch) (GPL-3.0); [embroidery-fonts](https://github.com/inkstitch/embroidery-fonts) (no repository licence)
- [O5] [PEmbroider](https://github.com/CreativeInquiry/PEmbroider) (GPL-3.0 and ACSL 1.4)
- [O6] [embroidery-streamlines](https://github.com/desmondlzy/embroidery-streamlines) (MPL-2.0); DOI 10.1111/cgf.14770
- [O7] [vtracer](https://github.com/visioncortex/vtracer) (MIT); [imagetracerjs](https://github.com/jankovicsandras/imagetracerjs) (Unlicense); [potrace JS port](https://github.com/kilobtye/potrace) (GPL-2.0); [autotrace](https://github.com/autotrace/autotrace) (GPL-2.0); [opentype.js](https://github.com/opentypejs/opentype.js) (MIT); [hersheytextjs](https://github.com/techninja/hersheytextjs) (MIT)
- [O8] [StitchOver, arXiv 2609.08311](https://arxiv.org/abs/2609.08311); [OriStitch, arXiv 2412.02891](https://arxiv.org/abs/2412.02891); [One-shot Embroidery Customization, arXiv 2509.18948](https://arxiv.org/abs/2509.18948); [US6947808](https://patents.google.com/patent/US6947808) (search summaries)
