# Development log

## 2026-12-05 · Cross-device compatibility patch

Published v1.0.1 with adaptive field and HUD layout, touch gauge controls, portrait preservation, optional fullscreen, and trusted-gesture audio recovery. All original simulation tests and seven new compatibility tests passed. [Device matrix and public QA](COMPATIBILITY.md)

## 2026-12-05 · GitHub publication

Published version 1.0.0 with GitHub Actions CI and GitHub Pages. The workflows build and test the game from the npm lockfile. Pages serves the Vite production output. Chrome and Edge smoke tests each completed a six-star campaign against the public site. See the [submission handoff](SUBMISSION.md) for verified links, commit, and browser coverage.

## 2026-12-03 · Milestone 8 · Release 1.0.0

Published local submission artifacts under releases/. The release contains a static build, rebuildable source, tests, design history, player guide, QA report, release notes, 25 production screenshots and a complete campaign recording with the on-screen controls and the real synthesized mix. No public deployment was performed.

### Implementation inventory

Added vite.config.js, public/grove.svg, docs/{PLAYER_GUIDE,TEST_REPORT,RELEASE_NOTES}.md, docs/screenshots/milestone-8/ and the submission ZIP. Updated index.html, package.json, package-lock.json, README.md, docs/{GAME_DESIGN,DEVELOPMENT_LOG}.md, src/core/{Game,InputManager}.js, src/rendering/{Renderer,Effects,EnvironmentRenderer,Instruments}.js, src/ui/{HUD,RoomScreens,AudioPanel,ValvePanel}.js, src/styles/main.css and tests/{audio,presentation}.test.js. Regenerated dist/ with Vite.

### Results and decisions

141 baseline tests and 143 final tests passed. The two deterministic reference times remain 346 and 715 ticks. Active drawing now reuses a frame within one tick, invalidating on interaction. Comparison on the same machine measured Canvas submission dropping from 206.7 to 85.8 ms over 240 callbacks and HUD mutations from 421 to 77. The previous slowdown could not be attributed to audio. Production sources served over static HTTP completed both rooms with mouse and keyboard. Chrome and Edge were exercised. See [release QA](TEST_REPORT.md) for the stress results, sampling limitations, human playtest checklist, and unavailable checks.

Chose semantic version 1.0.0, relative build URLs, an original fungal favicon, a ZIP with a single top-level folder and one full HUD-inclusive WebM. Screenshot filenames use numbered ASCII slugs. Historical captures remain in the workspace. Current release evidence is included in the archive. Subjective listening and independent human usability remain unverified.


## 2026-12-03 · Milestone 7 · Audio, immersion and game feel

Integrated native Web Audio with input, room transitions, pulse stages and completed receipts. The mixer synthesizes local tones and filtered noise through ambient, effects and musical buses. The new settings dialog works in menu and pause. The visual pass extends pod petals, conduit fibers and heart filaments, adds restoration lighting and a campaign star display, and enlarges compact HUD text.

Added src/audio/{AudioManager,AudioSettings,SoundLibrary}.js, src/ui/AudioPanel.js and tests/audio.test.js. Updated src/core/{Game,InputManager}.js, src/ui/{HUD,RoomScreens}.js, src/rendering/{Renderer,Effects,Instruments}.js, src/styles/main.css, README.md and both design and development documents. [Twelve screenshots and the gameplay recording](screenshots/milestone-7/) are included.

### Verification

