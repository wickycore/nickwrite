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

## v0.3 document preview
v0.2 build READY and account route returned HTTP 200. Private request-documents bucket created with PDF/DOCX 5 MiB limit and request ownership policies; advisor returned zero lints. Added authenticated upload, list, download and confirmed removal UI. Preview only. Before launch: two-account storage isolation tests, upload quota enforcement, malware scanning, retention/deletion workflow, email delivery, and full browser tests. Never use real documents in preview.

## v0.4 admin preview
Admin membership table with no self-grant, RLS restricted request reads/status-only updates, profile and attachment reads. Admin console at /admin. No administrator assigned; owner must first register and verify an account, then project owner grants membership out of band. Customer profiles UI lists saved profiles only; customer profile creation, full account directory, audit history, MFA, quotes, payments, email configuration, malware scanning, quotas and end-to-end access tests remain pending. Preview only.

## v0.5 quotation preview
v0.4 build READY. Added one immutable USD quotation per request, whole-cent amounts from $1 to $10,000, scope and customer accept/decline decision. RLS enables admin issue and owner decision only; amount cannot be updated by authenticated roles. Security advisor clean. Quote status deliberately separate from request status and payments. Revisions, expiry, audit trails, actual payment and end-to-end tests pending. Preview only.

## v0.6 messaging preview
v0.5 build READY. Private per-request text conversations, realtime INSERT subscription, latest 100 messages, sender derived from authenticated identity, read-only completed/cancelled requests, connection state and manual refresh. RLS and publication verified; security advisor clean. No message editing/deletion by normal roles. Delivery, reconnect and cross-account isolation still need browser tests. Before launch: rate limits, moderation, retention/account deletion policy (sender FK currently restricts deletion), older-message pagination, notifications and unread tracking. Test data only.

## v0.6.1 chat discovery
Homepage floating Chat with us link to /account?tab=messages. Dedicated customer/admin Messages inbox with selected request conversation open. Signed-in customers can create or reopen a general support conversation, one active per account enforced by a partial unique index. Admin inbox uses existing request pages. Sign-in required; no anonymous chat, no unread indicators, no new-thread realtime inbox refresh yet. Test data only.

## v0.7.0 notification foundation (not delivery)
Private outbox and three triggers handle five event types. Verified recipients only; no email or message text stored in queue. RLS without client policies intentionally denies client access. Rollback-only SQL fixture test passed isolation, authorized messaging, quote acceptance, immutable price and five correctly routed events. No emails sent. Before delivery: verified Brevo sender and credentials, restricted worker with atomic claim/retry, recipient and role revalidation, notification preferences, rate limits, coalescing, stale queue expiry, retention, signup/reset SMTP, delivery testing. Do not send accumulated test events. Admin not assigned; leaked password protection warning remains. Testing only; no commercial launch.

## v0.8.0 billing foundation
Accepted quotes appear in read-only customer and administrator billing panels. Receipt references are hidden from client roles; clients cannot insert or alter receipts. Composite foreign key enforces accepted quote, currency and exact amount. Database rollback test passed accepted-only billing, owner access, cross-account denial, no client receipt writes, price matching, receipt read and provider reference secrecy. No payment provider configured; checkout disabled, no charges collected. Before activation, implement authenticated server-side checkout, provider-supported currency and merchant eligibility, verified capture and webhook reconciliation, idempotency, refunds, disputes, compliance and end-to-end sandbox tests. No paid hosting or real transactions authorized.

## v0.9.0 customer experience
Added display-name profile editor using existing RLS, private per-user unread counts and explicit mark-read controls in both inboxes (15-second refresh on loaded conversations). Rollback-only tests passed profile editing, own-message exclusion, read markers and cross-account restrictions. Password recovery and resend confirmation have a 60-second client cooldown, rate-limit feedback and canonical production callback. Supabase URL Configuration must still be set in the project dashboard; the connector cannot change Auth settings. Browser-level verification remains pending. Guest chat, email dispatch, payment provider and admin enrollment not enabled. Existing security warning remains.

## v0.10.0 service-first redesign
Homepage emphasizes assignment and coursework guidance, direct service choices and the owner-provided WhatsApp contact. Service deep links open a preselected request form after sign-in. Customer dashboard now has direct request, quotation, message, billing and profile navigation. Existing authentication, RLS, requests, quotations, attachments and billing preserved. Testing notice, academic integrity scope, noindex and disabled payments retained. No tracking scripts, new subscriptions or paid advertisements. WhatsApp number supplied by owner; message delivery not tested. Browser tests pending.

