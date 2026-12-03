---
name: pairscope-ui
description: Build or revise PairScope React screens using the repo’s Atomic Design structure and Tailwind styles.
---

Read the root AGENTS.md and inspect frontend/src/styles.css and the closest existing screen.
Use components/ui for atoms, components/molecules for composed fields, components/organisms for forms, and pages for screen composition.
Keep business logic outside visual primitives. Use real backend capabilities when adding actions.
Preserve keyboard focus, form labels, pending states, and error feedback. Keep shader art decorative and respect reduced motion.
Run the frontend build and check narrow and wide layouts before committing.
