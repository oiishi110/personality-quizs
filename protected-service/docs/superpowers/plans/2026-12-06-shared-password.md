# Shared-password implementation plan
Goal: per-test password-protected delivery without a public catalogue.
Architecture: a single Web Request/Response gateway shared by a Node adapter and EdgeOne Cloud Functions; server-only private HTML catalogue; static output is a neutral landing page.
Spec: ../specs/2026-12-06-shared-password.md
Review focus: cross-test cookies, fail-closed settings, tampered/expired sessions, rotation, source paths and cache leakage.
- [x] Implement scoped authentication, login page, no-listing landing, signed cookies, input bounds and origin checks.
- [x] Add local and EdgeOne entry points, build/setup/rotation tools and private content exclusions.
- [x] Run 20 security checks and browser login/wrong-password/quiz/logout checks.
- [ ] Publish reviewed framework on a separate branch/draft PR and package local deployment.
- [ ] After user supplies domain/hosting: configure production, verify provider integration and mainland access. Not completed by code-only work.