## v0.11.0 request studio and command center
Public quick-start selector and optional date, three-step request review, same-tab session intent (service/date only), submit lock, request search and status filters on loaded records, visible quotations, admin command center and verified-user identity guard. Preserves existing RLS and does not change schema. Request details are not persisted before submission. Testing, noindex, no real payments, no tracking or real customer data retained. Auth configuration, guest chat via website, actual email/payment integrations, admin activation and browser end-to-end tests remain outstanding.

## v0.12.0 request management
Database-generated unique request number, private server-recorded activity timeline for request creation, status changes and quotation events. Existing request creation and quote issue events backfilled, no invented historical status timestamps. Customer/admin reference copy, date urgency labels, reference search and preferred-date sorting of loaded requests. Rollback fixture confirmed unique reference assignment, four recorded events, blocked event forgery and cross-account history denial. No new security warnings; existing leaked-password warning and intentional private outbox RLS info remain. Timeline shows latest 50 events; quote revisions and delivery tracking remain pending. No real payments, emails or new expenses authorized.

## v0.13–v0.17 coordinated testing release
Guest support chat uses a random 256-bit tab session key, hashed at rest, private guest exchange function behind an invoker RPC, 24-hour access expiry, 8 guest messages/minute, 100 guest messages/thread, 100 new threads/day, and 500 stored-thread capacity. Staff replies and closure restricted by RLS. Guest polling every 15s. Public abuse prevention, CAPTCHA/IP controls, retention cleanup, staff activation, and browser testing are launch blockers. Expiry restricts access, not storage retention. In-app notifications mirror verified-recipient outbox events, private to recipient and currently authorized request participants; read controls, count, filters. Analytics uses admin-only security-invoker RPC with exact operational totals, not visitor analytics. Brevo and PayPal sandbox helpers use fixed provider endpoints, no real delivery or production payment routes; mock tests verify correct sandbox settings and reject invalid capture identity/status/amount. Sandbox captures cannot generate real receipts. Credentials, provider sandbox calls, authorized checkout, OAuth, webhook verification/reconciliation, email dispatcher/SMTP and live delivery remain pending. Database rollback tests passed guest token isolation, staff reply/closure, notification routing/read/isolation, unauthorized analytics denial, accepted quote totals. No real charges or emails; no new subscription or tracking. Noindex remains.

## v0.18–v0.19 launch candidate (not commercial launch)
Branded Open Graph preview, favicon, metadata, six static service landing pages, testing privacy and service terms, security response header configuration, keyboard skip link, guest refresh/send state improvement. Node provider tests are now required before each production build. No indexing, ad pixels, live payments or automatic emails enabled. Privacy notice is preliminary, not a final compliant commercial policy. Remaining release gates in docs/LAUNCH_CHECKLIST.md. Vercel Hobby is noncommercial; do not run campaigns or accept commercial bookings until suitable hosting is arranged. Account and admin authorization, provider credentials, full browser and sandbox testing, abuse prevention, file scanning, retention and legal review remain open.

## v0.20.0 student-first experience
Homepage quick service and preferred-date presets, rotating illustrative support gallery (5.5 seconds, manual navigation, pause, visibility and reduced motion controls). Original UI document mockups are examples, not real student assignments or live customer records. Signed-in dashboard prioritizes new requests, service shortcuts, recent requests, unread notifications, documents and mobile bottom navigation. No schema changes, real customer material, new provider activation, tracking or commercial launch. Existing testing gates remain.

## v0.21.0 customer journey reliability
Explicit service links supersede stale saved intent, validated date and required request fields, preselected services skip the redundant first wizard step, confirmed submission returns a reference and document/chat shortcuts, focused document upload, mobile page menu, scoped loaded customer rows, reset filters on general navigation. Four new automated helper tests. No schema or provider changes. Full signed-in browser validation still pending.

## v0.22.0 unified request workspace
Customer request detail workspace with overview, document management, quote, messages and actual activity history. Current workflow stage distinguished from verified history. Own-profile display name greeting, profile refresh after save, larger expandable illustrative previews with autoplay paused while expanded. Inbox title search and unread filter, bounded batch unread queries, nonoverlapping polling and message refresh fallback; chat auto-scroll limited to its own log when near bottom. No database or provider changes. Full authenticated browser testing remains pending; test-only scope and existing launch gates remain.

## v0.23.0 expanded academic catalog
75 support options in nine categories, including 20 postgraduate/doctoral specialties. Shared searchable catalog, dedicated /research page, exact selected specialty and optional academic level carried through request intent and recorded in description using existing schema and RLS. Doctoral roadmap example, compact picker, custom support, expanded homepage choices. Services are mentoring, tutoring and feedback on learner-owned work; no ghostwriting, fabricated data, assessment completion or outcome guarantees. No database migrations, payment activation, paid expenses or indexing. Browser and provider launch gates remain.
