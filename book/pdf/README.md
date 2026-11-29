# Book PDF

A 6×9 inch draft of *Visual Demonstrations of Statistical Concepts*. Book view links to the built file as Draft PDF:

`book/visual-demonstrations.pdf`

The generator reads the live Book view. It does not keep a separate copy of the chapter prose.

## Rebuild

From the repository root, with Node and Google Chrome:

```bash
node book/pdf/build.mjs
```

That writes `book/visual-demonstrations.pdf`. The script:

1. Reads `book/index.html` and `book/chapter-1.html` through `book/chapter-4.html`.
2. Uses the stills already in `book/stills/`, one figure per demonstration, plus the later-page figures named in `book/pdf/extra-figures.json`.
3. Prints the locked cover from `book/pdf/sources/cover.html` and `sources/images/cover-bg-a-with-drift.jpg`.
4. Prints the front matter in `book/pdf/sources/front-matter.html`, inserts a list of figures with the body page numbers, and sets the preface folio to match.
5. Makes the printed web addresses, contents entries, demonstration list, and figure list into links, and adds an outline of the front matter, chapters, and sections.

Self-tests are left out. The interactive pages are not screenshotted again unless you refresh the extra figures.

## Extra figures

Six stills are a second or third figure for a demonstration whose chapter text already walks through a later page:

- Building the Normal Distribution: exponential growth, then the smooth bell. The Book view still remains the finished curve.
- ANOVA Assumptions: similar spread, then independence. The Book view still remains the normality page.
- Multiple Regression and ANOVA Equivalence: one binary predictor, then dummy codes for three groups. The Book view still remains the two-continuous page.

Refresh those PNGs from the demonstrations, then rebuild:

```bash
node book/pdf/capture_extras.mjs
node book/pdf/build.mjs
```

## Cover and front matter

`sources/` is the locked cover and the approved front matter. The cover background is `sources/images/cover-bg-a-with-drift.jpg`. Do not draw a new cover. The interior title page stays black and white.

The generative-AI note says the cover and front matter were prepared with generative AI, and that the type on the cover was overlaid in code. The figures are screenshots of the demonstrations. The library citation on the copyright page stays Version 0.1.8.

`sources/cover-locked-6x9.pdf` is the approved cover render. The build prints the cover from the HTML and that background image.

Jacket, spine, and back cover are not part of this PDF.
