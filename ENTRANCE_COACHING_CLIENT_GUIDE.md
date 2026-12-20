# Relicus Entrance Coaching — Visual User & Admin Guide

> **Who is this guide for?** Business owners, stakeholders, and clients.
> No technical terms—just simple visual flowcharts showing **what happens when a student or admin clicks each button**.

---

## 1. The Big Picture: Student Journey (Start to Finish)

This flowchart shows what happens from the moment a student opens the app to starting their studies.

```mermaid
flowchart TD
    A["Student Opens Relicus App (Home Screen)"] --> B["Taps 'Entrance Coaching' Card or Bottom 'Coaching' Tab"]
    B --> C["Sees Exam Categories (e.g., Undergrad, Medical)"]
    C --> D{"Does student have Full Access?"}
    D -- "Yes (Approved by Admin)" --> E["Category shows 'Unlocked'"]
    D -- "No (New Student)" --> F["Category shows 'Demo'"]
    E --> G["Student Taps an Exam (e.g., CUET, JEE, NEET)"]
    F --> G
    G --> H["Opens Exam Info Page (Details, Dates, Eligibility, Syllabus, Pattern)"]
    H --> I{"Student Access Status"}
    I -- "Full Access Granted" --> J["Taps 'Start Preparation'"]
    I -- "No Access Yet" --> K["Option 1: Taps 'Explore & Watch Free Demo'"]
    I -- "No Access Yet" --> L["Option 2: Taps 'Request Full Course Access'"]
    L --> M["Status becomes 'Pending Admin Approval'"]
    M --> N["Admin Approves Request in Web Panel"]
    N --> O["Student gets App Notification & Full Access Unlocks"]
    J --> P["Opens Preparation Hub (Full Access)"]
    K --> Q["Opens Preparation Hub (Free Demo Mode)"]
```

---

## 2. What Happens on the "Exam Info" Page?

When a student clicks any exam from the list, they land here first before entering the course.

| Button / Area Clicked | What Happens Immediately |
| :--- | :--- |
| **Back Arrow (Top Left)** | Returns to the Exam Categories list. |
| **Rate Exam (Top Right)** | Opens a popup where the student picks **1 to 5 stars**, writes a review, and submits it to the Admin. |
| **Start Preparation** *(Only if Enrolled/Unlocked)* | Takes the student straight into the **Preparation Hub** with everything unlocked. |
| **Explore & Watch Free Demo** *(If Not Enrolled)* | Lets the student enter the **Preparation Hub** in **Free Preview Mode** so they can try 1 free demo video before requesting access. |
| **Request Full Course Access** *(If Not Enrolled)* | Sends an enrollment request to the Admin team and changes the student's status banner to **"Pending Admin Approval"**. |

---

## 3. Inside the "Preparation Hub" (What Each Tab Does)

Once inside an exam's **Preparation Hub**, the student can switch subjects at the top (e.g., Physics, Chemistry, Psychology) and tap any of the **7 tabs**:

```mermaid
flowchart LR
    Hub["Preparation Hub"] --> T1["1. Overview"]
    Hub --> T2["2. Chapters"]
    Hub --> T3["3. Live"]
    Hub --> T4["4. Mock Tests"]
    Hub --> T5["5. Mega Exams"]
    Hub --> T6["6. Doubts Desk"]
    Hub --> T7["7. Analytics"]

    T1 --> A1["Announcements, Subject Progress Bar, Quick Shortcuts & Daily Goals"]
    T2 --> A2["Expand Chapter: Watch Videos, Read PDF Notes & Practice Questions"]
    T3 --> A3["See Scheduled Live Classes & Tap to Join Stream"]
    T4 --> A4["Take Practice Tests (Unlimited Retakes)"]
    T5 --> A5["Take Official Scheduled Exam (1 Attempt Only)"]
    T6 --> A6["Ask Faculty a Question & Chat in Thread"]
    T7 --> A7["View Past Test Scores or Clear History"]
```

### Click-by-Click Inside "Chapters" (Videos, Notes & Practice)

