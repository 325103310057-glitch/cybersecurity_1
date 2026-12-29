# OBSIDIAN — The Digital Intelligence Experience

Full-stack cybersecurity education and professional development platform built with React, TypeScript, Vite, Tailwind CSS, Express.js (Node.js 22 LTS), and Firebase.

## Key Capabilities
- **Authentication**: Firebase Authentication with real Google Sign-In (`signInWithPopup`), Email/Password registration & sign-in, email verification, password reset, and role-based access control (`student`, `instructor`, `admin`, `super_admin`).
- **Curriculum & Progress**: Four progressive learning tiers (Foundations → Specialization), interactive Lesson Player with study notes, Firestore-persisted enrollments, bookmarks, and downloadable PDF certificates (`jsPDF`) with public verification (`/verify`).
- **YouTube Learning Hub**: Permanent directory of 22 verified official educator channels with filters, search, bookmarks, related courses, admin CRUD, and SSRF-guarded server-side availability checks.
- **Practical Labs & Challenges**: Authorized isolated guided lab workbooks synced to Firestore plus timing-safe server-verified challenges.
- **Examination Engine**: Timed single-choice, multiple-select, true/false, and scenario exams graded strictly on the server with negative marking and topic breakdowns. Answer keys are never sent to the browser.
- **Admin Control Center**: Live Firestore KPIs, Recharts activity chart, RBAC user management, YouTube channel management, announcements, and immutable audit logs.

## Scripts (npm only, Node.js 22 LTS)
- `npm run dev` — Start Express + Vite development server on port 3000.
- `npm run build` — Build frontend to `dist/` and bundle backend to `dist/server.mjs`.
- `npm start` — Run production server (`node dist/server.mjs`).
- `npm test` — Execute security and scoring test suites.
- `npm run lint` — TypeScript typecheck.

## Render Deployment
- **Build Command**: `npm ci && npm run build`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`

## Remaining Manual Firebase Console Step
- To use **Email/Password** sign-in in addition to **Continue with Google**, enable it inside Firebase Console → **Authentication** → **Sign-in method** → **Email/Password**.
