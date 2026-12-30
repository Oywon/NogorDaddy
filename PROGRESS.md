# Nogor Daddy! • Local implementation
- [x] Inspect folder, parent Git index and attachment. No source files or project instructions present.
- [x] Board data, single rules engine, simulations
- [x] Landmarks, tokens, food and scenery
- [x] Economy, cards, trades, auctions
- [x] Server rooms, recovery and chat
- [x] Menus, board, bots, sound and results
- [x] Build, browser testing and handoff

This file records the earlier build. The [upgrade log](DEVELOPMENT_PROGRESS.md) and [test report](TEST_REPORT.md) cover the current release.

## Implemented

- [x] Bangla-first menu, English toggle, lobby, rules, game settings, quick, classic, long, survival and custom modes.
- [x] Two to six players, local pass-and-play, three bot policies and private online rooms.
- [x] Forty interactive spaces with 24 destination investments in eight groups, 16 special spaces, 40 event cards, 18 food illustrations and 12 selectable pieces.
- [x] Cash and asset accounting, group rent, construction, food businesses, hotels, loans, sales, auctions, bilateral trades, automatic liquidation, bankruptcy, transport shortcuts, salaries, tax and results.
- [x] Server-owned random draws, action version checks, host migration, ready checks, spectators, timeouts, chat rate limits, typing, reactions, mute and local report storage.
- [x] Browser saves, offline cache, history, achievements, dice and piece animation, adjustable music, effects, opt-in peer voice and motion options.

## Local QA

The last production build succeeded. The HTTP preview returned 200. The Node server build contained 168 files totalling 4,229,195 bytes, including the soundtrack, icons, fonts, licences and offline worker. The GitHub Pages build supports solo and same-device multiplayer.

| Check | Observed result |
| --- | --- |
| Node engine tests | 10 passed, 0 failed |
| 1,000 seeded matches | 416,160 actions, 116,892 turns, 650 bankruptcies. The longest match reached round 177. All matches terminated. |
| Simulation assertions | No negative or fractional balances, invalid owners, improvements on vacant sites, out-of-range levels, bankrupt actors or incorrect winning values detected. |
| Difficulty mix | Easy won 340 of 1,334 seats, medium 286 of 1,333, hard 374 of 1,333. Medium underperformed easy. More tuning and human playtesting are warranted. |
| Real-time game | Two independent Chrome contexts and a spectator played a two-round, four-turn online game. Each received the same game state after every tested move and the same winner. A duplicate roll produced the expected stale-action rejection. |
| Presence | Invite, room code, token exclusion, readiness, timeout, host reload, host migration, seat recovery, return to lobby, live chat and typing passed. |
| Voice | Both peers reached WebRTC connected state on loopback with simulated microphones, then opted out. No human listening or cross-network call test. |
| Local animated flow | Forced offline rolls exercised purchase, house, upgrade, mortgage, redemption, rent, accepted trade, auction, results, replay setup and a solo bot turn. Both 3D dice showed the correct front face for all six values. |
| Ownership colours | Chrome confirmed full tile colours after purchase, trade and auction. All six colours matched at 390×844 and 1366×768. Selling restored the unowned background. |
| Offline and responsive | Saved a three-seat local game, disabled the browser network, reloaded, resumed with identical saved state and loaded artwork. Board geometry and page width passed at 1440×900, 1280×720, 768×1024, 390×844, 360×740 and 844×390. Desktop and phone screenshots were visually inspected. |
| Performance sample | The final automated animated roll run measured a 10.31 ms mean frame interval across 185 callbacks in desktop headless Chrome. Reduced-motion samples varied with machine load. The last measured navigation reached DOMContentLoaded in about 65 ms on loopback. These are short local measurements, not device benchmarks or a sustained frame rate guarantee. |

## Boundaries of this build

- The game uses zoomable miniature artwork and animated 3D dice with a numeric score beside them. Rent receipts show the site, payer, owner and amount. The scenery themes vary lighting, filters and overlays on the same landscape. Some special spaces share mechanics and animation families. Ambient sounds and token cues are stylized.
- The online room tests shared one machine. No physical Android device, real microphone, remote multiplayer network or large concurrent load was tested. Mute, reporting, all rate-limit paths, every achievement and every sound mix were not individually exercised end to end.
- Rooms are in memory and the single-process server loses them on restart. Chat history and event lists are bounded. Reports are written locally to reports.ndjson for manual review. There is no external moderation service or automated enforcement.
- The local preview is loopback-only. See README.md for setup, LAN configuration, production considerations and the full file inventory. ASSETS.md contains art and audio credits, licenses and location references.
