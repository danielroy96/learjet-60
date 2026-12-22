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
| Evidence browser | [Dialog registry](../src/controls/dialogs.js) | Load on first use. The native dialog handles focus and Escape |
| Analysis and calculations | [Analysis](../src/controls/analysis) and [paper controls](../src/controls/paper) | Parameters, navigation, printing and time selection |

The [application entry point](../src/controls/mount.js) installs Nuxt UI once. [Control rendering](../src/controls/render.js) supplies the same Vue context to the application’s control regions. It copies the view settings when rendering a region, keeping the large scientific tables and WebGL scene outside Vue’s reactive state. Before replacing a region, unmount its controls to release listeners and pending effects.

## Loading and recovery

[The analysis loader](../src/controls/analysis/load.js) fetches the report code and its print stylesheet when the reader first opens Analysis. The pending view retains the requested section for browser history. If the reader leaves while a request is in progress, its response cannot open the report over the current replay. Returning to Analysis reuses the loaded module and rebuilds the report from the selected parameters. A failed request leaves the navigation and a link to the PDF available.

[The scan selector](../src/scans.js) requests the Miami radar or infrared grid for the selected time. The map and measurement panel share the same record. A new selection hides the old image until the new file has been checked. An out-of-order response can populate the session cache, but only the current scan updates the display. Failed grid requests offer a retry. The MRMS and visible satellite products have separate decoders.

## Time and interaction

The aircraft, weather and fragment views read the same replay clock. When an ATC excerpt is playing at normal speed, it supplies the time. [The frame loop](../src/main.js) updates the plot, scene, measurements and displayed time. A selected separation time belongs to the model. It must retain its original value between ADS-B observations.

Visible text supplies the name of each text button. Put extra detail such as a time, unit or interpretation in `aria-description`. Icon-only buttons need an explicit name. Nuxt UI switches expose `aria-checked`. Reserve `aria-pressed` for toggle buttons. Keep wide data tables in named, keyboard-focusable scroll regions.

The [analysis fields](../src/controls/analysis/fields.js) use a unique `data-control` within the report. Use the same name in the corresponding binder. The [time comparison](../src/timeCheck.js) demonstrates a choice group tied to a slider.

- `ui.choice` accepts typed option IDs, labels, an initial value and a callback. The returned setter synchronizes a chart or preset change without calling the callback. Pass an unmatched value to clear a preset when the slider lies between stops.
- `ui.menu` renders a labeled native picker. Keep the intended units and time reference in its label.
- `ui.range` returns the native range input within Nuxt UI. Supply numeric limits and a step matching the calculation. Update `aria-valuetext` when the underlying value is an index or a clock offset.

Specialized canvas and SVG plots retain their coordinate transforms, pointer capture and keyboard controls. Direct handlers drive measurement labels and chart markers during scrubbing. Shared actions, switches, labels, menu choices and grouped buttons use the [common components](../src/controls/shared).

## Verification

Run `npm test` and `npm run build` before browser tests. A local Chrome installation and Playwright’s WebKit are required for the two rendering engines.

```sh
node scripts/accessibility.mjs
node scripts/visual.mjs --forms --layers --guide --study --analysis-load --scans
node scripts/visual.mjs --webkit --forms --layers --guide --study --analysis-load --scans
node scripts/visual.mjs --lanes --fixes --anchors --framing --echo
node scripts/visual.mjs --webkit --lanes --fixes --anchors --framing --echo
```

The [accessibility check](../scripts/accessibility.mjs) runs axe-core against a local production build in Chrome at 1440, 390 and 320 px. It covers the main pages, map layers, flight records, audio settings, analysis questions and expanded worksheets. It uses the WCAG 2.0 and 2.1 A and AA rule tags. The script never starts the audio. Automated checks cannot assess every accessibility requirement. The separate keyboard tests exercise switching layers, restoring focus, scrolling the radar and wind tables and navigating the charts.

The form check verifies that every declared control mounts once, menu selections and ranges are valid, and the pressed state matches the visible choice. It tests keyboard stepping, preset clearing and navigation back to the report. After a production deployment, use the [publishing checks](../README.md) against the same local build.
