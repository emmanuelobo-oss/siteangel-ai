# SiteAngel-AI Auth Module

A production-oriented NestJS authentication foundation for the SiteAngel-AI hybrid SaaS platform.

## Included

- Email/password registration
- Atomic creation of the user's initial organization and OWNER membership
- Argon2id password hashing
- JWT access tokens
- Opaque, rotating refresh tokens
- Refresh-token reuse detection and family revocation
- Logout from one session or every session
- Email verification
- Forgot/reset password
- Authenticated password change
- `/auth/me`
- Prisma/PostgreSQL models and migration
- DTO validation, Swagger, Helmet, CORS, and a starter unit test

## Security design

Access tokens are short-lived JWTs. Refresh tokens are random opaque values; only SHA-256 hashes are stored in PostgreSQL. Every refresh rotates the token. Reuse of a revoked token revokes the entire token family. Email-verification and password-reset tokens are also opaque, hashed, expiring, and single-use.

The development `MailService` logs links instead of sending email. Replace it with SES, Postmark, Resend, SendGrid, or your SMTP provider before production.

## Requirements

- Node.js 20.9+ or Node.js 22.11+
- PostgreSQL 14+
- An existing SiteAngel database containing `users`, `organizations`, and `organization_members`, or permission to create a fresh database from `prisma/schema.prisma`

## Install

```bash
npm install
cp .env.example .env
```

Set a strong secret:

```bash
openssl rand -base64 48
```

Place the result in `JWT_ACCESS_SECRET`.

## Database setup

### Fresh database

```bash
npx prisma generate
npx prisma migrate dev --name initial_auth
```

### Existing database from the earlier SiteAngel schema

Review and run:

```text
prisma/migrations/20260711_auth_module/migration.sql
```

Then generate Prisma Client:

```bash
npx prisma generate
```

The migration converts lowercase text roles/statuses into PostgreSQL enums and adds authentication session/token tables. Back up the database before applying it.

## Run

```bash
npm run start:dev
```

- API base: `http://localhost:3001/api/v1`
- Swagger: `http://localhost:3001/docs`

## Endpoints

| Method | Endpoint | Authentication |
|---|---|---|
| POST | `/api/v1/auth/register` | Public |
| POST | `/api/v1/auth/login` | Public |
| POST | `/api/v1/auth/refresh` | Refresh token |
| POST | `/api/v1/auth/logout` | Refresh token |
| POST | `/api/v1/auth/logout-all` | Bearer token |
| POST | `/api/v1/auth/verify-email` | Public token |
| POST | `/api/v1/auth/resend-verification` | Public |
| POST | `/api/v1/auth/forgot-password` | Public |
| POST | `/api/v1/auth/reset-password` | Public token |
| POST | `/api/v1/auth/change-password` | Bearer token |
| GET | `/api/v1/auth/me` | Bearer token |

## Example registration

```bash
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{
    "firstName": "Christian",
    "lastName": "Admin",
    "email": "admin@example.com",
    "password": "Change-this-password1!",
    "organizationName": "SiteAngel-AI"
  }'
```

## Frontend token handling

The API currently returns both tokens in JSON so it works with mobile clients, CLI tools, and the Next.js dashboard. For the browser dashboard, the recommended next refinement is to have the backend set the refresh token as a `Secure`, `HttpOnly`, `SameSite=Lax` cookie and keep the access token in memory. Add CSRF protection if cross-site cookie behavior is enabled.

## Production checklist

1. Replace the development mail logger.
2. Add route-level rate limiting at NestJS or the API gateway, especially for login, registration, refresh, and password-reset routes.
3. Add CAPTCHA or risk-based challenges after repeated failures.
4. Record authentication events in `activity_logs`.
5. Add Redis-backed login attempt tracking and temporary account/IP throttling.
6. Store production secrets in a secrets manager.
7. Configure reverse-proxy trust so client IP addresses are accurate.
8. Add integration tests against an isolated PostgreSQL database.
9. Add scheduled deletion of expired tokens and old revoked sessions.
10. Consider MFA/passkeys in the next auth release.

## Integrating into the main backend

Copy these directories into the NestJS backend:

```text
src/modules/auth
src/modules/users
src/modules/mail
src/database
src/common/decorators
src/common/guards
src/config/env.validation.ts
```

Import `DatabaseModule` and `AuthModule` in the root `AppModule`, and merge the Prisma models into the main SiteAngel Prisma schema.
