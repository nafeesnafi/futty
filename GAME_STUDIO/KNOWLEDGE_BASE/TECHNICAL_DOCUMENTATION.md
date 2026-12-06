# Technical Documentation

Status: **Inherited stack, documented by CTO at establishment.** Owner: CTO.

## Existing stack (as found in the repository)
- Static HTML, CSS, and JavaScript. **No build step.** Games open directly in a browser.
- Vendored libraries in `games/shared/lib/`: three.js (3D) and PeerJS (peer-to-peer online play), both MIT.
- Server-side: `api/turn.js`, a serverless endpoint that issues TURN relay credentials for online play.
- Records are saved in browser `localStorage`.

## Layout
- `index.html` — dashboard.
- `games/<name>/index.html` — seven games: football, racing, parkour, champions, vanguard, duel, spacesuit-explorer.
- `spacesuit-explorer/index.html` — short-link redirect target.
- `api/` — serverless functions.

## Technical standards (CTO)
- No new build tooling or framework without a CTO-approved decision in `DECISION_REGISTER.md`.
- Online features depend on `api/turn.js` and PeerJS; changes there are Engineering tasks with CTO approval.

## Open technical questions
- Whether the studio should adopt a build step (decision needed).
- Whether `GAME_STUDIO/` is published with the site (D-007).
