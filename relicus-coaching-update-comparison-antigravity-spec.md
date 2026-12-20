# Relicus Entrance Coaching — Current vs. New Update Spec (Antigravity Guide)

> **Purpose:** Side-by-side comparison of the **current working flow** and the **requested new update**, structured specifically so **Antigravity** can analyze the codebase first, ask clarifying questions before making any edits, and preserve all existing working functionalities.

---

## 1. Execution Rules for Antigravity (Read First)

Before writing or modifying any code:

1. **Analyze First, Code Second:** Inspect the existing frontend (mobile app), backend APIs, database schema, and Web Admin Console related to the Entrance Coaching module. Map out every file affected.
2. **Do Not Break Existing Working Features:** Keep the following untouched unless a migration is strictly required:
   * Screenshot/screen-recording protection & student watermark on Video Player, PDF Reader, Practice/Test screens, and Preparation Hub.
   * Course Access & Admin Approval workflow (Demo vs. Full Access, `Pending Admin Approval`, direct enrollment, category-level locks).
   * Video watch tracking (`80%` auto-mark watched / manual `Mark Watched` pill).
   * **Mock Tests** (unlimited retakes, custom timer, optional proctoring) & **Mega Exams** (single attempt, scheduled window, proctoring rules + 3-strike auto-submit, Special Access permissions, email/in-app alerts).
   * **Live Classes**, **Announcements**, **Doubts Desk**, **Analytics**, and **Rate Exam** reviews.
   * **Web Admin Console** (Excel/CSV bulk upload, PDF 2MB limit, God Mode user management).
3. **Stop & Ask Before Changing Ambiguous Areas:** If any requirement conflicts with existing data structures or needs a product decision, **ask the user the clarifying questions in Section 5** and wait for confirmation before modifying code.

---

## 2. Side-by-Side Comparison: Current Flow vs. New Update

| Area | Current Flow | Requested New Update | Impact on Existing Features |
| :--- | :--- | :--- | :--- |
| **Opening / Exam Info Page (`Start Preparation`)** | All students (including enrolled ones) tap an Exam → land on the **Exam Info Page** (Details, Dates, Eligibility, Difficulty, 2×2 Modules grid, `Rate Exam`, `Start Preparation` button). | **Enrolled students bypass the Exam Info / "Start Preparation" page** and go straight to the course **Chapters** list. New/unenrolled students still see a minimal Exam Info page with Demo / Request Access options. | Preserve Exam Info data & `Rate Exam` action so non-enrolled users (and anyone intentionally viewing info) still have access. |
| **Opening Page Content Density** | Exam Info & Preparation Hub Overview contain multiple cards, banners, and dense text. | Make opening pages **minimal** (clean, uncluttered like the website). Keep a **configurable Add option** so extra notices/cards/items can be added later without code changes. | Keep existing Announcements / Overview data intact; simplify default display rather than deleting backend fields. |
| **Subject Layer** | Inside the Preparation Hub, students switch **Subjects** at the top (e.g., Physics, Chemistry, Psychology) before viewing chapters. | **Remove the Subject layer** for courses like CUET PG Psychology; start directly with a vertical top-to-bottom list of **Chapters**. | Existing courses that rely on multiple subjects should be checked before removing the DB field (see Q1 in Section 5). |
| **Inside a Chapter** | Expanding a chapter reveals inline items: Videos, PDF Revision Notes, and a `Practice` button. | Tapping a **Chapter** opens a dedicated **Chapter Screen**:<br>• **Top:** Vertical top-to-bottom list of **Topics** (e.g., *Introduction*, *Schools of Thoughts*, *Major Theories*, *Major Applications*).<br>• **Bottom (after last topic):** **3 side-by-side boxes**: **Videos**, **Study Materials**, **Tests**. | Tapping **Videos** opens all videos in that chapter; **Study Materials** opens all study materials in that chapter; **Tests** opens all tests in that chapter. |
| **Multiple Content Items (`+` Add)** | Admin can add Videos, PDF Notes (2 MB), and Practice Questions inside a chapter. | Explicitly support **`+` Add controls** for **multiple Videos** (name + description), **multiple Study Materials**, and **multiple Tests** (topic-wise, whole chapter, or custom order) per chapter. | Reuse existing Video Player (watermark + demo lock), PDF Reader (watermark + 2 MB limit), and upload pipelines. |
| **Chapter / Small Test Behavior** | Chapter `Practice` button opens a self-paced page where tapping A/B/C/D shows **instant right/wrong feedback & floating explanations** (with Retry/Reset). | **Unified Test Pattern:** Small/chapter tests must follow the **exact same flow as Mock Tests & Mega Exams** — **show answers and explanations only after final submission**. | Do not break Mock Tests or Mega Exams; reuse the shared Test Arena + Result/Solution review screen. |
| **Timers on Tests** | Mock Tests & Mega Exams have countdown timers (auto-submit at `00:00`). Chapter `Practice` tests have no timer. | **Every test must have a countdown timer**, copied from the existing Mock/Mega Exam timer engine, with a **configurable duration** per test (e.g., 10 or 20 min for 10 questions). | Reuse existing timer component and auto-submit logic. |
| **Mega Exams & Mock Tests** | Separate tabs inside the Preparation Hub (`Mock Tests`, `Mega Exams`). | **Keep intact** as a separate exam area alongside chapter-level tests. | Zero regression allowed. |

