# Forge Training 2.0

A clean, offline-first, static web app. No framework, build step, database, login, or cloud service required.

## What is included
- Separate local profiles for equipment, movement readiness, strength progression, and history.
- Barbell and symmetric plate inventory, with achievable-load calculations.
- 3-, 4-, and 5-day strength schedules; primary and secondary barbell exposures; four-week per-lift cycles; conservative training-max changes; set-by-set recording; missed/partial sessions and lift-specific resets.
- Dedicated `wod-engine.js`: stimulus contracts, a curated role-template library, equipment/readiness filtering, rolling history across functions/modalities/formats, estimated completion windows, format/volume checks, and deliberate rejection of infeasible workouts. No arbitrary movement-slot filling.
- Individual, partner (2–3), and group (4+) sessions, sharing the same workout structure with per-athlete strength loads, movement substitutions where feasible, separate strength logging, and WOD-only sessions.
- Completed WOD and strength history, profile backup/restore, legacy `zzgg` settings import on first run, and offline service-worker caching after first connected visit.

## Important scope and limitations
- **Online Coach Mode and cloud synchronization are intentionally excluded.** Partner/group profiles must be present on the same device and browser.
- The CrossFit-inspired generator is an original, rule-based design. Its completion-time estimates and movement substitutions are heuristic and must be reviewed for actual exercise suitability; they are not equivalent to individualized coaching. Users should verify movement safety, technical suitability, and loading.
- Missed workouts do not automatically advance a lift. A missed workout is preserved in history; the next scheduled exposure uses that lift's unchanged progression state. No automatic calendar rebooking is provided.
- WOD-only sessions, skill progressions, benchmark-specific scaling, and automatic recovery scoring are not comprehensive.
- Browser UI and offline/device behavior require hands-on testing before replacing a production deployment. Automated engine tests alone do not prove end-to-end correctness. A browser executable was not available in the build environment, so browser acceptance testing is still outstanding.

## Run and deploy
1. Back up the current GitHub repository before making changes.
2. Upload the ZIP contents to a **test branch or test repository**, preserving `data/`.
3. Enable GitHub Pages for that test location and load the app while online once.
4. Test profile creation, maxes, plate calculations, strength completion, WODs under restricted equipment, partner/group sessions, refresh, backup/restore, and offline reopening.
5. Only replace the live site after testing.

`npm test` runs the automated programming and storage tests. `npm run serve` starts a local HTTP server at port 8080.

## Movement Intelligence
`movement-intelligence.js` classifies all existing movement-library entries into movement families and independent 1–5 estimates for skill complexity, strength demand, and conditioning demand. The Movements screen displays the family and first two ratings. Partner/group scaling now seeks a Green, equipment-eligible substitute **within the same movement family** and at an appropriate complexity/strength tier. If no eligible same-family substitute exists, Forge reports the limitation instead of silently substituting a different movement function. These are initial heuristic ratings, not personalized capability measurements or medically validated rankings.
