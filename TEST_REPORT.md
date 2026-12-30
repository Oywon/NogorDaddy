# Nogorpoti release review

## Fast match follow-up

The updated Node suite passed 28 tests, including a one-round game in which the winner had less cash but higher net worth after improvements and a mortgage. Unlimited play continued into the next round. The browser suite verified preset selection, Bengali digits, invalid input, final-round labels and completion with bots. Two WebSocket players and a spectator saw the same host-selected two-round limit. Changing the limit cleared readiness and preserved the decision timer. See the [390px lobby](docs/fast-lobby.jpg) and [320px selector](docs/fast.jpg). The results below describe the preceding release.

## Original upgrade

Verified locally on Windows, Node 24.18.0, npm 11.16.0 and headless Chrome. The working tree included the in-progress upgrade on top of 25bded2. Its recorded baseline was ten passing engine tests. The resumed tree initially passed 21 tests. The release checks below include the additions since then.

## Commands and observations

| Check | Observed result |
|---|---|
| `npm ci --no-audit` | Clean install, 90 packages. npm warned about unapproved esbuild and sharp installation hooks. The builds ran successfully. |
| `npm run lint` and `npm run typecheck` | Prettier and TypeScript checkJs passed. Coverage is scoped in package.json. Client DOM and server entry points receive browser and integration coverage. |
| `npm test` | 26 passed, zero failed. Includes 1,000 seeded matches spanning all modes. 444,152 actions, 111,363 rolls, 735 eliminations and a maximum of 136 rounds. |
| `npm run test:integration` | Five passed, included in the 26 above. Real WebSockets recovered exactly after a process restart. A simulated database write failure did not publish an uncommitted roll. Protocol tests included capacity, host migration, duplicate names, spectators, bots, reports, chat throttling, auction and counteroffer, stale actions and rematch. |
| `npm run build` | Production build succeeded. Windows sandbox directory enumeration initially prevented esbuild resolution. The build was repeated with permission. |
| `npm run test:e2e` | Browser, play, flows and screens passed. Two isolated player contexts and a spectator matched after every checked move, including a timer roll and intentionally duplicated roll. The two-round game finished in four turns. Host refresh, migration, recovery, lobby return and offline reload passed. |
| `node tools/e2e.js flows` | Additional browser regression passed for both front faces across six values, six pieces at Start across three widths, corrupted save handling, mixed seats, quiz, 24 rotatable and zoomable models, mortgage settlement, bankruptcy, card investment, auction, counteroffer and small-phone completion. |
| `npm run test:crossplay` | Static build and three Chrome runs passed using real WebRTC data channels with local signalling. Pages-only, Node creator and Node guest all exercised invites, chat, capacity, guest reload and complete one-round games. |
| `node tools/simulate.js 2000 baseline` and `npm run test:simulation` | 10,000 baseline and 40,000 revised classic games. See [economy](GAME_ECONOMY.md) for the full tables and uncertainty. |

Solo and pass-and-play ran through two-round results with a deterministic offline random source. Tests that need a rare landing start from configured local saves or a controlled SQLite snapshot. Node browser matches always used real server rolls. Microphone opt-in, mute/unmute, connected state and peer cleanup passed with simulated devices. No external relay or cloud signalling was used.

## Visual and performance checks

Inspected [desktop](docs/board.jpg), [phone](docs/phone.jpg), menu, lobby, property sheet, model, auction, trade, event, purchase, debt and results captures. The brief arrived without a separate reference image. Chrome checked square geometry, 40 tiles and no horizontal page overflow at 320×568, 360×740, 375×812, 390×844, 412×915, 768×1024, 844×390, 1024×768, 1280×720, 1366×768, 1440×900 and 1920×1080. Use the magnifier for full-size tile text on phones. Browser assertions reported no page errors. The intentional duplicate produced the expected stale response.

A loopback sample reported 99 ms to DOMContentLoaded, 884,911 bytes of resource transfer at sampling time, and 85 animation callbacks per second with motion reduced. During a separate animated roll, 180 samples averaged 11.47 ms per callback with 13.8 ms at p95. These are short desktop observations. The 166 paths in each offline manifest resolved locally and totalled 4,200,409 bytes for Node and 4,200,106 for static hosting. Cache size differs from initial transfer.

