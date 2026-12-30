# Nogorpoti development log

Baseline 25bded2 on main matched origin/main. Clean working tree, no AGENTS.md discovered. Dedicated branch feat/nogorpoti-complete-upgrade. The separate gh-pages worktree is a deployment target and must stay untouched.

Node 24.18.0 with npm 11.16.0. Production build succeeded outside the Windows sandbox after esbuild path enumeration failed inside. Engine 10/10, Chrome browser, local play and local-signalling Pages suites passed. Review MASTERPLAN.md for audit and phase tracking. The original 10,000-match baseline and the order experiments are in test-output locally.

## Implementation checkpoint

- [x] Engine and room changes in engine.js, data.js, saves.js, storage.js, rooms.js and server.js. Random starter, alternating direction for 3+, debt, investment choices, tradeable transport passes, counteroffers, SQLite and bot seats.
- [x] client.js, audio.js, style.css and viewer.js integrate the revised game, original bilingual identity, mobile inspector, procedural models, practice and audio controls.
- [x] Browser, play, screen and all three local signalling combinations passed after correcting a save serialization regression. Nine new finance checks and two room suites passed separately. Final simulation files in test-output include 20,000 fair, 10,000 mixed and 10,000 difficulty trials.
- [x] Resumed on the existing feature branch at 25bded2. Rechecked origin/main, source, dependencies, screenshots and tests. The sole attachment was text. Node baseline on the in-progress implementation passed 21 tests.
- [x] Verified browser debt, insolvency, counteroffers, tutorial, 24 model viewers, mobile zoom, results, animated local and synchronized online play. Reviewed menu, lobby, board, property, event, auction, trade and summary captures. Moved phone actions below the board. Made Node cross-site sharing opt-in to keep invites on the same release by default.
- [x] Corrected traded cost basis, protected game transitions on failed writes, added report and probability checks. Tests reached 25 passes. Added CI, environment example, type and formatting checks, isolated static build output and three-way cross-play runner.
- [x] Replayed 10,000 original games from Git and 40,000 current-policy games. Shuffling seats still exposed weak medium bots. Delaying construction to preserve cash improved results. Final data in test-output/{baseline,fair,mixed,difficulty}.json.
- [x] Clean dependency install, production and static builds, Prettier, scoped TypeScript checks and all 26 Node tests passed. Five room integrations include a server process restart and two live WebSocket seats. Full browser suite and three cross-play modes passed. A focused repeat verified every die face, six pieces on Start and independent rotation and zoom for all 24 models. Repeated the full balance run.
- [x] Rules, economy data, architecture, setup, asset credits, screenshots, CI definition and release matrix are in the repository. See TEST_REPORT.md for commands, limitations and follow-up verification.
- [x] Published c649590 on feat/nogorpoti-complete-upgrade. Remote tip verified and GitHub Actions passed. No deployment.
- [x] Fast match follow-up. Added a lobby selector, round presets, Bengali and English digit input, final-round feedback and a net asset breakdown. Retained Classic, Long and unlimited Survival. Added score, input and synchronization regressions.

Next validation after handoff should cover a real TURN service, remote browsers and a mid-range Android device. Retest the second opening position at six seats and review low-decision stretches with human players. Keep static and Node peers on the same protocol.
