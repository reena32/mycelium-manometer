# v1.0.1 compatibility investigation

The v1.0.0 layout sizes the entire stage to a single 1280 × 720-derived rectangle. The HUD and valve controls are positioned over that rectangle and use its width to size most type, padding, and buttons. For example, a 740 × 360 viewport limits the stage to 640 CSS pixels wide. Valve button type becomes 6.72 CSS pixels before any browser font minimum. Absolute panels can clip when text wraps or enlarges. The root clips overflow and has no short-screen reflow, safe-area insets, or portrait state. Canvas backing dimensions use uncapped device pixel ratio, and the window resize listener does not explicitly cover visual viewport or fullscreen changes.

Input primarily handles mouse events and a browser-generated click. A tap can reach the Canvas, but the target shrinks with the field and has no touch-sized equivalent. Mapping must use the rendered field rectangle after the HUD and field become separate surfaces.

Audio is already lazy and supports the prefixed constructor. The fragility is in recovery. Touch pointer-down is not a reliable activation boundary, the first unresolved resume promise can suppress subsequent activation attempts, and context failures can silently disable sound for the session. The graph has no state-change recovery UI and a hidden-tab suspension requires another gesture with no on-screen prompt. These defects are visible in source. The exact cause on each physical device depends on its browser audio policy, interruption state, and saved mute preference.

The patch keeps the existing fixed-step simulation and authored sound library. It will reflow the compact HUD, expose touch-sized instrument controls, gate the frame loop during unsupported orientations, and make audio retry and mute state visible.

## Implemented architecture

Desktop keeps the original HUD composition. On compact displays the viewport assigns space to a header, a 16:9 field, a pressure and gauge strip, and a separate valve panel. Safe-area padding and dynamic viewport height determine the available space. The Canvas backing store follows device density up to 2×, independently of the 1280 × 720 logical coordinates. Pointer coordinates are derived from the Canvas client rectangle, and activation is dispatched only on click so a touch does not execute twice.

The orientation overlay blocks input with an inert stage and gates the fixed-step loop. Returning to landscape clears the accumulated wall-clock time and preserves the previous room and manual pause state. Trusted clicks and keys can create or resume one audio context. A subsequent gesture can retry a pending resume. The sound graph retains its existing per-layer voice reuse and mute settings. [Web Audio interruption behavior](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state)

## Viewport matrix

The original 740 × 360 setting computed 6.72 px valve text and an 18 px Execute button. The patch uses at least 44 CSS px for gauge and primary control heights in the touch matrix. Chromium checks validated element bounds and hit testing, page overflow, Canvas aspect ratio, fractional DPR, and logical instrument selection. Touch portrait tests rotated each device-size viewport to its transposed dimensions and checked that the clock froze and controls recovered.

| Landscape viewport | Emulated DPR | Landscape | Portrait |
| --- | ---: | --- | --- |
| 2560 × 1440 | 1 | Pass | Desktop layout |
| 1920 × 1080 | 1.25 | Pass | Desktop layout |
| 1536 × 864 | 1.5 | Pass | Desktop layout |
| 1440 × 900 | 2 | Pass | Desktop layout |
| 1366 × 768 | 3 | Pass | Desktop layout |
| 1280 × 720 | 1 | Pass | Desktop layout |
| 1024 × 600 | 1.25 | Pass | Desktop layout |
| 1024 × 768 | 2 | Pass | Pass |
| 1180 × 820 | 3 | Pass | Pass |
| 1194 × 834 | 2 | Pass | Pass |
| 1366 × 1024 | 3 | Pass | Pass |
| 1280 × 800 | 2 | Pass | Pass |
| 667 × 375 | 3 | Pass | Pass |
| 740 × 360 | 2 | Pass | Pass |
| 844 × 390 | 3 | Pass | Pass |
| 852 × 393 | 2 | Pass | Pass |
| 896 × 414 | 3 | Pass | Pass |
| 915 × 412 | 2 | Pass | Pass |
| 932 × 430 | 3 | Pass | Pass |

## Browser validation

| Browser engine | Environment | Verified scope |
| --- | --- | --- |
| Chromium | Installed Chrome | All 19 local layouts. Local keyboard and touch campaigns. Public laptop mouse, phone touch, and tablet touch campaigns, each with six stars |
| Chromium | Installed Edge | Representative layout, touch, and orientation smoke checks |
| Gecko | Playwright Firefox | Representative layout matrix and local desktop six-star campaign with audio signal |
| WebKit | Playwright WebKit on Windows | Representative layout matrix and public six-star phone touch campaign. This build exposes no Web Audio constructor and verified the visible unavailable status and silent fallback |

Touch campaigns rotated during outbound transport, trapped cargo, stabilization, and manual pause. The test compared the clock, moves, transfer text, and progress while blocked. Gameplay, pressure settlement, restart, level progression, refresh, and saved stars were exercised using the browser interface. The fullscreen API is feature-detected and denied requests are covered by a regression test. Physical notch, browser toolbar, split-screen, interruption, and rotation-lock scenarios still need device validation.

## Audio and frame measurements

On public Chrome, the 844 × 390 phone-emulation run measured normalized peak amplitudes of 0.0504 on ambience, 0.0696 on effects, 0.1018 on music, and 0.0379 at the post-limiter output. Muted output measured 0.0000. After programmatic context suspension and a trusted **Enable Sound** tap, output measured 0.0423. The game retains the original ambience and music-cue scheduling. These analyser samples measure signal, and they do not establish subjective loudness, device speaker behavior, or physical Safari playback.

Each row below samples 120 animation-frame intervals on the same Windows Chrome host, in The Awakening with reduced-motion enabled. Buffer estimates assume one RGBA backing store and exclude other browser or GPU allocations.

| Viewport | Mean | p95 | Max | Canvas backing | RGBA estimate |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1366 × 768 | 7.06 ms | 7.10 ms | 20.80 ms | 1365 × 768 | 4.00 MiB |
| 740 × 360 | 6.95 ms | 7.30 ms | 7.70 ms | 800 × 450 | 1.37 MiB |
| 1194 × 834 | 6.94 ms | 7.30 ms | 7.50 ms | 1644 × 925 | 5.80 MiB |

## Publication and original workspace

The deploy job built from [`6fc701f7b32b0f2378414a1195564c6bceb5232a`](https://github.com/reena32/mycelium-manometer/commit/6fc701f7b32b0f2378414a1195564c6bceb5232a). The served CSS, JavaScript, and SVG match the Vite build byte for byte. HTML matches after normalizing the Windows build's final line ending. [CI](https://github.com/reena32/mycelium-manometer/actions/runs/47536398903) · [Pages](https://github.com/reena32/mycelium-manometer/actions/runs/47536398819)

The isolated publication workspace differs from the original in `index.html`, package version metadata, the Canvas, input and frame-loop modules, fullscreen controls, audio lifecycle and envelope fallback, HUD, room and audio UI, styles, compatibility tests, and release documentation. Pressure and transfer systems, collision logic, spore rules, level configurations, original artwork, recordings, and all original test files retain their prior content. The cinematic workspace remains in the original project.

[Before-and-after contact sheet](screenshots/pages/v1.0.1-contact-sheet.jpg)