---

## 3. Target Student Journey (New Update)

```mermaid
flowchart TD
    A["Student Opens Relicus App"] --> B["Taps 'Entrance Coaching' / Exam Category"]
    B --> C{"Does student already have Full Access?"}

    C -- "No (New / Unenrolled)" --> D["Minimal Exam Info Page (Demo + Request Access + Rate Exam)"]
    D --> E["Explore Free Demo OR Request Full Course Access"]
    E --> F["Enters Minimal Hub (Demo Mode)"]

    C -- "Yes (Enrolled / Approved)" --> G["Bypass 'Start Preparation' Landing Page"]
    G --> H["Opens Directly to Chapters List (Top-to-Bottom)"]

    H --> I["Student Taps a Chapter"]
    I --> J["Chapter Screen"]
    J --> K["Top: Topics List (Top-to-Bottom)"]
    J --> L["Bottom: 3 Side-by-Side Boxes"]

    L -- "Videos" --> V["All Videos in Chapter (Name + Description + Protected Player)"]
    L -- "Study Materials" --> SM["All Study Materials in Chapter (Protected PDF Reader)"]
    L -- "Tests" --> T["All Chapter Tests (Topic-wise / Chapter / Custom)"]

    T --> Arena["Unified Test Arena (Countdown Timer + Question Palette)"]
    Arena --> Submit["Final Submission or Timer 00:00 Auto-Submit"]
    Submit --> Result["Results Screen: Score, Correct/Wrong/Skipped & Explanations"]

    H -. "Standalone Exam Tabs (Kept Intact)" .-> Exams["Mock Tests & Mega Exams (Same Unified Pattern)"]
```

---

## 4. Implementation Checklist (Phased & Safe)

* \[ \] **Phase 1 — Codebase Audit:** Identify all mobile screens, API endpoints, and Admin Console forms for Categories, Exams, Subjects, Chapters, Videos, PDFs, Practice Questions, Mock Tests, and Mega Exams.
* \[ \] **Phase 2 — Routing & Minimal Opening Page:**
  * Add access-state route guard: if `hasFullAccess === true`, route directly to the Chapters List instead of the Exam Info / `Start Preparation` screen.
  * Streamline the opening page layout and add a configurable slot for adding announcements/items later.
* \[ \] **Phase 3 — Chapters, Topics & 3-Box Detail Screen:**
  * Hide/flatten the Subject switcher for single-subject/chapter-first courses while keeping existing data safe.
  * Add `Topics` list (top-to-bottom) and 3 side-by-side boxes (`Videos`, `Study Materials`, `Tests`) inside each Chapter screen.
  * Wire each box to its dedicated chapter list screen (`All Videos`, `All Study Materials`, `All Tests`).
* \[ \] **Phase 4 — Unified Timed Test Engine:**
  * Add a `durationMinutes` field to chapter/small tests in both backend and Admin Console.
  * Route chapter/small tests through the existing **Test Arena + Results/Explanations** flow (disable immediate per-question answer reveal).
* \[ \] **Phase 5 — Admin Console `+` Controls:**
  * Ensure admins can add multiple **Videos** (with name & description), multiple **Study Materials**, and multiple **Tests** per chapter without breaking Excel/CSV bulk upload.
* \[ \] **Phase 6 — Regression Check:** Verify Free Demo video lock, watermarks, screenshot blocking, Mega Exam proctoring & 3-strike auto-submit, Special Access windows, Live Classes, Doubts Desk, Analytics, and Admin approvals still work.

---

## 5. Questions to Clarify Before Antigravity Makes Changes

Please answer these before modifying the codebase:

1. **Subject Layer Scope:** Should the `Subject` layer be removed for **all exams** in the app (including JEE/NEET if they have Physics/Chemistry/Biology), or only **hidden/skipped when an exam has 1 subject** (like CUET PG Psychology)?
2. **Enrolled Access to Exam Info & Rate Exam:** Since enrolled students skip the `Start Preparation` / Exam Info page, where should they go if they still want to **Rate the Exam**, see the **Target Date**, or check **Live Classes / Doubts Desk / Analytics**?
3. **Chapter Test Retakes & Proctoring:** For chapter-level/small tests using the unified post-submission flow:
   * Should students be allowed **unlimited retakes** (like Mock Tests), or only **1 attempt** (like Mega Exams)?
   * Should **proctoring (3-strike app-switch auto-submit)** be **Off** by default for chapter tests?
4. **Existing Practice Questions:** Should existing chapter `Practice` questions automatically convert into a **single chapter test** with a default timer (e.g., 1 minute per question), or remain separate?
5. **Topics Data:** Are **Topics** purely display labels (top-to-bottom text list inside a chapter), or should Admins also be able to add/reorder/link specific tests to individual topics?
6. **Configurable Add Option on Opening Page:** What kind of items does the client want to add to the opening page later (e.g., text announcements, banners, quick-link buttons, or custom cards)?