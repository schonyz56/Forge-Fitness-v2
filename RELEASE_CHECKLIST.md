# Forge Training 2.0: release checklist

## Implemented in source
- Profile-specific equipment, movement readiness, strength progression, WOD and strength history, and export/import.
- Symmetric plate loading with quantities and configurable bar weight.
- Three-, four-, and five-day schedules with primary/secondary lift exposures.
- Four-week per-lift strength progression, complete set/repetition entry, missed/partial handling, holds and resets.
- Dedicated stimulus-first WOD engine with template roles, time-budget estimates, format/volume checks, history balancing, recent strength stress and infeasibility reporting.
- Partner (2-3) and group (4+) shared sessions with individual prescriptions, substitution search, strength logging and WOD completion.
- Offline caching after initial connected visit.

## Scope deliberately excluded
- Online Coach Mode, remote assignments, and cloud sync, per the agreed offline-first scope.

## Remaining verification
- Browser/mobile end-to-end verification, including service worker behavior, is not completed here. These are acceptance tests for the delivered source, not additional feature coding.
- CrossFit workout time, loading and substitution decisions are algorithmic estimates and should be reviewed against real performance and safe movement execution.

## Deployment
- Keep the current GitHub version backed up.
- Deploy this ZIP to a test GitHub Pages site first, preserving `data/`.
- Test profile switching, saving, strength sets, restricted WODs, partner/group creation, completed history, and offline reopening.
