# Forge 2.0: consolidated personal-testing candidate RC3

This is one integrated app, not an isolated engine patch. The original Garage-Gym repository was not modified.

## Included
- Choose any 3, 4, or 5 weekdays using profile checkboxes.
- Select Foundation Linear, Forge Straight Sets (default), or optional Top Set + Back-off; workout history remains intact when switching.
- Today's Workout with a seven-day preview: selected weekdays show their strength assignments and WOD availability; rest days are clearly marked. Tap a training day to view its prescriptions. WOD details are generated on demand, not precommitted for the whole week.
- WOD timer: AMRAP countdown, alternating/combined EMOM minute and station countdown, interval work/rest phases, For Time/Chipper elapsed stopwatch; Start, Pause, Reset. The clock is not persisted across page reload or navigation away from Today.
- Strength set recording, WOD load confirmation, completion, partner/group sessions, per-profile equipment and backup/restore retained.
- Latest quality-gated stimulus-first WOD engine with movement metadata.

## Automated verification
- `node tests.js`: six legacy regression groups pass.
- `node strength-program-tests.js`: weekday selection, three programs, history and advancement pass.
- `node timer-tests.js`: phase transitions, elapsed/countdown, pause/resume/reset pass.
- `node acceptance-smoke.js`: profiles, persistence, backup/restore, partner session, history and asset references pass.
- `node audit-integration.js`: 720 WODs, 0 unavailable, 0 invalid, 0 missing units, 178 movement metadata entries.
- JavaScript syntax and static HTML/service-worker asset paths checked.

## Remaining acceptance gates (not verified here)
- Real browser/mobile interactions, iPad layout, offline reopen, and service-worker updates. No browser automation runtime was available in this environment.
- Strength programming is a provisional 4-week cycle implementation for all three options; the previously discussed full 12-week phases and nuanced Foundation Linear progression are not fully implemented or coaching-validated. Do not call that requirement finished.
- Timer is visual only (no audible cues) and resets if the page is reloaded or the user navigates away from Today. Results are recorded separately using the existing WOD completion control.
- Weekly preview is strength-assignment preview, not a complete seven-day pre-generated WOD plan.
- No cross-device sync; back up existing data before replacing the test site files.

## Test-site deployment
Extract this archive and replace the contents of the **Forge-Fitness-v2 test repository only**, keeping `index.html` and `data/` in their correct relative locations. Do not change the original Garage-Gym repository. In the current test app, export a backup before replacing files. After GitHub Pages redeploys, verify weekday checkboxes, three strength modes, week preview, WOD timer phases, recording and backup/restore on iPad. If the app appears unchanged, fully reload the test page so the new service-worker cache can activate.
