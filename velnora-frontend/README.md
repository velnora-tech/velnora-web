# Velnora Frontend — Next.js Portal

This is the frontend client for **Velnora**, a high-end Agency Management Platform. Built on top of **Next.js 16**, **React 19**, and **Tailwind CSS v4**, the application is optimized for visual impact, responsive design, and smooth user experience with **Framer Motion**.

---

## 🎨 Design & Theme
Velnora features a sleek, premium dark-theme look:
*   **Ambient Glows:** Soft background radial gradients for an immersive space-like UI.
*   **Glassmorphism:** Frosted-glass cards (`backdrop-blur`) and borders.
*   **Micro-interactions:** Hover highlights, dynamic transitions, and animated count-up modules.
*   **Bento Grid:** Organized service displays and dashboards.

---

## 🚀 Getting Started

### Prerequisites
Make sure you have **Node.js** (v18+ or v20+ recommended) installed.

### Setup and Running

1.  Navigate to the frontend directory:
    ```bash
    cd velnora-frontend
    ```
2.  Install all packages and dependencies:
    ```bash
    npm install
    ```
3.  Configure your local environment variables. Create or check the [`.env.local`](file:///c:/Velnora/velnora-frontend/.env.local) file:
    ```env
    NEXT_PUBLIC_API_URL=http://localhost:8080
    NEXT_PUBLIC_TURNSTILE_SITE_KEY=your-widget-site-key
    ```
4.  Start the Next.js development server:
    ```bash
    npm run dev
    ```
5.  Open [http://localhost:3000](http://localhost:3000) in your web browser.

The homepage proposal form and service inquiry use the same Cloudflare Turnstile widget. Set the matching `TURNSTILE_SECRET_KEY` on the backend. The backend checks the hostname in `FRONTEND_URL` by default. Set `TURNSTILE_ALLOWED_HOSTNAMES` to a comma-separated list of hostnames if the site is served from multiple domains.

---

## 📂 Codebase Architecture

```
velnora-frontend/
├── src/
│   ├── app/                 # Next.js App Router folders
│   │   ├── admin/           # Admin panel (/admin)
│   │   ├── dashboard/       # Client dashboard (/dashboard)
│   │   ├── employee/        # Employee task panel (/employee)
│   │   ├── login/           # Auth login screen (/login)
│   │   ├── signup/          # Auth registration (/signup)
│   │   ├── layout.tsx       # Root Layout (with Global Auth check)
│   │   └── page.tsx         # Interactive Landing Page
│   │
│   ├── components/          # Reusable component library
│   │   ├── ui/              # Atom level UI components (buttons, cards, inputs)
│   │   ├── Hero.tsx         # Landing Hero with typewriter effect
│   │   ├── Stats.tsx        # Animated statistics dashboard
│   │   ├── Services.tsx     # 6-card Bento Grid representation
│   │   ├── Portfolio.tsx    # Category-filtered work showcase
│   │   └── Contact.tsx      # Form sending data to Go /crm/leads API
│   │
│   ├── hooks/               # Custom React Hooks
│   │   └── useAuth.ts       # Auth state, JWT management, automatic redirection
│   │
│   └── lib/                 # Core utilities
│       └── api.ts           # Fetch wrapper for HTTP requests with Bearer JWT
```

---

## 🔒 User Role Views

Velnora utilizes role-based routing controlled via the JWT payload claims:

1.  **Public Home (`/`):** Access to company information, case studies, and the Contact form. Any submissions are routed to the CRM Lead database in the backend.
2.  **Client Dashboard (`/dashboard`):** Allows clients to track the onboarding, strategy, execution, and reporting phases of their active project. Features interactive task tracking and asset uploading (PDFs, mockups) for admin verification.
3.  **Employee Portal (`/employee`):** Dedicated view for team members to update task statuses (Todo ➔ In Progress ➔ Done) and check assigned projects.
4.  **Admin Panel (`/admin`):** Full control dashboard including:
    *   **CRM Lead Manager:** Elevate contact submissions into "won" leads (auto-creating projects).
    *   **Asset Approvals:** Validate or reject client/employee uploads.
    *   **Task & Project Assignments:** Allocate projects and tasks to team members.
    *   **Financial Reports:** Track invoice status (Paid/Unpaid/Pending) and total balances.
    *   **HR Dashboard:** Monitor employee status, check-ins, and performance logs.

---

## 🛠️ Build and Production

To check code quality and build for production deployment:

*   **Linting:**
    ```bash
    npm run lint
    ```
*   **Build the App:**
    ```bash
    npm run build
    ```
*   **Start production server:**
    ```bash
    npm run start
    ```

## VELNORA homepage

The App Router homepage lives in `src/app/page.tsx`. It uses the existing frontend and Go API and follows the same install and release process as the rest of the site.

| Source | Purpose |
| --- | --- |
| `src/app/page.tsx` | Homepage section order and introduction copy |
| `src/components/home/HomeHeader.tsx`, `StudioHero.tsx` | Header, supplied brand mark, hero, and service marquee |
| `src/components/home/Departments.tsx`, `StudioProcess.tsx` | Admin-managed department list, positioning copy, and the six-step process |
| `src/components/home/ServiceCatalog.tsx` | Published department details, creative sprints, retainer prices, and inquiry links |
| `src/components/home/WebsiteAudit.tsx`, `src/app/api/website-audit/route.ts` | Mobile PageSpeed results and optional report email |
| `src/components/home/DashboardPreview.tsx` | Interactive dashboard using clearly labeled demo data |
| `src/components/home/StudioInquiry.tsx`, `StudioContent.tsx` | Founding-client and contact forms, editable offer, original articles, FAQ, and footer |
| `src/components/home/HomeMotion.tsx`, `src/components/SmoothScroll.tsx` | Reveal, cursor, magnetic interaction, and Lenis |
| `src/app/studio-home.css`, `src/app/globals.css`, `postcss.config.mjs` | Homepage tokens and motion styles, Tailwind v4 CSS configuration, and PostCSS |

### Run locally

In the frontend directory, run `npm ci` and `npm run dev -- --port 3017`. Start the Go backend with its database and migrations for the service catalog and inquiry forms. Set `NEXT_PUBLIC_API_URL` in the frontend environment to that API URL, such as `http://localhost:8080`.

### Configure integrations

Set server-only variables in the frontend environment or in Render. Keep them out of the browser bundle and source control.

| Variable | Purpose |
| --- | --- |
| `PAGESPEED_API_KEY` | Google Cloud key with the PageSpeed Insights API enabled |
| `AUDIT_SIGNING_SECRET` | Random production secret to sign temporary report links between the audit and email requests |
| `RESEND_API_KEY` | Resend key for audit email delivery |
| `AUDIT_FROM_EMAIL` | Resend-verified sender, such as `VELNORA <audit@velnora.studio>` |
| `AUDIT_PUBLIC_ORIGIN` | Public frontend origin, such as `https://velnora.studio`, if a reverse proxy presents a different request origin |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Existing public Turnstile key for the two inquiry forms. Keep the matching secret on the Go backend |

The mobile UX report uses one PageSpeed Insights request for Lighthouse results and available Chrome visitor metrics. It labels visitor data as page-level or site-wide. Lighthouse findings remain available when Google has no published visitor metrics for the page or site.

The emailed report includes the lab scores, findings, available visitor metrics, and a link to PageSpeed. When email configuration is missing, the in-page results remain available. Requests are limited per frontend instance. Use a shared edge rate limit if you scale horizontally.

### Deploy

Run `npm run build` and `npm start` to check the production build locally. Deploy the Next.js frontend as a Node service because the audit endpoint runs on the server. Set the public API URL and Turnstile site key before the build. Use the current backend with the service department and lead routes available, and add the frontend domain to the existing backend CORS and Turnstile configuration.

Before launch, review the founding offer and studio articles in `src/components/home/StudioContent.tsx`. The mint accent is set with `--studio-accent` in `src/app/studio-home.css`. The Book a call button opens the guided inquiry, where the studio follows up to arrange a time.
