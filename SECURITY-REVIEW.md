# Server Security Review

**Review date:** 2026-12-06

**Overall rating:** Moderate

## Scope and summary

The review covered the server-side implementation, including authentication routes, controllers, middleware, services, models, validators, utilities, database configuration, and server configuration. One medium-severity issue was identified.

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟡 MEDIUM | [server/services/auth/refresh.service.js](server/services/auth/refresh.service.js#L39-L47) | 39-47, 71-75 | Refresh-token replay revocation can race with token rotation, allowing a replacement refresh token created after reuse revocation to remain active. | 8/10 |

## Finding

### 1. Refresh-token replay revocation race

When two requests use the same refresh token concurrently, one request can consume the token while the other detects its reuse and revokes currently active tokens. Because creating the replacement token happens later and outside an atomic transaction with that revocation, the first request can create a new active token after the revocation completes. That replacement remains usable.

**Recommendation:** Make rotation and reuse-triggered revocation atomic. A transaction combined with a session-family identifier can ensure that a replacement created during a replay race is also revoked.

## Protections observed

- Helmet security headers.
- CORS configured with an environment-supplied allowed origin.
- Origin and CSRF checks on state-changing authentication routes.
- Zod request validation.
- bcrypt password hashing.
- Short-lived JWT access tokens.
- Cryptographically random refresh tokens stored as hashes, with rotation.
- HttpOnly authentication cookies.

## Assessment limits

The repository does not show authenticated application/data routes or JWT-verification middleware in use, so authorization for those resources could not be assessed. Deployment secrets and settings, TLS/proxy configuration, and MongoDB access controls also could not be verified from the repository.
