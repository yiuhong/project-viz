# Button conventions

This file is the record of how a statistics demonstration paints a control. The rules live in [`assets/stats-demo-theme.css`](../assets/stats-demo-theme.css). A page does not add its own hover colors for these controls.

[CONTRIBUTING.md](../CONTRIBUTING.md) still owns the demo chrome. This file is the button part of that chrome. [Plotting conventions](plotting-conventions.md) stays the record of drawing tools and pins.

## Current mode

A control that shows the current mode, page, section, preset, or on/off state stays filled with the selected ink, with contrasting text, while the pointer or the keyboard focus is on it. In light mode that fill is black with white text. In dark mode it is light with charcoal text. It does not invert on hover or focus.

In a chip group, that control is `.demo-chip.is-active`.

A toggle or a preset button outside a chip group is `.demo-btn.is-active`. The camera presets beside Reset and Normalize axes use this class.

Both keep that fill on `:hover`, `:focus`, and `:focus-visible`.

Do not add a toggle for something that should always be on. If a guide is always useful, just draw it. Levene’s Test is a live example: the guide is drawn, and there is no toggle for it. Do not require every demonstration to draw that guide. [Demo interface](../CONTRIBUTING.md#demo-interface) records the same rule. Apply this on a new public catalog demonstration, and when you next touch an existing page. Do not restyle the current library in order to apply it.

An intra-page section tab is not a chip. When the page has those tabs, the selected one is `.demo-tab` with `aria-selected="true"`. [Section tabs](#section-tabs) is that control.

Do not use `.demo-btn-primary` to mean the current selection. Do not select the fill from `aria-pressed` alone. A running command can be pressed and is still a command.

A click-or-tap action is not a status control. [Actions](#actions) is that rule.

## Actions

A click-or-tap action, such as Resample or Run 500 samples, is not a status control. It stays white at rest and must not look selected after a tap, or after a nearby chip is pressed. Keep the always-black primary style (`.demo-btn-primary`) for a clearly prominent command such as Reset. In dark mode a primary command stays outlined at rest, with a brighter rule than the other actions, so it does not take the selected-chip fill. Do not use `.demo-btn-primary` to mean the current selection. A running command can be pressed and is still a command. Levene’s Test is a live example: Resample and Run 500 samples stay white at rest, and Reset is the primary command. Leave the shared sheet as it is. [Demo interface](../CONTRIBUTING.md#demo-interface) is the same rule. Apply this on a new public catalog demonstration, and when you next touch an existing page. Do not restyle the current library in order to apply it.

## Hover that may change

An unselected `.demo-chip` may turn black on hover. A plain `.demo-btn` may turn black on hover. The Back link, `.demo-back`, may turn black on hover.

A primary command uses `.demo-btn-primary` and may invert on hover: white fill, black text. In dark mode that hover is the light fill with charcoal text. Draw a sample and Reset are primary commands when they carry that class. Auto, while it is running and the label is Stop, keeps `.demo-btn-primary`. Leave that hover alone.

Those hover colors apply only for a fine pointer that can hover, inside `@media (hover: hover) and (pointer: fine)` in [`assets/stats-demo-theme.css`](../assets/stats-demo-theme.css). A phone tap leaves `:hover` stuck, so a coarse pointer keeps the resting fill. Keyboard `:focus-visible` stays outside that query. Selected chips, active buttons, and the selected tab keep their selected fill on hover and focus.

A click-or-tap action that is not a clearly prominent command stays white at rest. [Actions](#actions) is that rule.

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

Inside a panel, body text uses line-height 1.45. That body text includes paragraphs, notes, list items, references, table text, displayed formulae, and explanatory figure captions. Panel headings, plot labels, buttons, chips, and the page title keep their own line-height. Consecutive paragraphs and stacked formula lines inside a panel use a 10px gap. References entries share one item gap of 0.55em. A compact readout list, such as the centering-invariance tracker on Moderation and Mean-Centering, may keep a 2px item gap. A caption immediately under a plot or figure may keep the plot-to-caption gap. A short gloss under a large result number may keep its tighter gap. Compact readout lines may keep their tighter gap. Notes that sit in the page stack between panels keep the 16px panel gap. [Chrome](../CONTRIBUTING.md#chrome) is the same rule.

Avoid panels that are very dense with text. Do not set a numeric word limit. Include a mainly-text panel only when it is necessary and the information is essential, such as a formula or other important information needed to understand the figure. Do not break one long text into several small text panels. Shorten the copy, or drop what is not essential. Splitting a long passage across multiple text-only panels is not an acceptable fix for density. Do not invent copy. A sourced essential teaching note may be tightened; it must not be shredded into a row of small text panels, and it must not be dropped if it is essential. A panel, including a formula in a note, fits without a scrollbar.

Visible labels should be student-facing and complete: Scenario rather than Preset, Procedure rather than Stages, “Run 500 samples” rather than “Run 500.” Chip labels may stay short; sentences on the page can be fuller. Levene’s Test is a live example.

When a demonstration has a references panel, the visible heading is References. Do not require every demonstration to have one.

Show a panel only on the view that needs it. A live readout follows the current mode — do not show every alternative at once unless that comparison itself is the lesson. Levene’s Test is a live example: Procedure shows the readout for the current center, and Robustness hides it. Do not require every demonstration to adopt that layout.

[Chrome](../CONTRIBUTING.md#chrome) is the same rule. Apply it on a new public catalog demonstration, and when you next touch an existing page. Do not restyle the current library in order to apply it.

## Teach and Learn

The selected Teach or Learn name stays filled, with contrasting text, on hover. The rule is in [`assets/teach.css`](../assets/teach.css), inside `@media (hover: hover) and (pointer: fine)`. Dark-mode fills for that pair live in [`assets/theme.css`](../assets/theme.css). Do not invent a second Teach / Learn theme. Leave [`assets/teach.js`](../assets/teach.js) as it is.

The Auto / Light / Dark switcher uses the same selected-fill rule. The current choice stays filled on hover and focus.

## Site chrome

A selected marker in the site chrome stays visibly selected on hover and keyboard focus. Hover means look selected. An unselected row may still turn black.

Home carousel dots keep the white fill and the black ring ([`assets/home.css`](../assets/home.css)). Catalog groups, the open demonstration, Book view contents, and the legacy tracks rail keep the current inset bar or outline ([`assets/shell.css`](../assets/shell.css), [`assets/catalog.css`](../assets/catalog.css), [`assets/concept-maps.css`](../assets/concept-maps.css), [`book/book.css`](../book/book.css)).

Prev and Next, the contents toggle, and Download PDF are commands and may invert. Do not add a page-local color that undoes a selected marker. Do not use `.demo-btn-primary` to mean currently selected.

A click-or-tap action is not a status control. [Actions](#actions) is that rule.

## Shared sheet

Do not add a page-local color rule that undoes the selected hover. Put the shared class on the control instead.

This black and white rule is the statistics theme, [`assets/stats-demo-theme.css`](../assets/stats-demo-theme.css).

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

Action. This one stays white at rest. It must not look selected after a tap, or after a nearby chip is pressed.

```html
<button type="button" class="demo-btn">Resample</button>
```

Switch the selected class from script. Leave `.demo-btn-primary` on commands only. Do not add `is-active` to a click-or-tap action after the tap, or when a nearby chip is pressed. A running command can be pressed and is still a command.

```javascript
button.classList.toggle("is-active", on);
button.setAttribute("aria-pressed", on ? "true" : "false");
```
