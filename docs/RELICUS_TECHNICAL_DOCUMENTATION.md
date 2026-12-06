# RELICUS — TECHNICAL DOCUMENTATION & SYSTEM ARCHITECTURE

## 1. PLATFORM OVERVIEW

Relicus is a multi-tier, cross-platform coaching, entrance exam preparation, mental wellness, and career navigation platform built using a modern decoupled architecture:

- **Mobile Client (`relicus-native`):** Developed with Expo SDK 51, React Native 0.74.5, NativeWind (Tailwind CSS v4), and Expo Router v3.
- **Admin Portal (`relicus-admin`):** Developed with React 18.3, Vite 6.3, Tailwind CSS v4, and Radix/Shadcn UI components.
- **Backend Infrastructure:** Supabase PostgreSQL 15, PostgREST APIs, Supabase Auth with Row Level Security (RLS), PL/pgSQL triggers, and Upstash Redis REST Caching.

---

## 2. SYSTEM ARCHITECTURE DIAGRAMS

### 2.1 High-Level Architecture
```mermaid
graph TD
    subgraph Mobile Application (React Native / Expo)
        A[Expo Router Navigation] --> B[Zustand Persistent Stores]
        B --> C[Custom SecureStore Chunking Adapter]
        B --> D[Supabase JS Client]
    end

    subgraph Caching & Performance Layer
        D --> E[Upstash Redis REST API]
    end

    subgraph Backend Services (Supabase Cloud)
        D --> F[Supabase Auth Engine]
        D --> G[PostgREST API Engine]
        F --> H[(PostgreSQL 15 Database)]
        G --> H
    end

    subgraph Third-Party External Services
        F --> I[Google OAuth Provider]
        B --> J[Hostinger Email Server SMTP]
        B --> K[Cloudinary CDN]
    end

    subgraph Admin Web Application (Vite / React)
        L[Admin Dashboard UI] --> D
    end
```

### 2.2 User Authentication & Multi-Device Control Flow
```mermaid
sequenceDiagram
    autonumber
    participant Client as Relicus Mobile Client
    participant Auth as Supabase Auth
    participant DB as PostgreSQL Database
    participant Realtime as Supabase Realtime

    Client->>Auth: signInWithPassword(email, password)
    Auth-->>Client: Session JWT + User Metadata
    Client->>DB: rpc('register_current_device', deviceId)
    DB->>DB: Enforce MAX_DEVICES = 2
    alt Devices > 2
        DB->>DB: Evict oldest device session row
        DB-->>Realtime: Trigger DELETE on user_devices
        Realtime-->>Client: Broadcast eviction alert
        Client->>Client: Auto sign-out evicted device
    else Devices <= 2
        DB-->>Client: Device Registered Successfully
    end
```

---

## 3. DATABASE SCHEMA & ENTITY RELATIONSHIP

Relicus utilizes a relational PostgreSQL database schema comprising 48 distinct tables organized across 6 core functional modules:

```mermaid
erDiagram
    PROFILES ||--o{ COACHING_TEST_ATTEMPTS : "has"
    PROFILES ||--o{ COACHING_DOUBTS : "submits"
    PROFILES ||--o{ KNOWNEXT_SAVED_ITEMS : "saves"
    PROFILES ||--o{ MINDFULNESS_JOURNALS : "writes"
    PROFILES ||--o{ MOOD_ENTRIES : "logs"

    COACHING_EXAMS ||--o{ COACHING_SUBJECTS : "contains"
    COACHING_SUBJECTS ||--o{ COACHING_CHAPTERS : "contains"
    COACHING_CHAPTERS ||--o{ COACHING_VIDEOS : "has"
    COACHING_CHAPTERS ||--o{ COACHING_NOTES : "has"

    SKILLS_COURSES ||--o{ SKILLS_MODULES : "contains"
    SKILLS_MODULES ||--o{ SKILLS_LESSONS : "has"
```

---

## 4. ENVIRONMENT & BUILD CONFIGURATION

### Native Android Build Parameters (`android/app/build.gradle` & `app.json`)
- **Package Name:** `com.relicus.com`
- **Version Name:** `1.2.8`
- **Version Code:** `13`
- **minSdkVersion:** `24` (Meets Google Play Automatic Protection requirements)
- **compileSdkVersion / targetSdkVersion:** `36`
- **EAS Project ID:** `c59eb08e-e797-477f-be12-053d925dbab5`
- **Build Output Format:** `app-bundle` (.aab)

---

## 5. DEVELOPER & DEVOPS RUNBOOK

### Local Development Commands:
```bash
# Start Metro bundler for mobile
npm start

# Run TypeScript compilation audit
npm run check:ts

# Run production readiness audit
npm run check:readiness

# Run live Supabase security & RLS audit
node scripts/verify-rls-security-posture.cjs
```

### Windows Build Note (KAPT SQLite Permissions):
When compiling local native Android builds on Windows, Java kapt may attempt to write `sqlitejdbc.dll.lck` to `C:\WINDOWS`. To fix:
```powershell
$env:JAVA_TOOL_OPTIONS="-Dorg.sqlite.tmpdir=$env:LOCALAPPDATA\Temp"
./android/gradlew.bat assembleDebug
```
