# RELICUS — SIMPLE ISSUE & SOLUTION GUIDE

This document summarizes all identified issues across the Relicus audit reports and provides brief, simple solutions for each.

---

## 1. CRITICAL ISSUES (FIX FIRST)

### 🔴 Issue 1: App crashes on mobile with `EventTarget doesn't exist`
- **Problem:** The Upstash Redis package relies on `EventTarget`, which is not available in React Native (Hermes engine).
- **File:** `lib/redis.ts`
- **Simple Solution:** Replace `@upstash/redis` import in `lib/redis.ts` with direct `fetch()` HTTP calls to the Upstash REST URL.

### 🔴 Issue 2: Plaintext email password saved in `.env`
- **Problem:** The password for `info@relicus.in` is written in plain text inside `.env`.
- **File:** `.env`
- **Simple Solution:** Delete `EMAIL_PASSWORD` and `SMTP_PASS` from `.env`. Set them securely in your deployment server or Supabase secrets.

---

## 2. HIGH PRIORITY ISSUES

### 🟠 Issue 3: Windows build fails during local Android compilation
- **Problem:** Gradle tries to write a temporary lock file to `C:\WINDOWS\`, causing an `AccessDeniedException`.
- **File:** `android/gradle.properties`
- **Simple Solution:** Add this single line to `android/gradle.properties`:
  ```properties
  systemProp.org.sqlite.tmpdir=${user.home}/AppData/Local/Temp
  ```

### 3. Issue 4: Android Gradle Plugin (AGP) version warning
- **Problem:** AGP version `8.2.1` is outdated for Android SDK 36.
- **File:** `android/build.gradle`
- **Simple Solution:** Upgrade AGP version from `8.2.1` to `8.4.2` in `android/build.gradle`.

---

## 3. MEDIUM & LOW PRIORITY ISSUES

### 🟡 Issue 5: Unsigned Cloudinary media upload preset
- **Problem:** Unsigned upload presets allow anyone to upload files to Cloudinary.
- **File:** `.env`
- **Simple Solution:** Use server-signed upload tokens or Supabase Storage buckets for user uploads.

### 🟢 Issue 6: Debug manifest storage permission warnings
- **Problem:** Extra debug permission overrides cause build warnings.
- **File:** `android/app/src/debug/AndroidManifest.xml`
- **Simple Solution:** Remove unused `tools:node="remove"` lines from `src/debug/AndroidManifest.xml`.
