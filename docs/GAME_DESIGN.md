# Mycelium Manometer · Equilibrium

A single-screen precision pressure management simulation in a subterranean fungal grove. The operator controls tanks and valves, with U-tubes measuring pressure differences. Pressure pulses and cycling spore sprites run on the fixed 60 Hz simulation loop.

## Room configurations

| Setting | The Awakening | The Twin Hearts |
|---|---|---|
| Tanks and initial pressure | A Tank A 90, B Tank B 30, C Tank C 60 | R Central Reservoir 90, BA Buffer A 40, BB Buffer B 80, HA Heart A 30, HB Heart B 60 |
| Manometers | M1 A ↔ B, M2 B ↔ C | M1 R ↔ BA, M2 R ↔ BB, M3 BA ↔ HA, M4 BB ↔ HB |
| Target pressure | 60 | 60 |
| Total initial pressure | 180 | 300 |
| Move budget | 8 | 7 |
| Time limit | 120 seconds | 75 seconds |
| Blowout threshold | 100 | 100 |
| Stabilization | 2 seconds | 3 seconds |
| Tutorial | Enabled | Disabled |
| Spores | One dormant dead-end, no cycling | Two dead-ends, cycling enabled |

The second room splits the shared reservoir into separate buffer-to-heart lanes. Logical positions are defined in src/config/levels.js. Entity IDs are scoped to their room. Both rooms start at a total compatible with the target pressure of 60 per tank.

## Implemented pressure model

All normal tanks have equal effective capacity. Pressure is stored in integer game units. A valve transfers 5, 10, 15 or 20 units from one endpoint to the other. The source must hold the full amount. A playing room accepts dangerous transfers and checks the inclusive level blowout threshold after the transfer. Readings retain the full result, including values above 100. The full network carries 180 or 300 units, including cargo currently travelling or trapped.

The manometer reads the first configured endpoint minus the second, independent of valve direction. Zero is balanced, absolute differences from 1 through 10 are near balanced, and larger differences are unbalanced. The higher-pressure side pushes its liquid surface down. The tank and U-tube fills ease toward their readings in the renderer. All decisions use the integer state.

Safety bands are LOW (0–30), SAFE (31–70), WARNING (71–89), CRITICAL (90–99) and BLOWOUT (100 and above in both rooms). The room objective requires every configured target tank at 60, every manometer exactly balanced and every tank below threshold. The Awakening targets A, B and C. The Twin Hearts targets HA and HB. Exact alignment across that connected network implies that all five tanks are at 60. The fixed-step controller uses this objective to begin stabilization.

## Exact-match refund contract · Milestone 3

Only the selected manometer can award one refund per level. A completed, successful transfer must take its signed difference from nonzero to exactly zero, without a blowout or interception. Indirectly aligned manometers and previously balanced manometers are ineligible. The transfer receipt records the transition. The controller stores awarded gauge IDs in each room's runtime state and clears them on restart.

## Player controls and move resolution

Click a U-tube or label to select it. Tab and Shift + Tab cycle selection. A new selection defaults to high-to-low transfer, using configured order on a tie. Left and Right explicitly choose forward and reverse. Up and Down step through 5, 10, 15 and 20 units, clamping at both ends. The console also offers quantity buttons and Reverse direction. Space or Execute transfer commits the displayed operation. Escape pauses, R restarts and F2 toggles diagnostics.

Selection, adjustments, preview and rejected transfers are free. Each accepted transfer spends one move, including a blowout. The controller applies the existing integer engine, checks the selected gauge's receipt for a safe new exact match, awards its available refund, evaluates alignment and then evaluates exhaustion. Blowout takes precedence. A room with zero moves loses only if the objective remains unsatisfied. The HUD deducts the move on commitment and credits an earned refund on delivery.

Aligned rooms lock the valves for the configured stabilization duration. Players can pause or restart during the hold. A pending pulse must finish delivery or recovery before exhaustion is evaluated.

## Spore recovery · Milestone 4

An active spore that intercepts a pulse temporarily stores the transferred quantity in a dead-end chamber. After cooldown it returns that quantity to the original source. The player loses the committed move and elapsed time. Trapped pressure at or above the blowout threshold causes defeat. The implemented invariant is tank pressure + travelling cargo + trapped chamber pressure. A transaction's original request quantity is descriptive and is counted only in its current storage location.

### Assignment requirements and project decisions

GAMEHUB requires sprite collisions, a noncycling tutorial dead-end and cycling hazards in the split-lane room. The following timings, recovery policy and collision dimensions are project design choices. The transport configuration in src/config/levels.js supplies the shared defaults.