- Baseline 129 passed. Final 141 passed, zero failed or skipped. Both Vite production builds succeeded. No runtime dependency was added.
- With audio active and muted, deterministic clears took exactly 346 and 715 ticks, totaling 1061. Final room pressures were all 60, totals 180 and 300. The reference campaign earned six stars, three refunds and zero interceptions, with seven and three moves left.
- Headless Chrome completed the production campaign using mouse input with audio enabled and keyboard controls with persisted mute. The final enabled run took 5.92 and 11.95 active seconds. Checks covered menu unlock, settings sliders, mute signal attenuation, persisted preferences, selection, transport, refund, phase changes, interception, return, critical pressure, all three normal defeat reasons, pause, restart, replay and menu navigation. Responsive checks covered 1280 × 720, 1920 × 1080, 900 × 650 and 800 × 600 with reduced motion. No console errors or uncaught exceptions were observed.
- A browser analyser observed nonzero master output after unlock and a peak below 0.00001 after mute. The recording combines the actual game Canvas track and the synthesized audio mix. DOM overlays are visible in the separate screenshots. Signal measurements and fake-node tests provide no subjective listening assessment.
- In 12 rapid launch/restart cycles, live sources peaked at 32, settled to four ambience sources and reached zero after pausing and allowing the cue to finish. Only two environment cache builds occurred across the menu and the restarted room. The presentation tests retain the 24-mote and 64-spark limits.
- Windows Headless Chrome 158, DPR 1, 240 requestAnimationFrame intervals with audio enabled: Level 1 at 1280 × 720 averaged 7.06 ms (p95 7.10, max 34.70); Level 2 at 1920 × 1080 averaged 10.44 ms (p95 15.00, max 55.20). Milestone 6 means were 7.03 and 7.06 ms respectively. The Level 2 regression is an observed single-host difference; its cause was not isolated. These samples do not establish frame rate on other hardware.

### Decisions and limits

Music tracks the effects slider. Maximum short-source polyphony is 16 with a separate total source budget of 32 including release tails. Hidden tabs suspend audio and wait for a new gesture. Pause fades the scene and resume rebuilds the current transport or stabilization layer. Sound quality on speakers, headphones and other browser engines remains unassessed.


## 2026-12-02 · Milestone 6 · Premium visual transformation

Replaced the dotted room schematic, box tanks and simple spore circles with engraved glass instruments in seeded fungal caverns. The first room has an open emerald field. The second uses violet rock, larger colonies, paired heart engravings and living phase-labelled pods. The original room positions, route mapping and instrument click regions remain in use. The specimen menu, valve console, briefings and results share their art and colour language.

### Files

Added src/rendering/{EnvironmentRenderer,Effects,Instruments,drawing,visualTheme}.js and tests/presentation.test.js. Updated src/rendering/Renderer.js, src/ui/{HUD,RoomScreens,ValvePanel}.js, src/styles/main.css, tests/lifecycle.test.js, README.md, docs/GAME_DESIGN.md and this log. All 18 requested screenshots are under [milestone-6](screenshots/milestone-6/). Baseline captures remain available for [The Awakening](screenshots/lifecycle-tutorial.png) and [The Twin Hearts](screenshots/lifecycle-gameplay-2.png).

### Verification

- Baseline 121 passed, zero failed. Final 129 passed, zero failed or skipped. Eight presentation tests cover seeded layouts, column polarity, collision-core geometry, capped particles, expiry, event deduplication, reset, pause, reduced motion and runtime isolation. The existing complete-campaign test now also asserts the exact two reference tick counts. Both production builds passed.
- The Awakening completed at tick 346 with all tanks at 60, total pressure 180, seven moves, one refund and three stars. The Twin Hearts completed at tick 715 with all five at 60, total pressure 300, three moves, two refunds, zero interceptions and three stars. The reference schedule and timings match Milestone 5.
- A normal mouse-operated production campaign in Chrome reached victory in 6.52 + 11.98 active seconds, with six stars, three refunds and zero interceptions. A separate keyboard-only campaign also reached victory. Browser checks exercised preview, liquid animation, transport, actual interception and return, all four spore phases, rupture, pause, restart, stabilization and both result screens. Canvas drawing observations confirmed multiple distinct tank fill and manometer surface heights during a transfer.
- Headless Chrome verified selection and modal bounds at 1920 × 1080, 1280 × 720, 900 × 650 and 800 × 600, including system reduced-motion emulation and no page scrolling. The compact valve readout uses aligned label/value rows. No console errors or uncaught exceptions were observed.
- Frame pacing was sampled over 240 consecutive requestAnimationFrame intervals per scene on Windows, Headless Chrome 158, DPR 1. The selected Level 1 console at 1280 × 720 averaged 7.03 ms (p95 7.20 ms, max 27.60 ms). A Level 2 sample beginning with a transfer at 1920 × 1080 averaged 7.06 ms (p95 7.10 ms, max 27.80 ms). These are browser presentation intervals on this host. The simulation still advances at its original 60 Hz.

