# Contributing

Thank you for helping Project Viz.

## Bugs

Report a bug or a teaching error on [GitHub Issues](https://github.com/yiuhong/project-viz/issues). Name the demo page, what you expected, and what happened.

## Ideas

GitHub Discussions are not enabled for this repository. Suggest an idea on [GitHub Issues](https://github.com/yiuhong/project-viz/issues). Start the title with "Idea:".

## Pull requests

Pull requests are welcome. Opening a pull request is not a guarantee of merge.

Small corrections — a wrong label, a broken link, a clearer sentence — are the easiest to review. Keep teaching text, explanations, and figures under CC BY 4.0, and source code under MIT, as [LICENSE](LICENSE) and [LICENSE-CODE](LICENSE-CODE) describe. [license.html](license.html) lists that split.

Before a draft comes back for review, follow [Revision review](#revision-review).

## Teaching source

Before you add a new demonstration, name the textbook passage, classic paper, or other reputable teaching source the lesson is based on. If there is no such source, do not add the page yet.

AI may help implement the demonstration. It must not be the origin of the lesson.

When the teaching depends on that source, cite it as [Teach and Learn](#teach-and-learn) already requires: a short teaching note next to that teaching, marked `data-teach="detail"`. There is no blanket bibliography. Footer, license, and cite-the-library pages do not need a reference list of their own. A new demonstration still follows that object list.

Do not invent a citation. If a source is uncertain, say so in the pull request and skip the guess. Do not add a citation to an existing demonstration in order to apply this rule, and do not invent one when you next touch the page.

## Self-tests

A self-test question must test the knowledge and concepts the track teaches, not the specifics of a demonstration’s setup.

Ask about the idea (a definition, a rule, or a relationship). Do not ask how a particular page is drawn, which control to move, which color a curve uses, or what a connection note says.

Do not use stems such as “on this track,” “on this page,” or “the connection note says.”

A question must still be answerable from what the track teaches. Do not invent facts or citations.

A review link back to the relevant demonstration is fine. The question stem itself stands without that page’s apparatus.

Apply this when you write a new self-test, and when you next revise an existing one. Do not rewrite an existing check or question bank only to apply this rule. This is not a library-wide rollout of the ten-question review on Shape and pictures. The Center and spread trial in [Teach and Learn](#teach-and-learn) stays a trial on that track.

## Shell

Home, Catalog, Book view, Cite & reuse, and Licenses load [`assets/foundation.css`](assets/foundation.css). Do not link a stylesheet or a script from the personal site. Every published page loads [`assets/theme.js`](assets/theme.js) and [`assets/theme.css`](assets/theme.css) first in `<head>`, then [`assets/theme-overrides.css`](assets/theme-overrides.css) and [`assets/theme-redraw.js`](assets/theme-redraw.js). Auto is the default and follows `prefers-color-scheme`. The Auto / Light / Dark switcher is shared chrome. Light and Dark stay in `localStorage` under `viz-theme` until the visitor returns to Auto. Light mode stays the shipped monochrome sheet. Dark mode uses charcoal paper, lifted plot colours, and the same selected-chip contrast. The notebook sheet ([`assets/notebook.css`](assets/notebook.css)) is on Home, Catalog, `tracks.html`, and Book view (the overview and the chapters): white paper, black UI ink, a faint blue grid, and a thin muted red margin in light mode, and the same sheet on charcoal in dark mode. On Book view that grid and margin are on the side menu, and the main column is plain paper. Do not paint that grid over the main column, a still, a plot, a canvas, a connection note, or a demonstration iframe. Cite & reuse and Licenses stay plain. Statistics pages take a quieter version of that sheet from [`assets/stats-demo-theme.css`](assets/stats-demo-theme.css). Do not paint the grid over a plot, a canvas, or a connection note. The public catalog is statistics.

## Range sliders

The 44px phone and coarse-pointer range target is the standing standard for every new demonstration. Do not reinvent a thin `appearance: none` track.

A new demonstration must:

- load the shared theme, [`assets/stats-demo-theme.css`](assets/stats-demo-theme.css)
- keep `class="demo-page"` on `body`
- leave the shared rule alone: under `(max-width: 768px), (pointer: coarse)`, `body.demo-page input[type="range"]` is a 44px hit box (an 8px track and a 28px thumb)
- load Teach and Learn, and mark the page, as [Teach and Learn](#teach-and-learn) requires. That markup is the standing standard for every new demonstration and every new Book view connection page.
- name the textbook passage, classic paper, or other reputable teaching source the lesson is based on, as [Teaching source](#teaching-source) requires. If there is no such source, do not add the page yet. AI may help implement the demonstration. It must not be the origin of the lesson.

Page-specific thumb colors are fine. Do not override that hit box back to a thin track.

## Demo interface

These are general chrome rules, not a strict template. Do not rebuild an existing demonstration so it looks like Multiple Regression and ANOVA Equivalence. Apply the rules on a new public catalog demonstration, and when you next touch an existing page. Do not restyle the current library in order to apply them. Do not require every demonstration to adopt a Levene-specific layout.

[Chrome](#chrome) covers section tabs, the black intro panel, the 16px gap between cards, the 10px gap from a panel heading to its first body line, panel headings at 1.05rem and panel body text at 0.98rem, panel body line spacing, concise panel copy, the References name for a references panel, which panel a view shows, and the wording of a visible label. Apply these on a new public catalog demonstration, and when you next touch an existing page. Do not restyle the library in order to apply them.

[Revision review](#revision-review) is the list to use before you change a visual detail, and before a draft comes back for review.

[Shell](#shell) covers the notebook sheet and the statistics theme. [Range sliders](#range-sliders) is the 44px standard. That section is also where a new demonstration loads the matching shared theme and keeps `class="demo-page"` on `body`.

The public catalog is statistics. A statistics page loads [`assets/stats-demo-theme.css`](assets/stats-demo-theme.css). It needs the embed hook and an embedding contract: when `html` has `viz-embedded`, hide the return link and keep the shell pane free of a page-level horizontal scrollbar. Do not invent a third library-chrome theme.

Catalog and Book view open a demonstration with `embed=shell`. Run the existing hook so that query adds `viz-embedded` on `html`. Fullscreen and iframe sizing in the shell depend on it. Copy the one-liner the other demonstrations already use:

```html
<script>if(/[?&]embed=shell(?:&|$)/.test(location.search))document.documentElement.classList.add("viz-embedded");</script>
```

Do not stack competing vertical scrollports that hide controls, clip the figure, or paint a scrollbar over a canvas. On a stacked phone or a narrow window, the page should usually be the only vertical scroller. A desktop inspector may still scroll when the page is locked to the viewport, provided the plot is not also a vertical scroller. A locked-viewport animation page may use `overflow: hidden`. It then needs a stacked-narrow fallback that unlocks page scroll.

A graph must not prevent scrolling the page. The whole plot can scroll the page; only dragging a data point, or the same kind of direct move, should capture the gesture. Levene’s Test is a live example: the plot scrolls the page, and dragging a point moves that point. [Rules for a new page](docs/plotting-conventions.md#rules-for-a-new-page) is the same rule.

Live controls stay beside the figure or immediately above it. Do not put them under a long formula, a block of prose, or a table in the same column. No particular grid, sidebar, or tab strip is required. A short shared control bar above several plots that must be seen together is fine.

A click-or-tap action, such as Resample or Run 500 samples, is not a status control. It stays white at rest and must not look selected after a tap, or after a nearby chip is pressed. Keep the always-black primary style (`.demo-btn-primary`) for a clearly prominent command such as Reset. In dark mode a primary command stays outlined at rest, so it does not take the selected-chip fill. Do not use `.demo-btn-primary` to mean the current selection. A running command can be pressed and is still a command. Levene’s Test is a live example: Resample and Run 500 samples stay white at rest, and Reset is the primary command. Leave the shared sheet as it is. [Actions](docs/button-conventions.md#actions) is the same rule. Apply this on a new public catalog demonstration, and when you next touch an existing page. Do not restyle the current library in order to apply it.

A formula or a table may recede into a tab or a disclosure only when it is reference material. When the live equation, the plug-in arithmetic, or the sum-of-squares partition is the lesson, it stays on screen next to the figure. Variance Explained, Covariance and Correlation, and Moments keep that material in view. [Formulae](#formulae) is how those equations are set. When that formula panel also defines the symbols, [Symbols](#symbols) is the inset box for the legend.

Name the axis, the legend, and the readout by the quantity (sample mean, SSE, frequency), not by a generic y or value. Give the plot the space you free up, with axis lines, ticks, numeric tick labels, and titled axes. For F, t, or χ², write the degrees of freedom in ordinary parentheses after the letter, for example F(2, 27). The axis title for an F plot may still be “F”; the df belong on the equation or the observed-F marker, not necessarily in the axis title. Levene’s Test is a live example: the F plot is titled F and Density, and the degrees of freedom sit on the equation and the observed-F marker. Do not require every demonstration to draw an F plot. [Rules for a new page](docs/plotting-conventions.md#rules-for-a-new-page) is the same rule.

Optional extra stage narrative may have a Show/Hide control at every size. It may start closed when the window is tight if the visitor has no saved choice. A saved preference is allowed. It is not required, and it is not forbidden. Do not auto-collapse text that is the only instructional content. Do not add this chrome to a demonstration that has no stage narrative. That narrative is commentary, so mark it `data-teach="detail"`. Its Show/Hide may close the extra narrative. It does not close the short commentary object that default Learn still shows, and it is not a substitute for Teach.

### Interface principles

Use this list when you compose a new demonstration, and when you next touch an existing one. These principles are the standard for composing the page, not a layout to copy. Do not rebuild an existing demonstration so it looks like Multiple Regression and ANOVA Equivalence. A different grid, sidebar, or document flow is fine when the page follows these principles. That demonstration’s Controls / Model / Fit tabs, its 960px, 500px, and 900px breakpoints, the `min(52vh, 90vw)` plot height, and the `demo-library-regression-anova-step-description` preference key stay that page’s chrome.

- The figure comes first. The figure, canvas, or plot is what the page is for. Controls stay beside the figure or immediately above it. Do not put them under a long formula, a block of prose, or a table in the same column.
- Controls update the figure at once.
- The live equation or readout stays with the plot. When that equation, the plug-in arithmetic, or the sum-of-squares partition is the lesson, it stays on screen next to the figure, in Learn and in Teach. A formula that is only reference material may sit in a disclosure.
- Show a panel only on the view that needs it. A live readout follows the current mode — do not show every alternative at once unless that comparison itself is the lesson. Levene’s Test is a live example: Procedure shows the readout for the current center, and Robustness hides it. Do not require every demonstration to adopt that layout.
- After a finished run of many samples, one sentence can state what that run showed, built from the actual counts, not a canned line. Do not require every demonstration to have a Monte Carlo run. Levene’s Test is a live example: the sentence after the run is built from that run’s counts.
- Phone and coarse-pointer sliders stay a 44px target. [Range sliders](#range-sliders) is that rule. Do not paint the hit box back to a thin track.
- No scrollbar inside a panel. The content wraps or fits in the card. A formula in a note fits in that panel without a scrollbar. On a stacked phone or a narrow window, the page is the vertical scroller. The locked-viewport cases later in this section still stand: a desktop inspector may scroll when the page is locked to the viewport. The plot is not also a vertical scroller. Never put a scrollbar over a canvas.
- A graph must not prevent scrolling the page. The whole plot can scroll the page; only dragging a data point, or the same kind of direct move, should capture the gesture. Levene’s Test is a live example: the plot scrolls the page, and dragging a point moves that point.
- Neighbouring panels and cards do not touch. Leave a clear, consistent gap between them, and keep them aligned. Use a 16px gap, the spacing on Galton’s Regression to the Mean, not a one-off.
- Inside a panel or card (`.demo-card`), keep a consistent 10px vertical gap between the panel heading (`<h2>` / `<h3>`) and its first line of body text or subtitle/hint. Use `gap: 10px` on a flex-column card, or `margin-bottom: 10px` on the heading. Do not nest a subtitle/hint `<span>` inside the `<h2>` where it collapses that gap to 0px. Put a panel subtitle/hint in its own `<p>` sibling after `<h2>` so every panel shares the same 10px heading-to-body rhythm.
- Inside a demonstration panel, panel headings are 1.05rem and bold, and panel body text is 0.98rem. Body text includes notes, paragraphs, lists, table text, tracker text, hints under a panel heading, slice notes, formulae in panels, symbol definitions, callouts, and References entries. This applies to catalog demonstrations, including pages whose panels are not `.demo-card`. Do not shrink only some panels on a phone. If text must wrap, let it wrap.
- Inside a panel, body text uses line-height 1.45. That body text includes paragraphs, notes, list items, references, table text, displayed formulae, and explanatory figure captions. Panel headings, plot labels, buttons, chips, and the page title keep their own line-height. Consecutive paragraphs and stacked formula lines inside a panel use a 10px gap, the same gap as the heading-to-body rhythm. Keep that gap so separate paragraphs stay distinct from wrapped lines. References entries share one item gap of 0.55em. A compact readout list, such as the centering-invariance tracker on Moderation and Mean-Centering, may keep a 2px item gap. A caption immediately under a plot or figure may keep the plot-to-caption gap, such as 6px on Mann-Whitney U and 2px on Mann-Whitney U p-value. A short gloss under a large result number may keep its tighter gap. Compact readout lines, such as the comparison cards on Chi-Square Independence and the degrees-of-freedom lines on z-Distribution vs t-Distribution, may keep their tighter gap. Side-by-side readout rows are not consecutive paragraph gaps. Notes that sit in the page stack between panels keep the 16px panel gap. The shared values live in [`assets/stats-demo-theme.css`](assets/stats-demo-theme.css).
- Avoid panels that are very dense with text. Do not set a numeric word limit. Include a mainly-text panel only when it is necessary and the information is essential, such as a formula or other important information needed to understand the figure. Do not break one long text into several small text panels. Shorten the copy, or drop what is not essential. Splitting a long passage across multiple text-only panels is not an acceptable fix for density. Do not invent copy. A sourced essential teaching note may be tightened; it must not be shredded into a row of small text panels, and it must not be dropped if it is essential.
- Visible labels should be student-facing and complete: Scenario rather than Preset, Procedure rather than Stages, “Run 500 samples” rather than “Run 500.” Chip labels may stay short; sentences on the page can be fuller. Levene’s Test is a live example.
- When a demonstration has a references panel, the visible heading is References. Do not require every demonstration to have one.
- Teach and Learn is one site-wide switch. Do not add a per-demo theme, a second pair of names, or a mode that only this page understands. [Teach and Learn](#teach-and-learn) is the control and the object list.
- Chrome is the shared chrome. Load the shared statistics theme, keep `class="demo-page"` on `body`, and run the `embed=shell` hook. Do not invent a third library-chrome theme.
- Default Learn still shows a short commentary object before any drawer is opened: a visible lede or a short teaching paragraph. A long term-by-term note may start closed. That closed drawer is density inside the commentary. It is not Teach. [Intro](#intro) is what that lede has to say.

A pure explorer may still have a short intro. [Intro](#intro) is that paragraph. Do not invent a long essay, a dummy note, or a bibliography so this list has something to show. The switch still ships, so the library stays consistent.

### Revision review

Use this list when you revise a demonstration, and before a draft comes back for review. Where a rule is already written in this file, the check points to that rule.

- Before you change a visual detail, check this protocol. If it has no rule yet, write one into this file. Apply that rule as [Demo interface](#demo-interface) already requires: on a new public catalog demonstration, and when you next touch an existing page. Do not restyle the current library in order to apply it.
- When one demonstration is off, check whether the other demonstrations have the same mismatch.
- A fix is not finished if it creates a new problem.
- Check a vertical phone, not only the desktop. Overlaps, overflow, and stacked controls often show up there.
- Keep the content visible. Do not hide columns behind a sideways scroll inside a panel. [Interface principles](#interface-principles) already says there is no scrollbar inside a panel, and that the content wraps or fits in the card. Do not shrink panel text below the standard to make room. [Chrome](#chrome) already sets that body text at 0.98rem, and already says not to let a phone media query shrink only some panels.
- Keep words whole. A narrow column can wrap after a comma. It should not hyphenate a word. [Chrome](#chrome) already says that if text must wrap, let it wrap.
- Keep numbers in a column aligned, including rows with and without a lock. An icon that marks a value stays beside it with a gap, and does not sit far from the text it belongs to.
- Use the shared controls, and keep neighbouring controls the same size. [Demo interface](#demo-interface) and [Chrome](#chrome) already name the shared chrome. When a demonstration has section tabs, [Chrome](#chrome) already asks for the standard light tab rail. Those tabs stay side by side on a phone.
- Use space efficiently, and do not leave large empty gaps. [Chrome](#chrome) already asks neighbouring panels and cards to keep a clear, consistent 16px gap, and a 10px gap from a panel heading to its first body line.
- When copy has been edited more than once, rewrite it as one explanation instead of leaving the earlier versions stacked. On a model tab, describe only that model. [Chrome](#chrome) already asks to shorten copy that is not essential, and not to invent copy.
- Keep formulae consistent with [Formulae](#formulae) and [Symbols](#symbols). Those sections already ask for each formula on its own line, aligned equal signs, proper subscripts, and a symbol legend in its own tinted box.
- Before a draft comes back for review, look at the changed page and the nearby controls on desktop and on a phone, and include the preview and screenshots. Do not present a draft that still has a known problem.

Apply this when you revise a demonstration, and when you next touch an existing page. Do not restyle the current library in order to apply it.

### Chrome

Section tabs, the intro panel, the gap between cards, the gap from a panel heading to its first body line, panel heading and body font size, panel body line spacing, the length of panel copy, the name of a references panel, which panel a view shows, and the wording of a visible label are general chrome, not a required layout. Do not require every demonstration to have section tabs. Do not require every demonstration to have a references panel. Do not rebuild a page so it looks like Multiple Regression and ANOVA Equivalence, or like any other demonstration. Apply these rules on a new public catalog demonstration, and when you next touch an existing page. Do not restyle the current library in order to apply them.

When a demonstration has intra-page section tabs, use `.demo-tablist` and `.demo-tab` from [`assets/stats-demo-theme.css`](assets/stats-demo-theme.css). Galton’s Regression to the Mean already uses that treatment. The rail is light `#f6f6f6`. The tabs sit on one shared 1px black baseline. There is no box around each tab. A 1px black vertical bar sits only between neighbouring tabs, with space so the bar does not melt into the selected tab. The selected tab is filled black with white text, and it keeps that look on hover and on focus. It does not invert. An unselected tab may turn black on hover. Keyboard focus is a separate 2px black outline, offset 3px. Use tab semantics: `role="tablist"` on the rail, `role="tab"` and `aria-selected` on each tab, and `role="tabpanel"` on the panel it controls. Option chips — Scenario, units, and other mode chips — stay `.demo-chip`. They do not pick up tab chrome. [Button conventions](docs/button-conventions.md#section-tabs) records the same states.

The visible Learn intro, the lede or short teaching paragraph shown in default Learn before any drawer is opened, sits in a black panel with white text. Use the shared `.demo-header` class. Mean, Median, and Mode, Ordinary Least Squares, and Galton Board already use that class. Do not paint the panel with a one-off colour. Links in the panel stay readable on the black. [Intro](#intro) is what that lede says. The panel does not change that copy standard.

Neighbouring panels and cards do not touch. Leave a clear, consistent gap between them, and keep them aligned. Use a 16px gap, the spacing on Galton’s Regression to the Mean, not a one-off.

Inside a panel or card (`.demo-card`), the vertical spacing between the panel heading (`<h2>` / `<h3>`) and its first line of body text or subtitle/hint is a consistent 10px. Use `gap: 10px` on a flex-column card, or `margin-bottom: 10px` on the heading. Do not nest a subtitle/hint `<span>` inside the `<h2>` where it collapses that gap to 0px. Put a panel subtitle/hint in its own `<p>` sibling after `<h2>` so every panel shares the same 10px heading-to-body rhythm. Apply this on a new public catalog demonstration, and when you next touch an existing page. Do not restyle the current library in order to apply it.

Inside a demonstration panel, panel headings (`<h2>` / `<h3>` in `.demo-card`, and the equivalent panel heading on a catalog demonstration that does not use `.demo-card`) are 1.05rem and bold. Panel body text is 0.98rem. That body size includes notes, paragraphs, lists, table text, tracker text, hints under a panel heading, slice notes, formulae in panels, symbol definitions, callouts, and References entries. The shared sizes live in [`assets/stats-demo-theme.css`](assets/stats-demo-theme.css). This applies to catalog demonstrations. Do not change the page title `h1`, the black intro lede unless it is panel body inside a card, plot axis labels and tick labels drawn on canvas or SVG, buttons, chips, tabs, or the top bar. Do not let a phone media query shrink only some panels and recreate the mismatch. If text must wrap, let it wrap. No scrollbar inside a panel, and no new page-level horizontal scrollbar.

Inside a panel, body text uses line-height 1.45. That body text includes paragraphs, notes, list items, references, table text, displayed formulae, and explanatory figure captions. Panel headings, plot labels, buttons, chips, and the page title keep their own line-height. Consecutive paragraphs and stacked formula lines inside a panel use a 10px gap, the same gap as the heading-to-body rhythm. Keep that gap so separate paragraphs stay distinct from wrapped lines. References entries share one item gap of 0.55em. A compact readout list, such as the centering-invariance tracker on Moderation and Mean-Centering, may keep a 2px item gap. A caption immediately under a plot or figure may keep the plot-to-caption gap, such as 6px on Mann-Whitney U and 2px on Mann-Whitney U p-value. A short gloss under a large result number may keep its tighter gap. Compact readout lines, such as the comparison cards on Chi-Square Independence and the degrees-of-freedom lines on z-Distribution vs t-Distribution, may keep their tighter gap. Side-by-side readout rows are not consecutive paragraph gaps. Notes that sit in the page stack between panels keep the 16px panel gap. The shared values live in [`assets/stats-demo-theme.css`](assets/stats-demo-theme.css). Catalog demonstrations use this line spacing.

Avoid panels that are very dense with text. Do not set a numeric word limit. Include a mainly-text panel only when it is necessary and the information is essential, such as a formula or other important information needed to understand the figure. Do not break one long text into several small text panels. Shorten the copy, or drop what is not essential. Splitting a long passage across multiple text-only panels is not an acceptable fix for density. Do not invent copy. A sourced essential teaching note may be tightened; it must not be shredded into a row of small text panels, and it must not be dropped if it is essential. A panel, including a formula in a note, fits without a scrollbar.

Visible labels should be student-facing and complete: Scenario rather than Preset, Procedure rather than Stages, “Run 500 samples” rather than “Run 500.” Chip labels may stay short; sentences on the page can be fuller. Levene’s Test is a live example.

When a demonstration has a references panel, the visible heading is References. Do not require every demonstration to have one.

Show a panel only on the view that needs it. A live readout follows the current mode — do not show every alternative at once unless that comparison itself is the lesson. Levene’s Test is a live example: Procedure shows the readout for the current center, and Robustness hides it. Do not require every demonstration to adopt that layout.

### Formulae

Put each equation on its own line. Do not separate equations with commas.

Do not chain separate formulas or live fitted equations on one line with middle dots (`·`) or commas. Start a new line for each formula, and place trailing sample info such as `N = …, df = …` on its own line.

In a multi-line chained equation that keeps the same left-hand term, write that term once and align the equals signs vertically, for example with `\begin{aligned} ... &= ... \end{aligned}`. Moderation vs Mediation is a live example: a repeated left-hand term is written once, and the equals signs line up.

Use proper subscripts for regression or model coefficients, for example `b_X` rather than `bX`. Keep the multiplication sign consistent within a demonstration. Do not mix the middle dot and the cross.

Apply this on a new public catalog demonstration, and when you next touch an existing page. Do not restyle the current library in order to apply it.

### Symbols

When a formula panel includes a symbol legend alongside the equations, place that legend inside a softly tinted inset box with a subtle **Symbols** label, directly under the general formulae. Keep the box in the same formula panel, so the equations and the symbol definitions stay paired without blurring together. This is a design option. Do not require every demonstration to have a symbol legend, and do not split the legend into a separate panel.

Paint the inset with the shared adaptive theme tokens: `--theme-subtle` for the surface, `--theme-border-soft` for the border, and `--theme-ink` for the text. The box then stays distinct and high-contrast in light mode and in dark mode. On a narrow phone the definitions stack in one column. Do not invent a one-off fill.

Apply this on a new public catalog demonstration, and when you next touch an existing page that already shows a symbol legend with its formulae. Do not restyle the current library in order to apply it.

### Intro

Every public catalog demonstration’s visible Learn intro (the lede or short teaching paragraph shown in default Learn before any drawer is opened) must do two jobs: give a little context, then say what this page lets you see or try.

Sibling-link notes and the short how-to are not the intro. Keep them. Do not turn them into the intro or replace them with it. The how-to stays a demonstration object (`data-teach="essential"`) when it already is one. The intro lede stays commentary (`data-teach="detail"`).

Use explicit headings — exactly “Context” and “What this demonstration does” — only when the intro is long enough to need them. A tight two-sentence lede should stay running prose with both beats, and no headings.

Do not require a fixed length, a fixed layout, a particular grid, or the same wording across pages. Do not rebuild a page to look like another demonstration. This is a copy standard, not a layout restyle.

Do not narrate the obvious interface in the intro (no control tours). Do not invent citations, dummy Teach notes, or unread sources. Keep copy concrete, clear, and concise.

A pure explorer may still have a short intro that covers the two beats. Do not invent a long essay. Default Learn must still show this intro without opening a drawer.

Apply this on every new public catalog demonstration. [docs/plotting-conventions.md](docs/plotting-conventions.md) repeats this rule under [Rules for a new page](docs/plotting-conventions.md#intro).

The lede sits in the black `.demo-header` panel in [Chrome](#chrome). That is the panel, not a change to the copy above. A sibling-link note may sit in the same panel when it already sits in the header block, and its links stay readable on the black. Apply the panel on a new public catalog demonstration, and when you next touch an existing page. Do not restyle the current library in order to apply it.

### Teach and Learn

Teach and Learn are one control for the whole library. Both names are on the control. Learn is the default: the full page, for later review. Teach is the quieter class view. Teach includes only demonstration objects. Learn includes demonstration objects and commentary objects. The choice only changes visibility. Hiding a commentary object lets the figure use the space it leaves. That is ordinary layout after `display: none` in [`assets/teach.css`](assets/teach.css). It does not recompute a result, rewrite teaching text, invent a shorter lesson, reset the simulation, or add a scrollbar inside a panel. Do not write a Teach branch that does any of those. Leave [`assets/teach.css`](assets/teach.css) and [`assets/teach.js`](assets/teach.js) as they are. Do not invent a third visual theme. Each demonstration keeps its own plot and layout.

Catalog and Book view put the control in the pane bar, beside Fullscreen. A demonstration opened on its own gets the same control in the page top bar, next to Back. [`assets/teach.js`](assets/teach.js) inserts that control. When `html` has `viz-embedded`, the in-page control is hidden, the same way `.demo-back` is hidden, so a visitor inside the shell sees one control.

`?teach=1` opens Teach. `?learn=1` or `?teach=0` opens Learn. `?learn=0` opens Teach. `on` / `off` and `true` / `false` work too, the same tokens as `?notebook=`. If both flags are in the link, the later one wins. The page stores that choice in `localStorage` under `viz-teach` on this origin (`1` is Teach, `0` is Learn), so the shell and a standalone demonstration share it. Teach adds class `viz-teach` on `<html>`. An already-open page follows a change through the `storage` event, without a reload.

Load [`assets/teach.js`](assets/teach.js) as a blocking script in `<head>`, and [`assets/teach.css`](assets/teach.css), so `viz-teach` is on `<html>` before the first paint when the page opens in Teach. Copy the lines the demonstrations already use, immediately after the `embed=shell` hook:

```html
<script src="../assets/teach.js"></script>
<link rel="stylesheet" href="../assets/teach.css">
```

Mark regions on purpose. Do not pick the essential equation with a script. The only values are `data-teach="essential"` and `data-teach="detail"`. Do not add a third value. Map demonstration objects to `essential` and commentary objects to `detail`.

Categorize every demo element as a demonstration object or a commentary object. Page chrome is neither. The title, Back, and the footer stay in both modes. Do not mark them `detail`. They are not part of the teaching contrast.

Demonstration objects are included in both modes. Mark them `data-teach="essential"`:

- the figure, canvas, or plot
- the live equation or readout
- the controls that change the figure
- a short how-to for using the figure in class, such as “drag the handles” or “slide the correlation”
- Key points on a Book view connection page

When the live equation is the lesson, it stays on screen, including in Teach. If that equation currently lives only inside a disclosure, split it from the explanation. Learn shows it as well.

Commentary objects are included in Learn and excluded in Teach. Mark them `data-teach="detail"`:

- the lede or a short takeaway
- a teaching note or a pedagogy box
- a term-by-term explanation, including its drawer
- a citation
- a connection note and “In the next demo.”

An unmarked region follows a conservative default. Canvases, plots, headers, and controls stay. An obvious prose block such as a lede hides in Teach. Mark anything that is unclear. Mark the short how-to `essential`, or that default will treat it as a lede and hide it in Teach.

Visibility test. Open the page in default Learn and leave collapsed notes closed. Switch to Teach. Commentary objects leave. Demonstration objects stay, and they feel more central, because the figure can use the space the commentary left. If you have to hunt for what changed, the test failed. Either a short how-to was marked as commentary, or the commentary was already invisible in default Learn.

Collapsed-by-default is a density tool inside a commentary object. It is not a substitute for Teach. Default Learn still shows commentary without opening a drawer: a visible lede or a short teaching paragraph, even when the long term-by-term note starts closed. [Intro](#intro) is what that lede has to say. Do not recategorize a useful how-to just to create contrast. Do not invent a dummy note or a bibliography so Teach has something to hide. A page that is already a pure explorer may show only a tiny difference. That is acceptable. The switch still ships, so the library stays consistent.

Citations stay in Learn. Do not add a second reference list for Teach. There is no blanket bibliography. Footer, license, and cite-the-library pages do not need a reference list of their own. Footer and license chrome may stay as a thin line. Cite a source only where the teaching depends on one, in the style of a short teaching note next to that teaching, and mark the note `data-teach="detail"`. Do not invent a citation.

This markup is the standing standard, not a one-time pass. A new demonstration is not done until it ships with it. A new Book view connection page ships with it too. An existing page picks the object list up the next time that page is touched. Do not restyle the current library in order to apply it.

- Load [`assets/teach.js`](assets/teach.js) and [`assets/teach.css`](assets/teach.css) the same way the demonstrations already do, immediately after the `embed=shell` hook.
- `data-teach="essential"` on every demonstration object: the figure, canvas, or plot; the live equation or readout; the controls that change the figure; the short how-to; and, on a connection page, the Key points.
- `data-teach="detail"` on every commentary object: the lede or short takeaway; a teaching note or pedagogy box; a term-by-term explanation, including its drawer; a citation; and, on a connection page, the note and “In the next demo.”
- Run the visibility test above. Default Learn shows the intro before any drawer is opened. [Intro](#intro) is that paragraph.
- The page has a top bar. [`assets/teach.js`](assets/teach.js) inserts the Teach / Learn pair after `.demo-back`. A page with no Back link still needs a `.demo-topbar`, and the same pair is inserted there. The pair hides when `html` has `viz-embedded`.
- Learn is the default and is the full page. Teach includes only demonstration objects. The layout reflows so the figure can use the freed space. Teach does not recompute a result, rewrite teaching text, reset the simulation, or add a scrollbar inside a panel.

[`tracks/connection.html`](tracks/connection.html) is the connection page. [`assets/connection-page.js`](assets/connection-page.js) marks the figure and the Key points formulae essential, and marks the note and **In the next demo** detail. The figure and the Key points are demonstration objects. The note and **In the next demo** are commentary objects. Key points that are formulae also carry a short verbal gloss and symbol definitions. The formula is bold on its own line, then the gloss, then the symbol definitions when those are a separate sentence. A line that is already verbal stays one line. The figure stays a concept illustration, and it stays before **In the next demo**. Do not paste that note into a new HTML file. A connection step in [`tracks.json`](tracks.json) is enough. The same renderer covers a new step. A step may set `closingHeading` when that heading should not say “In the next demo”. The heading is still commentary.

Trial, on Center and spread only. That track may end with one short visualized self-test after its last demonstration. The check is a Book view step. It is not a catalog card and not a separate test. It reuses that track’s figures. The figure, the controls that change it, and the immediate feedback are demonstration objects. A longer note on why an answer is right or wrong is commentary. A short how-to may stay essential. This is not a library-wide rollout. Do not add a self-test to another track as part of this trial.

On Pearson’s χ² goodness-of-fit the live sum already sits outside “How a Pearson term is built”, so Teach keeps that equation and hides the term note. The live sum is a demonstration object. The term-by-term note, including its drawer, is commentary. Where a live equation sits only inside a disclosure, split it from the explanation so it stays on screen in Teach and in Learn.

Size the page for the catalog iframe. Avoid a page-level horizontal scrollbar. Never put a scrollbar over a canvas, especially WebGL. In Chrome that scrollbar can paint as a black band. Prefer wrapping, or a non-scrolling overlay. `height: 100vh` plus `overflow: hidden` on `body`, with no stacked fallback, is not safe in an iframe or on a phone.

For a plot-plus-inspector or a locked-viewport explorer, a stacked narrow view puts a shorter plot in the page flow, lets the page be the only vertical scroller, and wraps formulae so they fit and the demonstration does not open a page-level horizontal scrollbar. On Multiple Regression and ANOVA Equivalence, a 960px stacked layout and a plot height of `min(52vh, 90vw)` are a proven example. They are not a mandatory size. A simple document-flow page does not need that media block.

A Plot / Inspector toggle, or a Plot / Controls toggle, is only for a short landscape view of one main plot plus a dense inspector. Do not force it onto a simple one-column page, a multi-plot lesson whose figures must be seen together, a map or a conceptual dashboard, or a document-like step tour.

Do not add a toggle for something that should always be on. If a guide is always useful, just draw it. Levene’s Test is a live example: the guide is drawn, and there is no toggle for it. Do not require every demonstration to draw that guide. [Current mode](docs/button-conventions.md#current-mode) records the same rule. Apply this on a new public catalog demonstration, and when you next touch an existing page. Do not restyle the current library in order to apply it.

Plot design, the statistical engine, and the theme stay with the demonstration. [Shell](#shell) keeps statistics on the light notebook.

The equivalence demonstration’s Controls / Model / Fit tabs, its exact 960px, 500px, and 900px breakpoints, the `min(52vh, 90vw)` plot height, and the `demo-library-regression-anova-step-description` preference key are that demonstration’s chrome. They are not a library template.

When you next touch an older demonstration, the notes below are the gaps in that file. They are guidance for later work, not a list of pages to rebuild. A page that does not look like the equivalence demonstration is not a defect.

Boxplot and Outliers and From Paired t-Test to RM-ANOVA load the statistics theme but omit `body.demo-page`. From Paired t-Test to RM-ANOVA also forces a 6px range and does not restore the 44px target in [Range sliders](#range-sliders).

If you are already laying the page out again, ease a locked or competing scroll area on Chi-Square Distribution, Covariance and Correlation, Building the Normal Distribution, and Target Analogy of Confidence Intervals.

## Plotting

Which drawing tool to use, which version to load, and how to upgrade one later are recorded in [docs/plotting-conventions.md](docs/plotting-conventions.md). Which fill means the current mode, and which button is a command, is recorded in [docs/button-conventions.md](docs/button-conventions.md). A click-or-tap action is not a status control. [Actions](docs/button-conventions.md#actions) is that rule. The pins themselves are [`assets/vendor.json`](assets/vendor.json). A demonstration asks for a library with [`assets/vendor-loader.js`](assets/vendor-loader.js). Do not paste a CDN address for D3, Chart.js, KaTeX, jStat, or Three.js. Mathematics is KaTeX from that registry. Do not add MathJax. Do not add Plotly, Vega-Lite, Observable Plot, or another plotting library. Do not load the Tailwind Play CDN (`https://cdn.tailwindcss.com`). Utilities come from [`assets/tailwind.css`](assets/tailwind.css), built with Tailwind CSS 3.4.17. Rebuild that sheet when a page needs a utility it does not already contain. The shared theme sheets stay as they are. Labels, formulae, the shared theme, scroll, and the 44px range target stay in [Demo interface](#demo-interface) and [Range sliders](#range-sliders). The teaching source stays in [Teaching source](#teaching-source). [docs/plotting-conventions.md](docs/plotting-conventions.md) repeats that rule in the same terms.

## Catalog

The public catalog is a statistics teaching collection. Demo cards live in [`demos.json`](demos.json). Concept maps live in [`families.json`](families.json). Book view lives in [`tracks.json`](tracks.json). The README lists the fields.

A catalog card sits in the group that matches what the demonstration teaches. Statistical power lists Statistical Power and Power Curve. Psychophysics lists the Fechner binary-decision demonstrations. Signal detection lists Signal Detection Theory, the ROC, Signal Detection Theory as Probit Regression, SDT Model Builder, and Probit Regression. Do not list a demonstration in more than one group.

A catalog card title stays readable and whole. A catalog card description is one short sentence, 18 words or fewer, so the blurb stays inside the card on a desktop grid and on a 320px phone. Keep words whole. Do not clip a card with overflow hidden, an ellipsis, or a mid-word break. Do not shrink catalog card type to fit more copy: titles stay 1.05em and bold, and descriptions stay 0.82em, the sizes already on the catalog page. Shorten the wording. The demonstration panel rule against a numeric word limit does not apply to these catalog card blurbs.

Before you open a pull request, run:

```bash
python3 scripts/check_catalog.py
```

When a change is something a syllabus should record, bump `version` and `updated` in [`assets/site-meta.js`](assets/site-meta.js), repeat that version and date in `index.html`, `cite.html`, and `license.html`, set the same version and `date-released` in [`CITATION.cff`](CITATION.cff), and add an entry to [CHANGELOG.md](CHANGELOG.md).