| Setting | Value |
|---|---|
| Transport speed | 320 room-coordinate pixels per simulation second |
| DORMANT / WARNING / ACTIVE / RECOVERY | 3 / 1 / 2 / 1 seconds |
| Initial phase offsets, M3 / M4 | 0 / 3.5 seconds |
| Chamber hold | 1.5 seconds |
| Pulse / active tip collision radii | 7 / 8 room-coordinate pixels |

A validated commitment creates one room-local transaction, captures its endpoints and original signed difference, debits the source and spends one move. TRAVELLING follows the rendered polyline by cumulative distance. On each fixed step the lane phase advances, then a swept-circle test checks every traversed pipe segment against the visible active tip of that lane. This includes reverse travel and corners. Other phases are harmless.

A successful arrival credits the destination once. Blowout takes precedence over a refund. Safe delivery calculates the selected gauge's final signed difference, awards any unused exact-match refund, then evaluates alignment and exhaustion. Interception instead moves the cargo into the chamber, entering TRAPPED. After cooldown, RETURNING follows the branch back to its junction and retraces the outgoing pipe toward the original source. Return flow is immune to interception and earns no refund. Both routes finish by clearing the active transaction. Chamber pressure at the inclusive failure threshold is retained for debugging.

Pause stops simulation ticks, freezing transport, hazard poses and recovery. Restart replaces the complete runtime state, including cargo, phases and refund eligibility. Hazards continue cycling while the network stabilizes.

## Campaign lifecycle · Milestone 5

GAMEHUB calls for a controlled tutorial, a tighter split-lane second room, keyboard and mouse input, a strict move budget, exact-match refunds, clear success and failure, and instant restart. The specified room values above remain in effect. The hold durations, same-tick priority, star thresholds and optional local bests are project design decisions.

Play opens the first briefing. Begin starts the room at its configured phase offsets. Level 1 tips follow gauge selection, valve adjustments, transport and delivery. Skip Tips or T changes only their visibility. The objective HUD counts target tanks in Level 1 and reports heart pressures and gauge alignment in Level 2. Both briefings wait for player input without advancing simulation.

Each 60 Hz step in PLAYING or STABILIZING advances the active clock. Time displays rounded up to the next second, amber at 30 seconds and red at 10. Steps cease in briefings, pause, result screens and the menu. Escape resumes the exact paused mode. Restart reconstructs the current room with its full clock and initial distribution.

1. Advance active time, hazards and transport. Resolve any interception, delivery or return.
2. Resolve rupture first, retaining the actual tank or chamber pressure. Safe delivery can earn the selected gauge's unused refund.
3. Check the pressure objective with empty transit and chamber storage. When aligned with time remaining, begin a fresh hold with zero elapsed hold ticks. Transfers are locked. Subsequent aligned ticks accumulate toward 120 ticks in Level 1 or 180 in Level 2. A lost alignment cancels the hold.
4. Completing the hold on the final clock tick succeeds. Otherwise zero time freezes the entire simulation, including a travelling, trapped or returning transaction.
5. Evaluate move exhaustion only after settlement and refunds, with no pending transaction or satisfied objective. An aligned zero-move room can complete its hold.

The first successful hold opens LEVEL_COMPLETE. Continue loads a fresh Level 2 briefing. The second successful hold opens VICTORY. Restart replays the current room. Main Menu discards the campaign runtime, and Play Again opens a fresh first briefing.

Statistics count accepted launches, outgoing deliveries and delivered units, interceptions, recovered units and earned refunds. Active ticks include transport and stabilization. Successful completion captures an immutable room snapshot with elapsed ticks, remaining moves and rating. Completion earns one star. An interception-free clear earns two, or three with at least three moves remaining. Defeat earns zero.

The versioned local record stores completed rooms and completed campaign bests. Highest star rating and shortest successful active time are independent records and can come from different runs. Only completion writes a record. Session results remain available when storage is restricted or full. Reloading opens the menu.

## Botanical field plates · Milestone 6

GAMEHUB requires a readable single-screen 2D scene, operational gauges, visible pressure transport, dead-end hazards, HUD feedback and keyboard and mouse controls. The cavern paintings, engraved specimens, chamber construction, palette, and particle budget are project art-direction decisions.

The Awakening uses an open emerald hollow with small mint and ochre colonies. The Twin Hearts uses a deeper violet back wall, larger fruiting bodies and denser hanging roots at the edges. A seeded generator builds rock strata, mycelium, haze, gilled caps and floor vegetation into one cached Canvas plate per current scene. Changing rooms rebuilds the plate. The menu and dialog specimen illustrations use the same botanical drawing function.

The chambers have retaining collars, engraved scales and a target marker. The central reservoir has reinforcing ribs, and each heart carries a heart-shaped engraving. Numerical readings and safety labels use current pressure. Liquid surfaces ease toward the readings and higher pressure depresses the corresponding U-tube surface. Mint accents identify usable controls; cyan marks outgoing flow, green exact alignment, amber caution and returning cargo, red rupture, violet dormant growth, and magenta active tips.

