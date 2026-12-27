# Security, Account Isolation & Privacy Architecture

This document summarizes the authentication, authorization, file security, and AI privacy controls implemented in AI Job Copilot (Meridian), along with honest operational limitations.

> **Important:** No software system can guarantee absolute 100% privacy or perfect security. The controls below implement defense-in-depth protections and clearly document remaining risks and third-party processing boundaries.

## 1. Authentication & Session Architecture

- **Password hashing:** Argon2id (`argon2-cffi`) with OWASP-recommended parameters (`time_cost=2`, `memory_cost=65536`, `parallelism=2`, `hash_len=32`). Constant-time dummy verification mitigates email enumeration timing attacks.
- **Password policy:** Minimum 10 characters (max 128), uppercase, lowercase, digit, special character, rejects common weak passwords and email substrings.
- **Sessions & tokens:**
  - Short-lived signed JWT access token (`15 min`) stored in an `HttpOnly`, `SameSite=Lax`, `Secure` (production/staging) cookie (`ajc_access_token`).
  - Opaque CSPRNG refresh token (`7 days`) stored in an `HttpOnly` cookie (`ajc_refresh_token`); only its **SHA-256 hash** is stored in the `user_sessions` table.
  - Every authenticated request checks the JWT signature/expiry, active DB user record (`is_active=True`), `password_changed_at`, and active/unrevoked `user_sessions` row.
  - Refresh token rotation (RTR) with family reuse detection revokes the entire token family if a rotated token is replayed.
  - No authentication tokens are stored in `localStorage`.
- **Account recovery & verification:**
  - Single-use, expiring CSPRNG tokens (SHA-256 hashed in `email_verification_tokens` and `password_reset_tokens`).
  - Password reset immediately revokes **all** active sessions.
  - Real SMTP email delivery via `SMTP_*` environment variables (`EMAIL_VERIFICATION_EXPIRE_HOURS`, `PASSWORD_RESET_EXPIRE_MINUTES`). When SMTP is unconfigured, the server explicitly reports `email_delivery_status: "smtp_not_configured"` and never fakes verification.
- **Brute-force & rate limiting:**
  - Per-IP sliding-window limits on auth routes (`AUTH_RATE_LIMIT_PER_MINUTE`). Rate limiter never trusts client-supplied `X-User-Id` headers.
  - Per-account lockout (`LOGIN_LOCKOUT_THRESHOLD` failed attempts → `LOGIN_LOCKOUT_MINUTES` lockout).

## 2. Account Isolation & Ownership Enforcement

- Legacy bypasses (`X-User-Id` header trust, `?user_id=` query param trust, and `DEFAULT_DEMO_USER_ID` fallback) have been **removed** from `core/dependencies.py`.
- All private API endpoints fail closed with `401 Unauthorized` when unauthenticated and enforce server-side ownership (`record.user_id == authenticated_user_id`), including:
  - Users (`/api/v1/users/*`) — list/create require `admin`; read/update/delete restricted to self or `admin`.
  - Profiles (`/api/v1/profiles/*`), Resume & Resume Tailoring, Matching, Dashboard, Analytics, Applications & `/{id}` mutations, Application Assistant drafts, Interview Prep, Recruiters & `/{id}` interactions/referrals, Referrals, Reports & downloads, AI Agents/Tasks/Workflows, Developer API Keys & Webhooks, Audit Logs, System metrics/tasks/AI costs.
- Shared public job listings (`GET /api/v1/jobs*`) remain globally readable; `POST /api/v1/jobs/sync` requires authentication.
- Legacy pre-auth users with `password_hash IS NULL` are quarantined (`is_active = FALSE`) during migration and never assigned to new or first-registered accounts.

## 3. CSRF, CORS & Security Headers

- **CSRF:** Double-submit cookie (`csrftoken`) matched with `X-CSRF-Token` header via `hmac.compare_digest` on all cookie-authenticated mutations, plus `Origin` validation against `CORS_ORIGINS`.
- **CORS:** Explicit allowlist (`CORS_ORIGINS`), `allow_credentials=True`, `X-User-Id` removed from allowed headers.
- **Security Headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Content-Security-Policy` on JSON responses, `Strict-Transport-Security` in staging/production, and `Cache-Control: no-store` on auth/download responses.

## 4. File Storage Security

- Resumes stored under `resumes/{user_id}/{uuid}.{ext}` with strict extension, MIME, magic-byte, size (10 MB), and EICAR/PE threat scanning checks.
- Reports stored under `reports/{user_id}/{uuid}.{ext}` with realpath containment checks against directory traversal.
- Downloads always verify authenticated ownership before reading bytes from storage.
- Account deletion removes physical resume and report files owned by the user before cascading DB deletion.

## 5. AI Privacy & External Provider Limitations

- `GEMINI_API_KEY` remains strictly server-side and is never returned to the frontend or logged.
- Prompts only include the minimum context from the **authenticated user's own** records.
- Raw AI response previews were removed from error logs (`backend/core/ai/gemini.py`).
- **External AI limitation:** When AI features are invoked, text sent to Google Gemini (or any configured third-party AI provider) is processed under that provider's API terms, privacy policy, and retention controls. Configure zero-retention / paid enterprise API terms where required by your compliance posture.

## 6. Known Remaining Limitations

1. **In-memory rate limiter & JWT blacklist:** Per-process only when running without Redis. Deploy Redis-backed limiting and rely on DB-backed `user_sessions` revocation for multi-worker production clusters.
2. **SMTP required for live email flows:** Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`, and `FRONTEND_URL` before enabling `REQUIRE_VERIFIED_EMAIL_FOR_LOGIN=true`.
3. **File malware scanning:** `MockCleanMalwareScanner` checks EICAR and embedded PE headers. Replace with ClamAV or a managed scanner for high-assurance production uploads.
4. **Database migrations:** PostgreSQL production migration is provided at `backend/migrations/001_add_auth_and_sessions.sql` alongside the updated Prisma schema; review and run against staging before production rollout.
5. **Cross-subdomain cookie setup:** When frontend and backend are hosted on different origins in production, serve them under the same site (or reverse-proxy `/api/v1` through Next.js/Nginx) so `SameSite=Lax` cookies work seamlessly.
