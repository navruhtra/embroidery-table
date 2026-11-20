// The third-party and shared files the Embroidery Table ships, in one place (data only, no side effects).
// fetch-vendor.mjs downloads the Separation Table files into src/vendor/separation-table/ (git-ignored); the
// polygon-clipping files are committed in src/vendor/polygon-clipping/. notices.mjs writes THIRD-PARTY-NOTICES.md
// and src/vendor.sha256 from these pins, and fetch-vendor.mjs and CI check the bytes against src/vendor.sha256.

/** The Separation Table (MIT, American Dream Network), downloaded from its public repository at a pinned commit.
    The page uses its stylesheet only; nothing of its engine. */
export const ENGINE = {
  name: "Separation Table stylesheet",
  repo: "navruhtra/separation-table",
  commit: "b2eb15aeab092333f5b09e4f396a1981d1e309bf",
  license: "MIT",
  // repository path → src/vendor/ path
  files: {
    "LICENSE": "separation-table/LICENSE",
    "src/bench.css": "separation-table/bench.css",
  },
};
export const rawUrl = (e, path) => `https://raw.githubusercontent.com/${e.repo}/${e.commit}/${path}`;

/** Third-party work, in the order THIRD-PARTY-NOTICES.md lists it. `license` is the file holding its licence text. */
export const NOTICES = [
  { name: "polygon-clipping 0.15.7", url: "https://github.com/mfogel/polygon-clipping", spdx: "MIT",
    use: "Vendored in src/vendor/polygon-clipping/ for the Path panel's unite, minus front and intersect.",
    license: "src/vendor/polygon-clipping/LICENSE.md" },
  { name: "splaytree 3.1.2", url: "https://github.com/w8r/splay-tree", spdx: "MIT (includes a tslib helper, Apache-2.0)",
    use: "Vendored as src/vendor/polygon-clipping/splaytree.esm.js, which polygon-clipping imports.",
    license: "src/vendor/polygon-clipping/LICENSE-splaytree.md" },
  { name: "robust-predicates 3.0.2", url: "https://github.com/mourner/robust-predicates", spdx: "Unlicense",
    use: "Vendored as src/vendor/polygon-clipping/robust-predicates/, which polygon-clipping imports.",
    license: "src/vendor/polygon-clipping/robust-predicates/LICENSE" },
  { name: "pyembroidery 1.5.1", url: "https://github.com/EmbroidePy/pyembroidery/tree/1.5.1", spdx: "MIT",
    use: "The DST, EXP, JEF, PES/PEC and VP3 readers and writers, the Brother and Janome thread palettes, the trim rule and the INF writer are ported from it. It is also the test referee (not shipped).",
    license: "licenses/pyembroidery.LICENSE" },
  { name: "Embroidermodder test files", url: "https://github.com/Embroidermodder/Embroidermodder", spdx: "Zlib",
    use: "The stitch files in test-files/ (test data, not part of the page).",
    license: "licenses/embroidermodder.LICENSE" },
  { name: "Separation Table stylesheet", url: `https://github.com/${ENGINE.repo}/tree/${ENGINE.commit}`, spdx: "MIT",
    use: "src/bench.css, downloaded to src/vendor/separation-table/bench.css by npm run setup: the page's base styles.",
    license: "src/vendor/separation-table/LICENSE" },
];