```mermaid
flowchart TD
    Ch["Student Expands a Chapter"] --> Choice{"What does the student click?"}

    Choice -- "Clicks a Video" --> VCheck{"Is student Enrolled OR is it the 1 Free Demo Video?"}
    VCheck -- "Yes" --> VPlay["Opens In-App Video Player (Screenshots Blocked + Student Watermark)"]
    VPlay --> VTrack["At 80% watched or video end: Automatically marked 'Watched' & updates % Progress"]
    VCheck -- "No (Locked)" --> LockModal["Shows 'Unlock Full Course' Popup with 'Request Access' Button"]

    Choice -- "Clicks 'Mark Watched' Pill" --> Toggle["Manually toggles video between Watched / Unwatched"]

    Choice -- "Clicks a Revision Note (PDF)" --> NCheck{"Is student Enrolled?"}
    NCheck -- "Yes" --> PDFView["Opens In-App Protected PDF Reader (Screenshots Blocked + Watermark)"]
    NCheck -- "No (Locked)" --> LockModal

    Choice -- "Clicks 'Practice' Button" --> PCheck{"Is student Enrolled?"}
    PCheck -- "Yes" --> PracPage["Opens Practice Questions Page: Tap A/B/C/D for Instant Answer & Explanation"]
    NCheck2["Can tap 'Retry' on one question or 'Reset' all questions"]
    PracPage --- NCheck2
    PCheck -- "No (Locked)" --> LockModal
```

> **Note on Security:** Screenshots and screen recordings are automatically blocked on the Preparation Hub, Practice page, Video Player, PDF Reader, and Test Screen, and the student's name/ID appears as a subtle watermark so study material cannot be shared outside the app.

---

## 4. How Exams & Tests Work (Mock Tests vs. Mega Exams)

There are two types of tests in the app. Here is exactly what happens when a student clicks them:

```mermaid
flowchart TD
    TestTab{"Which test does the student tap?"}

    TestTab -- "Practice Mock Test" --> M1["Self-Paced Practice (Can retake anytime)"]
    M1 --> M2["Taps 'Start Test' or 'Retake Test'"]
    M2 --> Arena

    TestTab -- "Mega Exam (Official)" --> G1{"Check Exam Status"}
    G1 -- "Already Attempted" --> G2["Button says 'View Results' (Opens Score & Answer Review - No Retake)"]
    G1 -- "Before Start Time" --> G3["Button disabled: 'Upcoming'"]
    G1 -- "After End Time" --> G4{"Did Admin grant Special Permission?"}
    G4 -- "No" --> G5["Button disabled: 'Window Closed'"]
    G4 -- "Yes" --> G6["Shows 'Special Access' Badge -> Taps 'Start Exam (Special)'"]
    G1 -- "Within Live Window" --> G7["Shows 'LIVE NOW' -> Taps 'Start Mega Exam'"]

    G6 --> Proctor["Proctoring Rules Popup (Timer paused until student taps 'I Understand & Agree')"]
    G7 --> Proctor
    Proctor --> Arena["Active Test Screen (Countdown Timer + Question Palette 1..N)"]

    Arena --> Leave{"What if student switches apps or minimizes?"}
    Leave -- "In Monitored (Proctored) Exam" --> Strike["Strike 1 & 2: Warning Popup / Strike 3: Auto-Submits Exam"]
    Arena --> TimeUp["If Timer hits 00:00 -> Auto-Submits Exam"]
    Arena --> Submit["Student taps 'Finish & Submit' -> Confirms -> Server Calculates Official Score & Rank"]
    Submit --> Result["Result Screen: Score %, Passed/Needs Improvement, Correct/Skipped/Wrong & Full Solutions"]
```

---

## 5. How Notifications & Doubts Work Between Student & Admin

```mermaid
sequenceDiagram
    actor Student as Student (Mobile App)
    participant System as Relicus System
    actor Admin as Admin / Faculty (Web Panel)

    Student->>System: Taps "Request Full Course Access"
    Admin->>System: Views request in "Course Access & Approvals"
    Admin->>System: Clicks "Approve Access"
    System->>Student: Sends Notification ("Course Access Approved!") + Unlocks Course

    Student->>System: Posts a question in "Doubts Desk"
    System->>Admin: Question appears live in Admin "Doubt Desk"
    Admin->>System: Types answer & clicks "Reply & Resolve"
    System->>Student: Sends Notification ("Faculty Mentor Replied!") + Shows reply in chat

    Admin->>System: Schedules a Mega Exam & ticks Email + App Alert
    System->>Student: Sends Official Email (via Gmail/SMTP) + In-App Alert Notification
```

---

## 6. Admin Console: What the Admin CAN Do

The Admin manages the entire coaching system from the **Web Admin Console** (on computer/browser).

