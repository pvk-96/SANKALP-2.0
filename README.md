# SANKALP 2.0 — 2027

The official event website for SANKALP 2.0, a 24-hour offline software hackathon by MVGR College of Engineering (Autonomous), Vizianagaram.

## Event

- **Dates:** 8–9 January 2027
- **Format:** 24-hour offline software hackathon
- **Eligibility:** MVGR College of Engineering students from any academic year and department
- **Team size:** 2–4 members
- **Round 1:** Free online screening with a 6–7 slide presentation
- **Round 2:** Offline 24-hour finale for shortlisted, paid teams
- **Prize pool:** Starts at ₹30,000 and may increase with participation

## Tech stack

- React 18 and TypeScript
- Vite
- Tailwind CSS
- Three.js, React Three Fiber and Drei
- GSAP and ScrollTrigger
- Framer Motion
- Lucide React

## Getting started

Requirements: Node.js 18 or newer and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Available scripts

```bash
npm run dev      # Start the Vite development server
npm run lint     # Run the TypeScript check
npm run build    # Type-check and create a production build
npm run preview  # Preview the production build locally
```

## Project structure

```text
src/
├── components/       # Shared UI and React components
├── config/           # Centralized event configuration
├── lib/              # Animation and utility helpers
├── sections/         # Hero, content and rules page sections
└── styles/           # Global Tailwind/CSS styles
public/               # Event and partner assets
```

The shadcn-style reusable components live in `src/components/ui`. The `@/*` import alias resolves to `src/*`.

## Configuration

Event content and registration settings are centralized in `src/config/event.ts`. Replace the registration placeholder there when the official Google Form URL is available:

```text
https://forms.google.com/REPLACE_WITH_SANKALP_FORM
```

Do not add registration URLs directly inside individual components.

## Accessibility and performance

The site includes reduced-motion handling, responsive layouts, semantic navigation, keyboard-visible focus states, and a lightweight canvas background with pointer events disabled so it does not interfere with page interaction.

Before opening a pull request, run:

```bash
npm run lint
npm run build
```

## Publishing to GitHub

Create a repository on GitHub, then connect and push this project:

```bash
git init
git add .
git commit -m "Initial SANKALP 2.0 website"
git branch -M main
git remote add origin https://github.com/<organization-or-user>/<repository>.git
git push -u origin main
```

Keep `node_modules/`, `dist/`, environment files and local editor files untracked; they are covered by `.gitignore`.
