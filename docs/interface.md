# Dashboard controls

This project uses the Vue integration of Nuxt UI with Vite. The build produces a static site for Cloudflare Pages. All shared links use the URL fragment.

## Ownership

| Surface | Implementation | Updates |
| --- | --- | --- |
| Navigation, map layers, playback and records | [Shell](../src/controls/shell) | Page or setting changes, plus a small reactive clock and play state |
| Flight, weather and fragment panels | [Replay](../src/controls/replay) | View settings and direct telemetry |
| Separation markers and ranges | [Release strip](../src/controls/releases) and [detailed timeline](../src/controls/lanes) | Layout or model changes, then marker and cursor updates during playback |
| Roadside, aircraft, separation close-ups and site | [Site](../src/controls/site) | View changes and observer or separation clock |
| Cockpit and optional radio | [Flight UI](../src/controls/FlightUI.vue) | Load on first use. The radio recording requires a separate user action |
| Evidence browser | [Dialog state](../src/controls/dialog.js) and [topics](../src/controls/topics.js) | Load on first use in one `UModal`, which handles focus and Escape |
| Search and shortcuts | [Command palette](../src/controls/palette) | Load shortly after the replay. Results are rebuilt each time it opens |
| Analysis and calculations | [Analysis](../src/controls/analysis) and [paper controls](../src/controls/paper) | Parameters, navigation, printing and time selection |

The [application entry point](../src/controls/mount.js) installs Nuxt UI once. [Control rendering](../src/controls/render.js) supplies the same Vue context to the application’s control regions. It copies the view settings when rendering a region, keeping the large scientific tables and WebGL scene outside Vue’s reactive state. Before replacing a region, unmount its controls to release listeners and pending effects.

Every region also receives the providers of the single `UApp`, so tooltips, menus and dialogs behave the same everywhere, and each region has its own prefix for generated ids.

Dashboard styles sit in the `dashboard` cascade layer, below Nuxt UI. A component therefore keeps its own size, color and state unless [the theme](../src/controls/theme.css) or the component’s file says otherwise. In the `dashboard` layer, hiding a Nuxt UI button needs `!important`, because its display utility comes from a later layer.

## Common components

- `IconButton` for an icon alone. It takes a label for the name and tooltip, and optional keys.
- `TextAction` for one link in running text. Use `LinkList` for a set of destinations, with a note on what each one shows.
- `LinkRow` for two or three related links under a passage. It wraps and gives actions and references one size.
- `Segment` for a few exclusive choices, `ReplaySelect` for more. A list of over 12 items gets a filter. Pass `group` to add headings.
- `Disclosure` for optional detail and `PanelNote` for a limit the reader needs.
- `notify` in [Flight UI](../src/flightUi.js) for a short confirmation.

`ReplaySelect` triggers are buttons that hold the current value and send a bubbling `change` event. The [replay controller](../src/main.js) reads `id` and `value` from the target. After a change it must render the panel again, so that a later reset is seen as a change. A dialog that sends the reader to another place uses [the focus handoff](../src/controls/shared/focusHandoff.js) so that the destination keeps the focus.

## Loading and recovery

[The analysis loader](../src/controls/analysis/load.js) fetches the report code and its print stylesheet when the reader first opens Analysis. The pending view retains the requested section for browser history. If the reader leaves while a request is in progress, its response cannot open the report over the current replay. Returning to Analysis reuses the loaded module and rebuilds the report from the selected parameters. A failed request leaves the navigation and a link to the PDF available.

[The scan selector](../src/scans.js) requests the Miami radar or infrared grid for the selected time. The map and measurement panel share the same record. A new selection hides the old image until the new file has been checked. An out-of-order response can populate the session cache, but only the current scan updates the display. Failed grid requests offer a retry. The MRMS and visible satellite products have separate decoders.

## The analysis page

[The analysis view](../src/research.js) shows either the story or one study. The [story](../src/controls/story) is a set of Nuxt UI components: cards for the main findings, a timeline of chapters and tables for the tests and open evidence. Its measured and modelled figures come from [`storyFacts`](../src/story.js), and [its tests](../tests/story.test.js) hold them to the published values. A few facts quoted from the NTSB and the method notes, such as the crater size, are written in the text.

[The question list](../src/questions.js) defines the chapters, the studies and the chapter each study belongs to. [The study registry](../src/studies.js) supplies the markup and binder for each study. To add one, give it an entry in both files. Only the open study is mounted, so its controls need to be unique within that study alone. Links to retired sections open their replacements through `sectionFor`. Opening a study adds a browser history entry, and Back returns to the same place in the story.

## Time and interaction

The aircraft, weather and fragment views read the same replay clock. When an ATC excerpt is playing at normal speed, it supplies the time. [The frame loop](../src/main.js) updates the plot, scene, measurements and displayed time. A selected separation time belongs to the model. It must retain its original value between ADS-B observations.

Visible text supplies the name of each text button. Put extra detail such as a time, unit or interpretation in `aria-description`. Icon-only buttons need an explicit name. Nuxt UI switches expose `aria-checked`. Reserve `aria-pressed` for toggle buttons. Keep wide data tables in named, keyboard-focusable scroll regions.

The [analysis fields](../src/controls/analysis/fields.js) use a unique `data-control` within the open study. Use the same name in the corresponding binder. The [time comparison](../src/timeCheck.js) demonstrates a choice group tied to a slider.

- `ui.choice` accepts typed option IDs, labels, an initial value and a callback. The returned setter synchronizes a chart or preset change without calling the callback. Pass an unmatched value to clear a preset when the slider lies between stops.
- `ui.menu` renders a labeled Nuxt UI select and returns an object with `value`, `disabled` and `onchange`. Keep the intended units and time reference in its label.
- `ui.range` returns the native range input within Nuxt UI. Supply numeric limits and a step matching the calculation. Update `aria-valuetext` when the underlying value is an index or a clock offset.

Specialized canvas and SVG plots retain their coordinate transforms, pointer capture and keyboard controls. Direct handlers drive measurement labels and chart markers during scrubbing. Shared actions, switches, labels, menu choices and grouped buttons use the [common components](../src/controls/shared).

## Verification

Run `npm test` and `npm run build` before browser tests. A local Chrome installation and Playwright’s WebKit are required for the two rendering engines.

```sh
node scripts/accessibility.mjs
node scripts/visual.mjs --forms --layers --guide --study --analysis-load --scans --search
node scripts/visual.mjs --webkit --forms --layers --guide --study --analysis-load --scans
node scripts/visual.mjs --lanes --fixes --anchors --framing --echo
node scripts/visual.mjs --webkit --lanes --fixes --anchors --framing --echo
```

The [accessibility check](../scripts/accessibility.mjs) runs axe-core against a local production build in Chrome at 1440, 390 and 320 px. It covers the main pages, map layers, flight records, audio settings, analysis questions, the story and every study with its details expanded. Add `--width=390` to check one width, so that three runs can share the work. It uses the WCAG 2.0 and 2.1 A and AA rule tags. The script never starts the audio. Automated checks cannot assess every accessibility requirement. The separate keyboard tests exercise switching layers, restoring focus, scrolling the radar and wind tables and navigating the charts.

The browser scripts drive menus through [shared helpers](../scripts/controls.mjs). The search check opens a moment, a fragment view, a weather layer and a study, then confirms that focus reaches the study and that browser shortcuts leave the clock alone.

The form check verifies that every declared control mounts once, menu selections and ranges are valid, and the pressed state matches the visible choice. It tests keyboard stepping, preset clearing and navigation back to the report. After a production deployment, use the [publishing checks](../README.md) against the same local build.
