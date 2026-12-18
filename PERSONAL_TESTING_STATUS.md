# Forge 2.0 personal testing candidate (RC1)

This is a consolidated development candidate, NOT a completed phone-tested release.

## Included
- Latest quality-gated WOD generator with primary/supporting purpose scoring.
- Stimulus engine, 178 movement metadata entries, movement intelligence, strength/persistence/partner/group code, app controller and offline service worker.
- Source and test scripts in one directory with the correct relative paths.

## Tests completed
- `node tests.js`: six regression groups pass.
- `node audit-integration.js`: 720 generated WODs across 3/4/5-day, 30/45/60/75-minute, full/restricted-equipment combinations; no unavailable workouts, invalid WODs or missing prescription units.
- `node acceptance-smoke.js`: two profiles, persistence, backup/restore, partner session, WOD completion/history, weekly analysis and referenced assets pass.
- Syntax checks of all JavaScript pass.

## Important acceptance gaps
- No actual browser, mobile or offline end-to-end execution was available here. Service-worker cache paths were checked but offline reopen has not been demonstrated.
- The UI provides training-day selection, not a complete dedicated weekly preview. No running countdown/stopwatch timer was found in this uploaded app controller. These are gaps against the previously discussed personal-use experience.
- The app stores data locally per browser/device. Zack and Bart must use separate profiles on one device or maintain separate local copies; there is no automatic device sync.
- Load confirmations, set recording, WOD result recording, mobile layout, offline updates and backup restore need hands-on browser acceptance before real training data is trusted.
- This package was not pushed to GitHub or deployed. Do not overwrite a working site without backing up its existing data.

## Deploy for a controlled test
1. Make a backup from the current app first (Profiles > Export backup).
2. Create a separate GitHub branch or test repository, not the live main branch. Upload the contents of this ZIP to the repository root, preserving `data/`.
3. Enable GitHub Pages for that branch, or serve locally using `python3 -m http.server 8080` from this directory.
4. On desktop and iPhone/Android, test Today's Workout, each strength completion path, WOD weight confirmation, scoring, profiles, partner mode, backup restore and offline reopen.
5. Do not promote to a regular two-week training trial until those critical paths pass and missing timer/weekly-preview requirements are resolved or explicitly deferred.