Conduits follow the shared transport polyline. The core uses the 7-unit collision radius. Warning pods open before reaching the junction. Only an ACTIVE pod has the fully extended bright 8-unit contact tip. Phase text, silhouettes and a phase clock supplement colour. Trapped cargo remains labelled at the pod. A dashed branch distinguishes the dead-end from functional conduits and background roots.

Launch, arrival, refund, interception, recovery and completion effects read transaction identity and authoritative events. Stabilization lights use elapsed hold ticks. The renderer owns interpolation, 24 ambient motes, up to 64 event sparks, and a single arrival ring. Fresh room arrays reset effects. Pause freezes their poses. System reduced motion suppresses drift, sparks, the ring, trails and animated transitions, while the actual pressure capsule and hazard reach remain visible. Native controls retain keyboard focus styling. The 1280 × 720 logical field scales uniformly, with vector instruments drawn at the Canvas backing resolution.

## Procedural audio and room response · Milestone 7

The optional soundscape is a project-specific enhancement. The assignment's pressure, timing, collision, control and scoring rules remain authoritative. AudioManager observes the same fixed-step state and accepted input changes as the HUD. Sound generation runs on the browser audio clock. No sound callback advances the network.

SoundLibrary mixes ambient, effects and musical gain buses through a master gain and compressor. Sine and triangle voices use attack and release envelopes, small pitch sweeps and harmonic intervals. A shared noise buffer is band-pass filtered for valve air and fungal tissue sounds. The menu uses a 98 Hz foundation, the emerald room a warmer 110 Hz bed with water-like drops and the twin chamber an 82.41 Hz bed with closer, darker intervals. Slowly beating upper partials and sparse irregular textures keep the rooms moving.

| Trigger | Audible response |
|---|---|
| Navigation, changed selection, direction, amount, invalid execution | Short instrument tones |
| Transaction launch, travel, delivery | Valve breath, sustained filtered flow, arrival interval |
| Selected gauge newly aligned, refund credited | Alignment harmony and separate ascending refund notes |
| Phase changes into warning, active or recovery | Anticipation, extension or retraction |
| Interception, return, recovery | Organic impact, warmer transport and release |
| Critical entry, rupture, exhausted moves, time expiry | Paired low tone, filtered rupture, descending notes or fading circulation |
| Stabilization, first room clear, campaign victory | Hold interval tuned by authoritative ticks, restoration chord, extended resolution |

Each room, transaction phase and receipt is tracked independently. Pause fades the bed, flow and hold. Resume reconstructs ongoing sound at current game progress. Restart clears old voices and event identity. Hiding the page suspends the context; a visible user gesture can unlock it again. The mixer allows 16 short sources and 32 total sources including release tails. Ended sources disconnect their filter and envelope. If the limit is reached, additional layers wait or are omitted.

A native settings dialog is available in the menu and pause screen. The local record `mycelium-manometer:audio:v1` stores mute and normalized master, effects and ambient gains. Music follows effects. All hazards, rewards and failures retain written or instrument feedback. Reduced motion suppresses decorative heart breathing. The paired hearts synchronize during the hold, restoration illuminates the cavern, and the victory card displays the actual campaign star total.

## Release presentation · 1.0.0

The same simulation tick can supply multiple display refreshes. During active play the renderer reuses the last drawing until a tick, interaction, scene, device scale or visual setting changes. It retains elapsed display time for interpolation. This is a presentation optimization; the simulation and audio event observers keep their original schedules.

The first briefing explains the stored quantity and signed comparison. Engraved instrument collars, a raised liquid edge, balanced illumination, directional capsule marks and an opening-pod warning reinforce existing events. The room border catches light during stabilization. Audio sliders expose percentages visually and to assistive technology. The production interface identifies the release version. Diagnostic controls and the direct Level 2 preview belong to development builds.

## Gameplay rules

1. Players select a manometer, transfer direction and pressure quantity.
2. Available transfer quantities are 5, 10, 15 and 20 integer units.
3. Executing a transfer consumes one move.
4. An eligible exact match refunds one move.
5. Each manometer can award its refund once per level.
6. Normal transfers conserve total pressure quantity.
7. A separate valve transfers pressure. The manometer measures pressure difference.
8. Pressure pulses move through the network.
9. Only one player-initiated transfer may be active at a time.
10. Active spore sprites intercept pressure pulses.
11. Intercepted pressure must remain accounted for.
12. Level 1 spores do not cycle.
13. Level 2 spores cycle through dormant, warning, active and cooldown states.
14. Victory requires exact target pressures and required manometer alignment.
15. Defeat occurs through blowout, time expiry or exhausted moves when the objective is not satisfied.
16. Resolve transfers and refunds before evaluating zero-move defeat.
17. Allow successful final-move stabilization to complete.

