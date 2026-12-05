---
name: immersive-web-animation
description: Build and refine SANKALP's GSAP, ScrollTrigger, Lenis, and React Three Fiber motion systems with lifecycle cleanup, responsive behavior, procedural geometry, and performance safeguards.
---

# Immersive web animation for SANKALP

Use this skill when implementing coordinated motion, scroll storytelling, pointer-responsive hero scenes, or the signature Three.js composition.

## GSAP architecture

- Create one intentional timeline per coordinated scene or section rather than many unrelated entrance animations.
- Use labels and relative positions to express choreography; keep durations and eases centralized when they are part of the design system.
- Scope DOM animation with `gsap.context()` inside `useLayoutEffect` or `useEffect`, and call `context.revert()` in cleanup.
- Keep initial DOM content visible by default; animation should enhance the page, not make content unavailable if JavaScript fails.
- Do not add another animation library. GSAP, ScrollTrigger, CSS transitions, and the existing Lenis integration are sufficient unless a documented technical constraint proves otherwise.

## ScrollTrigger and Lenis

- Register `ScrollTrigger` once in the motion utility boundary.
- Create ScrollTriggers inside the same lifecycle scope as their animations and remove them through context cleanup.
- Call `ScrollTrigger.refresh()` only after layout-affecting content, fonts, images, or lazy sections have settled; do not refresh continuously on scroll.
- Kill or revert triggers on unmount and on route/section teardown.
- Keep scroll hijacking minimal. Do not pin large content sections unless the storytelling benefit is clear and the mobile fallback is defined.
- If Lenis is used, connect its RAF/update loop to the lifecycle and remove the integration cleanly.

## React and Three.js lifecycle

- Keep refs stable and avoid recreating scenes, materials, geometries, or controls on every render.
- Use `useFrame` only for values that genuinely need per-frame updates. Prefer event-driven or GSAP updates for static transitions.
- Dispose of custom geometries, materials, textures, render targets, and controls when they are not managed by R3F or when a resource is created manually.
- Gate browser-only APIs and WebGL setup so server or non-WebGL rendering has a useful fallback.
- Keep pointer interaction additive: the composition must remain legible without a pointer.

## Procedural geometry and performance

- Prefer low-segment procedural geometry, instancing, shared materials, and reuse of meshes where appropriate.
- Avoid large texture downloads and unnecessary post-processing. Bound device pixel ratio and effect complexity for mobile or lower-powered devices.
- Use adaptive detail based on viewport, hardware capability, and reduced-motion preference.
- Avoid per-frame allocations, object creation, React state updates, and layout reads inside `useFrame`.
- Keep draw calls, shadow maps, antialiasing, and transparent materials intentional.

## Responsive and reduced-motion behavior

- Define desktop, tablet, and mobile motion behavior explicitly. Reduce camera travel, object count, scrub distance, and pointer sensitivity on smaller screens.
- Honor `prefers-reduced-motion`: remove nonessential parallax, camera drift, scrubbed transforms, and continuous loops; retain a static composition and concise opacity/position transitions only when safe.
- Ensure the page remains navigable and readable if WebGL or animation is unavailable.

## Verification

Test the actual running page at desktop and mobile widths. Inspect console warnings, resize behavior, scroll cleanup, navigation, reduced-motion behavior, WebGL fallback, and frame-rate/performance symptoms before declaring an animation complete.
