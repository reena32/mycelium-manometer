# Mycelium Manometer: Equilibrium 1.0.1

This compatibility patch reflows the field and control panel on phones, tablets, and short laptop viewports. The compact layout includes touch-size gauge buttons and readable pressure values. Portrait rotation freezes the active room, including transfers and stabilization. The field resizes independently without changing the simulation.

On supported browsers, a trusted tap or key press initializes sound and can resume an interrupted context. Audio settings show the current status and preserve mute and volume. Fullscreen is optional. All 143 original tests and seven compatibility regressions pass.

See the [compatibility report](COMPATIBILITY.md) and [player guide](PLAYER_GUIDE.md).

---

# Mycelium Manometer · Equilibrium 1.0.0

GAMEHUB · T036 · G1470 · desktop browser simulation · 3 December 2026.

The release adds a branded favicon, relative asset paths, production metadata and field guide. The production footer shows the release version. F2 diagnostics and the Level 2 inspection shortcut are development features.

The field instruments have brass collars, a clearer liquid surface and target mark, balanced illumination and a directional capsule core. Additional rim lighting and fine mycelial growth accompany stabilization. Warning pods and valve lane text give earlier notice of interception risk. Audio controls show percentages with explicit slider labels. The first briefing introduces stored pressure, the U-tube difference, move costs and refunds.

Canvas reuses a gameplay frame when the browser paints again within the same simulation tick. Input, room changes, resize and debug changes invalidate it immediately. The HUD writes clock classes, progress and visibility only when their displayed values change. No runtime packages were added.

## Contents

Serve `dist/` to play. The source, Vite configuration, npm lockfile and Node tests support rebuilding. README covers installation and architecture. The docs directory contains the design history, player guide, test report, 25 final screenshots and the complete WebM recording. Historical screenshot links in the development log refer to the full development workspace.

## Known limitations

Desktop landscape layout. At 800 × 600 the scene is letterboxed and fine scale markings are small. Static HTTP serving is required. Browser restrictions can disable audio or persistence. Firefox, Safari, independent first-time playtesting and physical listening were unavailable in release QA. Performance measurements describe one Windows host.
