# Button conventions

This file is the record of how a statistics demonstration paints a control. The rules live in [`assets/stats-demo-theme.css`](../assets/stats-demo-theme.css). A page does not add its own hover colors for these controls.

[CONTRIBUTING.md](../CONTRIBUTING.md) still owns the demo chrome. This file is the button part of that chrome. [Plotting conventions](plotting-conventions.md) stays the record of drawing tools and pins.

## Current mode

A control that shows the current mode, page, section, preset, or on/off state stays black, with white text, while the pointer or the keyboard focus is on it.

In a chip group, that control is `.demo-chip.is-active`.

A toggle or a preset button outside a chip group is `.demo-btn.is-active`. The camera presets beside Reset, Normalize axes, and Guess the Line Challenge use this class.

Both keep that fill on `:hover`, `:focus`, and `:focus-visible`.

An intra-page section tab is not a chip. When the page has those tabs, the selected one is `.demo-tab` with `aria-selected="true"`. [Section tabs](#section-tabs) is that control.

Do not use `.demo-btn-primary` to mean the current selection. Do not select the fill from `aria-pressed` alone. A running command can be pressed and is still a command.

## Hover that may change

An unselected `.demo-chip` may turn black on hover. A plain `.demo-btn` may turn black on hover. The Back link, `.demo-back`, may turn black on hover.

A primary command uses `.demo-btn-primary` and may invert on hover: white fill, black text. Draw a sample, Reset, and Reveal True OLS are primary commands when they carry that class. Auto, while it is running and the label is Stop, keeps `.demo-btn-primary`. Leave that hover alone.

## Section tabs

An intra-page section tab is not an option chip. Scenario, units, and other mode chips stay `.demo-chip`. Do not give those chips tab chrome. Do not require every demonstration to have section tabs.

When a demonstration has those tabs, the rail is `.demo-tablist` and each tab is `.demo-tab`. The rail is light `#f6f6f6`. The tabs share a 1px black baseline. There is no box around each tab. A 1px black vertical bar sits only between neighbouring tabs, with space so the bar does not melt into the selected tab.

The selected tab is `[aria-selected="true"]`. It is filled black with white text, and it keeps that look on `:hover`, `:focus`, and `:focus-visible`. It does not invert. An unselected tab may turn black on hover. Keyboard focus is a separate 2px black outline, offset 3px. Do not add a page-local color that inverts the selected tab.

Use tab semantics: `role="tablist"` on the rail, `role="tab"` and `aria-selected` on each tab, and `role="tabpanel"` on the panel. Galton’s Regression to the Mean is the live example. The rules live in [`assets/stats-demo-theme.css`](../assets/stats-demo-theme.css). [Chrome](../CONTRIBUTING.md#chrome) is the same rule. Apply it on a new public catalog demonstration, and when you next touch an existing page. Do not restyle the current library in order to apply it.

```html
<div class="demo-tablist" role="tablist" aria-label="Section">
  <button type="button" class="demo-tab" role="tab" id="tab-one" aria-selected="true" aria-controls="panel-one">One</button>
  <button type="button" class="demo-tab" role="tab" id="tab-two" aria-selected="false" aria-controls="panel-two" tabindex="-1">Two</button>
</div>
<div id="panel-one" role="tabpanel" aria-labelledby="tab-one"></div>
```

## Panels

Neighbouring panels and cards do not touch. Leave a clear, consistent gap between them, and keep them aligned. Use a 16px gap, the spacing on Galton’s Regression to the Mean, not a one-off.

Do not pack too many words into one panel. Keep the copy concise. If the text is long, split it across panels or shorten it, rather than a dense wall of words or a scrolling panel. Do not invent copy. Do not drop a sourced teaching note. It may be split into more than one panel, or tightened. A formula may still scroll locally so the page stays free of a horizontal scrollbar.

When a demonstration has a references panel, the visible heading is References. Do not require every demonstration to have one.

[Chrome](../CONTRIBUTING.md#chrome) is the same rule. Apply it on a new public catalog demonstration, and when you next touch an existing page. Do not restyle the current library in order to apply it.

## Teach and Learn

The selected Teach or Learn name stays black, with white text, on hover. The rule is in [`assets/teach.css`](../assets/teach.css), inside `@media (hover: hover) and (pointer: fine)`. Do not invent a second Teach / Learn theme. Leave [`assets/teach.css`](../assets/teach.css) and [`assets/teach.js`](../assets/teach.js) as they are.

## Site chrome

A selected marker in the site chrome stays visibly selected on hover and keyboard focus. Hover means look selected. An unselected row may still turn black.

Home carousel dots keep the white fill and the black ring ([`assets/home.css`](../assets/home.css)). Catalog groups, the open demonstration, Book view contents, and the legacy tracks rail keep the current inset bar or outline ([`assets/shell.css`](../assets/shell.css), [`assets/catalog.css`](../assets/catalog.css), [`assets/concept-maps.css`](../assets/concept-maps.css), [`book/book.css`](../book/book.css)).

Prev and Next, the contents toggle, and Download PDF are commands and may invert. Do not add a page-local color that undoes a selected marker. Do not use `.demo-btn-primary` to mean currently selected.

## Shared sheet

Do not add a page-local color rule that undoes the selected hover. Put the shared class on the control instead.

This black and white rule is the statistics theme, [`assets/stats-demo-theme.css`](../assets/stats-demo-theme.css). A neuroscience demonstration uses [`assets/neuroscience-demo-theme.css`](../assets/neuroscience-demo-theme.css) and its accent treatment. Do not copy this invert onto that sheet.

## Examples

Chip group. The current chip carries `is-active`.

```html
<div class="demo-chip-group" role="group" aria-label="Design">
  <button type="button" class="demo-chip is-active" aria-pressed="true">One-way</button>
  <button type="button" class="demo-chip" aria-pressed="false">Two-way</button>
</div>
```

Toggle outside a chip group. The on state is `.demo-btn.is-active`.

```html
<button type="button" class="demo-btn is-active" aria-pressed="true">Normalize axes</button>
```

Command. This one may invert on hover.

```html
<button type="button" class="demo-btn demo-btn-primary">Draw a sample</button>
```

Switch the selected class from script. Leave `.demo-btn-primary` on commands only.

```javascript
button.classList.toggle("is-active", on);
button.setAttribute("aria-pressed", on ? "true" : "false");
```
