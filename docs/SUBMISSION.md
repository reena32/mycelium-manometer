# Submission handoff · Mycelium Manometer: Equilibrium

Mycelium Manometer: Equilibrium is a deterministic 2D browser puzzle set in a living fungal network. Read the pressure gauges, time transfers around spore hazards, and stabilize both groves.

| Item | Verified detail |
| --- | --- |
| Version | 1.0.0 |
| Repository | [reena32/mycelium-manometer](https://github.com/reena32/mycelium-manometer) |
| Live game | [Play on GitHub Pages](https://reena32.github.io/mycelium-manometer/) |
| Published game commit | [`357cc60c8c83089ea12827d875be68a9ba653b41`](https://github.com/reena32/mycelium-manometer/commit/357cc60c8c83089ea12827d875be68a9ba653b41) on `main` |
| Source validation | [Game CI](https://github.com/reena32/mycelium-manometer/actions/workflows/ci.yml) · 143 automated tests passed and the production build succeeded |
| Deployment | [GitHub Pages run](https://github.com/reena32/mycelium-manometer/actions/runs/47509188720) succeeded. All four served game files matched the production build byte for byte |
| Release | [v1.0.0](https://github.com/reena32/mycelium-manometer/releases/tag/v1.0.0) · [Download the original ZIP](https://github.com/reena32/mycelium-manometer/releases/download/v1.0.0/Mycelium-Manometer-Equilibrium-1.0.0.zip) |
| Original ZIP SHA-256 | `7521fc66ad9b7a1921f464d8bdb148133ea19462dc95ff91112588a7ed3562f3` |

## Public gameplay verification

Headless Chrome 158 and Edge 158 each loaded the public URL, rendered the Canvas, and started Web Audio after a user gesture. Both runs exercised direction, amount, pressure settlement, restart, The Awakening, spore interception and return in The Twin Hearts, and a separate six-star campaign clear. Both browsers refreshed to the menu with the result saved. No browser error events were recorded.

[View the six-star victory capture from GitHub Pages](screenshots/pages/victory.png).

## Technology and limitations

Vanilla JavaScript, HTML, CSS, Canvas 2D, Web Audio, Vite 7, and the built-in Node.js test runner. The game has zero runtime package dependencies and uses static hosting. The interface is designed for desktop landscape. Firefox, Safari, physical mobile testing, and independent first-time playtesting remain unverified. The cinematic trailer is in development.
