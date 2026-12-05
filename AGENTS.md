# SANKALP 2.0 – 2027

## Project identity

SANKALP 2.0 – 2027 is a premium, editorial event website for MVGR College of Engineering (Autonomous), Vizianagaram's multidisciplinary 24-hour offline software hackathon.

Confirmed event facts:

- Dates: 8–9 January 2027.
- Hackathon: 8 January 10:00 AM to 9 January 10:00 AM.
- Demonstrations and valedictory conclude by 9 January 2:30 PM.
- Eligibility: MVGR students only; teams contain 2–4 members.
- Round 1: free online screening using a 6–7 slide presentation.
- Round 2: offline 24-hour hackathon for shortlisted, paid teams; new problem statements are released at its start.
- Round 2 fee: ₹600 per participant.
- Prize pool: starts at ₹30,000 and increases with participation.
- Food is provided throughout the event.
- Departments: CSE, EEE, ECE, Data Engineering, Civil, Mechanical, Chemical, and IT.

Do not invent missing event facts, sponsors, judges, venue details, prizes, or contact information.

## Approved technology stack

Use React, TypeScript, Vite, Three.js, React Three Fiber, Drei, GSAP, GSAP ScrollTrigger, Lenis, Tailwind CSS, and Lucide React. Do not add another animation library without documenting a concrete technical need. Do not add Blender as a dependency.

Keep event content and the single `REGISTRATION_FORM_URL` configuration centralized. The registration URL must remain a clearly identifiable placeholder until the official Google Forms URL is supplied.

## Visual design restrictions

Build an art-directed, contemporary editorial experience rather than a generic hackathon or SaaS template. Avoid generic cyberpunk, excessive neon, purple/blue AI gradients, decorative glassmorphism, random particles, stock-looking AI illustrations, unnecessary rounded cards, and unadapted animation presets.

The brand palette is not final. Keep colors, typography, spacing, radii, borders, shadows, and motion parameters tokenized and easy to replace globally. Use a neutral foundation until a visual identity is approved.

## Architecture conventions

- Keep app shell, reusable components, configuration, sections, styles, animation utilities, and shared types in separate modules.
- Prefer small components with explicit props over monolithic page components.
- Keep factual data out of presentational JSX when it can live in configuration.
- Use semantic HTML, real buttons/links, keyboard-accessible controls, and visible focus states.
- Clean up every GSAP context, ScrollTrigger, RAF loop, event listener, and Three.js resource created by a component.
- Do not modify application source code while performing instruction or skill maintenance tasks.

## Animation engineering standards

- Use GSAP timelines for coordinated sequences and ScrollTrigger for deliberate scroll relationships.
- Scope GSAP with `gsap.context()` or an equivalent lifecycle boundary and revert it on unmount.
- Avoid scroll hijacking and avoid animating every element.
- Keep content readable if animation is disabled or delayed.
- Use React Three Fiber for the signature 3D experience, with procedural geometry where it improves control and avoids heavy assets.
- Provide reduced-motion alternatives that remove camera movement, parallax, scrubbed transforms, and nonessential reveals while preserving content and hierarchy.

## Performance and accessibility requirements

- Target smooth rendering on capable hardware; adapt geometry, pixel ratio, effects, and draw calls for mobile or lower-powered devices.
- Lazy-load heavy 3D or below-the-fold work where appropriate.
- Provide a useful non-WebGL fallback.
- Respect `prefers-reduced-motion`.
- Maintain readable contrast, responsive layouts, logical heading order, keyboard navigation, focus visibility, meaningful labels, and usable touch targets.

## Browser verification requirements

Do not claim an interaction or animation works without running the development server and inspecting the actual page. Verify desktop and mobile layouts, navigation and registration links, keyboard interaction, reduced-motion behavior, WebGL fallback behavior when applicable, console errors, network failures, and basic performance. Capture or inspect representative desktop and mobile viewports before handing off significant UI work.
