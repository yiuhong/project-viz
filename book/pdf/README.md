# Book PDF

A 6×9 inch draft of *Visual Demonstrations of Statistical Concepts*. Book view links to the built file as Download PDF:

`book/visual-demonstrations.pdf`

The generator reads the live Book view. It does not keep a separate copy of the chapter prose. A span marked book-only stays on the website. A span marked pdf-only is what this PDF prints in its place. The cover thumbnail is in the Book view contents rail, under Download PDF. This generator reads the article, not that rail, so the PDF does not print the thumbnail. The build rejects a printed block that contains it.

## Rebuild

From the repository root, with Node and Google Chrome:

```bash
node book/pdf/build.mjs
```

That writes `book/visual-demonstrations.pdf`. The script loads KaTeX 0.19.1 through [`assets/vendor-loader.js`](../../assets/vendor-loader.js) and waits until the formulas are typeset and the KaTeX fonts are ready before it measures or prints. The script:

1. Reads `book/index.html`, `book/chapter-1.html` through `book/chapter-11.html`, and `book/suggested-answers.html`. A `p.book-part` in that HTML is a part heading. It is listed in the contents and opens a part page. A chapter with no demonstrations is left out of the list of demonstrations.
2. Uses the stills already in `book/stills/`. Each demonstration is one figure. A second view is panels (a) and (b) of that figure, read from the chapter HTML.
3. Prints the cover from `book/pdf/sources/cover.html`. The density hills are inline SVG in that file.
4. Prints the front matter in `book/pdf/sources/front-matter.html`, inserts a list of figures with the body page numbers, and sets the preface, acknowledgements, and about-the-author folios to match.
5. Makes the printed web addresses, contents entries, demonstration list, and figure list into links, and adds an outline of the front matter, parts, chapters, sections, and the back matter. Each outline entry goes to the page whose heading matches that entry. Front-matter pages are found from the printed destination ids, so a longer Contents or list of figures cannot leave List of demonstrations pointing at a contents continuation. The PDF prints When a Moderation Test Misleads for that Chapter 6 demonstration. The live page remains `statistics/moderation_pitfalls_lab.html`.
6. Adds a glossary, a notation and formula summary, and the suggested answers after the chapters. The glossary and the notation summary come from `book/pdf/back-matter.mjs`. Suggested answers is the Book view page `book/suggested-answers.html`, printed after Notation and formulas. In a main figure caption, the figure identifier (the word Figure and the number, not the period after the number) links to that demonstration’s live page and is underlined with a thin rule in the caption ink. The demonstration title and the subhead are not links. Lettered sub-figure captions are not links. The build checks those links, the back matter, the first-use italics, the acknowledgements page, and the about the author page.

Self-tests are left out. The interactive pages are not screenshotted again unless you refresh the stills.

## Typography

The interior is a bound 6×9 page. Body prose is 10.5pt Crimson Text, line-height 1.3, justified, with a 1.2em first-line indent and English hyphenation (`lang="en-GB"` and `hyphens: auto` on the prose). Headless Chrome hyphenates only when its hyphenation dictionaries are installed, so the build copies `sources/hyphen-data/` into the temporary Chrome profile before it measures or prints. Do not delete that folder.

Margins are mirrored. Odd pages are recto: inner 1.0in, outer 0.8in, top 0.85in, bottom 0.9in. The text measure is 4.2in. The cover keeps its own type inset. Liberation Sans stays on the cover and the title-page author line. Equations in the chapters and in the notation appendix are LaTeX in the chapter source, typeset by KaTeX at the body size in black. The gloss under an equation stays in Crimson Text. Running heads use the full book title on even pages and the chapter title on odd pages. Chapter openings, the cover, the title page, and the copyright page have no running head. Glossary, notation, and suggested-answers pages keep a running head too: the full title on the verso, and Glossary, Notation and formulas, or Suggested answers on the recto.

## Figure settings

These settings were confirmed on 1 Dec 2026. Book view and the PDF use them for every chapter. Do not mint a second system.

One figure per demonstration. A second view is panels (a) and (b) of that one figure, under one caption: “Figure 2.1.1. Title. (a) … (b) …”. There is no figure number such as 2.1.1a, and a lettered panel has no List of figures entry of its own. A sequence that would crowd a 6×9 page stays in the prose. The Datasaurus dozen in Chapter 1 is the example. ANOVA’s independence check, and the 2×2 reading of the regression–ANOVA equivalence, are named in the prose for the same reason.

Stills are crops of the live demonstrations, the plot rather than the controls, with about 40 device pixels of white padding on every side so the axis labels sit inside the frame.

