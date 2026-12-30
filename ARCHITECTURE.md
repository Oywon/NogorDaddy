# Nogorpoti architecture

## Shared simulation

`data.js` defines bilingual content, asset keys and prices. `engine.js` owns decisions and integer accounting. A game has stable seat IDs, opening seat, turn, phase, version, lots, players, two draw bags, a bounded log and up to 201 wealth samples. `actor` switches to the auction bidder or trade recipient when necessary. An offer overlays its original phase. Counteroffers keep the underlying turn and debt. Roll → move → resolve is one synchronous transition with buy, auction, jam, travel, card, debt, end and over as possible subsequent decisions. Invalid requests throw. Only completed transitions increment the version.

The engine accepts injected randomness for opening, dice, draws and bot decisions. Time stamps record elapsed time. Browser animations are projections of changes. The simulation runner never waits for them. Terminal rank shares wins on exact ties.

## Web client

`client.js` renders the lobby, localized board, financial decisions, social panels and results. Compact portrait mode moves the active controls into a sticky action area. The same button handles a given decision across breakpoints. `viewer.js` builds small destination-specific 3D meshes on demand. An orthographic camera projects them into a 720 × 480 canvas using a depth buffer. Drag events coalesce into animation frames. There is no idle render loop or WebGL dependency. The lightweight option retains the illustrated viewer. `audio.js` owns the music element, Web Audio graph and opt-in WebRTC peers.

`build.js` bundles modules and local fonts, copies art and license texts and creates a revisioned service worker list from the current bundle. `offline.js` caches static files including lazy chunks. WebSocket traffic stays live. One local match, profile, settings and summary history use local storage. `saves.js` validates schema 2 and migrates earlier local saves where possible. Legacy matches lack historic cost and wealth samples, so migration uses available current values. The tab's online recovery secret stays in session storage.

## Multiplayer

Node serves static files and same-host WebSockets at `/room`. Each connection belongs to one member. The coordinator in `rooms.js` validates the host, capacity, profile and readiness. Clients submit intentions. A game operation carries a match identifier, version and sender UID in its action ID. The server checks the authenticated connection, expected actor, deadline and version. The ID is a replay guard. Authentication for reconnection uses a separate private random handle. The server chooses dice and cards and broadcasts the public snapshot without draw bags or credentials. Guests receive the server clock with deadlines. Chat entries and signalling use separate messages.

The event loop serializes commands on a single process. `storage.js` uses Node SQLite, one row per room. Start and in-game actions prepare the next snapshot before publishing. A failed write keeps the previously acknowledged match version. Membership and presence are managed in memory and persisted on updates. After restart the service validates rows, drops live sockets and waits for a seated player to reconnect before restarting the clock. The first connected human becomes host. Recovery is bounded by a 30-minute room expiry. Disconnected lobby and spectator slots expire after 90 seconds. Chat is transient. Reports append to a local moderation file. Rate limits apply per connection and to chat bursts. Protect both database and reports as private application data.

The static build dynamically loads `peer-room.js` for a trusted two-person WebRTC session. A Pages host runs the same coordinator in memory. An optional Node creator bridge opens a separate server WebSocket per guest. The creator tab must stay open for that relay. Node remains authoritative in bridged games. Node and static clients must share compatible protocol versions.

## Operational limits

Run a single Node process per database. Multi-process routing, staff moderation tools, account-based recovery and archival storage are outside this implementation. A full room snapshot on each action simplifies recovery but needs benchmarking before high concurrency. Browser peer sessions require trusted participants. A public deployment needs HTTPS, persistent disk, access controls on private files, tested TURN and a retention policy. See [verification](TEST_REPORT.md).
