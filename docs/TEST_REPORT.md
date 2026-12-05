# v1.0.1 compatibility QA

150 tests passed, including all 143 original game tests. The v1.0.1 [compatibility report](COMPATIBILITY.md) records viewport and browser matrices, audio measurements, and public deployment QA. The report below records the v1.0.0 release checks.

---

# Release QA · 1.0.0

## Reproduce

Use Node 22.12+ and run `npm ci`, `npm test`, `npm run build`. Serve dist over static HTTP. For the deterministic schedules see tests/lifecycle.test.js, tests/transport.test.js and tests/audio.test.js. Screenshots 01–25 and campaign.webm are under screenshots/milestone-8/.

## Simulation and release

141 baseline tests passed before edits. Final suite: 143 passed, zero failed or skipped. Added a reduced-motion reference replay and assertions for paint invalidation and accessible volume feedback. Both Vite builds succeeded with zero runtime dependencies. No independent assignment specification was present beyond the project instructions and supplied briefs.

| Reference | The Awakening | The Twin Hearts |
|---|---:|---:|
| Final pressure per tank | 60 | 60 |
| Total pressure | 180 | 300 |
| Ticks including stabilization | 346 | 715 |
| Remaining moves | 7 | 3 |
| Refunds | 1 | 2 |
| Interceptions | 0 | 0 |
| Stars | 3 | 3 |

Audio-enabled, muted and reduced-motion presentation replays preserve 1061 ticks (17.68 s). The recorded normal-input campaign took 19.53 active seconds including player input and capture overhead. It ended with six stars and three refunds.

## Performance investigation

Windows, headless Chrome 158, DPR 1. Started from the menu, played through room one, selected a reservoir transfer in room two at 1920 × 1080, and sampled 240 animation frames during transport, delivery and cycling hazards. A temporary copy of each production bundle timed renderer, HUD, effects and audio-sync calls. DevTools CPU and allocation sampling and a DOM observer were enabled in both comparisons. Probe instrumentation is excluded from the release.

| Observation | M7 build on release host | Final build |
|---|---:|---:|
| Mean / p95 / maximum frame interval, ms | 7.32 / 7.40 / 34.90 | 7.09 / 7.40 / 27.60 |
| Canvas submission time, ms per 240 frames | 206.7 | 85.8 |
| Audio state synchronization, ms | 2.3 | 2.5 |
| Ambient particles / event drawing, ms, included in Canvas | 17.4 / 2.4 | 5.3 / 0.8 |
| HUD JavaScript, ms | 13.1 | 7.2 |
| Observed HUD subtree mutations | 421 | 77 |
| Estimated allocated bytes per frame | 86,352 | 42,672 |
| GC CPU samples / total samples | 6 / 1113 | 4 / 1065 |
| Static environment builds across menu and rooms | 3 | 3 |

The historical Level 2 means were 7.06 ms at M6 and 10.44 ms at M7. The larger regression did not consistently reproduce. An intermediate release sample averaged 7.55 ms, with a 55.7 ms maximum. Redundant high-refresh painting and repeated DOM writes were measurable. No evidence isolated audio as the cause. A separate Web Audio graph sample reported renderCapacity 0.00925 and a mean callback interval of 10.0 ms. Canvas timings measure JS submission; allocation and GC figures are samples, and audio CPU synchronization excludes native DSP. Occasional frames exceeded the 16.67 ms target.

## Browser, input and stress checks

| Browser | Result | Scope |
|---|---|---|
| Chrome | PASS | Production mouse campaign with sound, muted keyboard campaign, capture, audio settings, failures, real timeout, responsive and lifecycle tests |
| Edge | PASS | Muted keyboard campaign and four-size responsive interaction |
| Firefox | NOT VERIFIED | Browser unavailable |
| Safari | NOT VERIFIED | Native browser unavailable on Windows |

- Python static HTTP served dist without Vite. Production ignored the room query and F2. Native settings and room buttons, mouse hit detection, letterboxing and modal bounds were exercised at 1920 × 1080, 1280 × 720, 900 × 650 and 800 × 600. At DPR 2 the 800-wide canvas used 1600 backing pixels and the expected gauge remained selectable.
- Keyboard focus reached Play, the settings dialog, and the primary pause action. Settings were repeatedly navigated and adjusted. Tutorial skipping worked. Persisted mute survived reload. Browser checks exercised a real background tab (context suspended), a foreground gesture, and denied storage. Automated tests cover malformed records and write failures.
- 100 rapid launch/restart cycles in two batches. After forced GC, JS used heap was 1,016,308 bytes before, 1,762,172 after 50, and 1,698,516 after 100. Four ambient sources survived each settled batch; pause settled to zero. Peak sources 32, including tails. Only two environment cache builds occurred. No steady increase across the second batch was observed. The bounded particle pool is covered by unit tests.
- The browser exercised interception, return, critical pressure, rupture, exhaustion, a real 120-second expiry, stabilization, pause and immediate restart. Deterministic tests cover pause/resume and restart in all three cargo phases, insufficient source, conservation of frozen cargo, refund precedence, and final-tick stabilization. Repeated campaigns reached victory.
- A parallel first capture encountered a local HTTP resource connection failure. It was discarded and repeated over IPv4 loopback. Completed verification runs reported no browser console errors or uncaught exceptions.
- The Web Audio analyser sampled the post-mix time domain. Peak absolute sample in the final recorded campaign was 0.114; the muted campaign sampled zero. Interception and return have distinct noise bands and release tones. Stabilization tunes toward resolution and victory plays a separate ascending harmonic phrase. Event mapping, deduplication, bounded sources and release callbacks are covered by tests. Samples showed headroom; this is not a continuous true-peak or loudness certification. Physical speaker balance, harshness, fatigue and subjective cue recognition: NOT VERIFIED.
- Representative solid-colour contrast ratios were 14.93:1 for primary text on cavern shadow, 7.18:1 for secondary text, 9.69:1 for primary action text and 6.22:1 for critical red on instrument ink. This is a palette check, not a full accessibility certification. Warnings also use text and opening pods, active tips fully extend, and returns carry labels.

## Archive validation

The submission uses one top-level folder with 80 files. ZIP CRC and extracted-content checks matched the workspace inputs. A separate static HTTP server served the extracted dist from a nested URL. Chrome completed The Awakening and opened The Twin Hearts from that copy. The included recording decoded at 1280 × 720 with visible picture data and an Opus audio track. All 25 PNGs were present with valid signatures and end chunks.

## Independent first-time playtest checklist

Use a fresh browser profile and give a participant only the game URL. Avoid coaching or sharing the reference routes. Record viewport, input method, whether audio is muted, and each point where help is needed.

1. Ask the participant to start and describe the room objective, meaning of tank pressure and what the U-tube compares.
2. Ask them to select a valve, predict which vessel loses pressure, change quantity, and explain the move cost before executing.
3. Let them attempt equilibrium. Ask when a refund becomes available and whether a second refund is possible on the same gauge.
4. Ask them to pause mid-transfer, resume, skip tips and restart. Check focus, legibility and immediate feedback.
5. On reaching room two, ask them to identify a warning without relying on colour or sound, and explain what happens to intercepted pressure.
6. Record time to first independent transfer and completion, misunderstood terms and any inaccessible controls. Repeat with keyboard, mute and reduced motion.

Independent human playtesting was unavailable. The walkthrough and automated browser results establish control operability; player comprehension still requires participant observations.
