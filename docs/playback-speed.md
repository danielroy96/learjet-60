# Playback speed

The replay should run at 60 frames a second on a laptop, with the full detail of the still picture whenever it is paused.

## While it plays

- Labels and readouts are written only when they change. Writing an unchanged `hidden` attribute makes the browser restyle most of the page, which once took longer than drawing the scene.
- The panels and the chart refresh about 16 times a second. They show the exact moment again when the replay pauses.
- The cockpit displays refresh at fixed rates: the flight display 20 times a second, the standby display 10 and the map 5. The deck's shadows follow at up to 20.
- [`pace.js`](../src/pace.js) lowers the resolution when frames keep arriving late, to 55% at the least and never below 0.8 pixels per point. It keeps the full resolution when fewer pixels do not help.
- The ground is a stack of aerial photographs. [`nestedGround.js`](../src/nestedGround.js) leaves out the squares of each one that a finer one hides. Before, the same ground was shaded up to five times, and the coarser layers covered the curbs in the dashcam view.
- Grain in the road and lawn is computed only where it is large enough to see. Tree crowns are drawn into the depth buffer first, so only the leaves in front are lit.

These two changes cut the drawing time of the fire scene from about 23 to 12 ms at full resolution on an M4 MacBook Air.

## While it loads

A browser compiles each shader when it first meets it, and keeps the result until the shader changes. On an M4 MacBook Air with nothing stored, entering the cockpit stopped the page for almost eight seconds. [`readyShaders.js`](../src/readyShaders.js) compiles in the background instead. The view outside keeps moving until the deck is ready.

The deck's artwork, its window light and its first drawing are spread over several frames. It is prepared early when the pointer reaches the Cockpit button, or during a pause in the follow view. Large aerial photographs are sent to the graphics processor in strips.

Nothing should be prepared in the seconds around contact. The debris paths, the fire's shaders and the crater are ready before it, and the deck is not built while the fire burns.

## Measuring

Measure at twice the pixel density, as on a laptop screen. Earlier checks used single density and missed the load. Compiled shaders also stay on disk between runs, so a repeated measurement hides the first visit. Change a constant in every shader to see it.