In the PDF the figure block is centered in the measure. That block is the single still, or the `.fig-panels-frame` when two panels share a width. A narrow frame, such as a pair of tall stills, keeps that shared width and sits in the middle. The caption under the figure is centered too. The caption-id underline is unchanged. Book view stills stay left-aligned.

In the PDF, stacked panels sit in one outer `.fig-panels-frame` rectangle: one 0.6pt black border, white background, overflow hidden. Each `.fig-panel` has border 0, margin 0, padding-top 0.26in, and a white background. Images have border 0. The divider is only the lower panel’s top border, `.fig-panel + .fig-panel { border-top: 0.6pt solid #000000; }`. The letters (a) and (b) are italic 9pt overlays, not baked into the PNGs and not links, at top 0.08in and left 0.08in in the white band above the picture.

The wrapping frame has one shared inline width: the narrower of the two stills at the 3.15in height cap, inside the 4.2in measure (`PANEL_MEASURE_IN`, `PANEL_MAX_HEIGHT_IN`, `panelDisplayWidth`). `.fig-panel` and `.fig-panel img` are `width: 100%`, and the image is `height: auto`. The image rule does not set `max-height: 3.15in`.

In Book view the same two stills sit in one card (`.book-still-panels`). The letters are bold and left-aligned, immediately above each picture, inset from the card edge (`.book-panel-tag` padding `0.55rem 0 0.35rem 0.7rem`, and `0.6rem` on top for the first). The open control is at the top-right of the card (`.book-still-open` at `top: 0.45rem; right: 0.45rem`), on the same row as (a), not on the first picture. The caption bar comes after both panels and opens the live demonstration.

The caption treatment is unchanged. Only the figure identifier — the word Figure and the number, not the period after the number — is underlined, in the caption ink, and is the link to the live demonstration. The title and the short subhead are unmarked. Lettered panel labels are not links. In-text “Figure” mentions are not links. Contents, the list of demonstrations, the list of figures, copyright-page addresses, and reference DOIs stay unmarked.

The list of demonstrations is unchanged. The list of figures picks up each new figure from the chapter HTML. `extra-figures.json` stays empty: a later chapter does not add a second figure number.

Figures 3.1.2 and 3.1.3 were recaptured on 1 Dec 2026 so each still shows the design its caption names. Each demonstration stays one figure, with two panels. (a) is the current independent samples, or the current paired sample, pre to post and the difference. (b) is the sampling-distribution pile. The independent pile is labeled by the heading above the chart, Mean Diff (X̄₂ − X̄₁), because that chart has no axis title. The paired pile keeps its axis titles, Frequency and Sample Mean Difference.

The pile shot waits until that run has finished and the chart has stopped moving. The bars ease in through a short height transition, and the frequency axis eases in after the domain grows, so an early shot leaves the bars hanging above the axis on the opening 0–10 scale. The capture waits until each bar’s rendered height matches its final height and the frequency ticks have stayed still, then removes the page’s resize listener so the screenshot cannot rebuild the chart and start those transitions again. A finished independent pile of 1,000 runs rescales that frequency axis. The paired pile of 100 runs keeps the scale that run settles on.

Refresh the stills, then rebuild. `chapter-1` refreshes only Chapter 1. `chapters` refreshes Chapters 2–4. An optional third argument refreshes one of those slugs.

```bash
node book/pdf/capture_extras.mjs chapter-1
node book/pdf/capture_extras.mjs chapters
node book/pdf/capture_fold.mjs
node book/pdf/build.mjs
```

`capture_fold.mjs` refreshes the eight stills added in version 0.1.15: signal detection, the ROC, the probit bridge, the matrix regression pages, and logistic regression. It does not recapture stills that were already in the book. Pass `remaining` to capture the six demonstrations folded after that: tasting soup, the four moderation pages, and Fechner’s binary decisions.

## Cover and front matter

`sources/` is the cover and the approved front matter. The cover is four overlapping density hills, drawn as inline SVG in `cover.html` and coloured in `cover.css`: a deep slate field, white type, and hills in blue, teal, amber, and red, with the blue hill cropped on the left. The interior title page stays black and white.

The generative-AI note says the front matter was prepared with generative AI. The density hills on the cover are specified in code, and the type is overlaid in code. This cover is not a generative-AI image. The figures are screenshots of the demonstrations. The copyright page cites the book first, then the library. The library citation stays Version 0.1.17, and it remains the formal citation of the Project Viz library.

`sources/cover-locked-6x9.pdf` is the cover render for this design. The build prints the cover from the HTML.

Jacket, spine, and back cover are not part of this PDF.
