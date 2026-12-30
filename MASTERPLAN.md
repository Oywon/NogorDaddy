# নগরপতি • release checklist

Use the existing Node + browser JavaScript stack. Keep the match rules transport-independent. Preserve the separate Pages worktree and older saves. Publish the verified branch only.

- [x] 01 Inspect source, assets, build, dependencies, browser flows and upstream
- [x] 02–03 State validation, independent seeded experiments, order, debt and accounting
- [x] 04–07 Identity, layout, cultural notes, destinations, model viewer and tokens
- [x] 08–11 Business costs, events, travel, auctions, portfolio and trade
- [x] 12–16 Lobby, options, private rooms, persistence, social and bot policies
- [x] 17–24 Motion, audio, results, mobile, tutorial and save recovery
- [x] 25–26 Local regression, simulation, browser, performance and visual review
- [x] 27–28 Documentation, CI and release checks
- [x] 29–30 Verified the published branch and reported c649590 in the handoff

These checks track completed work within each phase. See [the release matrix](TEST_REPORT.md) for partial requirements and external tests still outstanding.

## Audit at 25bded2

- P0. Server restart destroys all live games. No match identifier guards a stale action from a previous match with the same version.
- P1. Fixed starter and seat tie break. Automatic liquidation removes agency. No counteroffer, cancellation or equity history. Local state is deserialized without structural checks. Duplicated names permitted. Pages host holds authority and must stay connected.
- P2. Old identity. Offline chat is misleading. Mobile tile text needs magnification. Static destination art. Limited explanations of trade-offs and combined sound controls. Tests assume the host starts.
- P3. Further theme and piece-specific animation and human playtesting. No screenshot accompanied this request. Inspect actual renders.