### Decisions and limits

One 1280 × 720 static Canvas cache holds the current illustration. Pipe geometry and tip junctions are cached per room. The particle budget is 24 motes plus 64 pooled event sparks. The game uses system reduced motion automatically. Chamber pressure, transport positions and collision circles remain authoritative. No runtime dependencies or remote artwork were added. Small scale inscriptions are compact at 800 × 600. Performance and readability on other browser engines, GPUs and physical displays remain unmeasured.


## 2026-12-02 · Milestone 5 · Complete gameplay lifecycle

Both rooms now run as one production campaign. LevelManager guards briefing, begin, continue, pause, resume, restart, replay and menu actions. TransferSystem advances the existing network, countdown and stabilization in a single ordered 60 Hz step. The HUD shows the objective, optional contextual guidance, timed hold, independent bests and distinct failure reports. Completed rooms produce frozen statistics snapshots. A versioned optional storage adapter retains independent best successful times and star ratings.

### Files

Added src/systems/ProgressStore.js, src/ui/RoomScreens.js, tests/lifecycle.test.js and 12 lifecycle PNGs under [screenshots](screenshots/). Updated src/main.js, src/config/constants.js, src/core/{Game,GameState,InputManager}.js, src/systems/{LevelManager,TransferSystem}.js, src/ui/HUD.js, src/styles/main.css, tests/{game-state,transfer-system}.test.js, README.md and both design and development documents.

### Verification

- Baseline: 94 passing, zero failing. Final: 121 passing, zero failing, zero skipped. Vite production build succeeded before and after the changes. The existing transition-graph test now covers briefings and holds. The previous final-move test now expects STABILIZING after alignment. All prior pressure, transport, collision, refund and rollback coverage remains.
- Deterministic reference routes including the holds: Level 1 took 346 ticks (5.77 s), with three tanks at 60, total 180, 7 moves, one refund and three stars. Level 2 took 715 ticks (11.92 s), with five tanks at 60, total 300, 3 moves, two refunds, zero interceptions and three stars. Total 1061 ticks (17.68 s). Level 2 sent at ticks 0, 76, 115, 191, 420 and 459.
- Headless desktop Chrome completed the production campaign using actual mouse input at 900 × 650 and in a separate keyboard-only run. The captured mouse run took 5.90 s and 12.02 s, totaling 17.92 active seconds, three refunds, zero interceptions and six stars. It paused and resumed during play and stabilization, continued to the second room, replayed, returned to the menu and reloaded with best records intact.
- Browser checks also exercised an active spore interception and automatic return, a 100-unit tank blowout, eight-move exhaustion, and a real 120-second timeout including the amber warning and instant restart. Restart was exercised during outgoing transport and stabilization. The production preview ignored the Level 2 query and the development server honored it. F2 diagnostics, Skip Tips, and the T shortcut were checked. No browser console errors or uncaught exceptions were observed.
- Boundary tests cover frozen cargo on timeout in all three transaction phases, loss of alignment during a hold, last-tick stabilization success, and blowout priority. Persistence tests cover bad data, inaccessible storage, write failure and independent record updates.

### Decisions and limits

The hold begins at zero on the alignment tick. Only later aligned ticks accrue toward its duration. Successful time records store integer active ticks and display seconds to two decimal places. T is a keyboard shortcut for Skip Tips. Main Menu releases the room runtime, and immediate restart opens the current room in PLAYING. Project instructions and design notes were available; no separate official specification was found for an independent conflict check. Browser verification used desktop Chromium. First-time human usability and other browser engines were not independently tested.


## 2026-12-02 · Milestone 4 · Pulse transport and spore collisions

Player transfers now commit one move and debit the source at launch. A single room-owned transaction carries integer cargo along the rendered pipe. Delivery checks the original and final readings for the selected gauge before resolving refunds, alignment and move exhaustion. M3 and M4 have offset, deterministic spore cycles. An active tip intercepts an overlapping outgoing pulse, stores its cargo for 90 ticks and releases an amber return pulse toward the original source. Pause freezes fixed-step progress. Restart discards all pending work.

