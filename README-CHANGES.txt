Forge equipment UI patch - replace these four files at the same relative paths in your repository:
app.js
core.js
styles.css
data/movements.js

Changes: grouped equipment inventory; optional treadmill speed/incline and equipment notes; outdoor distance/sprint/shuttle/hill options; additional equipment names; WOD eligibility for outdoor running and incline treadmill.
Existing barbell/plate editor remains. Existing profiles' outdoor distance/sprint/shuttle options default on if Running space was selected; hills default off.

Scope/limitations: This is a four-file patch against the six provided source files, not a complete app release. New optional notes are saved but not yet interpreted as numerical WOD load/height constraints. Added equipment types do not automatically create new movements. Full app browser regression testing was not possible without the remaining repository files.
