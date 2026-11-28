# 🎨 Velnora Frontend — Agent & Architecture Manual

> **Scope**: `c:\Velnora\velnora-frontend`  
> **Tech Stack**: Next.js 16.1.1 (App Router), React 19, TypeScript, Three.js / React Three Fiber, Tailwind CSS v4, Framer Motion, Lucide Icons, Embla Carousel.

---

## 📂 Directory Layout & Component Map

```
velnora-frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Root HTML layout, font definitions, BetterStack sentry
│   │   ├── page.tsx               # Main Landing Page (Hero, Stats, Services, Process, Portfolio, etc.)
│   │   ├── globals.css            # Design tokens, color universe classes, scroll lock utilities
│   │   ├── login/page.tsx         # Client/Admin login with passkey & social OAuth
│   │   ├── signup/page.tsx        # Client onboarding & registration
│   │   ├── dashboard/page.tsx     # Client Portal (Workspaces, Creative Briefs, Asset Proofing)
│   │   ├── admin/page.tsx         # Agency Command Deck (CRM Leads, Invoices, Team Assignments)
│   │   ├── employee/page.tsx      # Staff Task Execution Hub
│   │   └── auth/callback/         # Supabase OAuth token forwarder
│   │
│   ├── components/
│   │   ├── Navbar.tsx             # Responsive sticky navbar + synced ThemeToggle + mobile drawer
│   │   ├── Hero.tsx               # High-converting hero with typewriter & trust badges
│   │   ├── Stats.tsx              # 4 Stat cards with live operations activity pulse ticker
│   │   ├── Services.tsx           # Interactive Bento Grid of agency packages
│   │   ├── Process.tsx            # Animated 4-step execution pipeline
│   │   ├── Portfolio.tsx          # Audited case studies + interactive strategy deep-dive modals
│   │   ├── Testimonials.tsx       # Embla carousel of verified founder endorsements
│   │   ├── Contact.tsx            # Multi-step proposal wizard + budget estimator link
│   │   ├── AppBackground.tsx      # Fixed fullscreen ambient background mesh with universe auroras
│   │   ├── ThemeToggle.tsx        # 2-way synchronized daylight/midnight switcher
│   │   ├── 3d/
│   │   │   ├── ParticleEnvironment.tsx  # Continuous 3D forward space flight (Three.js WebGL)
│   │   │   ├── TiltCard3D.tsx           # 3D interactive holographic mouse-tilt card
│   │   │   └── ThreeDHeroCanvas.tsx     # 3D particle sphere canvas
│   │   └── ui/
│   │       ├── CyberGlassHUD.tsx        # Floating circular Section Radar orb & teleporter
│   │       ├── StudioCommandCenter.tsx  # Ctrl+K Hub (Teleport, Estimator, Universe switcher)
│   │       └── SectionReveal.tsx        # Viewport scroll intersection stagger triggers
│   │
│   └── lib/
│       ├── api.ts                 # Typed API client for projects, briefs, assets, invoices, leads
│       └── supabase.ts            # Supabase auth client & WebAuthn passkey handler
│
├── package.json
├── tsconfig.json
└── AGENTS.md                      # This manual
```

---

## 🎨 Theme & Multi-Universe Architecture

### 1. Base Lighting Mode vs. Color Universes
The UI is built on a **two-layer aesthetic architecture**:
- **Layer 1: Base Lighting Mode** (`light-theme` vs Dark):
  - In Daylight Mode (`.light-theme`), backgrounds are frosted white glass, text is `text-slate-900` or `text-slate-700`, and cards use `#ffffff` glass.
  - In Dark Mode, backgrounds are `#05000f` cosmic obsidian, text is `#ffffff` or `text-gray-300`.
- **Layer 2: Additive Color Universe** (`theme-[name]`):
  - `.theme-cyberpunk` (Electric Fuchsia `#ec4899` & Neon Turquoise `#06b6d4`)
  - `.theme-emerald` (Jade Green `#10b981` & Cyber Mint `#2dd4bf`)
  - `.theme-solar` (Amber Gold `#f59e0b` & Coral Rose `#f43f5e`)
  - `.theme-ocean` (Azure Sky Blue `#0284c7` & Cobalt Sapphire `#4f46e5`)
  - `.theme-cosmic` (Cosmic Purple `#a855f7` & Galaxy Cyan `#06b6d4`)

> **Rule for Agents**: Selecting a color universe must **NEVER** strip `.light-theme` or vice versa. Both classes coexist on `document.documentElement` to allow Cyberpunk Daylight, Emerald Midnight, Solar Daylight, etc.

---

## 🛰️ 3D Particle Space Flight Engine
- Located at [`src/components/3d/ParticleEnvironment.tsx`](file:///c:/Velnora/velnora-frontend/src/components/3d/ParticleEnvironment.tsx).
- Uses `React Three Fiber` with 320 micro-stardust particles.
- **Flight Physics**: Particles glide forward along the Z-axis (`z += speed * delta * 2.8`). When crossing the near boundary (`z > 7.5`), they seamlessly wrap around to deep space (`z = -24.5`).
- **Parallax Tilt**: The entire point cloud rotates smoothly with cursor coordinates via `THREE.MathUtils.lerp`.
- **Performance**: High-precision timer uses `performance.now() * 0.001` (never `THREE.Clock`).

---

## ⚡ Global Event Bus & Inter-Component Communication

Components communicate across modals and pages using typed `window` CustomEvents:

| Event Name | Detail Payload | Purpose |
| :--- | :--- | :--- |
| `velnora_theme_changed` | `'daylight' \| 'midnight' \| 'cyberpunk' \| 'emerald' \| ...` | Syncs ThemeToggle, AppBackground, Particles, and Studio Hub |
| `velnora_open_studio_hub`| `undefined` | Opens Studio Command Center from mobile menu or navigation buttons |
| `velnora_estimator_claimed` | `{ service, speed, revisions, estimatedTotal }` | Pre-populates the Contact Proposal Builder from the Estimator |

---

## 🚫 Crucial Rules for AI Agents

1. **Strict Type-Checking**:
   - Always run `npx tsc --noEmit` after making modifications. Zero errors allowed.
2. **High-Contrast in Both Themes**:
   - Never hardcode `text-white` without a `dark:` prefix if the component can appear in Daylight mode. Always use `text-slate-900 dark:text-white` or `text-slate-600 dark:text-gray-400`.
3. **Scroll-Lock Compliance**:
   - Every modal or drawer must isolate wheel/touch propagation using `onWheel={(e) => e.stopPropagation()}` and `onTouchMove={(e) => e.stopPropagation()}`.
4. **No Broken Placeholders**:
   - Never use broken dummy image URLs or unstyled raw containers. Use rich gradients, Lucide icons, and the established glassmorphic design system.