### Files

Added src/systems/PulseSystem.js, src/systems/HazardSystem.js, tests/transport.test.js and ten transport screenshots under docs/screenshots/. Updated src/config/levels.js, src/core/{Game,GameState}.js, src/rendering/{Renderer,roomLayout}.js, src/systems/{TransferSystem,PressureSystem}.js, src/ui/{HUD,ValvePanel}.js, src/styles/main.css, tests/transfer-system.test.js, README.md and both design and development documents.

### Verification

- Baseline 76 passed, 0 failed. Final 94 passed, 0 failed. The original controller tests advance the simulation to settlement where they previously expected immediate receipts. All original behavioral assertions were retained. The other original test files were unchanged. Added 18 transport tests, including conservation checks on each simulated tick. Vite 7.3.8 production build succeeded.
- Level 1 delivered 20 and then 10 units from A to B. All three tanks finished at 60 with 180 total, one M1 refund and 7 moves.
- Level 2 safe reference starts at ticks 0, 76, 115, 191, 420 and 459. The six commands in order are M1 forward 20, M3 forward 15, M2 reverse 20, M1 forward 20, M3 forward 15 and M1 forward 10. The second M3 launch waits for the next dormant window. Final arrival is tick 535 (8.917 seconds), leaving 66.083 seconds of the configured 75-second budget. Both hearts and all buffers/reservoir end at 60. Total 300, two refunds (M3 and M1), 3 moves.
- Browser verified the original menu, production Level 1, rapid input lockout, source debit before destination credit, changing U-tubes, both solutions, hazard colours/labels, visible tendril intersection, trapped and returning cargo, withheld refund, and a reservoir blowout at 110. Paused outgoing diagnostics held steady. Restart worked from outgoing, trapped and returning phases. A resized 900 × 650 room accepted an M4 label click. No console errors observed.
- Automated checks also covered fast swept collisions, opposite travel directions, unrelated lanes, last-move recovery before defeat, chamber failure at threshold, stale-work cleanup and pause/resume at each stage.

### Decisions and limits

Collision uses the 7-pixel pulse and an 8-pixel circular tip on the active tendril. Integer simulation ticks determine phases, with collision evaluated after each phase update. One captured request supplies the original endpoints throughout transport. The progress bar displays travel distance or time spent in the chamber. The chamber failure threshold is defensive with the current 20-unit maximum. Timing values are project choices. Countdown, stabilization and final progression remain deferred.


## 2026-12-02 · Milestone 3 · Player interaction and move economy

Added mouse and keyboard valve selection, live production previews, selected-pipe and endpoint highlights, move costs, one-time exact-match refunds, exhaustion defeat and a temporary alignment lock. The controller stages pressure and budget changes before publishing a completed receipt. Removed the development transfer panel and its raw pressure execution path.

### Files

Created src/systems/TransferSystem.js, src/rendering/roomLayout.js, src/ui/ValvePanel.js, tests/transfer-system.test.js and seven player screenshots under docs/screenshots/. Updated src/core/{Game,GameState,InputManager}.js, src/main.js, src/rendering/Renderer.js, src/ui/HUD.js, src/styles/main.css, README.md, docs/GAME_DESIGN.md and this log. Removed src/ui/DevPressurePanel.js and src/ui/dev-pressure.css.

### Verification

- Baseline passed 59 tests with zero failures. Final suite passed 76 with zero failures. Tests included failed-application rollback, unused and used refunds, final-move priority, restart, geometry and both documented solutions. Vite production build succeeded.
- Production Level 1 finished at 60/60/60 with 180 units and 7 moves. Only M1 refunded. Development Level 2 finished at five 60s with 300 units and 3 moves. Only steps 2 (M3) and 6 (M1) refunded.
- Browser checks exercised all six gauge hit regions, keyboard cycling, direction and quantity changes, mouse execution and focused-button Space, insufficient source pressure, used-refund feedback, restart, pause/resume, blowout at 110, and zero-move defeat. At 900 × 650 the letterboxed room accepted clicks on the resized gauge label and displayed the console beside the instruments. No console errors appeared in either build.

