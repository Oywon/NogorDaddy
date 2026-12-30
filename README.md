# নগরপতি • Nogorpoti

ঘুরে বেড়াও বাংলাদেশ, গড়ে তোলো তোমার সাম্রাজ্য!

A Bangla-first multiplayer business board game with an English language option. Choose a rickshaw, boat or one of ten other pieces. Invest in fictional businesses near 24 Bangladeshi destinations, manage a tea resort or biryani restaurant, collect rent, negotiate offers and handle financial emergencies. All values are game currency.

![A two-player Nogorpoti board](docs/board.jpg)

[Rules](GAME_RULES.md) · [Economy](GAME_ECONOMY.md) · [Architecture](ARCHITECTURE.md) · [Test report](TEST_REPORT.md) · [Credits and destination sources](ASSET_LICENSES.md) · [Mobile screenshot](docs/phone.jpg)

## Run locally

Use Node 24 with npm. From the repository root run the following.

```sh
npm ci
npm run dev
```

The developer command builds the browser app and starts or reuses the local Node server. It opens the game at [127.0.0.1:4173](http://127.0.0.1:4173/) by default. Set `BROWSER=none` to suppress automatic opening. Run `npm run build` and `npm start` to build and serve separately. Restart the server when changing server modules. There is no separate frontend process.

The server creates its SQLite table on first use. No external database, account or API key is required for local play. To customize it, copy `.env.example` to `.env`, edit local values, then run `node --env-file=.env server.js` after building. npm scripts read inherited variables. Keep the file private.

| Variable | Purpose |
|---|---|
| HOST, PORT | Bind address and port. Defaults to 127.0.0.1 and 4173. |
| ROOM_DB | Writable SQLite filename. Defaults to rooms.sqlite. Use :memory: for disposable tests. |
| STUN_URL | Optional STUN URI for direct Node-client voice. |
| TURN_URL, TURN_SECRET | Optional TURN URI and shared server secret for temporary voice credentials. Configure the same secret on the relay. |
| PAGES_OUT | Static output directory, default test-output/site. Keep it separate from any publication worktree. |

## Play

[দ্রুত ম্যাচের লবি](docs/fast-lobby.jpg) · [Round picker](docs/fast.jpg)

**Fast match (দ্রুত ম্যাচ)** is available in solo, local and online lobbies. Pick 3, 5 or 10 rounds or type a whole number from 1 to 200 in Bengali or English digits. Select **Set rounds**. The lobby shows the limit and the board marks the final round. The highest net worth wins after everyone has had their last scheduled turn. For unlimited play select **Survival (মূল নিয়ম)**. Classic and Long remain available under Settings. Only the host changes an online room's rules, and changing the limit clears ready checks.

- **Solo and local.** Open the globe to switch languages. Choose a profile or edit a lobby seat. Add up to five opponents, choose each difficulty or mix humans and bots in local play. Use the mode button to change rounds, starting money, salary, timer, auctions, trades and events. For the basics, open How to play and try the interactive quiz.
- **Private Node room.** Choose Create online room, enter a name, then copy the room code or invite link. Guests open the link or choose Join and enter the eight-character code. A full link and Bangla digits also work. Pick unique tokens and colours. Everyone marks Ready and the host selects Start. The host can add bots and remove seats in the lobby. Observers join via Spectate. A room supports 2–6 players and up to 18 total connections including spectators.
- **On a phone.** Tap a tile or magnifying glass to inspect the board. Open Players for portfolios, trading, pause and voice. Tap a site in your portfolio to manage it. Open the 3D model in a property sheet to drag, rotate and zoom. Light graphics retains the illustration and disables the model.
- **Offline and resume.** Allow the first load to finish caching. Local saves, profile, settings and up to 100 summaries live on the device. A new local game replaces the previous one. Use Continue to reconnect in the same tab. Explicitly leaving an online game abandons your seat. Inactive lobby seats expire after 90 seconds and empty rooms after 30 minutes. The server handles actions during absence. Restored matches wait for a seated reconnect after a restart.
- **Social.** Chat, reactions and typing work without a microphone. Opt in to direct voice individually. Use the microphone button to mute and Join/Leave voice to control capture. A player's portfolio offers muting. Reports on Node are saved to reports.ndjson for manual review. Pages-only rooms offer mute.

## Hosting and troubleshooting

For a LAN game, set HOST to a reachable private address before starting the server. Open that address on the host before copying the invite. A localhost link only works on the same device. Use HTTPS for voice and offline caching away from loopback.

For a Node deployment use a clean checkout, run `npm ci`, `npm run build`, then optionally `npm prune --omit=dev`. Keep the server modules, package files, production dependencies and dist directory together. Run a single `node server.js` process behind TLS. Proxy both HTTP and WebSocket upgrades at /room to it, preserve Host and Origin and allow idle connections beyond the 20-second heartbeat. Provide durable writable storage for rooms and reports outside dist. Back up the database with SQLite-aware tooling. Review report retention, traffic limits, TURN connectivity and device performance before opening public access.

For static hosting run `npm run build:pages` and publish the **entire** output including split chunks, notices, assets, .nojekyll and offline.js. The existing gh-pages branch is a separate deployment target. Building this branch does not update the public game.

Static two-player rooms use PeerJS signalling and direct WebRTC data channels. The creator's browser controls the game and must remain open. Only play with trusted friends because peers can learn network addresses. A static host refresh ends its room. For optional Node/Pages play both builds must have the same protocol. Check Play across sites on the Node device. When hosting on Node, wait for the green sharing status. The copied link targets the repository's Pages URL. Keep the creator tab open for the relay. Cross-site guests use independent connections to the authoritative Node server. If signalling fails, use the same Node site for everyone.

If an older build persists, close game tabs and reopen after refreshing. If a code fails, verify host availability and both clients' versions. If a save is incompatible, the app displays a warning and allows a fresh game. For voice failures check site permissions and relay configuration. Voice has only been verified with simulated microphones on loopback.

## Verification

Use Chrome stable for Playwright. Install it if absent with `npx playwright install chrome`. The tests use disposable browser contexts and a temporary loopback server. The invite check copies a test URL to the clipboard.

| Command | Coverage |
|---|---|
| npm run lint | Prettier check for JS, CSS and HTML |
| npm run typecheck | TypeScript checkJs on the engine, data, room protocol, saves, audio and viewer |
| npm test | All Node tests including 1,000 multi-mode simulations |
| npm run test:integration | Room protocol, reports, SQLite, interrupted writes and WebSocket restart |
| npm run build | Browser production bundle for Node |
| npm run test:e2e | Browser multiplayer, local, solo, offline, model and screen suites against the built bundle |
| npm run test:browser / npm run test:screens | Shorter browser suite or layout captures |
| npm run test:crossplay | Build static client, then test Pages-only, Node-host and Node-guest with local signalling |
| npm run test:pages | Test an existing static build. PEER_CLOUD=1 opts into external signalling. |
| npm run test:simulation | 40,000 seeded classic matches. See GAME_ECONOMY.md for baseline reproduction. |

Generated captures and metrics stay under test-output. The GitHub workflow checks changes on pushes and pull requests. It has no deployment job.
