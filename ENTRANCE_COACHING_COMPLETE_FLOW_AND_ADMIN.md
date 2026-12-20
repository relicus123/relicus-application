# Relicus Entrance Coaching Module — Complete System Flow, Pages & Admin Guide

> **Scope:** Complete technical and functional breakdown of the **Entrance Coaching Module** across the **Mobile/Web Student App** (Expo / React Native), **Relicus Admin Console** (React / Vite), **Supabase Database & RLS**, **Edge Functions**, and **Media/Cache Services**.

---

## 1. High-Level Architecture & Tech Stack

| Layer | Technology / Service | Purpose in Entrance Coaching |
| :--- | :--- | :--- |
| **Student App** | Expo Router + React Native + NativeWind (`app/`) | Category/exam discovery, Exam Info, Preparation Hub, Practice, Proctored Mock/Mega Tests, Video/PDF DRM viewers |
| **Client State & Cache** | Zustand + `AsyncStorage` (`store/coaching.store.ts`, `store/notifications.store.ts`) | Persisted exam catalog, enrollments, category access, watched video IDs, offline doubt queue (`coaching_offline_queue`), test timers |
| **Server Cache (Optional)** | Upstash Redis REST (`lib/redis.ts`) | Server-side cache for `coaching:categories_and_exams` (TTL 3600s) when `UPSTASH_REDIS_REST_URL` & token exist |
| **Admin Console** | React + Vite (`relicus-admin/`) | Category/Exam CRUD, Syllabus Builder, Mock & Mega Test Builder, Bulk Excel Import, Live Classes, Announcements, Doubt Desk, Enrollments, Category Access, User God Mode |
| **Database & Auth** | Supabase PostgreSQL + Auth + Realtime + RLS | All `coaching_*` tables, server-side test scoring RPC/trigger, atomic streak RPC, Realtime updates for doubts/announcements/live classes |
| **Media CDN** | Cloudinary (`relicus-admin/src/app/services/cloudinaryService.ts`) | Hosts uploaded PDFs (`relicus/notes`, `< 2 MB`) and question/thumbnail images (`relicus/images`) |
| **Email & User Ops** | Supabase Edge Functions (`send-email`, `admin-users`) | Automated Mega Test announcement emails via SMTP/Nodemailer (`send-email`) and admin user creation/password reset/deletion (`admin-users`) |

---

## 2. All Pages, Routes & Modals in the Coaching Module

### A. Student App Pages & Modals

| Screen / Component | Route / File Path | Purpose |
| :--- | :--- | :--- |
| **Home Tab (Entry)** | `/(tabs)/home` ([home.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/app/(tabs)/home.tsx)) | "Entrance Coaching" service card & "See All" services sheet route to `/(tabs)/learning` |
| **Entrance Coaching Landing (Categories & Exams)** | `/(tabs)/learning` ([learning.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/app/(tabs)/learning.tsx)) | Lists all visible exam categories (accordions), access badges (`Unlocked 🔓` / `Demo 🎬`), search bar, and exam cards |
| **Exam Info & Enrollment Gate** | `/coaching/exam-info` ([exam-info.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/app/coaching/exam-info.tsx)) | Exam overview, eligibility, syllabus highlights, exam pattern, career scope, difficulty rating, enrollment status banner, review modal, and "Start Preparation" / "Explore & Watch Free Demo" / "Request Full Course Access" CTAs |
| **Preparation Hub (Main Dashboard)** | `/coaching/dashboard` ([dashboard.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/app/coaching/dashboard.tsx)) | Central 7-tab workspace: **Overview**, **Chapters**, **Live**, **Mock Tests**, **Mega Exams**, **Doubts Desk**, **Analytics**, plus Subject/Stream selector & Free Preview banner |
| **Chapter Practice & PYQs** | `/coaching/practice` ([practice.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/app/coaching/practice.tsx)) | Interactive chapter-level MCQ practice with instant answer reveal, explanation, image support, per-question retry, and reset |
| **Mock / Mega Test Arena & Result Screen** | `/coaching/test` ([test.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/app/coaching/test.tsx)) | Timed test engine (with optional Proctoring 3-strike monitor), question palette, server-scored submission, and post-test solution review |
| **Protected Video Player Modal** | [CoachingVideoPlayerModal.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/components/coaching/CoachingVideoPlayerModal.tsx) | In-app YouTube (`react-native-youtube-iframe`) / MP4 (`WebView` / HTML5) player with anti-screenshot protection, dynamic student watermark, 80% auto-watched tracking, and Free Demo CTA |
| **Protected PDF Reader Modal** | [CoachingPDFViewerModal.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/components/coaching/CoachingPDFViewerModal.tsx) | In-app PDF viewer (PDF.js via WebView on Android, WKWebView on iOS, `<iframe>` on Web) with anti-screenshot protection, floating watermark, reload, and external reader button |
| **Notifications Inbox** | `/(tabs)/notifications` ([notifications.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/app/(tabs)/notifications.tsx)) | Shows `coaching_notifications` & `coaching_announcements`; clicking exam/announcement/doubt notifications routes to `/coaching/dashboard` |

### B. Admin Console Pages & Sub-Views

