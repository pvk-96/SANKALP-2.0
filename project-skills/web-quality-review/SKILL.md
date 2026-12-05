---
name: web-quality-review
description: Perform browser-based quality reviews of the SANKALP website, covering real interaction, responsive layout, console errors, accessibility, animation behavior, and rendering performance.
---

# Web quality review for SANKALP

Use this skill for verification, release checks, regression review, or after a significant UI, animation, or 3D change. This is an evidence-gathering skill: do not certify behavior from source inspection alone.

## Required browser pass

1. Start the development server and record the actual URL and startup output.
2. Open the homepage in a real browser or available browser automation tool.
3. Inspect a representative desktop viewport and a narrow mobile viewport. Resize or reload at both widths; do not infer mobile behavior from desktop code.
4. Check the browser console for uncaught exceptions, React warnings, failed asset requests, WebGL errors, and noisy recurring warnings.
5. Exercise primary interactions: navigation anchors, mobile menu, registration CTAs, hover/focus states, scroll-triggered transitions, pointer-responsive scenes, and any loading/error/fallback states.
6. Test keyboard navigation from the document start. Confirm focus visibility, logical order, operable controls, and no keyboard trap.
7. Enable `prefers-reduced-motion` and verify the page remains complete, readable, and usable without continuous motion.

## Responsive and visual checks

- Check for horizontal overflow, clipped headings, overlapping controls, unreadable metadata, broken line lengths, and layout shifts.
- Confirm the navigation and hero remain usable around the project's mobile breakpoint and at a wide desktop width.
- Verify content hierarchy and contrast against the project's neutral tokens; do not accept generic decorative additions as fixes.
- If screenshots are captured, inspect the actual image files before reporting them as evidence.

## Performance checks

- Inspect the browser Performance panel or an equivalent trace for long tasks, repeated layout work, excessive scripting, frame drops, and continuous work while idle.
- For R3F/Three.js scenes, check for runaway draw calls, high device pixel ratio, oversized textures, per-frame allocations, and unnecessary React rerenders.
- Check network requests for failed resources, unexpectedly large assets, and duplicate loads.
- Test a lower-power or mobile-like condition when the tooling supports it.

## Accessibility and fallback checks

- Confirm semantic headings, link/button roles, labels, alt text where applicable, focus states, contrast, and touch target sizing.
- Test with WebGL unavailable or disabled when the page uses 3D. The fallback must preserve the event message and primary registration action.
- Confirm reduced motion changes behavior rather than merely hiding content.

## Reporting standard

Report tested browser/tool, viewport sizes, actions exercised, console result, performance observations, accessibility findings, and exact remaining blockers. Distinguish verified behavior from code-level inference. Never claim “works” without a browser pass.