### Decisions and limits

The console sits to the right of a uniformly scaled network. One shared transform and instrument rectangle serve rendering and hit testing, preserving the configured room geometry. Discrete commands execute synchronously in input order. Held gameplay keys suppress repeat activation and Space owns its browser default during play. The original menu, numeric level settings and package dependencies are unchanged. Pulses, hazard interception, countdown, stabilization and progression remain deferred.


## 2026-12-02 · Milestone 2 · Pressure simulation engine

Added deterministic integer transfers, read-only previews, signed U-tube readings, safety bands, inclusive blowouts and exact target evaluation. The development panel previews a valve operation and applies its selected request on activation. Numeric readings update immediately while separate renderer-owned liquid values ease toward them. Loading or restarting snaps these visual values to the new room.

### Files

Added src/systems/PressureSystem.js, src/ui/DevPressurePanel.js, src/ui/dev-pressure.css, tests/pressure-system.test.js and five pressure screenshots under docs/screenshots/. Updated src/config/levels.js, src/core/GameState.js, src/core/Game.js, src/main.js, src/rendering/Renderer.js, src/ui/HUD.js, src/styles/main.css, README.md, docs/GAME_DESIGN.md and this log. Dependency manifests and the original tests are unchanged.

### Verification

- Baseline 13 passed, 0 failed. Final suite 59 passed, 0 failed, including 46 new cases. Production build passed with Vite 7.3.8.
- In the browser and tests, the two-step and six-step solutions produced exactly 60 in every tank, aligned all gauges and conserved 180 and 300 units respectively. Moves and time stayed at their starting values.
- Browser checks covered both rooms, live previews, insufficient pressure lockout, changing fill heights, gauge direction, shared readings, aligned surfaces, and the blowout warning. BB → R transferred 20, leaving BB at 60 and R at 110. Restart restored the original values. Sequential frame captures showed animated fill changing while numeric values already displayed the final pressures.
- Rapid selector changes initially exposed a deferred input read. Applying the displayed request on click fixed it. Replayed the full Level 2 sequence after the correction.
- Production preview opened the original menu with the development query, started Level 1 and exposed no transfer panel. Pause, keyboard restart and F2 worked. No console errors were observed in either build.

### Decisions and limits

The preview updates on selection changes. All configured manometers are required for the current rooms, and explicit target tank IDs distinguish the two-heart objective. Visual displacement saturates smoothly to keep liquid in the glass. Pressure objectives report completion without progression. The normal player panel, timing, move accounting and hazards remain future work.


## 2026-12-02 · Milestone 1 · Project foundation

Initialized the empty GAMEHUB workspace with a Vanilla JS Vite project. Added a DPR-aware Canvas, fixed 60 Hz simulation loop, centralized game modes, deterministic room loading, keyboard and mouse input, HUD, pause dialog and F2 diagnostics. The specimen plate and room schematics use Canvas primitives. Native HTML buttons overlay the Canvas for focus and keyboard accessibility.

Both rooms retain all approved numeric settings. Runtime entity data is cloned on load and restart. Entity IDs are room-local. The loop clamps elapsed time to 250 ms and processes up to five fixed steps per animation frame. Level 2 is available through the development-only query parameter `?level=2`.

### Verification

- Node built-in test runner passed 13 tests with zero failures, including pressure totals, hazard settings, reference validation, independent loads and restart isolation.
- Vite 7.3.8 production build succeeded.
- In-app browser verified the menu, Play and Enter start, both room layouts, button and keyboard pause/resume/restart, and F2 diagnostics. The development room switch showed five tanks and four gauges. The production preview ignored the switch and Enter started Level 1.
- An 800 × 600 viewport produced a centered 800 × 450 scene. Its center click mapped to logical (640, 360). The default viewport also exercised a DPR of 1.25.
- No console errors appeared during the browser checks. Screenshots are stored in screenshots/.
- All 15 Milestone 1 acceptance criteria passed.

### Scope

Timers and network entities remain static. Transfer resolution, refunds, collisions, hazard cycling and win/loss evaluation are deferred. The final exact-match eligibility predicate and intercepted-pressure destination need specification before their respective gameplay milestones.
