# RELICUS — COMPREHENSIVE BUG TRACKER & DEFECT LOG

**Audit Date:** December 2024  
**Total Defects Logged:** 6 Issues (2 Critical, 2 High, 2 Medium)

---

## DEFECT MATRIX

| Bug ID | Issue Description | Affected Module | Reproduction Steps | Severity | Suggested Fix | Status |
|---|---|---|---|---|---|---|
| **BUG-001** | Plaintext SMTP Email Passwords in `.env` | Environment / Security | Inspect `.env` file at project root for `EMAIL_PASSWORD` / `SMTP_PASS` | **CRITICAL (P0)** | Remove hardcoded passwords from repo `.env` and supply via environment variables / secret manager | **OPEN** |
| **BUG-002** | Local Windows Gradle `kapt` SQLite Access Denied | Build / Android Native | Run `npx expo run:android` or `./gradlew assembleDebug` on non-admin Windows machine | **HIGH (P1)** | Set `-Dorg.sqlite.tmpdir` to user Temp directory in `gradle.properties` | **OPEN** |
| **BUG-003** | AGP Version Deprecation Warning for SDK 36 | Build / Android Native | Run `./gradlew` build; Gradle outputs warning that AGP 8.2.1 is tested up to compileSdk 34 | **HIGH (P1)** | Upgrade `com.android.tools.build:gradle` from 8.2.1 to 8.4.2 in `android/build.gradle` | **OPEN** |
| **BUG-004** | Cloudinary Unsigned Upload Preset Exposure | Media / API | Inspect `.env` for `VITE_CLOUDINARY_UPLOAD_PRESET=relicus_unsigned` | **MEDIUM (P2)** | Migrate client upload flow to server-signed token requests | **OPEN** |
| **BUG-005** | Broad Storage Permissions Warning in Debug Manifest | Android Manifest | Run `./gradlew assembleDebug`; Gradle logs warning regarding `tools:node="remove"` | **LOW (P3)** | Clean up debug manifest overrides to align with release manifest configuration | **OPEN** |
| **BUG-006** | React Native Hermes Crash (`EventTarget doesn't exist`) in Upstash Redis | Caching / Mobile Runtime | Launch application in Expo Go on Android Emulator; navigate to Coaching tab | **CRITICAL (P0)** | Replace `@upstash/redis` Node import with direct `fetch` REST requests or `@upstash/redis/cloudflare` in `lib/redis.ts` | **OPEN** |

---

## DETAILED DEFECT REPORTS

### BUG-001: Plaintext SMTP Passwords in Version-Controlled Configuration
- **Location:** `.env`
- **Impact:** High risk of email account compromise and spam abuse if repository or `.env` file is leaked.
- **Remediation:** Remove production email passwords from `.env` and pass them securely via environment variables during CI/CD execution or store them in Supabase Vault / KMS.

### BUG-002: KAPT Annotation Processor SQLite Lock File Permission Exception
- **Stack Trace:** `java.nio.file.AccessDeniedException: C:\WINDOWS\sqlite-3.41.2.2-a8293ede-aae6-4f09-8b45-e7249d0328a5-sqlitejdbc.dll.lck`
- **Location:** `android/gradle.properties` / `:expo-updates:kaptDebugKotlin`
- **Impact:** Prevents local native Android APK compilation on Windows standard user accounts.
- **Remediation:** Add `systemProp.org.sqlite.tmpdir=${user.home}/AppData/Local/Temp` to `android/gradle.properties`.

### BUG-006: React Native Hermes Startup Crash on Upstash Redis (`EventTarget doesn't exist`)
- **Stack Trace:** `Uncaught Error: Property 'EventTarget' doesn't exist` at `Subscriber (node_modules/@upstash/redis/nodejs.js)` via `lib/redis.ts` -> `store/coaching.store.ts` -> `app/(tabs)/learning.tsx`.
- **Location:** `lib/redis.ts`
- **Impact:** Causes the mobile app to crash with an unhandled JS exception on startup in React Native / Expo Go on mobile devices because Hermes does not define `global.EventTarget`.
- **Remediation:** In `lib/redis.ts`, avoid importing `@upstash/redis` directly or import `@upstash/redis/cloudflare` / use standard `fetch()` calls to the Upstash REST endpoint (`https://causal-egret-148426.upstash.io`).
