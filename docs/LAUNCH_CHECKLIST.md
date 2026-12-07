# Nickwrite launch checklist — v0.19 testing candidate

Do not promote to commercial use, buy ads, accept real customer data or activate charges yet.

## Marketing
- Branded Open Graph image, icon and page metadata.
- All pages remain noindex; no advertising pixel or visitor analytics enabled.
- Validate social previews after deployment. Approve actual canonical domain and indexing before launch.
- Review ad platform policies and only promote tutoring, editing and guidance.

## Security and operations
- Verify admin account with the project owner before granting membership.
- Configure Supabase production redirect URLs, test signup, login and recovery end-to-end.
- Configure verified Brevo sender, SMTP and restricted delivery worker; do not deliver old test notifications.
- Configure PayPal sandbox, validate authenticated checkout, verified webhook/capture, merchant, idempotency and refunds.
- Test with two independent customer accounts and an authorized admin; exercise files, chat, quotes, activity, billing, notifications and sign-out.
- Add guest abuse controls and approved retention/cleanup; message expiry is not deletion.
- Implement attachment scanning, quotas, deletion lifecycle, backup/restore drill and audit of authorization.
- Resolve leaked password protection and review MFA for staff.
- Review test privacy/terms with business owner; finalize business identity, lawful data processing, refunds and applicable laws.
- Select suitable commercial hosting. Vercel Hobby is non-commercial.
- No paid services activated without explicit approval.

## Release gate
Database tests and successful build do not replace browser, real sandbox, operational and privacy testing. Keep payments disabled and pages noindex until required checks pass.

## Guest regression candidate v0.30
- Open /request signed out; select a fictional service, review, send via website chat, open /track in same tab.
- Authorized test admin: issue one test quote; guest accept/decline; refresh and verify unchanged decision.
- Confirm same-tab registration, archive, old token expiry, conversion once, quote/files/chat on formal request; another account cannot access either archive or request.
- Repeat on mobile, keyboard and separate browsers; verify expired/closed/rate-limited states. These browser checks require test accounts and staff membership; not yet executed.
- Public token-based access remains limited but not protected by trusted IP or CAPTCHA; no commercial launch. Review retention and hosting before launch.