## Phase review

| Feature | Status | Verification | Remaining Issues |
|---|---|---|---|
| 01 Audit | COMPLETED AND VERIFIED | Working tree, preceding log, source, remote and renders | No reference screenshot accompanied the brief |
| 02 Shared architecture | COMPLETED AND VERIFIED | Shared rules, state validation, migration and simulation | Incremental JS typing |
| 03 Economy | PARTIALLY COMPLETED | 50,000 classic matches, debt tests | Residual seat differences and fewer counted decisions |
| 04 UI | COMPLETED AND VERIFIED | Three panels, mobile controls and screenshot review | Long names may be shortened |
| 05 Destination board | COMPLETED AND VERIFIED | 24 sites, 16 specials, eight groups, local art and source list | External links can change |
| 06 Landmark models | PARTIALLY COMPLETED | All 24 procedural viewers rotated and zoomed | Stylized geometry, limited fine details and lighting |
| 07 Tokens | PARTIALLY COMPLETED | Twelve choices, exclusion, six-piece geometry | Shared motion families, no articulated wheel or animal rigs |
| 08 Business | COMPLETED AND VERIFIED | Five levels, rent, group and upkeep tests | Regional visuals share shop art |
| 09 Special spaces | COMPLETED AND VERIFIED | Movement, traffic, fees, travel and salary tests | Shared effect families |
| 10 Decks | COMPLETED AND VERIFIED | Forty unique cards and choice tests | Some cards reuse deck art |
| 11 Property management | COMPLETED AND VERIFIED | Purchase, auction, trade, mortgage and debt flows | One site or pass per side |
| 12 Menu and lobby | COMPLETED AND VERIFIED | Profile, ready, token, capacity and launch flows | None observed in tested paths |
| 13 Game modes | COMPLETED AND VERIFIED | Five modes in seeded trials | More custom combinations possible |
| 14 Node rooms | COMPLETED AND VERIFIED | Independent clients, version races, restart and rematch | Single process, local network tests |
| 15 Social and voice | PARTIALLY COMPLETED | Local chat, simulated microphone, rate limit and report tests | Real microphones and remote TURN unverified |
| 16 Bots | COMPLETED AND VERIFIED | Difficulty ordering across five sizes | Further human playtesting |
| 17 Dice and motion | PARTIALLY COMPLETED | Both dice faces, movement and money changes | Some event animations shared |
| 18 Environment | PARTIALLY COMPLETED | Daytime, scenery controls and moving boat | Themes share a backdrop, limited moving scenery |
| 19 Audio | PARTIALLY COMPLETED | Settings persisted and audio initialized in Chrome | Human listening review outstanding |
| 20 Results | PARTIALLY COMPLETED | Tie rules, insolvency, charts, replay and saved summaries | Individual achievement paths lack exhaustive UI tests |
| 21 Responsive layout | COMPLETED AND VERIFIED | Twelve viewport checks | No physical device testing |
| 22 Accessibility | PARTIALLY COMPLETED | Focus styles, labels, motion settings, guided quiz | No assistive technology audit |
| 23 Performance | PARTIALLY COMPLETED | Local frame and transfer samples | No Android, memory soak or concurrency benchmark |
| 24 Persistence | COMPLETED AND VERIFIED | Local migration, damaged data, database reopen and process restart | No account-based recovery |
| 25 Automated tests | COMPLETED AND VERIFIED | Commands above | No cross-network lab |
| 26 Quality review | PARTIALLY COMPLETED | Inspected captures and repeated checks after fixes | Real-device and human feedback pending |
| 27 Documentation and CI | PARTIALLY COMPLETED | Instructions and workflow checked locally | Hosted run separate from local verification |
| 28 Verification | COMPLETED AND VERIFIED | Local checks above | No production deployment |

Phases 29 and 30 are recorded in the delivery message after Git operations. The workflow only runs checks. No changes to main or the separate Pages deployment are required.