### A. Inside "Entrance Coaching Manager"
1. **Manage Categories:** Create, edit, and delete exam categories (icon, title, description).
2. **Manage Exams:** Create new exams, update target exam dates, difficulty level (1–5 stars), overview, eligibility criteria, syllabus highlights, and career opportunities, or delete an exam.
3. **Build Subjects & Chapters:** Add, edit, delete, and reorder (Move Up / Move Down) subjects and chapters.
4. **Upload Study Material:**
   - **Videos:** Add YouTube or video links, upload custom thumbnail images, and mark **1 video as the "Free Demo Lecture"** for preview users.
   - **PDF Notes:** Upload PDF files (up to **2 MB** each) with instant preview.
   - **Practice Questions:** Add MCQs with images and explanations one by one, **or upload hundreds at once using an Excel/CSV file**.
5. **Create & Schedule Tests:**
   - **Mock Tests:** Set custom time limits, choose whether it applies to all subjects or 1 specific subject, turn Proctoring (anti-cheat) On/Off, and upload questions manually or via Excel template.
   - **Mega Exams:** Set an official exam date and start/end time window (1 attempt only, Proctored). Automatically send **In-App Notifications** and **Automated Emails** to enrolled students.
6. **Grant Missed-Exam Permissions:** If an enrolled student missed a Mega Exam window, Admin can grant them a **time-limited special retake/entry window** (12 hours up to 7 days) with a reason note, which alerts the student automatically.
7. **Live Classes & Announcements:** Schedule/edit/delete live classes (with stream link and status: Scheduled / Live Now / Recorded) and publish exam announcements (both trigger student notifications).
8. **Doubt Desk & Reviews:** Read student star ratings/reviews, and reply to student doubts as *"Relicus Mentor"* (marks doubt as Resolved and notifies the student).
9. **Control Student Access:** Approve or decline student course requests, **directly enroll** any registered user without waiting for a request, or unlock/lock entire **Exam Categories** for a specific student.

### B. Inside "User Management (God Mode)"
- View all registered users (Students, Therapists, Admins), search by name/email/phone, and export the user list.
- Click **Course Access** on any user to toggle which Coaching Categories they can access.
- Click **Inspect** on any user to see their full Coaching Mock Test history (scores, accuracy, percentile) and active categories.
- Create new accounts, reset user passwords, suspend/unfreeze accounts, switch roles, or permanently delete a user account.

---

## 7. What the Admin CANNOT Do (Important Limits to Know)

To keep the platform fair, secure, and transparent for your client, here are the current boundaries of the system:

| Area | What Admin Cannot Do | Why / Current Status |
| :--- | :--- | :--- |
| **Test Scores** | Cannot manually edit or change a student's submitted test score or rank. | Scores are automatically calculated and locked by the system to prevent tampering. |
| **Mega Exam Retakes** | Cannot revoke a Mega Exam "Special Permission" once granted. | Once a timed exception is issued, it simply expires automatically after its set hours (12h–7d). |
| **Reviews & Stars** | Cannot edit or delete student exam reviews/ratings. | Student feedback is read-only in the Admin Panel to keep reviews authentic. |
| **Doubt Threads** | Cannot delete a student's doubt or edit a reply after sending. | Admin can send another follow-up reply in the thread if a correction is needed. |
| **PDF File Size** | Cannot upload PDF notes larger than **2 MB**. | Keeps mobile loading fast and prevents storage overload. |
| **Bulk Email Size** | Cannot send an automated email blast to more than **500 students** in a single send. | Protects email deliverability limits. |
| **Mobile Admin** | Cannot create/edit courses, tests, or approve students from the mobile app. | Admin must log into the **Web Admin Console** on a browser to manage content and approvals. |
| **Own Account** | Cannot delete their own currently logged-in Admin account. | Safety guard so the admin team never accidentally locks itself out. |
| **Not Built Yet in Admin UI** | Cannot currently add **Exam Pattern tables**, **Chapter Assignments**, or **course-wide leaderboards** from the Coaching Manager screen; cannot pick a specific subject when scheduling a Live Class; cannot upload images inside the Practice Questions Excel bulk importer (images can still be added one-by-one). | These areas either have no Admin screen built yet or require adding items individually. |

---

## 8. Quick Summary for Client Presentation

- **For Students:** Discover exams → Read exam info → Try **1 Free Demo Video** → Request access → Once approved, get full access to **Chapter Videos, Protected PDFs, Practice Questions, Live Classes, Unlimited Mock Tests, Scheduled Mega Exams, Doubt Desk, and Score Analytics**.
- **For Admin:** Full control from a single Web Console to build courses, bulk-upload questions via Excel, schedule monitored Mega Exams with automatic email & app alerts, answer student doubts, and control exactly who gets access to which exams.
