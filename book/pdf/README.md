# Book PDF

A 6×9 inch draft of *Visual Demonstrations of Statistical Concepts*. Book view links to the built file as Download PDF:

`book/visual-demonstrations.pdf`

The generator reads the live Book view. It does not keep a separate copy of the chapter prose.

## Rebuild

From the repository root, with Node and Google Chrome:

```bash
node book/pdf/build.mjs
```

That writes `book/visual-demonstrations.pdf`. The script loads KaTeX 0.19.1 through [`assets/vendor-loader.js`](../../assets/vendor-loader.js) and waits until the formulas are typeset and the KaTeX fonts are ready before it measures or prints. The script:

1. Reads `book/index.html` and `book/chapter-1.html` through `book/chapter-4.html`.
2. Uses the stills already in `book/stills/`. Chapter 1 may add a lettered frame from that same folder. Later chapters add the pages named in `book/pdf/extra-figures.json`.
3. Prints the cover from `book/pdf/sources/cover.html`. The density hills are inline SVG in that file.
4. Prints the front matter in `book/pdf/sources/front-matter.html`, inserts a list of figures with the body page numbers, and sets the preface, acknowledgements, and about-the-author folios to match.
5. Makes the printed web addresses, contents entries, demonstration list, and figure list into links, and adds an outline of the front matter, chapters, sections, and the back matter.
6. Adds a glossary and a notation and formula summary after the chapters, from `book/pdf/back-matter.mjs`. In a main figure caption, the figure identifier (the word Figure and the number, not the period after the number) links to that demonstration’s live page and is underlined with a thin rule in the caption ink. The demonstration title and the subhead are not links. Lettered sub-figure captions are not links. The build checks those links, the back matter, the first-use italics, the acknowledgements page, and the about the author page.

Self-tests are left out. The interactive pages are not screenshotted again unless you refresh the extra figures or the Chapter 1 sequences.

## Typography

The interior is a bound 6×9 page. Body prose is 10.5pt Crimson Text, line-height 1.3, justified, with a 1.2em first-line indent and English hyphenation (`lang="en-GB"` and `hyphens: auto` on the prose). Headless Chrome hyphenates only when its hyphenation dictionaries are installed, so the build copies `sources/hyphen-data/` into the temporary Chrome profile before it measures or prints. Do not delete that folder.

Margins are mirrored. Odd pages are recto: inner 1.0in, outer 0.8in, top 0.85in, bottom 0.9in. The text measure is 4.2in. The cover keeps its own type inset. Liberation Sans stays on the cover and the title-page author line. Equations in the chapters and in the notation appendix are LaTeX in the chapter source, typeset by KaTeX at the body size in black. The gloss under an equation stays in Crimson Text. Running heads use the full book title on even pages and the chapter title on odd pages. Chapter openings, the cover, the title page, and the copyright page have no running head. Glossary and notation pages keep a running head too: the full title on the verso, and Glossary or Notation and formulas on the recto.

## Extra figures

Chapter 1 sequences are lettered sub-figures in `book/chapter-1.html`, with the PNGs in `book/stills/`. Book view and the PDF both show those frames. The build reads them from the chapter, so they are not listed in `extra-figures.json`. A sequence is the main still plus at most two lettered frames.

Six stills for later chapters are a second or third figure for a demonstration whose chapter text already walks through a later page. Those stay in the PDF only:

- Building the Normal Distribution: exponential growth, then the smooth bell. The Book view still remains the finished curve.
- ANOVA Assumptions: similar spread, then independence. The Book view still remains the normality page.
- Multiple Regression and ANOVA Equivalence: one binary predictor, then dummy codes for three groups. The Book view still remains the two-continuous page.

Refresh the later-chapter PNGs, or the Chapter 1 sequences, then rebuild. `chapter-1` refreshes only the Chapter 1 stills; `later` refreshes only the six below.

```bash
node book/pdf/capture_extras.mjs
node book/pdf/build.mjs
```

## Cover and front matter

`sources/` is the cover and the approved front matter. The cover is four overlapping density hills, drawn as inline SVG in `cover.html` and coloured in `cover.css`: a deep slate field, white type, and hills in blue, teal, amber, and red, with the blue hill cropped on the left. The interior title page stays black and white.

The generative-AI note says the front matter was prepared with generative AI. The density hills on the cover are specified in code, and the type is overlaid in code. This cover is not a generative-AI image. The figures are screenshots of the demonstrations. The copyright page cites the book first, then the library. The library citation stays Version 0.1.8, and it remains the formal citation of the Project Viz library.

`sources/cover-locked-6x9.pdf` is the cover render for this design. The build prints the cover from the HTML.

Jacket, spine, and back cover are not part of this PDF.