| Screen / View | Route / File Path | Purpose |
| :--- | :--- | :--- |
| **Admin Login** | `/admin/login` ([AdminLogin.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/relicus-admin/src/app/screens/Admin/AdminLogin.tsx)) | Email + password login; checks `profiles.role === 'admin'` |
| **Admin Overview** | `/admin` ([AdminOverview.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/relicus-admin/src/app/screens/Admin/AdminOverview.tsx)) | Live counts for exams & mock tests (`coaching_exams`, `coaching_mock_tests`) + navigation card to `/admin/coaching` and `/admin/users` |
| **Entrance Coaching Manager** | `/admin/coaching` ([CoachingManager.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/relicus-admin/src/app/screens/Admin/CoachingManager.tsx)) | Full coaching CMS with 3 view modes (`exam`, `categories`, `add-exam`) and 8 exam tabs (`info`, `syllabus`, `mocktests`, `live`, `announcements`, `feedbacks`, `doubts`, `enrollments`) + 5 modals |
| **Categories View** | [CategoriesView.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/relicus-admin/src/app/screens/Admin/coaching/CategoriesView.tsx) | Create, edit, and delete `coaching_exam_categories` |
| **Exam Create / Edit View** | [ExamFormView.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/relicus-admin/src/app/screens/Admin/coaching/ExamFormView.tsx) | Create new exams (`add-exam`) or edit existing exam metadata (`info` tab) |
| **Syllabus & Chapters Tab** | [SyllabusTab.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/relicus-admin/src/app/screens/Admin/coaching/SyllabusTab.tsx) | 3-column builder: Subjects (reorder/CRUD) → Chapters (reorder/CRUD) → Videos, Revision Notes (PDF), Practice Questions & Bulk Excel import |
| **Mock Tests Tab** | [MockTestsTab.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/relicus-admin/src/app/screens/Admin/coaching/MockTestsTab.tsx) | Create/Edit/Delete Practice Mock Tests & Scheduled Mega Exams, manage questions, download Excel template, bulk import, open Exceptions & Email Blast modals |
| **Live & Announcements Tabs** | [LiveAndAnnouncementsTabs.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/relicus-admin/src/app/screens/Admin/coaching/LiveAndAnnouncementsTabs.tsx) | Schedule/edit/delete live classes and publish/edit/delete exam announcements |
| **Feedbacks, Doubts & Enrollments Tabs** | [CommunityAndEnrollmentsTabs.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/relicus-admin/src/app/screens/Admin/coaching/CommunityAndEnrollmentsTabs.tsx) | View star reviews, answer/resolve student doubts, approve/reject course enrollments, launch Direct Enroll & Category Access modals |
| **Coaching Modals** | [CoachingModals.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/relicus-admin/src/app/screens/Admin/coaching/CoachingModals.tsx) | `BulkExcelModal`, `DirectEnrollModal`, `MegaTestExceptionsModal`, `EmailBlastModal`, `CategoryAccessModal` |
| **Users (God Mode) Manager** | `/admin/users` ([UsersManager.tsx](file:///c:/Users/Mahajan/Desktop/relicus%20app/relicus-admin/src/app/screens/Admin/UsersManager.tsx)) | Cross-module user directory: inspect coaching test attempts & category access, toggle Coaching Category Access per user, promote/demote roles, suspend/delete users |

---

## 3. Complete Student Flow (Step-by-Step, Click-by-Click)

### Step 1: Entering the Coaching Module
1. **From Home (`/(tabs)/home`) or Bottom Tab Bar (`Coaching` tab):**
   - Clicking the **"Entrance Coaching"** card on Home, **"Start Learning"** in the "See All" modal, or the **Coaching** tab in the bottom navigation bar routes the user to `/(tabs)/learning`.
2. **On Coaching Landing (`/(tabs)/learning`):**
   - On screen focus (`useFocusEffect`), `fetchCategoriesAndExams(false)` and `fetchUserCategoryAccess(false)` run.
   - Categories are fetched ordered by `sequence_number` (excluding dummy IDs `dfssdf` and `sdfa`). Categories with **0 matching exams** are hidden (`visibleCategories`).
   - **Search Bar** (shown only when `exams.length > 1`): Typing filters `exams` by `full_name`, `id`, or `tagline` in real time. Clicking `X` clears the search.
   - **Category Accordion Header:**
     - Displays category icon, title, course count badge (`N Course(s)`), and access badge:
       - **`Unlocked 🔓`** if `currentUser.role === 'admin'` OR `category.id` is in `userAllowedCategoryIds` (`coaching_category_access` with `status = 'active'`).
       - **`Demo 🎬`** otherwise.
     - **Click Category Header:** Toggles collapse/expand state (`collapsedCategories[category.id]`).
   - **Click Exam Card:**
     - Calls `setSelectedExam(exam.id)` (persists selection in store & upserts `coaching_profiles` in Supabase).
     - Navigates to `/coaching/exam-info?examType=<exam.id>`.
   - **Pull-to-Refresh:** Calls `fetchCategoriesAndExams(true)` and `fetchUserCategoryAccess(true)`.

---

### Step 2: Exam Info & Enrollment Gate (`/coaching/exam-info`)
1. **On Focus:**
   - Fetches `userEnrollments[examType]` (`coaching_enrollments`) and `userAllowedCategoryIds` (`coaching_category_access`), and fetches exam row from `coaching_exams` if not already cached.
2. **Access Calculation (`hasAccess`):**
   - `hasAccess = isAdmin || hasCategoryAccess || enrollmentStatus === 'active'`.
   - Displays one of 4 banners:
     - **Green (`Enrolled Student • Full Access Granted`)** when `hasAccess === true`.
     - **Amber (`Access Request Pending Admin Approval`)** when `enrollmentStatus === 'pending'`.
     - **Rose (`Access Request Declined`)** when `enrollmentStatus === 'rejected'`.
     - **Sky (`Course Access Approval Required`)** when `enrollmentStatus === 'none'`.
3. **Exam Content Displayed:**
   - Top Hero: Exam ID badge, `Target: <next_exam_date>`, Title (`toTitleCase`), clean single-sentence Tagline, and 5-star Difficulty Index (`difficulty_level`).
   - Cards: **About the Exam**, **Preparation Modules Included** (static 2×2 showcase: Video Lessons, Mock Tests, Revision Notes, Doubt Desk), **Eligibility Criteria**, **Syllabus Highlights**, **Exam Pattern** (rendered if `exam.pattern` array exists), and **Career Scope & Opportunities**.
4. **Click Actions on Exam Info:**
   - **Back Button / Android Hardware Back:** Closes Review Modal if open; otherwise goes back (or replaces with `/(tabs)/learning`).
   - **Click `Rate Exam` (Top Right):** Opens **Rate & Review Modal**:
     - Select 1–5 stars, type optional review text (defaults to `"Great curriculum and study resources!"` if empty), click **Submit Review** → inserts into `coaching_exam_feedbacks` → shows thank-you alert and closes modal.
   - **Bottom Docked CTA Bar:**
     - If `hasAccess === true`:
       - **Click `Start Preparation`** → navigates to `/coaching/dashboard?examType=<exam.id>`.
     - If `hasAccess === false`:
       - **Click `Explore & Watch Free Demo 🎬`** → navigates to `/coaching/dashboard?examType=<exam.id>` (in Free Preview Mode).
       - If `enrollmentStatus === 'none'` or `'rejected'`:
         - **Click `Request Full Course Access 🚀` / `Re-request Full Course Access 🔄`** → calls `requestCourseEnrollment()` → inserts row in `coaching_enrollments` with `status: 'pending'` (note: if an existing row already exists for `(user_id, exam_id)`, it returns that existing status; see *Known Edge Cases* in Section 6).

---

### Step 3: Preparation Hub (`/coaching/dashboard`)

#### Initialization, Security & Header
- **Screen Capture Protection:** `useSafePreventScreenCapture("coaching_preparation_hub")` blocks screenshots/screen recording on native iOS/Android; `addScreenshotListenerSafe` pops a security policy alert if triggered.
- **Data Load:** Runs `fetchExamDashboard(examType)`, `fetchCoachingData()`, `fetchUserEnrollment(examType)`, `fetchUserCategoryAccess()`, and `fetchStudentExceptions()`.
- **Offline Fallback:** If DB subjects or mock tests are empty, falls back to local static datasets via `getExamDataset(examType)` (`app/coaching/data/*`).
- **Realtime Subscriptions:** Subscribes to `postgres_changes` on:
  - `coaching_announcements` (`exam_id = examType`) → refreshes dashboard.
  - `coaching_live_classes` (`exam_id = examType`) → refreshes dashboard.
  - `coaching_doubts` (`user_id = currentUser.id`) → shows local notification (`"🎓 Faculty Mentor Replied to Your Doubt"`) when a mentor/admin/faculty reply arrives and refreshes coaching data.
- **Header Controls:**
  - **Back Button / Hardware Back:** Closes PDF modal → Video modal → Locked modal → or navigates back.
  - **Streak Pill:** Displays `Streak: N days 🔥` (computed from `coaching_profiles`).
  - **Subject / Stream Horizontal Selector:** Switching a subject sets `selectedSubjectId` and fetches chapters (`fetchChapters(subjectId)`).
  - **Free Preview Banner (if `!hasAccess`):** Shows `"Free Preview Mode 🎓"` with **`Request Access 🚀`** button (or **`Pending ⏳`** badge).

#### Tab-by-Tab Flows in Preparation Hub

1. **Tab 1: `Overview`**
   - **Faculty Announcements Card** (shown if `announcements.length > 0`): Lists announcements newest-first.
   - **Syllabus Coverage Card:** Computes average watched percentage across all chapters of the active subject (`computedProgress = watchedVideos / totalVideos * 100`).
     - Clicking **`Open <Subject> Chapters`** switches to the `Chapters` tab.
   - **2×2 Quick Action Grid:**
     - `Chapters` → switches to `Chapters` tab.
     - `Mock Tests` → switches to `Mock Tests` tab.
     - `Revision Notes` → switches to `Chapters` tab.
     - `Doubt Desk` → switches to `Doubts Desk` tab.
   - **Daily Study Goals Card:** Displays static reminders tailored to `activeSubjectName`.

2. **Tab 2: `Chapters`**
   - Lists chapters for the selected subject sorted by `order_index`, each showing `% Done` badge and counts (`X v • Y n • Z q`).
   - **Click `Study Materials & Questions`:** Expands/collapses that chapter accordion (`expandedChapterId`).
   - Inside an expanded chapter:
     - **Video Lessons:**
       - Shows thumbnail (custom `thumbnail_url`, auto-extracted YouTube `hqdefault.jpg`, Google Drive thumbnail, or gradient fallback), duration, watch status button, and `Play` / `Unlock` pill.
       - **Free Demo Rule:** One lecture per subject's chapter list is unlocked for free (`video.is_free_preview === true`, or fallback to the first video of the first chapter). Unenrolled users see `Free Demo` badge on that video and `Lock` icon on all others.
       - **Click Video Card:**
         - If locked (`!hasAccess && !isFree`): Opens **Unlock Full Course Modal** (`lockedModalVisible`).
         - If unlocked: Opens **`CoachingVideoPlayerModal`**.
       - **Click `Watched` / `Mark Watched` pill:** Stops propagation and calls `toggleVideoWatched(video.id)` (persists in `coaching_user_video_progress` and updates chapter `% Done`).
     - **Revision Notes & PDFs:**
       - **Click Note Card (`Open 📥`):**
         - If `!hasAccess`: Opens **Unlock Full Course Modal**.
         - If `hasAccess`: Opens **`CoachingPDFViewerModal`**.
     - **Practice Questions & PYQs:**
       - **Click `Practice 📝` Card:**
         - If `!hasAccess`: Opens **Unlock Full Course Modal**.
         - If `hasAccess`: Navigates to `/coaching/practice?chapterId=...&chapterName=...&examType=...`.

3. **Tab 3: `Live`**
   - Lists live classes for `examType` showing active subject label, topic, scheduled date/time, and action button.
   - **Click `🔴 Join Live` / `View Stream`:**
     - If `!hasAccess`: Opens **Unlock Full Course Modal**.
     - If `hasAccess`: Opens `cls.url` via `Linking.openURL()` (or alerts if URL is empty).

4. **Tab 4: `Mock Tests` & Tab 5: `Mega Exams`** (paired with a segmented toggle at the top)
   - **`Mock Tests` (`practiceMockTests`):**
     - Filters out Mega tests (`test_type === 'mega'` or `attempt_type === 'once'` with schedule).
     - Filters by subject: shows tests with `subject_id === null` (All Subjects) OR `subject_id === selectedSubjectId`.
     - Shows duration, question count, `Self-Paced`, and latest score if previously attempted.
     - **Click `Start Test` / `Retake Test 🔄`:**
       - If `!hasAccess`: Opens **Unlock Full Course Modal**.
       - If `questionCount === 0`: Alerts `"No Questions Added"`.
       - Otherwise navigates to `/coaching/test` (`attemptType: 'multiple'`, `viewOnly: '0'`).
   - **`Mega Exams` (`megaTestsList`):**
     - Evaluates status via `getMegaTestAccessStatus(test)`:
       - `completed`: Already attempted (`hasAttemptedTest(test.id)`) → Button shows **`View Results 📊`** (`viewOnly: '1'`, bypasses lock check so user can view past result).
       - `exception_granted`: Active admin exception in `coaching_test_exceptions` (`valid_until > now`) → Badge `⭐ Special Access`, shows expiration timestamp, button **`Start Exam (Special) 🚀`**.
       - `upcoming`: Current time < `scheduled_start_time` on `scheduled_date` → Disabled **`Upcoming ⏳`** button.
       - `missed`: Current time > `scheduled_end_time` on `scheduled_date` → Disabled **`Window Closed ⛔`** button.
       - `live`: Within window (or no `scheduled_date`) → Red `LIVE NOW` badge, button **`Start Mega Exam 🚀`**.
     - **Click `Start Mega Exam 🚀` / `Start Exam (Special) 🚀`:**
       - If `!hasAccess`: Opens **Unlock Full Course Modal**.
       - Otherwise navigates to `/coaching/test` (`attemptType: 'once'`, `isProctored: '1'` or `'0'`).

5. **Tab 6: `Doubts Desk`**
   - Polls `fetchCoachingData()` every 4 seconds while active, in addition to Realtime listener.
   - Filters `doubts` to current `examType` and active subject prefix (`d.title.startsWith(activeSubjectName)`).
   - **Ask a Doubt (`Send` button):**
     - If `!hasAccess`: Opens **Unlock Full Course Modal**.
     - Inserts into `coaching_doubts` with `title: "${activeSubjectName} Doubt"`, `status: "open"`. On network failure, queues into `AsyncStorage` (`coaching_offline_queue`) and renders locally with `offline-...` ID.
   - **In-Thread Follow-up (`Reply` button):**
     - Appends `{ author, message, createdAt }` to `coaching_doubts.responses` and resets `status` to `"open"` so mentors see it again.

6. **Tab 7: `Analytics`**
   - Displays `testAttempts` list (test name, date, score).
   - **Click `Clear`:** Shows confirmation alert → deletes all `coaching_test_attempts` for current user in DB and clears local array.

---

### Step 4: In-App Video Player Modal (`CoachingVideoPlayerModal.tsx`)
- **Click Video → Modal Opens Fullscreen:**
  1. Enables `preventScreenCaptureSafe("coaching_video_player")` and listens for screenshot attempts.
  2. Extracts YouTube ID if URL is YouTube (`youtu.be/...`, `youtube.com/watch?v=...`, `/embed/`, `/v/`), otherwise uses HTML5 `<video>` inside `WebView` (or native `<video>` on Web).
  3. Renders dynamic student watermark (`<username> • RELICUS PROTECTED • <8-char-id>`).
  4. **Progress Tracking:** Polls every 1 second during YouTube playback (or listens to `timeupdate` on MP4). When `currentTime / duration >= 0.8` (80%) or video ends (`ended`), automatically marks video watched (`toggleVideoWatched` + `recordDailyActivity`).
  5. **Click `Mark as Completed` / `Marked as Completed`:** Manually toggles watch status and triggers `onVideoWatched` callback which refreshes chapters.
  6. **If in Free Preview Mode (`!hasAccess`):** Displays `"Free Demo Lecture 🎓"` card with **`Request Full Course Access 🚀`** button (closes video modal and opens `Unlock Full Course` modal).
  7. **Click Back Arrow / Android Back:** Stops protection, closes modal.

---

### Step 5: In-App Protected PDF Viewer Modal (`CoachingPDFViewerModal.tsx`)
- **Click Revision Note → Modal Opens Fullscreen:**
  1. Enables `preventScreenCaptureSafe("coaching_pdf_reader")` and screenshot listener.
  2. Renders PDF using:
     - **Android:** Self-contained PDF.js HTML (`pdf.js 3.11.174`) inside `WebView` with download progress bar (`PROGRESS`, `RENDERING`, `TOTAL_PAGES`, `FIRST_PAGE_READY`, `COMPLETE`, `ERROR`).
     - **iOS:** Native `WKWebView` directly loading `note.pdf_url`.
     - **Web:** `<iframe>` loading `note.pdf_url`.
  3. Overlays floating watermark (`<username> • RELICUS PROTECTED • <8-char-id>`).
  4. **Header Actions:**
     - **External Link Icon:** Opens `note.pdf_url` in device system viewer via `Linking.openURL`.
     - **Refresh Icon:** Reloads WebView / iframe.
     - **Back Arrow / Android Back:** Closes modal and restores screen capture.

---

### Step 6: Chapter Practice & PYQs (`/coaching/practice`)
- Loads all rows from `coaching_practice_questions` where `chapter_id = chapterId`.
- **Progress Ribbon:** Shows `Solved: X / N`, `Y Correct`, and **`Reset`** button (clears all selected & revealed answers).
- **Click an Option (`A`/`B`/`C`/`D`):**
  - Immediately records `selectedAnswers[qKey]`, sets `revealedAnswers[qKey] = true`, highlights the correct answer in green (and wrong user pick in red), and reveals `Correct Answer: Option X` + `explanation` box.
- **Click `Retry` on a question:** Clears only that question's selection and reveal state.
- **Anti-Capture:** Screen capture is blocked on native via `useSafePreventScreenCapture("coaching_practice_page")`.

---

### Step 7: Mock / Mega Test Arena & Results (`/coaching/test`)
1. **Entry Modes:**
   - **View-Only Mode** (`viewOnly === '1'` or `attemptType === 'once' && hasAttemptedTest(id)`): Immediately loads past attempt from `getLatestTestAttempt(id)` and renders the **Result & Solution Review Screen** without starting a timer.
   - **Active Exam Mode:** Loads questions from `coaching_mock_questions` (`mock_test_id = id`). Persists `coaching_test_start_<id>` and `coaching_test_violations_<id>` in `AsyncStorage` so timer & violation count survive accidental reloads during an exam.
2. **Pre-Exam Proctoring Modal** (when `isProctored === '1'` and not `viewOnly`):
   - Pauses timer until user clicks **`I Understand & Agree to Begin`**.
   - Explains 3 rules: No app/tab switching (3 strikes = auto-submit), no screenshots/screen recording, and 1-attempt policy (if Final/Mega).
3. **During Active Test:**
   - **Live Countdown Timer:** Ticks every 1 second; when it hits `0`, automatically calls `handleSubmit()`.
   - **Proctoring AppState Listener** (when `isProctored === '1'`): If app enters `background` or `inactive`, increments `violations`:
     - Strike 1 & 2: Alert warning (`Strike X/3`).
     - Strike 3: Alert `"Exam Disqualified / Auto-Submitted 🚨"` and forces `handleSubmit()`.
   - **Navigation:**
     - **Click Option (`A`/`B`/`C`/`D`):** Saves answer in `userAnswers[currentQuestion]`.
     - **Click `Previous` / `Next`:** Moves between questions.
     - **Click Question Palette Number (`1..N`):** Jumps directly to any question (blue = current, green = answered, gray = unattempted).
     - **Click Back Arrow (Top Left):** Prompts `"Leave Test"` confirmation; exiting does NOT record an attempt.
     - **Click `Finish & Submit 🏁`:** Shows confirmation alert listing unanswered count → on **`Submit Now`**, calls `handleSubmit()`.
4. **Server-Side Scoring & Submission (`addTestAttempt`):**
   - Increments daily streak (`recordDailyActivity()`).
   - Calls Supabase RPC `submit_coaching_test_attempt(p_test_id, p_test_name, p_exam_type, p_time_taken, p_answers)` (with fallback to direct `INSERT` into `coaching_test_attempts`, which is also intercepted by `BEFORE INSERT` trigger `trg_enforce_server_side_test_scoring`).
   - Server verifies one-attempt rule (checking `coaching_test_exceptions` if prior attempt exists on `attempt_type = 'once'`), recalculates exact score/accuracy/rank/percentile from `coaching_mock_questions`, and returns verified results.
   - Clears `coaching_test_start_<id>` and `coaching_test_violations_<id>` from `AsyncStorage`.
5. **Post-Test Result & Solution Review Screen:**
   - Displays percentage score, `PASSED` (≥ 40%) / `NEEDS IMPROVEMENT` badge, Correct / Incorrect / Skipped counts, Time Invested, Accuracy, Attempt Policy, and full question-by-question solution breakdown with explanations and diagrams.
   - **Click `Retake Mock Test 🔄`** (only shown when `!isOneTimeOnly`): Resets answers, timer, and restarts test.
   - **Click `Return to Coaching Hub`:** Goes back to `/coaching/dashboard`.

---

## 4. Admin Capabilities — Everything Admin CAN Do

### A. Authentication & Access (`AdminLogin.tsx`, `AdminLayout.tsx`)
- Sign in with Supabase email/password where `profiles.role === 'admin'` (and not suspended/banned).
- Navigate all modules in the sidebar (`Overview`, `Users (God Mode)`, `Skills Academy`, `Entrance Coaching`, `KnowNext Guidance`, `Mindfulness`).

### B. Entrance Coaching Manager (`/admin/coaching` — `CoachingManager.tsx`)

#### 1. Category Management (`CategoriesView.tsx`)
- **Create** new exam categories (`id`, `title`, `description`, `icon` emoji, auto-incremented `sequence_number`).
- **Edit** existing category `title`, `description`, and `icon` (note: `id` is locked on edit).
- **Delete** categories: warns if exams are linked; cleans up `coaching_category_access` rows, detaches linked exams (`category_id = null`), and deletes category.

#### 2. Exam Management (`ExamFormView.tsx` & Left Exam Selector)
- **Create** new exams (`id` forced uppercase, `categoryId`, `fullName`, `nextExamDate`, `tagline`, `difficultyLevel` 1–5, `overview`, comma-separated `eligibility`, `careerOpportunities`, `syllabusTopics`).
  - Automatically inserts a broadcast notification into `coaching_notifications` (`"New Exam Added"`).
- **Edit** all exam fields (except `id`) from the **Profile (`info`)** tab.
- **Delete** an exam from the left sidebar hover trash icon (cascades to subjects, chapters, mock tests, etc. per DB foreign keys).

#### 3. Syllabus & Chapters Builder (`SyllabusTab.tsx`)
- **Subjects:**
  - Create, edit (`name`, `icon`, `color`), delete (cascades chapters & questions), and **reorder** Up/Down (`order_index`).
- **Chapters:**
  - Create, edit (`name`), delete (cascades videos/notes/questions + cleans matching notifications + decrements subject `chapters_count`), and **reorder** Up/Down (`order_index`).
- **Videos:**
  - Add, edit, and delete videos (`title`, `duration`, YouTube/Stream `url`, `thumbnailUrl` uploaded via `ImageUpload` to Cloudinary/DataURL or auto-extracted from YouTube/Google Drive URLs).
  - **Free Preview Toggle (`isFreePreview`):** Mark a video as the **1 Free Preview Demo Lecture** (`is_free_preview = true`); automatically unmarks other videos in the same chapter so only one is marked.
- **Revision Notes (PDFs):**
  - Add, edit, and delete PDF notes (`title`, `size`, `pdfUrl`).
  - Upload PDFs via `PDFUpload` directly to **Cloudinary (`relicus/notes`)**, enforcing `.pdf` format and **strictly < 2 MB** size, with drag-and-drop and live preview link.
- **Chapter Practice Questions & PYQs:**
  - Add, edit, and delete individual MCQs (`question`, Options A–D, `correctAnswer` A–D, `explanation`, optional `imageUrl` via `ImageUpload`).
  - **Bulk Import via Excel / CSV (`BulkExcelModal`):** Parse `.xlsx`, `.xls`, `.csv` via lazy-loaded `xlsx` (SheetJS), preview parsed questions, and bulk insert into `coaching_practice_questions`.

#### 4. Mock Tests & Mega Exams Builder (`MockTestsTab.tsx`)
- **Create, Edit, and Delete Test Sets:**
  - Configure title and duration (`hours` + `minutes` → stored in seconds).
  - Choose classification:
    - **`mock` (Mock Test):** Multiple attempts allowed, optional **Subject / Syllabus Scope** (`All Subjects` or specific `subject_id`), optional **Proctored Test Mode** toggle.
    - **`mega` (Mega Test):** Forces `attemptType = 'once'`, `isProctored = true`, `testCategory = 'final'`, requires `scheduledDate` + 12-hour `scheduledStartTime` & `scheduledEndTime`, and offers two notification toggles:
      - `Send In-App Notification` → inserts broadcast alert into `coaching_notifications` (`category: 'test'`).
      - `Send Gmail / Email announcement` → opens `EmailBlastModal` and automatically invokes `send-email` Edge Function to all active enrolled students' email addresses.
- **Test Questions Builder:**
  - Add, edit, and delete individual questions (`question`, Options A–D, `correctAnswer`, `topic`, `explanation`, `imageUrl`).
  - **Download Excel Template** (`Relicus_Questions_Bulk_Template.xlsx`).
  - **Bulk Import via Excel / CSV:** Imports questions (including optional `Image` / `Image URL` column) into `coaching_mock_questions` and updates `coaching_mock_tests.questions_count`.
- **Mega Test Exceptions (`MegaTestExceptionsModal`):**
  - View all active enrolled students for the exam alongside whether each student `Attempted` (with score), has an `Exception Active`, or `Missed / Not Attempted`.
  - Grant a single-student retake/attempt exception (`12h`, `24h`, `48h`, `72h`, or `7 Days`) with a custom reason; inserts into `coaching_test_exceptions` and dispatches a targeted notification (`target_user_id`) into `coaching_notifications`.
- **Gmail / Email Blast (`EmailBlastModal`):**
  - Re-trigger or inspect automated email delivery to all active enrolled students via the `send-email` Edge Function (or open a pre-filled BCC compose tab in **Gmail Web**).

#### 5. Live Classes (`LiveClassesTab`)
- Schedule, edit, and delete live sessions (`topic`, `scheduledTime`, `duration`, broadcast `url`, `status`: `scheduled` | `ongoing` | `recorded`).
- Creating a live class automatically inserts a broadcast notification into `coaching_notifications` (`category: 'live'`).

#### 6. Announcements (`AnnouncementsTab`)
- Publish, edit, and delete exam-specific announcements (`title`, `content`).
- Publishing a new announcement automatically inserts a broadcast notification into `coaching_notifications` (`category: 'announcement'`).

#### 7. Reviews & Stars (`FeedbacksTab`)
- View average rating and read all student reviews (`coaching_exam_feedbacks`) for the selected exam.

#### 8. Doubt Desk (`DoubtsTab`)
- View all student doubts for the selected exam (auto-updates via Supabase Realtime on `coaching_doubts`), showing status (`OPEN`/`RESOLVED`), raiser name/email, question, and conversation history.
- Reply as `"Relicus Mentor"`, which appends to `responses`, sets `status = 'Resolved'`, and inserts a targeted notification into `coaching_notifications` (`target_user_id = doubt.user_id`, `category: 'doubt'`).

#### 9. Course Access & Approvals (`EnrollmentsTab`, `DirectEnrollModal`, `CategoryAccessModal`)
- View summary counts (`Pending Approvals`, `Enrolled Students`, `Rejected Requests`).
- **Approve Pending Request:** Updates `coaching_enrollments.status = 'active'`, sends targeted in-app approval notification, **and automatically grants `coaching_category_access` (`status: 'active'`) for that exam's category**.
- **Decline / Revoke Access:** Sets `coaching_enrollments.status = 'rejected'`.
- **Directly Enroll Student:** Search all registered users (`profiles` / `users`) and grant immediate `active` enrollment + category access + notification.
- **Selective Category Access (`CategoryAccessModal`):** Toggle individual categories (or `Grant All` / `Revoke All`) per student in `coaching_category_access`.

### C. Cross-Module Admin Controls in Users Manager (`/admin/users` — `UsersManager.tsx`)
- **Inspect User (God Mode Drawer → `Entrance Tests` tab):** View a student's authorized coaching categories and complete mock/mega test attempt history (`score`, `max_score`, `accuracy`, `percentile`, `date`).
- **Manage Course Access:** Open the same category-access toggle modal directly from the Users table (`Course Access` button) or Inspector (`Edit Permissions`).
- **Account Power Controls:** Create users, edit profiles, promote/demote roles (`student` / `therapist` / `admin`), reset passwords, suspend/unsuspend accounts, export user CSV, or permanently purge a user (deleting all `coaching_*` user rows and `auth.users` via `admin-users` Edge Function).

---

## 5. Admin Limitations — What Admin CANNOT Do (Code-Verified)

Below are the **exact boundaries, missing UI features, and hard-coded/security restrictions** verified in the codebase:

### A. Security & System Restrictions (Intentional)
1. **Cannot Delete Own Active Admin Account:** `admin-users` Edge Function explicitly blocks `targetUserId === callerId` (`"Admins cannot delete their own active account"`).
2. **Cannot Bypass Suspended Admin Check:** Edge functions (`admin-users`, `send-email`) verify `profiles.role === 'admin'` AND reject `status === 'suspended'` or `'banned'`.
3. **Cannot Edit or Forge Student Test Scores from Coaching UI:** `CoachingManager` has no UI to edit `coaching_test_attempts` scores/ranks/percentiles (scoring is enforced on the server by `submit_coaching_test_attempt` RPC & `trg_enforce_server_side_test_scoring`).
4. **Email Blast Limits:** `send-email` Edge Function enforces a hard cap of **500 recipients per request** and requires server-side `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASS` secrets configured in Supabase.
5. **PDF Upload Size & Type Cap:** `PDFUpload.tsx` strictly rejects non-PDF files and files **> 2 MB** (`maxSizeMB = 2`).
6. **Admin Panel Is Web-Only for Content Creation:** Inside the mobile app (`exam-info.tsx`, `dashboard.tsx`), users with `role === 'admin'` bypass course/category paywall locks (`hasAccess = true`), **but have no mobile UI to create, edit, or delete exams, chapters, tests, or approvals**—all management must happen in `relicus-admin`.

### B. Missing / Unimplemented Admin UI Features (Gaps in `CoachingManager.tsx`)
7. **Cannot Manage Exam Patterns (`coaching_exam_patterns` / `exam.pattern`):** Although `exam-info.tsx` renders an **Exam Pattern** section and `coaching_exam_patterns` exists in the SQL schema, `ExamFormView.tsx` and `CoachingManager.tsx` have **no form or tab** to add, edit, or delete exam pattern sections.
8. **Cannot Manage Chapter Assignments (`coaching_assignments`):** The `coaching_assignments` table exists in the database schema, but **neither** the student app (`dashboard.tsx`) **nor** the admin panel (`SyllabusTab.tsx`) implements assignment creation, submission, or grading.
9. **Cannot Delete or Moderate Student Reviews:** `FeedbacksTab` is strictly read-only—admin cannot reply to, hide, or delete reviews in `coaching_exam_feedbacks`.
10. **Cannot Delete Doubts or Edit/Delete Doubt Replies:** `DoubtsTab` only supports appending new replies and setting `status = 'Resolved'`; there is no button to edit/delete a sent reply or delete a doubt thread.
11. **Cannot Revoke/Delete an Active Mega Test Exception from UI:** `MegaTestExceptionsModal` can only **grant** exceptions (`"Permission Granted"` text is shown once active); there is no UI button to revoke or shorten an already-granted exception.
12. **Cannot Filter Mega Test Exceptions by Unenrolled/All Users:** `MegaTestExceptionsModal` only lists students with `enrollments` where `status === 'active'`; students who obtained access solely via `coaching_category_access` without a row in `coaching_enrollments` will **not** appear in that exception picker or in the Mega Test `EmailBlastModal` recipient list!
13. **Cannot Reorder Mock Tests, Videos, or Notes:** Drag/up-down reordering exists only for **Subjects** and **Chapters** (`order_index`), not for videos, notes, questions, or mock tests.
14. **Cannot Import Images in Bulk Chapter Practice Excel Upload:** In `CoachingManager.tsx`, `handleConfirmBulkImport` inserts `image_url` for **Mock Test** bulk imports, but **drops `image_url`** for **Chapter Practice** bulk imports (images on practice questions can only be added one-by-one via the manual form).
15. **Cannot Pick Subject for Live Classes in UI:** `handleScheduleLive` hardcodes `subject_id: selectedExam.subjects?.[0]?.id || "math"` when creating a live class—there is no subject dropdown in `LiveClassesTab`.
16. **Cannot View/Download Student Analytics Across a Course in CoachingManager:** There is no course-wide leaderboard, question-difficulty analytics, or test-attempt table inside `CoachingManager.tsx` (individual test attempts can only be inspected per-student inside `UsersManager` → `Inspect` → `Entrance Tests`, or per-test inside `MegaTestExceptionsModal`).
17. **Cannot Edit Existing Exam ID or Category ID:** Primary keys (`exam.id` and `category.id`) are immutable after creation.
18. **Cannot Invalidate Upstash Redis Cache Manually on Admin Save:** `CoachingManager` writes directly to Supabase without calling `deleteRedisCache("coaching:categories_and_exams")`. If Upstash Redis is configured on a client/server environment, cached categories/exams can remain stale for up to **3600 seconds (1 hour)** unless force-refreshed.

---

## 6. Notable Behavioral Nuances & Edge Cases Observed in Code

- **Re-Requesting Rejected Course Access:** In `store/coaching.store.ts`, `requestCourseEnrollment` checks if a row already exists in `coaching_enrollments` (`if (existing)`) and returns `{ success: true }` *without* updating `status` back to `'pending'`. As a result, clicking *"Re-request Full Course Access 🔄"* in `exam-info.tsx` when `status === 'rejected'` leaves the status as `'rejected'` unless the admin re-approves or updates it.
- **Category-Level vs. Exam-Level Access:**
  - Approving a single exam enrollment in `EnrollmentsTab` **also grants category-wide access** (`coaching_category_access`) for that exam's `category_id`, which unlocks **all** exams under that category for that student.
  - Conversely, revoking an exam enrollment (`Decline` / `Revoke` in `EnrollmentsTab`) updates `coaching_enrollments.status = 'rejected'`, **but does NOT revoke `coaching_category_access`**. If the student already has active category access, `hasAccess` remains `true` until revoked in `CategoryAccessModal`.
- **Approval Check Is Enforced in Client UI, Not Content Read RLS:** `coaching_exams`, `coaching_subjects`, `coaching_chapters`, `coaching_videos`, `coaching_notes`, `coaching_practice_questions`, `coaching_mock_tests`, and `coaching_mock_questions` have public/authenticated `SELECT` RLS (`using (true)`). Access locking and Free Demo gating are enforced in the app UI (`dashboard.tsx`, `exam-info.tsx`), while **test attempt submission** (`submit_coaching_test_attempt` / trigger) enforces one-attempt limits and authoritative scoring on the database server.
- **Hardcoded Offline Dataset Fallback:** When a subject/exam has no chapters or mock tests in Supabase, `dashboard.tsx` falls back to `app/coaching/data/examRegistry.ts` (`JEE`, `NEET`, `CUET`, `UGC-NET`, `GATE`, `EAMCET`, `ICET`).
- **Analytics Tab Score Display Buglet:** In `dashboard.tsx` line 1831, the `Analytics` tab renders `{attempt.score}%` even though `attempt.score` is the raw correct count (e.g., `15`), whereas `attempt.accuracy` holds the percentage.

---

## 7. Database Tables, RPCs & Edge Functions Summary

### Coaching Tables in `public` Schema
- `coaching_exam_categories` — Exam category groupings & `sequence_number`
- `coaching_exams` — Exam metadata (`id`, `full_name`, `tagline`, `overview`, `eligibility[]`, `career_opportunities[]`, `syllabus_topics[]`, `next_exam_date`, `difficulty_level`, `category_id`)
- `coaching_exam_patterns` — Optional section/marks/questions pattern rows
- `coaching_subjects` — Subjects per exam (`order_index`, `chapters_count`)
- `coaching_chapters` — Chapters per subject (`order_index`)
- `coaching_videos` — Video lectures (`url`, `duration`, `thumbnail_url`, `is_free_preview`)
- `coaching_notes` — Revision PDFs (`pdf_url`, `size`)
- `coaching_practice_questions` — Chapter MCQs (`options[]`, `correct_answer`, `explanation`, `image_url`)
- `coaching_mock_tests` — Practice mocks & scheduled Mega exams (`test_type`, `attempt_type`, `is_proctored`, `subject_id`, `duration`, `scheduled_date`, `scheduled_start_time`, `scheduled_end_time`)
- `coaching_mock_questions` — Test MCQs (`options[]`, `correct_answer`, `explanation`, `topic`, `subject`, `image_url`)
- `coaching_test_attempts` — Student test submissions & server-computed scores/ranks/percentiles
- `coaching_test_exceptions` — Admin-granted timed attempt exceptions for Mega tests
- `coaching_enrollments` — Per-exam student enrollment requests (`pending` | `active` | `rejected` | `suspended`)
- `coaching_category_access` — Per-user category-level unlock permissions (`active` | `revoked` | `pending`)
- `coaching_user_video_progress` — Per-user watched video tracking (`user_id`, `video_id`)
- `coaching_profiles` — Per-user selected exam & daily learning streak
- `coaching_live_classes` — Scheduled/ongoing/recorded live sessions
- `coaching_announcements` — Exam-level faculty announcements
- `coaching_notifications` — Broadcast (`target_user_id IS NULL`) & user-targeted notifications
- `coaching_doubts` — Student doubt threads & mentor `responses` JSONB array
- `coaching_exam_feedbacks` — Student star ratings & text reviews

### Server RPCs & Triggers
- `public.is_admin()` — `SECURITY DEFINER` check against `profiles.role = 'admin'` (avoids RLS recursion)
- `public.record_coaching_activity(p_user_id, p_exam)` — Atomic daily streak calculation & upsert on `coaching_profiles`
- `public.submit_coaching_test_attempt(p_test_id, p_test_name, p_exam_type, p_time_taken, p_answers)` — Enforces 1-attempt policy + `coaching_test_exceptions` and inserts attempt
- `public.enforce_server_side_test_scoring()` (`trg_enforce_server_side_test_scoring`) — `BEFORE INSERT` trigger computing authoritative `score`, `max_score`, `accuracy`, `rank`, `percentile`, and normalized `answers` from `coaching_mock_questions`

### Supabase Edge Functions
- `send-email` — Admin-only SMTP email dispatcher (used for Mega Test announcements)
- `admin-users` — Admin-only user creation, password reset, and cascading account deletion
