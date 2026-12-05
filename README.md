<p align="center">
  <img src="docs/readme-assets/hero-banner.png" width="100%" alt="Mycelium Manometer: Equilibrium. Control the flow. Master the pressure. Restore the balance. Engraved mint and violet fungi glow against a dark cavern.">
</p>

<h1 align="center">Mycelium Manometer: Equilibrium</h1>

<p align="center">A browser pressure puzzle set inside a living fungal network.</p>

<p align="center">
  <a href="https://github.com/reena32/mycelium-manometer/actions/workflows/ci.yml"><img src="https://github.com/reena32/mycelium-manometer/actions/workflows/ci.yml/badge.svg?branch=main" alt="Game CI status"></a> ·
  <a href="https://github.com/reena32/mycelium-manometer/actions/runs/47509188720">Pages deployment</a>
</p>

<p align="center">
  <img src="docs/readme-assets/project-badges.svg" width="504" alt="Version 1.0.1, JavaScript, Canvas 2D, Vite, 150 passing tests">
</p>

<p align="center">
  <a href="https://github.com/reena32/mycelium-manometer">GitHub repository</a> ·
  <a href="https://reena32.github.io/mycelium-manometer/"><strong>Play Now</strong></a> ·
  <a href="#release-and-play">Play locally</a> ·
  <a href="#gameplay-showcase">Gameplay</a> ·
  <a href="#controls">Controls</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#getting-started">Build from source</a>
</p>

## Overview

Pressure is out of balance beneath the grove. Use the U-tube manometers to read the difference between connected chambers, then set their valves to send measured capsules through the network. Every launch spends a move, and the living spore tips can seize a capsule before it reaches its destination. Bring the target chambers to 60, align every gauge, and hold the network in equilibrium long enough for the grove to recover.

## Gameplay showcase

[![Animated Twin Hearts gameplay with a pressure capsule travelling between chambers as the valve panel tracks its progress and nearby spore tips cycle](docs/readme-assets/gameplay-preview.gif)](docs/screenshots/milestone-8/campaign.webm)

*The Twin Hearts in motion. Select the preview to open the [full campaign recording](docs/screenshots/milestone-8/campaign.webm) with game audio.*

| Main menu | Pressure in transit |
| --- | --- |
| ![Main menu with an illuminated fungal specimen, Play button, and audio settings](docs/readme-assets/main-menu.webp) | ![A cyan pressure capsule travelling along the M1 pipe in The Awakening](docs/readme-assets/pressure-transfer.webp) |

