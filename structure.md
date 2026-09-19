```
    juwe-web/
    ├── src/
    │   ├── app/
    │   │   ├── [locale]/                      # next-intl / built-in i18n routing (fr/en)
    │   │   │   ├── (public)/                  # marketing & admissions — SSR/SSG
    │   │   │   │   ├── page.tsx               # homepage
    │   │   │   │   ├── programs/
    │   │   │   │   │   ├── page.tsx           # all faculties/programs
    │   │   │   │   │   └── [slug]/page.tsx    # one program detail
    │   │   │   │   ├── apply/page.tsx         # application entry point
    │   │   │   │   └── verify/[diplomaId]/page.tsx  # public diploma verification
    │   │   │   │
    │   │   │   ├── (auth)/                    # login/register — no dashboard chrome
    │   │   │   │   ├── login/page.tsx
    │   │   │   │   └── register/page.tsx
    │   │   │   │
    │   │   │   └── (dashboard)/               # everything behind auth
    │   │   │       ├── layout.tsx             # role-aware shell (sidebar built from session role)
    │   │   │       ├── student/
    │   │   │       │   ├── page.tsx           # overview
    │   │   │       │   ├── courses/page.tsx
    │   │   │       │   ├── grades/page.tsx
    │   │   │       │   ├── thesis/page.tsx
    │   │   │       │   └── billing/page.tsx
    │   │   │       ├── teacher/
    │   │   │       │   ├── courses/[courseId]/
    │   │   │       │   │   ├── attendance/page.tsx
    │   │   │       │   │   └── grading/page.tsx
    │   │   │       ├── supervisor/
    │   │   │       │   └── candidates/[id]/page.tsx
    │   │   │       ├── dean/
    │   │   │       │   ├── faculty/page.tsx
    │   │   │       │   ├── applications/page.tsx
    │   │   │       │   └── grade-approval/page.tsx
    │   │   │       ├── rectorate/
    │   │   │       │   ├── admissions/page.tsx
    │   │   │       │   ├── transcripts/page.tsx
    │   │   │       │   └── graduation-clearance/page.tsx
    │   │   │       ├── finance/
    │   │   │       │   ├── invoices/page.tsx
    │   │   │       │   └── scholarships/page.tsx
    │   │   │       ├── commissions/
    │   │   │       │   ├── admissions-equivalencies/page.tsx
    │   │   │       │   ├── research-publications/page.tsx
    │   │   │       │   ├── ethics/page.tsx
    │   │   │       │   └── quality-assurance/page.tsx
    │   │   │       └── super-admin/
    │   │   │           ├── faculties/page.tsx
    │   │   │           ├── users/page.tsx
    │   │   │           └── settings/page.tsx
    │   │   │
    │   │   ├── api/                           # thin BFF routes only — auth proxy, webhooks, NOT business logic
    │   │   │   └── auth/[...nextauth]/route.ts
    │   │   │
    │   │   ├── layout.tsx                     # root layout
    │   │   └── globals.css
    │   │
    │   ├── components/
    │   │   ├── ui/                            # generic primitives (button, table, modal) — shadcn-style
    │   │   ├── dashboard/                     # sidebar, role-switcher, notification bell
    │   │   └── domain/                        # feature components: GradeTable, AttendanceGrid, ThesisTimeline
    │   │
    │   ├── lib/
    │   │   ├── api-client/                    # generated from Express's OpenAPI spec (openapi-typescript)
    │   │   │   ├── client.ts                  # typed fetch wrapper
    │   │   │   └── generated-types.ts         # auto-generated, gitignored + regenerated in CI
    │   │   ├── auth/
    │   │   │   ├── session.ts                 # session helpers, role extraction from JWT
    │   │   │   └── permissions.ts             # canAccess(role, capability) — mirrors your RBAC matrix
    │   │   ├── grading.ts                     # /20 → letter → GPA → mention (same logic as backend, kept in sync manually or via shared pkg)
    │   │   └── utils.ts
    │   │
    │   ├── hooks/
    │   │   ├── use-role.ts
    │   │   └── use-current-user.ts
    │   │
    │   ├── i18n/
    │   │   ├── config.ts                      # locales = ['fr', 'en'], default 'fr'
    │   │   └── messages/
    │   │       ├── fr.json
    │   │       └── en.json
    │   │
    │   ├── middleware.ts                      # locale detection + auth guard + role-based route protection
    │   │
    │   └── types/
    │       └── domain.ts                      # Role, Faculty, Program, Grade — hand-kept if not using shared pkg
    │
    ├── public/
    ├── .env.local
    ├── next.config.ts
    ├── tailwind.config.ts
    └── package.json
```