# v1.0.1 compatibility investigation

The v1.0.0 layout sizes the entire stage to a single 1280 × 720-derived rectangle. The HUD and valve controls are positioned over that rectangle and use its width to size most type, padding, and buttons. For example, a 740 × 360 viewport limits the stage to 640 CSS pixels wide. Valve button type becomes 6.72 CSS pixels before any browser font minimum. Absolute panels can clip when text wraps or enlarges. The root clips overflow and has no short-screen reflow, safe-area insets, or portrait state. Canvas backing dimensions use uncapped device pixel ratio, and the window resize listener does not explicitly cover visual viewport or fullscreen changes.

Input primarily handles mouse events and a browser-generated click. A tap can reach the Canvas, but the target shrinks with the field and has no touch-sized equivalent. Mapping must use the rendered field rectangle after the HUD and field become separate surfaces.

Audio is already lazy and supports the prefixed constructor. The fragility is in recovery. Touch pointer-down is not a reliable activation boundary, the first unresolved resume promise can suppress subsequent activation attempts, and context failures can silently disable sound for the session. The graph has no state-change recovery UI and a hidden-tab suspension requires another gesture with no on-screen prompt. These defects are visible in source. The exact cause on each physical device depends on its browser audio policy, interruption state, and saved mute preference.

The patch keeps the existing fixed-step simulation and authored sound library. It will reflow the compact HUD, expose touch-sized instrument controls, gate the frame loop during unsupported orientations, and make audio retry and mute state visible.