| Spore interception | Equilibrium |
| --- | --- |
| ![The Twin Hearts valve panel reports a spore interception while a violet dead-end holds the capsule's cargo](docs/readme-assets/spore-interception.webp) | ![Both hearts and the connected chambers read 60 while the stabilization bar fills](docs/readme-assets/equilibrium.webp) |

<details>
<summary>View the campaign victory screen</summary>

![Equilibrium restored screen showing both room results, campaign time, refunds, and six stars](docs/readme-assets/victory.webp)

</details>

## Core mechanics

- **Read, set, and launch.** Select a U-tube to open its valve console. A new selection defaults to high-to-low flow, with the configured forward direction on a tie. Choose the direction and **5, 10, 15, or 20** integer units. The console previews both endpoint pressures and the signed difference (Δ). A gauge always measures its first configured endpoint minus its second.
- **Account for every unit.** An accepted launch debits the source immediately and spends one move. The destination is credited on arrival. The room total is the sum of pressure in tanks, in the travelling or returning capsule, and in trapped cargo. Only one transfer can be outstanding.
- **Time the spore cycle.** In The Twin Hearts, each pod cycles through **dormant (3 s)**, **warning (1 s)**, **active (2 s)**, and **recovery (1 s)**. Only the extended active tip can intercept an outgoing capsule on its lane, in either direction. Cargo stays trapped for **1.5 s**, then returns to the original source in an amber capsule immune to interception. The move stays spent.
- **Plan around arrival and refunds.** Check the phase at the junction the capsule will cross and use the pressure preview to avoid a blowout. A safe delivery that takes the selected gauge from nonzero Δ to exactly zero refunds one move, once per gauge per room. The game settles pending cargo and applies any refund before judging an exhausted budget.
- **Hold equilibrium.** Every target must read **60**, every gauge must read **Δ 0**, all tanks must be below the blowout threshold, and all cargo must be settled. The valves lock during the hold. Complete both holds to win the campaign. A blowout at **100** units or higher, time running out before the hold completes, or a settled zero-move state without alignment ends the run. A final move that achieves alignment can still win the room.

## Environments

### The Awakening

![The Awakening's emerald cavern with a three-tank pressure network and two U-tube manometers](docs/readme-assets/awakening.webp)

Learn to read Δ, preview a valve operation, and settle a transfer in an emerald hollow. Contextual tips guide the first steps while the dead-end spore stays dormant.

### The Twin Hearts

![The Twin Hearts' violet cavern with a central reservoir, twin buffers, four manometers, and two heart chambers](docs/readme-assets/twin-hearts.webp)

A shared reservoir feeds two buffer-to-heart branches in a deeper violet cavern. Each heart lane has its own cycling spore tip. The tighter clock and move budget reward planning several transfers ahead and watching both junctions.

| Configuration | The Awakening | The Twin Hearts |
| --- | --- | --- |
| Starting pressure | A 90, B 30, C 60 | Reservoir 90, Buffer A 40, Buffer B 80, Heart A 30, Heart B 60 |
| Manometer connections | A ↔ B, B ↔ C | Reservoir ↔ each buffer, each buffer ↔ its heart |
| Target at 60 | All three tanks | Both hearts |
| Exact alignment | Both gauges | All four gauges |
| Conserved pressure | 180 units | 300 units |
| Budget | 8 moves · 120 s | 7 moves · 75 s |
| Stabilization hold | 2 s | 3 s |
| Spore pods | One dormant | M3 and M4 cycle with a 3.5 s offset between them |

## Controls

On phones and tablets, play in landscape. Tap a manometer on the field or use its instrument button below the field. Rotation to a blocked portrait viewport freezes the room and resumes when you return to landscape. Use **Enable Sound** if the browser interrupts or blocks audio. [Compatibility notes](docs/COMPATIBILITY.md)

| Action | Mouse | Keyboard |
| --- | --- | --- |
| Open the first briefing | **Play** | <kbd>Enter</kbd> |
| Select a manometer during play | Click a U-tube or its label | <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd> for next / previous |
| Set transfer direction | **Reverse direction** | <kbd>←</kbd> for forward / <kbd>→</kbd> for reverse |
| Set transfer amount | **5**, **10**, **15**, or **20** | <kbd>↑</kbd> / <kbd>↓</kbd> to step up / down |
| Launch the displayed transfer | **Execute transfer** | <kbd>Space</kbd> |
| Pause or resume | **Pause** / **Resume** | <kbd>Esc</kbd> |
| Restart the current room | **Restart** | <kbd>R</kbd> |
| Hide first-room tips | **Skip tips** | <kbd>T</kbd> |

Pause freezes the countdown, hold, capsule, and spore phases. Audio settings are available from the menu and pause screen. Mute and volume preferences are stored locally when browser storage is available. See the [player guide](docs/PLAYER_GUIDE.md) for keyboard navigation inside the settings dialog.

## Architecture

```mermaid
flowchart TD
    Input["Player input · InputManager"] --> Game["Game · input routing and presentation"]
    Loop["GameLoop · requestAnimationFrame"] -->|Fixed 60 Hz updates| Game
    Loop -->|Display callbacks| Game
    Game --> Levels["LevelManager · room lifecycle"]
    Game --> Transfer["TransferSystem · valve and transaction control"]
    Levels -->|Step simulation| Transfer
    Levels -->|Load rooms and manage modes| State["GameState · room state"]
    Transfer -->|Debit, settle, and update| State
    Transfer --> Pressure["PressureSystem · validation, preview, objective"]
    Transfer --> Pulse["PulseSystem · route geometry and travel"]
    Transfer --> Hazard["HazardSystem · spore phases and swept collision"]
    Pressure --> Objective["Exact target, gauge, and cargo checks"]
    Objective --> Hold["TransferSystem · timed hold and success"]
    Hold --> State
    State --> Canvas["Renderer · Canvas 2D"]
    State --> DOM["HUD and room controls · DOM"]
    State --> Audio["AudioManager · Web Audio synthesis"]
    DOM --> Input
```

`Game` routes mouse and keyboard actions to the room controller and valve system. Committing a valve operation updates state immediately. The fixed step advances clocks, spores, and transport, resolves collisions and deliveries, and checks whether the room can stabilize. Canvas draws the instruments and cavern, the DOM updates controls and status, and audio follows state transitions and input cues on the browser audio clock.

## Engineering highlights

- **Fixed-step simulation.** The accumulator advances the model in 1/60-second steps and bounds catch-up work. A fixed input schedule reproduces transaction and lifecycle outcomes across presentation settings. The renderer eases liquid levels for display while the simulation uses exact integer values.
- **Conserved transactions and swept collision.** Cargo occupies one accounting location at a time. Collision tests sweep every traversed pipe segment, including corners, against the active tip to detect contact between tick positions.
- **Local, procedural presentation.** Seeded Canvas artwork gives each room a repeatable cavern plate. The renderer caches the current plate and reuses same-tick frames where possible. Bounded particles and change-driven DOM updates keep repeated work in check.
- **Synthesized audio.** Web Audio builds ambience, valve feedback, and restoration cues from tones and filtered noise. The mixer bounds concurrent sources and cleans up ended voices.
- **Responsive browser layout.** The 1280 × 720 logical field scales uniformly with a device-pixel-aware Canvas. System reduced motion suppresses decorative motion while retaining gameplay cues. Versioned local records preserve audio preferences, best times, and stars when storage is available.

## Technology stack

| Scope | Technology | Use |
| --- | --- | --- |
| Runtime | JavaScript ES modules | Room state, simulation, input, rendering, and audio coordination |
| Runtime | HTML5, CSS, and DOM APIs | Canvas stage, HUD, native controls, and dialogs |
| Runtime | Canvas 2D API | Caverns, instruments, transport, and effects |
| Runtime | Web Audio API | Procedural music, ambience, and sound effects |
| Runtime | Web Storage API | Local preferences and best records |
| Development | Node.js and npm | Tooling and installation from the lockfile |
| Development | Vite 7 | Development server, bundle, and production preview |
| Testing | Node.js built-in test runner | Automated regression suite via `node --test` |

The game has **zero runtime package dependencies**. The [cinematic trailer](#cinematic-trailer) has a separate production workspace.

## Getting started

Use **Node.js 22.12 or later** and npm. Run these commands from the project root.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To run the test suite, build the static bundle into `dist/`, and preview the resulting build:

```sh
npm test
npm run build
npm run preview
```

## Repository structure

```text
.
├── index.html
├── package.json
├── vite.config.js
├── src/
│   ├── main.js              # Browser entry point
│   ├── config/              # Room topology, limits, and constants
│   ├── core/                # Game, state, input, canvas, and loop
│   ├── systems/             # Pressure, transfer, transport, hazards, and progression
│   ├── rendering/           # Canvas scenes, instruments, and effects
│   ├── ui/                  # HUD, valve controls, room screens, and settings
│   ├── styles/              # Responsive stage and DOM interface
│   └── audio/               # Web Audio manager, synthesis, and settings
├── tests/                   # Node regression suite
├── public/                  # Fungal favicon
├── docs/                    # Design, player guide, development log, release notes, and QA
│   ├── screenshots/        # Original captures and campaign recording
│   └── readme-assets/       # Banner, badges, and gameplay showcase
└── .github/workflows/       # Game validation and GitHub Pages deployment
```

See the [game design](docs/GAME_DESIGN.md), [player guide](docs/PLAYER_GUIDE.md), [development log](docs/DEVELOPMENT_LOG.md), and [release QA report](docs/TEST_REPORT.md).

## Testing and quality assurance

**Automated.** `npm test` passed **150 tests** with zero failures or skips. The suite includes the 143 original tests and seven compatibility regressions. It covers integer pressure and conservation, transfer validation and refunds, swept collisions and return paths, spore phases, room actions and progression, victory and defeat, presentation behavior, and audio settings and cue lifecycles.

**v1.0.1 browser checks.** Public Chrome runs completed both rooms using mouse and emulated touch. Local verification also covered desktop keyboard and Firefox. Playwright WebKit exercised the silent fallback on Windows. Physical Safari, iOS, iPadOS, and Android testing remains pending. [Compatibility QA](docs/COMPATIBILITY.md)

## Performance

The release QA probe sampled **240 animation-frame intervals** in The Twin Hearts at **1920 × 1080, DPR 1**, after selecting a reservoir transfer. The run used headless Chrome 158 on Windows with production bundles, temporary instrumentation, DevTools sampling, and a DOM observer. The sample included transport, delivery, and cycling hazards. [Benchmark methodology](docs/TEST_REPORT.md#performance-investigation)

| Observation | Earlier build on the same host | Release 1.0.0 |
| --- | ---: | ---: |
| Mean frame interval | 7.32 ms | 7.09 ms |
| 95th-percentile frame interval | 7.40 ms | 7.40 ms |
| Maximum frame interval | 34.90 ms | 27.60 ms |
| Canvas JavaScript submission time across 240 frames | 206.7 ms | 85.8 ms |

The intervals reflect browser presentation on one instrumented host. Canvas submission measures JavaScript time, and individual frames exceeded 16.67 ms.

## Release and play

[Play Now](https://reena32.github.io/mycelium-manometer/) · [Release v1.0.1](https://github.com/reena32/mycelium-manometer/releases/tag/v1.0.1) · [Download the ZIP](https://github.com/reena32/mycelium-manometer/releases/download/v1.0.1/Mycelium-Manometer-Equilibrium-1.0.1.zip) · [Previous release v1.0.0](https://github.com/reena32/mycelium-manometer/releases/tag/v1.0.0)

Extract the ZIP or build from source with `npm ci` and `npm run build`. Serve `dist/` from the project directory with Python 3:

```sh
python -m http.server 8000 --directory dist
```

Open [http://localhost:8000/](http://localhost:8000/) in your browser. Use landscape for the full field and controls on phones and tablets. [Release notes](docs/RELEASE_NOTES.md)

## Cinematic trailer

The scenario-driven cinematic trailer is in development.
