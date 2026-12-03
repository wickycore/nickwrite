# Nickwrite project

Modern SaaS UI, navy #0F172A, blue #2563EB, white. Learning-first tutoring, editing and research guidance. No completing assessed work.

## Status
- Initial Vercel deployment ready; HTTP 200 verified.
- Separate US East Supabase project: profiles and support_requests created with RLS; security advisor clean.
- Repository initialized. Homepage source reconstructed from v0.1 deployment inputs; not byte-for-byte identical to live version and new build must be checked.
- No credentials or user records committed. Repository is public; make it private before adding proprietary business features.
- Pending: connect existing Vercel project to Git, lockfile, CI, auth, request portal, admin, payments, privacy, browser and security testing. Do not collect real customer data until reviewed.
- Keep CueBracket independent.

## v0.2 development branch
Email/password signup, sign-in, recovery UI and customer request portal implemented using the Supabase browser client, with database RLS. Preview only: no real customer data. Verify email redirects and SMTP, auth flows, cross-account isolation, build and mobile browser behavior before release. Dependency versions pinned; lockfile generation and CI pending. Do not merge until verified.
