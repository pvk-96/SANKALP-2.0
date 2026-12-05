---
name: premium-frontend-design
description: Design and implement SANKALP 2.0 frontend surfaces with editorial art direction, tokenized visual systems, responsive composition, and accessible interaction. Use for visual or UX work in this repository, not backend-only changes.
---

# Premium frontend design for SANKALP

Use this skill for page composition, visual systems, responsive UI, interaction polish, and art direction in the SANKALP 2.0 website.

## Design stance

Treat the site as an authored event identity, not a generic hackathon landing page. Establish a clear visual thesis for each surface and make the first viewport communicate what SANKALP is, when it happens, who can join, and where registration begins.

Explicitly reject generic AI-generated landing-page aesthetics: no purple/blue AI gradients, cyberpunk neon overload, random floating particles, decorative glassmorphism, stock-looking AI illustrations, interchangeable SaaS hero layouts, icon-tile grids, or rounded-card collections used as the page's primary structure. Do not add visual noise to signal technology.

The brand identity is intentionally unfinished. Use neutral visual foundations and central design tokens. Keep palette, type scale, spacing, rules, radii, shadows, and motion variables easy to change globally. Never scatter hard-coded brand decisions across components.

## Implementation guidance

- Preserve confirmed event facts from `AGENTS.md` and the typed event configuration; do not fabricate missing details.
- Prefer editorial composition: strong type hierarchy, controlled whitespace, rules, alignment, and one or two authored focal moments over many decorative modules.
- Use semantic structure and reusable components. Separate content/configuration from presentation.
- Use Lucide icons or authored SVG geometry, never emoji or arbitrary Unicode glyphs as UI icons.
- Make registration actions point to the single configured `REGISTRATION_FORM_URL` and open in a new tab.
- Build mobile as a considered composition, not a squeezed desktop layout.
- Keep readable line lengths, sufficient contrast, visible focus states, keyboard navigation, labels, and touch-friendly controls.
- Preserve useful content when motion, WebGL, remote fonts, or imagery fail.

## Before handoff

Run the app, inspect desktop and mobile viewports, verify navigation and registration behavior, check console errors, and confirm `prefers-reduced-motion` still leaves a complete readable page. Do not claim visual quality from static code inspection alone.
