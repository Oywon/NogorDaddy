# Nogor Daddy! · নগর ড্যাডি!

ঘুরে বেড়াও বাংলাদেশ, গড়ে তোলো তোমার সাম্রাজ্য!

[Play Nogor Daddy!](https://oywon.github.io/NogorDaddy/) · [Implementation and QA](PROGRESS.md) · [Art, audio and sources](ASSETS.md)

The GitHub Pages edition supports solo play against bots and local multiplayer on one device. To host online rooms, run the included Node server.

## Play locally

From the repository root run `npm run dev`. It builds the game, starts the local server and opens your default browser. If the game is already running it opens the existing server and keeps active rooms intact. The terminal prints the game URL. Set `BROWSER=none` to skip automatic opening. Use `npm start` to serve the existing build without rebuilding.

For a clean setup, use the following commands.

```powershell
npm ci
npm run dev
```

Open http://127.0.0.1:4173/ in Chrome. Use the globe to switch between বাংলা and English. Allow the first page to finish caching before going offline. Close old tabs and reopen the page after a rebuild to activate an updated offline worker.

- **Solo** — Select a bot in the player list to change its difficulty. Add up to five opponents.
- **Local** — Select each seat and choose a name, avatar, token and colour. Pass the device to the player highlighted for a decision, including auctions and trade responses.
- **Settings in the lobby** — Use the mode and cash button to adjust money, salary, rounds and the decision timer. Zero rounds means survival. Custom rounds can be 1–200. The minimum timer is ten seconds.
- **Online** — Create a room, copy the invite, open it in another browser profile, and mark both players ready. The host starts the match. Joining as a spectator requires the same room code. The host can remove players before starting. A manual exit abandons the seat. After a refresh, use Continue in the same browser tab to recover it.
- **Voice** — Each person opts in separately. Allow microphone access. The current WebRTC setup uses direct peer connections with no TURN relay. The chat and game still work if voice cannot connect.
- **Resume** — The browser holds one local match, settings and the last 100 completed match summaries. Starting another local match replaces the save. Online reconnect credentials live in session storage. Running rooms live in server memory. An empty room expires after 30 minutes and inactive lobby seats expire after 90 seconds.
- **Manage assets** — Tap a location, its investment thumbnail or a player’s portfolio. An owner can add one house and progress through five business levels. Try the zoom button to inspect each illustration. All investments and prices are fictional and apply to nearby services. The landmarks themselves remain public, cultural or natural sites.

## Economy

Each standard player starts with ৳5,000 and collects ৳800 when crossing Start. A purchase at list price exchanges cash for an equally valued asset. A winning auction bid below list price creates a gain in book value. Improvements count at cost. A mortgage pays half the list price, suspends rent and creates a matching liability. Redemption costs principal plus 10%. Sale pays 80% of book value less any principal.

A complete active colour group doubles rent. When a bill exceeds cash, the game automatically mortgages low-rent investments and sells if necessary. If the proceeds still fall short the player pays available cash and leaves the match. No overdraft is allowed. The last solvent player wins immediately. Otherwise rank by net worth, then cash, then original seat order after 10, 20, 40 or custom rounds. Survival increases income tax after round ten.

Declining a purchase opens a clockwise auction for the other players. Each bid increases the price by ৳50. Passing is final. Trade once per turn using one investment per side plus a signed payment. A positive number pays the other person. A negative number asks them to pay you. Both sides must supply value. Mortgaged investments cannot be traded.

## Files and architecture

| Path | Responsibility |
| --- | --- |
| `data.js` | Bilingual board, factual links, economic values, menus, food, colours, tokens and decks |
| `engine.js` | Deterministic transitions given a random source, accounting, trade and auction checks, scoring, bots and timeouts |
| `server.js` | Node HTTP server, WebSocket rooms, secret resume handles, random rolls, deadlines, presence, chat and signalling |
| `index.html`, `client.js`, `style.css` | Menus, lobby, square board, dialogs, settings, game transitions, local saves and results |
| `audio.js` | Music, synthesized interaction sounds, ambience and WebRTC |
| `offline.js`, `build.js` | Revisioned offline cache, esbuild bundle, assets and notices |
| `assets/`, `tools/art.js` | Compressed artwork, music and optional image preparation script |
| `tests/engine.test.js`, `tests/browser.js`, `tests/play.js`, `tests/screens.js` | Engine simulations, separate browser contexts, offline financial actions and visual checks |
| `package.json`, `package-lock.json`, `.gitignore` | Reproducible dependencies, scripts and local exclusions |
| `README.md`, `PROGRESS.md`, `ASSETS.md` | Instructions, results, limitations, inventory and references |
| `dist/`, `node_modules/`, `test-output/`, `.private/` | Local build, installed packages, screenshots and generation sources. The game serves only the build directory. |

## Verify changes

Run `npm test` for engine checks. With the current build running on 4173 and Chrome installed, use `npm run test:browser` and `npm run test:screens`. Browser tests use disposable browser profiles, simulated microphones and the local server. The invite test copies a temporary room link to the clipboard. The scripted local purchase flow sets the offline random source in its test browser only. The server always generates its own rolls. Local screenshots are written under `test-output/`.

## Publishing the GitHub Pages edition

GitHub Pages serves the root of the `gh-pages` branch. To update it from a fresh clone with dependencies installed, run the following commands. Review the staged changes before committing. This build keeps `dist/` available for the Node server.

```sh
git worktree add dist-pages gh-pages
npm run build:pages
git -C dist-pages add .nojekyll index.html app.js app.css offline.js assets "*-license.txt"
git -C dist-pages diff --cached --stat
git -C dist-pages commit -m "Publish Nogor Daddy web build"
git -C dist-pages push origin gh-pages
```

Skip the first command when the worktree already exists.

## Private LAN and online rooms

The supplied preview binds only to 127.0.0.1. For a private network test, stop the preview first and bind to the computer’s private LAN address by setting the PowerShell variable `$env:HOST` to that address before running `npm start`. Open that address on the host before copying the invite. Both devices must be able to reach that host and port. Use HTTPS for microphone and offline cache access on other devices.

For a future approved deployment, build from the locked dependencies on Node 24. Run `npm ci`, `npm run build` and optionally `npm prune --omit=dev`. Keep `dist/`, the package files, Node production dependencies, `server.js`, `engine.js` and `data.js`. Run one `node server.js` process with a persistent working directory for reports. Set `HOST` and `PORT` for the private upstream. Route the root path and WebSocket upgrades on `/room` through the same TLS reverse proxy. Preserve the public Host and Origin. Use a WebSocket idle timeout longer than the 20-second heartbeat. Keep generation sources and report files outside the web root.

Before opening to public traffic, add room persistence and recovery, cross-process coordination if scaling, abuse controls beyond per-connection limits, a report handling and retention policy, TURN credentials for broader voice coverage, and real-device load and network testing. Review the names, factual material, cultural representations and generated artwork for the intended release. No hosting service or third-party key is required for local play.
