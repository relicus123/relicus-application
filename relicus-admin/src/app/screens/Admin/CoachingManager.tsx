import React, { useEffect, useState } from "react";
import { supabase } from "../../services/supabaseClient";
import {
  AlertCircle,
  Check,
  GraduationCap,
  HelpCircle,
  Layers,
  Lock,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { sendAutomatedMegaTestEmail } from "../../services/emailService";
import { CategoriesView } from "./coaching/CategoriesView";
import { ExamFormView } from "./coaching/ExamFormView";
import { SyllabusTab } from "./coaching/SyllabusTab";
import { MockTestsTab } from "./coaching/MockTestsTab";
import { AnnouncementsTab, LiveClassesTab } from "./coaching/LiveAndAnnouncementsTabs";
import { DoubtsTab, EnrollmentsTab, FeedbacksTab } from "./coaching/CommunityAndEnrollmentsTabs";
import {
  BulkExcelModal,
  CategoryAccessModal,
  DirectEnrollModal,
  EmailBlastModal,
  MegaTestExceptionsModal,
} from "./coaching/CoachingModals";
import type {
  AnnouncementFormState,
  CategoryFormState,
  ChapterFormState,
  ChapterTestFormState,
  EmailBlastData,
  ExamFormState,
  LiveFormState,
  MockFormState,
  NoteFormState,
  PracticeFormState,
  QuestionFormState,
  SubjectFormState,
  TopicFormState,
  VideoFormState,
} from "./coaching/types";

export function CoachingManager() {
  const [exams, setExams] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [liveClasses, setLiveClasses] = useState<any[]>([]);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [coachingDoubts, setCoachingDoubts] = useState<any[]>([]);
  const [loadingDoubts, setLoadingDoubts] = useState(false);
  const [doubtReplyText, setDoubtReplyText] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  // Selection states
  const [selectedExam, setSelectedExam] = useState<any>(null);
  const [selectedSubject, setSelectedSubject] = useState<any | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<any | null>(null);
  const [selectedMockTest, setSelectedMockTest] = useState<any | null>(null);

  // View state
  const [viewMode, setViewMode] = useState<"exam" | "categories" | "add-exam">("exam");
  const [activeTab, setActiveTab] = useState<
    "info" | "syllabus" | "mocktests" | "live" | "announcements" | "feedbacks" | "doubts" | "enrollments"
  >("info");

  // Error/Success alerts
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Enrollments & Student Course Access states
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);
  const [allRegisteredUsers, setAllRegisteredUsers] = useState<any[]>([]);
  const [showDirectEnrollModal, setShowDirectEnrollModal] = useState(false);
  const [searchEnrollUser, setSearchEnrollUser] = useState("");

  // Category Access Modal states
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [selectedStudentForCat, setSelectedStudentForCat] = useState<{
    id: string;
    name: string;
    email: string;
  } | null>(null);
  const [catAccessMap, setCatAccessMap] = useState<Record<string, boolean>>({});
  const [loadingCatAccess, setLoadingCatAccess] = useState(false);
  const [savingCatAccess, setSavingCatAccess] = useState(false);

  // Mega Test Exceptions states
  const [showExceptionModal, setShowExceptionModal] = useState(false);
  const [selectedTestForExceptions, setSelectedTestForExceptions] = useState<any | null>(null);
  const [testExceptions, setTestExceptions] = useState<any[]>([]);
  const [testAttemptsForSelectedTest, setTestAttemptsForSelectedTest] = useState<any[]>([]);
  const [loadingExceptions, setLoadingExceptions] = useState(false);
  const [selectedStudentForException, setSelectedStudentForException] = useState<any | null>(null);
  const [exceptionHours, setExceptionHours] = useState(24);
  const [exceptionReason, setExceptionReason] = useState("Missed scheduled exam window");

  // Email Blast Modal states
  const [showEmailBlastModal, setShowEmailBlastModal] = useState(false);
  const [emailBlastData, setEmailBlastData] = useState<EmailBlastData>({
    testName: "",
    date: "",
    startTime: "",
    endTime: "",
    duration: "",
    recipients: [],
  });
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSendStatus, setEmailSendStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [emailFeedbackMessage, setEmailFeedbackMessage] = useState<string>("");

  // Form states
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>({
    id: "",
    title: "",
    description: "",
    icon: "🎓",
  });
  const [examForm, setExamForm] = useState<ExamFormState>({
    id: "",
    fullName: "",
    tagline: "",
    overview: "",
    nextExamDate: "2027-05-01",
    difficultyLevel: 3,
    categoryId: "undergraduate",
    eligibility: "",
    careerOpportunities: "",
    syllabusTopics: "",
  });

  const [subjectForm, setSubjectForm] = useState<SubjectFormState>({
    id: "",
    name: "",
    icon: "📐",
    color: "bg-blue-500",
  });
  const [chapterForm, setChapterForm] = useState<ChapterFormState>({ id: "", name: "" });
  const [topicForm, setTopicForm] = useState<TopicFormState>({ id: "", title: "", description: "" });
  const [videoForm, setVideoForm] = useState<VideoFormState>({
    id: "",
    title: "",
    description: "",
    duration: "15:00",
    url: "",
    thumbnailUrl: "",
    isFreePreview: false,
  });
  const [noteForm, setNoteForm] = useState<NoteFormState>({
    id: "",
    title: "",
    description: "",
    size: "1.5 MB",
    pdfUrl: "",
  });
  const [chapterTestForm, setChapterTestForm] = useState<ChapterTestFormState>({
    id: "",
    name: "",
    description: "",
    durationHours: 0,
    durationMinutes: 15,
    isProctored: false,
  });
  const [selectedChapterTest, setSelectedChapterTest] = useState<any | null>(null);
  const [practiceForm, setPracticeForm] = useState<PracticeFormState>({
    question: "",
    optionA: "",
    optionB: "",
    optionC: "",
    optionD: "",
    correctAnswer: 0,
    explanation: "",
    imageUrl: "",
  });

  const [mockForm, setMockForm] = useState<MockFormState>({
    id: "",
    name: "",
    subjectId: "",
    testType: "mock",
    durationHours: 1,
    durationMinutes: 30,
    duration: 5400,
    attemptType: "multiple",
    isProctored: false,
    testCategory: "mock",
    scheduledDate: "",
    scheduledStartTime: "10:00 AM",
    scheduledEndTime: "01:00 PM",
    sendInAppNotification: true,
    sendEmailNotification: true,
  });
  const [questionForm, setQuestionForm] = useState<QuestionFormState>({
    question: "",
    optionA: "",
    optionB: "",
    optionC: "",
    optionD: "",
    correctAnswer: 0,
    explanation: "",
    topic: "",
    imageUrl: "",
  });

  const [liveForm, setLiveForm] = useState<LiveFormState>({
    topic: "",
    scheduledTime: "",
    duration: 60,
    url: "",
    status: "scheduled",
  });
  const [announcementForm, setAnnouncementForm] = useState<AnnouncementFormState>({
    title: "",
    content: "",
  });

  // Toggle modes
  const [isAddingSubject, setIsAddingSubject] = useState(false);
  const [isAddingChapter, setIsAddingChapter] = useState(false);
  const [isAddingTopic, setIsAddingTopic] = useState(false);
  const [isAddingVideo, setIsAddingVideo] = useState(false);
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [isAddingChapterTest, setIsAddingChapterTest] = useState(false);
  const [isAddingPractice, setIsAddingPractice] = useState(false);
  const [isAddingMock, setIsAddingMock] = useState(false);
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);

  // Editing ID states
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingChapterTestId, setEditingChapterTestId] = useState<string | null>(null);
  const [editingPracticeId, setEditingPracticeId] = useState<string | null>(null);
  const [editingMockId, setEditingMockId] = useState<string | null>(null);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [editingLiveId, setEditingLiveId] = useState<string | null>(null);
  const [editingAnnouncementId, setEditingAnnouncementId] = useState<string | null>(null);

  // Bulk Excel Question Upload States
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkTarget, setBulkTarget] = useState<"mock" | "practice" | "chapter-test">("mock");
  const [parsedQuestions, setParsedQuestions] = useState<any[]>([]);
  const [bulkFileName, setBulkFileName] = useState("");
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    if (activeTab === "doubts") {
      loadCoachingDoubts();
    }
    if (activeTab === "enrollments" && selectedExam?.id) {
      loadEnrollments(selectedExam.id);
    }

    const channel = supabase
      .channel("realtime_coaching_doubts_admin")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "coaching_doubts" },
        () => {
          loadCoachingDoubts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeTab, selectedExam]);

  useEffect(() => {
    if (selectedExam?.id) {
      loadEnrollments(selectedExam.id);
      loadRegisteredUsers();
    }
  }, [selectedExam?.id]);

  const loadEnrollments = async (examId: string) => {
    if (!examId) return;
    setLoadingEnrollments(true);
    try {
      const { data, error: err } = await supabase
        .from("coaching_enrollments")
        .select("*")
        .eq("exam_id", examId)
        .order("requested_at", { ascending: false });
      if (err && err.code !== "PGRST116") console.warn(err);
      setEnrollments(data || []);
    } catch (e: any) {
      console.warn("Failed to load enrollments:", e);
    } finally {
      setLoadingEnrollments(false);
    }
  };

  const loadRegisteredUsers = async () => {
    try {
      const { data: pData } = await supabase
        .from("profiles")
        .select("id, email, username, full_name, role");
      if (pData && pData.length > 0) {
        setAllRegisteredUsers(pData);
      } else {
        const { data: uData } = await supabase.from("users").select("id, email, username");
        setAllRegisteredUsers(uData || []);
      }
    } catch (e) {
      console.warn("Could not load registered users:", e);
    }
  };

  const handleApproveEnrollment = async (
    enrollmentId: string,
    studentUserId: string,
    studentName?: string
  ) => {
    try {
      setEnrollments(prev =>
        prev.map(e =>
          e.id === enrollmentId ? { ...e, status: "active", approved_at: new Date().toISOString() } : e
        )
      );
      setSuccess(`Access approved for ${studentName || "student"}!`);

      const { error: err } = await supabase
        .from("coaching_enrollments")
        .update({
          status: "active",
          approved_at: new Date().toISOString(),
        })
        .eq("id", enrollmentId);
      if (err) throw err;

      await supabase.from("coaching_notifications").insert({
        title: "🎉 Course Access Approved!",
        message: `Your access to ${selectedExam?.fullName || selectedExam?.id} has been approved by the Admin. All video lectures, study materials, and mock tests are now unlocked!`,
        category: "announcement",
        exam_id: selectedExam?.id,
        target_user_id: studentUserId,
      });

      const catId = selectedExam?.category_id || selectedExam?.categoryId;
      if (catId && studentUserId) {
        try {
          await supabase.from("coaching_category_access").upsert(
            {
              user_id: studentUserId,
              category_id: catId,
              status: "active",
              granted_at: new Date().toISOString(),
            },
            { onConflict: "user_id,category_id" }
          );
        } catch (catErr) {
          console.warn("Category access sync notice:", catErr);
        }
      }
    } catch (err: any) {
      setError("Failed to approve access: " + err.message);
    }
  };

  const handleRejectEnrollment = async (enrollmentId: string) => {
    try {
      setEnrollments(prev =>
        prev.map(e => (e.id === enrollmentId ? { ...e, status: "rejected" } : e))
      );
      setSuccess("Access request marked as rejected.");
      const { error: err } = await supabase
        .from("coaching_enrollments")
        .update({ status: "rejected" })
        .eq("id", enrollmentId);
      if (err) throw err;
    } catch (err: any) {
      setError("Failed to reject access: " + err.message);
    }
  };

  const handleDirectEnroll = async (userId: string) => {
    if (!userId || !selectedExam) return;
    const user = allRegisteredUsers.find(u => u.id === userId);
    if (!user) return;

    try {
      const payload = {
        user_id: userId,
        exam_id: selectedExam.id,
        student_name: user.full_name || user.username || "Student",
        student_email: user.email || "",
        status: "active",
        requested_at: new Date().toISOString(),
        approved_at: new Date().toISOString(),
      };

      setEnrollments(prev => [payload, ...prev.filter(e => e.user_id !== userId)]);
      setShowDirectEnrollModal(false);
      setSuccess(`Enrolled ${user.full_name || user.email} with full access!`);

      await supabase.from("coaching_enrollments").upsert(payload, { onConflict: "user_id,exam_id" });

      const catId = selectedExam?.category_id || selectedExam?.categoryId;
      if (catId) {
        try {
          await supabase.from("coaching_category_access").upsert(
            {
              user_id: userId,
              category_id: catId,
              status: "active",
              granted_at: new Date().toISOString(),
            },
            { onConflict: "user_id,category_id" }
          );
        } catch (catErr) {
          console.warn("Category access sync notice:", catErr);
        }
      }

      await supabase.from("coaching_notifications").insert({
        title: `🎉 Enrolled in ${selectedExam.fullName || selectedExam.id}`,
        message: "Admin has granted you direct access to this entrance coaching course! Start preparation today.",
        category: "announcement",
        exam_id: selectedExam.id,
        target_user_id: userId,
      });
    } catch (err: any) {
      setError("Direct enrollment failed: " + err.message);
    }
  };

  const openStudentCategoryModal = async (userId: string, name?: string, email?: string) => {
    if (!userId) return;
    setSelectedStudentForCat({ id: userId, name: name || "Student", email: email || "" });
    setCatModalOpen(true);
    setLoadingCatAccess(true);
    try {
      const { data } = await supabase
        .from("coaching_category_access")
        .select("category_id, status")
        .eq("user_id", userId);

      const map: Record<string, boolean> = {};
      if (data) {
        data.forEach((row: any) => {
          if (row.status === "active") map[row.category_id] = true;
        });
      }
      setCatAccessMap(map);
    } catch (e) {
      console.warn("Error loading student category access:", e);
    } finally {
      setLoadingCatAccess(false);
    }
  };

  const handleToggleStudentCategory = (catId: string) => {
    setCatAccessMap(prev => ({
      ...prev,
      [catId]: !prev[catId],
    }));
  };

  const handleToggleAllStudentCategories = (grantAll: boolean) => {
    const newMap: Record<string, boolean> = {};
    categories.forEach((cat) => {
      newMap[cat.id] = grantAll;
    });
    setCatAccessMap(newMap);
  };

  const handleSaveStudentCategoryAccess = async () => {
    if (!selectedStudentForCat) return;
    setSavingCatAccess(true);
    try {
      const updates = categories.map((cat) => ({
        user_id: selectedStudentForCat.id,
        category_id: cat.id,
        status: catAccessMap[cat.id] ? "active" : "revoked",
        granted_at: new Date().toISOString(),
      }));

      const { error: upsertErr } = await supabase
        .from("coaching_category_access")
        .upsert(updates, { onConflict: "user_id,category_id" });

      if (upsertErr) throw upsertErr;
      setSuccess(`Updated Entrance Coaching category access for ${selectedStudentForCat.name}!`);
      setCatModalOpen(false);
    } catch (err: any) {
      setError("Failed to save category access: " + err.message);
    } finally {
      setSavingCatAccess(false);
    }
  };

  const handleOpenExceptionsModal = async (test: any) => {
    setSelectedTestForExceptions(test);
    setShowExceptionModal(true);
    setLoadingExceptions(true);
    try {
      const [{ data: excData }, { data: attData }] = await Promise.all([
        supabase.from("coaching_test_exceptions").select("*").eq("mock_test_id", test.id),
        supabase.from("coaching_test_attempts").select("*").eq("test_id", test.id),
      ]);
      setTestExceptions(excData || []);
      setTestAttemptsForSelectedTest(attData || []);
    } catch (e) {
      console.warn("Error fetching exceptions & attempts:", e);
    } finally {
      setLoadingExceptions(false);
    }
  };

  const handleGrantSingleStudentException = async () => {
    if (!selectedTestForExceptions || !selectedStudentForException) return;
    const validUntil = new Date(Date.now() + (exceptionHours || 24) * 3600 * 1000).toISOString();

    try {
      const excPayload = {
        mock_test_id: selectedTestForExceptions.id,
        user_id: selectedStudentForException.user_id,
        student_name: selectedStudentForException.student_name,
        student_email: selectedStudentForException.student_email,
        valid_until: validUntil,
        is_active: true,
        reason: exceptionReason || "Admin exception for missed exam window",
      };

      setTestExceptions(prev => [excPayload, ...prev]);
      setSelectedStudentForException(null);
      setSuccess(`Special test permission granted to ${selectedStudentForException.student_name} for ${exceptionHours} hours!`);

      await supabase.from("coaching_test_exceptions").insert(excPayload);

      await supabase.from("coaching_notifications").insert({
        title: "⭐ Mega Test Permission Granted",
        message: `You have been granted special permission to attempt "${selectedTestForExceptions.name}". This access window is valid for ${exceptionHours} hours until ${new Date(validUntil).toLocaleDateString()} ${new Date(validUntil).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`,
        category: "test",
        exam_id: selectedExam?.id,
        test_id: selectedTestForExceptions.id,
        target_user_id: selectedStudentForException.user_id,
      });
    } catch (err: any) {
      setError("Failed to grant exception: " + err.message);
    }
  };

  const handleOpenEmailBlastModal = (test: any) => {
    const approvedEmails = enrollments
      .filter(e => e.status === "active" && Boolean(e.student_email))
      .map(e => e.student_email);

    const totSec = test.duration || 5400;
    const h = Math.floor(totSec / 3600);
    const m = Math.floor((totSec % 3600) / 60);
    const durStr = h > 0 ? (m > 0 ? `${h} hours ${m} mins` : `${h} hours`) : `${m} mins`;

    setEmailBlastData({
      testName: test.name,
      date: test.scheduled_date || "Upcoming Date",
      startTime: test.scheduled_start_time || "10:00 AM",
      endTime: test.scheduled_end_time || "01:00 PM",
      duration: durStr,
      recipients: approvedEmails,
    });
    setEmailSendStatus("idle");
    setEmailFeedbackMessage("");
    setShowEmailBlastModal(true);
  };

  const handleSendAutomatedEmail = async (overrideData?: EmailBlastData) => {
    const dataToSend = overrideData || emailBlastData;
    if (!dataToSend.recipients || dataToSend.recipients.length === 0) {
      setError("No enrolled students with valid email addresses found.");
      return;
    }
    setIsSendingEmail(true);
    setEmailSendStatus("sending");
    setEmailFeedbackMessage(`Dispatching automated email to ${dataToSend.recipients.length} student(s) via Relicus Mailer...`);

    try {
      const res = await sendAutomatedMegaTestEmail({
        recipients: dataToSend.recipients,
        testName: dataToSend.testName,
        examName: selectedExam?.fullName || selectedExam?.id || "Entrance Coaching",
        date: dataToSend.date,
        startTime: dataToSend.startTime,
        endTime: dataToSend.endTime,
        duration: dataToSend.duration,
        isProctored: true,
      });

      if (res.success) {
        setEmailSendStatus("success");
        setEmailFeedbackMessage(res.message || `Automated email successfully delivered to ${dataToSend.recipients.length} student(s)!`);
        setSuccess(`Automated email successfully delivered to ${dataToSend.recipients.length} student(s)!`);
      } else {
        setEmailSendStatus("error");
        setEmailFeedbackMessage(res.error || "Failed to dispatch email.");
      }
    } catch (err: any) {
      setEmailSendStatus("error");
      setEmailFeedbackMessage(err.message || "Email dispatch failed");
    } finally {
      setIsSendingEmail(false);
    }
  };

  const loadAllData = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      if (!supabase || !supabase.auth || !import.meta.env.VITE_SUPABASE_URL) {
        if (showLoading) setLoading(false);
        return null;
      }

      const [
        { data: examsData, error: examsError },
        { data: categoriesData, error: categoriesError },
        { data: announcementsData, error: announcementsError },
        { data: liveClassesData, error: liveClassesError },
        { data: feedbacksData, error: feedbacksError },
      ] = await Promise.all([
        supabase.from("coaching_exams").select(`
          *,
          subjects:coaching_subjects(*),
          chapters:coaching_chapters(*),
          mockTests:coaching_mock_tests(*)
        `),
        supabase.from("coaching_exam_categories").select("*"),
        supabase.from("coaching_announcements").select("*"),
        supabase.from("coaching_live_classes").select("*"),
        supabase.from("coaching_exam_feedbacks").select("*"),
      ]);

      if (examsError) throw examsError;
      if (categoriesError) throw categoriesError;
      if (announcementsError) throw announcementsError;
      if (liveClassesError) throw liveClassesError;
      if (feedbacksError) throw feedbacksError;

      const freshExams = (examsData || []).map((ex: any) => ({
        ...ex,
        subjects: (ex.subjects || []).sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0)),
        chapters: (ex.chapters || []).sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0)),
      }));
      const freshCategories = categoriesData || [];
      const freshAnnouncements = announcementsData || [];
      const freshLiveClasses = liveClassesData || [];
      const freshFeedbacks = feedbacksData || [];

      setExams(freshExams);
      setCategories(freshCategories);
      setAnnouncements(freshAnnouncements);
      setLiveClasses(freshLiveClasses);
      setFeedbacks(freshFeedbacks);

      if (freshExams.length > 0) {
        if (!selectedExam) {
          setSelectedExam(freshExams[0]);
          fillExamForm(freshExams[0]);
        } else {
          const updatedSelected = freshExams.find((ex: any) => ex.id === selectedExam.id);
          if (updatedSelected) {
            setSelectedExam(updatedSelected);
          }
        }
      }

      return {
        exams: freshExams,
        categories: freshCategories,
        announcements: freshAnnouncements,
        liveClasses: freshLiveClasses,
        feedbacks: freshFeedbacks,
      };
    } catch (err: any) {
      setError("Failed to load data: " + err.message);
      return null;
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const refreshSelectedChapter = async (chapterId: string) => {
    try {
      const [vRes, nRes, pRes, tpRes, ctRes] = await Promise.allSettled([
        supabase.from("coaching_videos").select("*").eq("chapter_id", chapterId),
        supabase.from("coaching_notes").select("*").eq("chapter_id", chapterId),
        supabase.from("coaching_practice_questions").select("*").eq("chapter_id", chapterId),
        supabase.from("coaching_topics").select("*").eq("chapter_id", chapterId),
        supabase.from("coaching_mock_tests").select("*, questions:coaching_mock_questions(id)").eq("chapter_id", chapterId),
      ]);

      const sortOrd = (arr: any[]) => [...arr].sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
      const vData = vRes.status === "fulfilled" ? sortOrd(vRes.value.data || []) : [];
      const nData = nRes.status === "fulfilled" ? sortOrd(nRes.value.data || []) : [];
      const pData = pRes.status === "fulfilled" ? (pRes.value.data || []) : [];
      const tpData = tpRes.status === "fulfilled" && !tpRes.value.error ? sortOrd(tpRes.value.data || []) : [];
      const ctData =
        ctRes.status === "fulfilled" && !ctRes.value.error
          ? sortOrd(
              (ctRes.value.data || []).map((t: any) => ({
                ...t,
                questions_count: t.questions ? t.questions.length : (t.questions_count || 0),
              }))
            )
          : [];

      setSelectedChapter((prev: any) => {
        if (!prev || prev.id !== chapterId) return prev;
        return {
          ...prev,
          topics: tpData,
          videos: vData,
          notes: nData,
          chapterTests: ctData,
          practiceQuestions: pData,
        };
      });
    } catch (e) {
      console.error("Error refreshing chapter resources:", e);
    }
  };

  const refreshSelectedChapterTest = async (testId: string) => {
    try {
      const { data: qData } = await supabase
        .from("coaching_mock_questions")
        .select("*")
        .eq("mock_test_id", testId);
      setSelectedChapterTest((prev: any) => {
        if (!prev || prev.id !== testId) return prev;
        return {
          ...prev,
          questions: qData || [],
          questions_count: (qData || []).length,
        };
      });
    } catch (e) {
      console.error("Error refreshing chapter test questions:", e);
    }
  };

  const refreshSelectedMockTest = async (mockId: string) => {
    try {
      const { data: qData } = await supabase
        .from("coaching_mock_questions")
        .select("*")
        .eq("mock_test_id", mockId);
      setSelectedMockTest((prev: any) => {
        if (!prev || prev.id !== mockId) return prev;
        return {
          ...prev,
          questions: qData || [],
        };
      });
    } catch (e) {
      console.error("Error refreshing mock test questions:", e);
    }
  };

  const loadCoachingDoubts = async () => {
    setLoadingDoubts(true);
    try {
      const { data, error: err } = await supabase
        .from("coaching_doubts")
        .select("*")
        .order("created_at", { ascending: false });
      if (err) throw err;
      setCoachingDoubts(data || []);
    } catch (err: any) {
      console.error("Failed to load coaching doubts:", err);
    } finally {
      setLoadingDoubts(false);
    }
  };

  const handleReplyCoachingDoubt = async (doubtId: string) => {
    const text = doubtReplyText[doubtId]?.trim();
    if (!text) return;

    const currentDoubt = coachingDoubts.find((d) => d.id === doubtId);
    const existing = Array.isArray(currentDoubt?.responses) ? currentDoubt.responses : [];
    const updated = [
      ...existing,
      {
        author: "Relicus Mentor",
        message: text,
        createdAt: new Date().toISOString(),
      },
    ];

    try {
      const { error: updErr } = await supabase
        .from("coaching_doubts")
        .update({
          responses: updated,
          response: text,
          status: "Resolved",
        })
        .eq("id", doubtId);

      if (updErr) throw updErr;

      // Log notification for student
      if (currentDoubt?.user_id) {
        await supabase.from("coaching_notifications").insert({
          target_user_id: currentDoubt.user_id,
          title: "🎓 Faculty Mentor Replied to Your Doubt",
          message: `Mentor Relicus Mentor: "${text.substring(0, 60)}..."`,
          category: "doubt",
          is_read: false,
        }).catch(() => {});
      }

      setDoubtReplyText((prev) => ({ ...prev, [doubtId]: "" }));
      await loadCoachingDoubts();
    } catch (err: any) {
      setError("Failed to reply to doubt: " + err.message);
    }
  };

  const fillExamForm = (ex: any) => {
    let catId = ex.categoryId || ex.category_id || "undergraduate";
    if (categories.length > 0 && !categories.some(c => c.id === catId)) {
      catId = categories[0].id;
    }
    setExamForm({
      id: ex.id || "",
      fullName: ex.fullName || ex.full_name || "",
      tagline: ex.tagline || "",
      overview: ex.overview || "",
      nextExamDate: ex.nextExamDate || ex.next_exam_date || "2027-05-01",
      difficultyLevel: ex.difficultyLevel || ex.difficulty_level || 3,
      categoryId: catId,
      eligibility: Array.isArray(ex.eligibility) ? ex.eligibility.join(", ") : "",
      careerOpportunities:
        Array.isArray(ex.careerOpportunities) || Array.isArray(ex.career_opportunities)
          ? (ex.careerOpportunities || ex.career_opportunities).join(", ")
          : "",
      syllabusTopics:
        Array.isArray(ex.syllabusTopics) || Array.isArray(ex.syllabus_topics)
          ? (ex.syllabusTopics || ex.syllabus_topics).join(", ")
          : "",
    });
  };

  const handleSelectExam = (ex: any) => {
    setSelectedExam(ex);
    fillExamForm(ex);
    setSelectedSubject(null);
    setSelectedChapter(null);
    setSelectedChapterTest(null);
    setSelectedMockTest(null);
    setViewMode("exam");
  };

  // ── Category Operations ───────────────────────────────────────────────────
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.id || !categoryForm.title) return;

    const currentId = editingCategoryId;
    const catPayload = {
      id: categoryForm.id,
      title: categoryForm.title,
      description: categoryForm.description,
      icon: categoryForm.icon,
      sequence_number: categories.length + 1,
    };

    if (currentId) {
      setCategories(prev => prev.map(c => (c.id === currentId ? { ...c, ...catPayload } : c)));
      setSuccess(`Category "${categoryForm.title}" updated successfully.`);
    } else {
      setCategories(prev => [...prev, catPayload]);
      setSuccess(`Category "${categoryForm.title}" added successfully.`);
    }

    setCategoryForm({ id: "", title: "", description: "", icon: "🎓" });
    setEditingCategoryId(null);

    try {
      if (currentId) {
        const { error: catErr } = await supabase
          .from("coaching_exam_categories")
          .update({
            title: catPayload.title,
            description: catPayload.description,
            icon: catPayload.icon,
          })
          .eq("id", currentId);
        if (catErr) throw catErr;
      } else {
        const { error: catErr } = await supabase.from("coaching_exam_categories").insert(catPayload);
        if (catErr) throw catErr;
      }
      loadAllData(false);
    } catch (err: any) {
      setError(err.message);
      loadAllData(false);
    }
  };

  const handleDeleteCategory = async (categoryId: string, categoryTitle: string) => {
    const linkedExams = exams.filter(
      (ex: any) => ex.categoryId === categoryId || ex.category_id === categoryId
    );

    let confirmMsg = `Are you sure you want to delete the category "${categoryTitle}"?`;
    if (linkedExams.length > 0) {
      confirmMsg += `\n\nWarning: ${linkedExams.length} exam(s) are currently associated with this category. Deleting it will detach them from this category.`;
    }

    if (!window.confirm(confirmMsg)) return;

    try {
      try {
        await supabase.from("coaching_category_access").delete().eq("category_id", categoryId);
      } catch (accessErr) {
        console.warn("Category access cleanup notice:", accessErr);
      }

      if (linkedExams.length > 0) {
        await supabase.from("coaching_exams").update({ category_id: null }).eq("category_id", categoryId);
      }

      const { error: delErr } = await supabase.from("coaching_exam_categories").delete().eq("id", categoryId);
      if (delErr) throw delErr;

      setCategories(prev => prev.filter((c: any) => c.id !== categoryId));
      setSuccess(`Category "${categoryTitle}" deleted successfully.`);

      if (examForm.categoryId === categoryId) {
        const remaining = categories.filter((c: any) => c.id !== categoryId);
        setExamForm(prev => ({
          ...prev,
          categoryId: remaining.length > 0 ? remaining[0].id : "",
        }));
      }

      loadAllData(false);
    } catch (err: any) {
      setError("Failed to delete category: " + err.message);
      loadAllData(false);
    }
  };

  // ── Exam Operations ───────────────────────────────────────────────────────
  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const eligibilityArr = examForm.eligibility.split(",").map(s => s.trim()).filter(Boolean);
    const careersArr = examForm.careerOpportunities.split(",").map(s => s.trim()).filter(Boolean);
    const syllabusArr = examForm.syllabusTopics.split(",").map(s => s.trim()).filter(Boolean);

    try {
      if (viewMode === "add-exam") {
        const newExamObj = {
          id: examForm.id,
          fullName: examForm.fullName,
          tagline: examForm.tagline,
          overview: examForm.overview,
          nextExamDate: examForm.nextExamDate,
          difficultyLevel: Number(examForm.difficultyLevel),
          categoryId: examForm.categoryId,
          eligibility: eligibilityArr,
          careerOpportunities: careersArr,
          syllabusTopics: syllabusArr,
          subjects: [],
          mockTests: [],
          chapters: [],
        };

        setExams(prev => [...prev, newExamObj]);
        setSelectedExam(newExamObj);
        setViewMode("exam");
        setSuccess(`Exam ${examForm.id} registered.`);

        const { error: examErr } = await supabase.from("coaching_exams").insert({
          id: examForm.id,
          full_name: examForm.fullName,
          tagline: examForm.tagline,
          overview: examForm.overview,
          next_exam_date: examForm.nextExamDate,
          difficulty_level: Number(examForm.difficultyLevel),
          category_id: examForm.categoryId,
          eligibility: eligibilityArr,
          career_opportunities: careersArr,
          syllabus_topics: syllabusArr,
        });
        if (examErr) throw examErr;

        await supabase.from("coaching_notifications").insert({
          title: "New Exam Added",
          message: `The exam ${examForm.id} (${examForm.fullName}) is now open for preparation!`,
          category: "assignment",
          exam_id: examForm.id,
        });

        loadAllData(false);
      } else {
        const updatedFields = {
          fullName: examForm.fullName,
          full_name: examForm.fullName,
          tagline: examForm.tagline,
          overview: examForm.overview,
          nextExamDate: examForm.nextExamDate,
          next_exam_date: examForm.nextExamDate,
          difficultyLevel: Number(examForm.difficultyLevel),
          difficulty_level: Number(examForm.difficultyLevel),
          categoryId: examForm.categoryId,
          category_id: examForm.categoryId,
          eligibility: eligibilityArr,
          careerOpportunities: careersArr,
          career_opportunities: careersArr,
          syllabusTopics: syllabusArr,
          syllabus_topics: syllabusArr,
        };

        setSelectedExam((prev: any) => (prev ? { ...prev, ...updatedFields } : prev));
        setExams(prev => prev.map(ex => (ex.id === selectedExam.id ? { ...ex, ...updatedFields } : ex)));
        setSuccess(`Exam ${selectedExam.id} profile updated.`);

        const { error: examErr } = await supabase
          .from("coaching_exams")
          .update({
            full_name: examForm.fullName,
            tagline: examForm.tagline,
            overview: examForm.overview,
            next_exam_date: examForm.nextExamDate,
            difficulty_level: Number(examForm.difficultyLevel),
            category_id: examForm.categoryId,
            eligibility: eligibilityArr,
            career_opportunities: careersArr,
            syllabus_topics: syllabusArr,
          })
          .eq("id", selectedExam.id);
        if (examErr) throw examErr;

        loadAllData(false);
      }
    } catch (err: any) {
      setError(err.message);
      loadAllData(false);
    }
  };

  const handleDeleteExam = async (examId: string) => {
    if (!window.confirm(`Are you sure you want to delete the exam ${examId}?`)) return;

    setExams(prev => prev.filter(ex => ex.id !== examId));
    setSelectedExam(null);
    setSuccess(`Exam ${examId} deleted.`);

    try {
      const { error: delErr } = await supabase.from("coaching_exams").delete().eq("id", examId);
      if (delErr) throw delErr;
      loadAllData(false);
    } catch (err: any) {
      setError(err.message);
      loadAllData(false);
    }
  };

  // ── Subject Operations ────────────────────────────────────────────────────
  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam) return;

    const currentSubId = editingSubjectId;
    const subName = subjectForm.name;
    const subIcon = subjectForm.icon;
    const subColor = subjectForm.color;

    try {
      if (currentSubId) {
        setSelectedExam((prev: any) => {
          if (!prev) return prev;
          const updatedSubs = (prev.subjects || []).map((s: any) =>
            s.id === currentSubId ? { ...s, name: subName, icon: subIcon, color: subColor } : s
          );
          return { ...prev, subjects: updatedSubs };
        });
        setExams(prev =>
          prev.map(ex => {
            if (ex.id !== selectedExam.id) return ex;
            const updatedSubs = (ex.subjects || []).map((s: any) =>
              s.id === currentSubId ? { ...s, name: subName, icon: subIcon, color: subColor } : s
            );
            return { ...ex, subjects: updatedSubs };
          })
        );
        if (selectedSubject?.id === currentSubId) {
          setSelectedSubject((prev: any) => (prev ? { ...prev, name: subName, icon: subIcon, color: subColor } : null));
        }
        setSuccess("Subject updated successfully.");

        setIsAddingSubject(false);
        setEditingSubjectId(null);
        setSubjectForm({ id: "", name: "", icon: "📐", color: "bg-blue-500" });

        const { error: subErr } = await supabase
          .from("coaching_subjects")
          .update({ name: subName, icon: subIcon, color: subColor })
          .eq("id", currentSubId);
        if (subErr) throw subErr;
      } else {
        const subId = subjectForm.id || `sub-${Math.random().toString(36).substr(2, 9)}`;
        const newSub = {
          id: subId,
          exam_id: selectedExam.id,
          name: subName,
          icon: subIcon,
          color: subColor,
          chapters_count: 0,
          mock_tests_count: 0,
          chaptersCount: 0,
          mockTestsCount: 0,
        };

        setSelectedExam((prev: any) => (prev ? { ...prev, subjects: [...(prev.subjects || []), newSub] } : prev));
        setExams(prev => prev.map(ex => (ex.id === selectedExam.id ? { ...ex, subjects: [...(ex.subjects || []), newSub] } : ex)));
        setSuccess("Subject created.");

        setIsAddingSubject(false);
        setEditingSubjectId(null);
        setSubjectForm({ id: "", name: "", icon: "📐", color: "bg-blue-500" });

        const { error: subErr } = await supabase.from("coaching_subjects").insert({
          id: subId,
          exam_id: selectedExam.id,
          name: subName,
          icon: subIcon,
          color: subColor,
          chapters_count: 0,
          mock_tests_count: 0,
        });
        if (subErr) throw subErr;
      }
      loadAllData(false);
    } catch (err: any) {
      setError(err.message);
      loadAllData(false);
    }
  };

  const handleDeleteSubject = async (subId: string, subName: string) => {
    if (
      !window.confirm(
        `Are you sure you want to delete the subject "${subName}"? All chapters and questions inside this subject will also be deleted.`
      )
    )
      return;

    setSelectedExam((prev: any) => {
      if (!prev) return prev;
      return { ...prev, subjects: (prev.subjects || []).filter((s: any) => s.id !== subId) };
    });
    setExams(prev =>
      prev.map(ex => {
        if (ex.id !== selectedExam?.id) return ex;
        return { ...ex, subjects: (ex.subjects || []).filter((s: any) => s.id !== subId) };
      })
    );
    if (selectedSubject?.id === subId) {
      setSelectedSubject(null);
      setSelectedChapter(null);
    }
    setSuccess(`Subject "${subName}" deleted.`);

    try {
      const { error: delErr } = await supabase.from("coaching_subjects").delete().eq("id", subId);
      if (delErr) throw delErr;
      loadAllData(false);
    } catch (err: any) {
      setError("Failed to delete subject: " + err.message);
      loadAllData(false);
    }
  };

  const handleMoveSubject = async (index: number, direction: "up" | "down") => {
    if (!selectedExam) return;
    const currentSubjects = [...(selectedExam.subjects || [])].sort(
      (a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0)
    );
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= currentSubjects.length) return;

    const itemA = currentSubjects[index];
    const itemB = currentSubjects[targetIndex];
    currentSubjects[index] = itemB;
    currentSubjects[targetIndex] = itemA;

    const updated = currentSubjects.map((sub: any, idx: number) => ({ ...sub, order_index: idx }));

    setSelectedExam((prev: any) => (prev ? { ...prev, subjects: updated } : prev));
    setExams(prev => prev.map((ex: any) => (ex.id === selectedExam.id ? { ...ex, subjects: updated } : ex)));

    try {
      await Promise.all([
        supabase.from("coaching_subjects").update({ order_index: targetIndex }).eq("id", itemA.id),
        supabase.from("coaching_subjects").update({ order_index: index }).eq("id", itemB.id),
      ]);
    } catch (err: any) {
      console.error("Failed to reorder subjects:", err);
      loadAllData(false);
    }
  };

  const handleMoveChapter = async (subjectId: string, index: number, direction: "up" | "down") => {
    if (!selectedExam) return;
    const allChapters = [...(selectedExam.chapters || [])];
    const subjectChapters = allChapters
      .filter((ch: any) => ch.subject_id === subjectId)
      .sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0));

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= subjectChapters.length) return;

    const itemA = subjectChapters[index];
    const itemB = subjectChapters[targetIndex];
    subjectChapters[index] = itemB;
    subjectChapters[targetIndex] = itemA;

    const otherChapters = allChapters.filter((ch: any) => ch.subject_id !== subjectId);
    const updatedSubjectChapters = subjectChapters.map((ch: any, idx: number) => ({ ...ch, order_index: idx }));
    const newAllChapters = [...otherChapters, ...updatedSubjectChapters];

    setSelectedExam((prev: any) => (prev ? { ...prev, chapters: newAllChapters } : prev));
    setExams(prev => prev.map((ex: any) => (ex.id === selectedExam.id ? { ...ex, chapters: newAllChapters } : ex)));

    try {
      await Promise.all([
        supabase.from("coaching_chapters").update({ order_index: targetIndex }).eq("id", itemA.id),
        supabase.from("coaching_chapters").update({ order_index: index }).eq("id", itemB.id),
      ]);
    } catch (err: any) {
      console.error("Failed to reorder chapters:", err);
      loadAllData(false);
    }
  };

  // ── Chapter & Content Operations ─────────────────────────────────────────
  const handleAddChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam || !selectedSubject) return;

    const currentChId = editingChapterId;
    const chName = chapterForm.name;

    try {
      if (currentChId) {
        setSelectedExam((prev: any) => {
          if (!prev) return prev;
          const nextChs = (prev.chapters || []).map((ch: any) => (ch.id === currentChId ? { ...ch, name: chName } : ch));
          return { ...prev, chapters: nextChs };
        });
        setExams(prev =>
          prev.map(ex => {
            if (ex.id !== selectedExam.id) return ex;
            return {
              ...ex,
              chapters: (ex.chapters || []).map((ch: any) => (ch.id === currentChId ? { ...ch, name: chName } : ch)),
            };
          })
        );
        if (selectedChapter?.id === currentChId) {
          setSelectedChapter((prev: any) => (prev ? { ...prev, name: chName } : null));
        }
        setSuccess("Chapter updated successfully.");

        setIsAddingChapter(false);
        setEditingChapterId(null);
        setChapterForm({ id: "", name: "" });

        const { error: chErr } = await supabase.from("coaching_chapters").update({ name: chName }).eq("id", currentChId);
        if (chErr) throw chErr;
      } else {
        const chId = chapterForm.id || `ch-${Math.random().toString(36).substr(2, 9)}`;
        const newCh = {
          id: chId,
          exam_id: selectedExam.id,
          subject_id: selectedSubject.id,
          name: chName,
          progress: 0,
        };

        setSelectedExam((prev: any) => (prev ? { ...prev, chapters: [...(prev.chapters || []), newCh] } : prev));
        setExams(prev => prev.map(ex => (ex.id === selectedExam.id ? { ...ex, chapters: [...(ex.chapters || []), newCh] } : ex)));
        setSelectedSubject((prev: any) => {
          if (!prev) return prev;
          const count = (prev.chaptersCount || prev.chapters_count || 0) + 1;
          return { ...prev, chaptersCount: count, chapters_count: count };
        });
        setSuccess("Chapter added to subject.");

        setIsAddingChapter(false);
        setEditingChapterId(null);
        setChapterForm({ id: "", name: "" });

        const { error: chErr } = await supabase.from("coaching_chapters").insert({
          id: chId,
          exam_id: selectedExam.id,
          subject_id: selectedSubject.id,
          name: chName,
          progress: 0,
        });
        if (chErr) throw chErr;

        await supabase
          .from("coaching_subjects")
          .update({ chapters_count: (selectedSubject.chaptersCount || selectedSubject.chapters_count || 0) + 1 })
          .eq("id", selectedSubject.id);
      }
      loadAllData(false);
    } catch (err: any) {
      setError(err.message);
      loadAllData(false);
    }
  };

  const handleDeleteChapter = async (chId: string, chName: string) => {
    if (!window.confirm(`Are you sure you want to delete chapter "${chName}"? All videos, notes, and questions inside will be deleted.`)) return;

    try {
      const { error: delErr } = await supabase.from("coaching_chapters").delete().eq("id", chId);
      if (delErr) throw delErr;

      try {
        if (selectedExam?.id) {
          await supabase.from("coaching_notifications").delete().eq("exam_id", selectedExam.id).ilike("message", `%${chName}%`);
        }
      } catch (notifErr) {
        console.warn("Notification cleanup notice:", notifErr);
      }

      if (selectedSubject) {
        const currentCount = selectedSubject.chaptersCount || selectedSubject.chapters_count || 1;
        await supabase
          .from("coaching_subjects")
          .update({ chapters_count: Math.max(0, currentCount - 1) })
          .eq("id", selectedSubject.id);
      }

      setSelectedExam((prev: any) => {
        if (!prev) return prev;
        return { ...prev, chapters: (prev.chapters || []).filter((ch: any) => ch.id !== chId) };
      });
      setExams(prev =>
        prev.map(ex => {
          if (ex.id !== selectedExam?.id) return ex;
          return { ...ex, chapters: (ex.chapters || []).filter((ch: any) => ch.id !== chId) };
        })
      );
      if (selectedChapter?.id === chId) {
        setSelectedChapter(null);
      }
      if (selectedSubject) {
        setSelectedSubject((prev: any) => {
          if (!prev) return prev;
          const count = Math.max(0, (prev.chaptersCount || prev.chapters_count || 1) - 1);
          return { ...prev, chaptersCount: count, chapters_count: count };
        });
      }
      setSuccess(`Chapter "${chName}" deleted.`);
      loadAllData(false);
    } catch (err: any) {
      setError("Failed to delete chapter: " + err.message);
      loadAllData(false);
    }
  };

  // ── Topic Operations ──────────────────────────────────────────────────────
  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChapter) return;

    const currentTopicId = editingTopicId;
    const tTitle = topicForm.title.trim();
    const tDesc = topicForm.description.trim();
    if (!tTitle) return;

    const existingTopics = selectedChapter.topics || [];

    if (currentTopicId) {
      setSelectedChapter((prev: any) => ({
        ...prev,
        topics: (prev?.topics || []).map((tp: any) =>
          tp.id === currentTopicId ? { ...tp, title: tTitle, description: tDesc } : tp
        ),
      }));
      setSuccess("Topic updated.");
    } else {
      const topicId = topicForm.id || `tp-${Math.random().toString(36).substr(2, 9)}`;
      const newTopic = {
        id: topicId,
        chapter_id: selectedChapter.id,
        title: tTitle,
        description: tDesc,
        order_index: existingTopics.length,
      };
      setSelectedChapter((prev: any) => ({
        ...prev,
        topics: [...(prev?.topics || []), newTopic],
      }));
      setSuccess("Topic added to chapter.");

      setIsAddingTopic(false);
      setEditingTopicId(null);
      setTopicForm({ id: "", title: "", description: "" });

      try {
        const { error: tpErr } = await supabase.from("coaching_topics").insert(newTopic);
        if (tpErr) throw tpErr;
        refreshSelectedChapter(selectedChapter.id);
      } catch (err: any) {
        setError(err.message);
        refreshSelectedChapter(selectedChapter.id);
      }
      return;
    }

    setIsAddingTopic(false);
    setEditingTopicId(null);
    setTopicForm({ id: "", title: "", description: "" });

    try {
      const { error: tpErr } = await supabase
        .from("coaching_topics")
        .update({ title: tTitle, description: tDesc })
        .eq("id", currentTopicId);
      if (tpErr) throw tpErr;
      refreshSelectedChapter(selectedChapter.id);
    } catch (err: any) {
      setError(err.message);
      refreshSelectedChapter(selectedChapter.id);
    }
  };

  const handleDeleteTopic = async (topicId: string, title: string) => {
    if (!window.confirm(`Delete topic "${title}"?`)) return;
    setSelectedChapter((prev: any) => ({
      ...prev,
      topics: (prev?.topics || []).filter((tp: any) => tp.id !== topicId),
    }));
    setSuccess("Topic deleted.");
    try {
      const { error: delErr } = await supabase.from("coaching_topics").delete().eq("id", topicId);
      if (delErr) throw delErr;
      if (selectedChapter) refreshSelectedChapter(selectedChapter.id);
    } catch (err: any) {
      setError("Failed to delete topic: " + err.message);
      if (selectedChapter) refreshSelectedChapter(selectedChapter.id);
    }
  };

  const handleMoveTopic = async (index: number, direction: "up" | "down") => {
    if (!selectedChapter) return;
    const list = [...(selectedChapter.topics || [])].sort(
      (a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0)
    );
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= list.length) return;

    const itemA = list[index];
    const itemB = list[targetIndex];
    list[index] = itemB;
    list[targetIndex] = itemA;
    const updated = list.map((tp: any, idx: number) => ({ ...tp, order_index: idx }));

    setSelectedChapter((prev: any) => (prev ? { ...prev, topics: updated } : prev));
    try {
      await Promise.all([
        supabase.from("coaching_topics").update({ order_index: targetIndex }).eq("id", itemA.id),
        supabase.from("coaching_topics").update({ order_index: index }).eq("id", itemB.id),
      ]);
    } catch (err: any) {
      console.error("Failed to reorder topics:", err);
      refreshSelectedChapter(selectedChapter.id);
    }
  };

  // ── Chapter Test Operations ───────────────────────────────────────────────
  const handleAddChapterTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam || !selectedChapter) return;

    const currentId = editingChapterTestId;
    const tName = chapterTestForm.name.trim();
    const tDesc = chapterTestForm.description.trim();
    const tDuration =
      (Number(chapterTestForm.durationHours || 0) * 60 + Number(chapterTestForm.durationMinutes || 0)) * 60 || 900;
    const tProc = Boolean(chapterTestForm.isProctored);
    const existingList = selectedChapter.chapterTests || [];

    if (currentId) {
      const patch = { name: tName, description: tDesc, duration: tDuration, is_proctored: tProc };
      setSelectedChapter((prev: any) => ({
        ...prev,
        chapterTests: (prev?.chapterTests || []).map((ct: any) => (ct.id === currentId ? { ...ct, ...patch } : ct)),
      }));
      if (selectedChapterTest?.id === currentId) {
        setSelectedChapterTest((prev: any) => (prev ? { ...prev, ...patch } : prev));
      }
      setSuccess("Chapter test updated.");
      setIsAddingChapterTest(false);
      setEditingChapterTestId(null);

      try {
        const { error: uErr } = await supabase.from("coaching_mock_tests").update(patch).eq("id", currentId);
        if (uErr) throw uErr;
        refreshSelectedChapter(selectedChapter.id);
      } catch (err: any) {
        setError(err.message);
        refreshSelectedChapter(selectedChapter.id);
      }
      return;
    }

    const testId = chapterTestForm.id || `ch-test-${Math.random().toString(36).substr(2, 9)}`;
    const newTest = {
      id: testId,
      exam_id: selectedExam.id,
      subject_id: selectedSubject?.id || null,
      chapter_id: selectedChapter.id,
      name: tName,
      description: tDesc,
      type: "chapter",
      duration: tDuration,
      questions_count: 0,
      test_type: "chapter",
      attempt_type: "multiple",
      is_proctored: tProc,
      test_category: "mock",
      order_index: existingList.length,
    };

    setSelectedChapter((prev: any) => ({
      ...prev,
      chapterTests: [...(prev?.chapterTests || []), newTest],
    }));
    setSelectedChapterTest({ ...newTest, questions: [] });
    setSuccess("Chapter test created! Add questions below.");
    setIsAddingChapterTest(false);
    setEditingChapterTestId(null);

    try {
      const { error: iErr } = await supabase.from("coaching_mock_tests").insert(newTest);
      if (iErr) throw iErr;
      refreshSelectedChapter(selectedChapter.id);
    } catch (err: any) {
      setError(err.message);
      refreshSelectedChapter(selectedChapter.id);
    }
  };

  const handleDeleteChapterTest = async (testId: string, testName: string) => {
    if (!window.confirm(`Delete chapter test "${testName}" and all its questions?`)) return;
    setSelectedChapter((prev: any) => ({
      ...prev,
      chapterTests: (prev?.chapterTests || []).filter((ct: any) => ct.id !== testId),
    }));
    if (selectedChapterTest?.id === testId) setSelectedChapterTest(null);
    setSuccess("Chapter test deleted.");

    try {
      const { error: dErr } = await supabase.from("coaching_mock_tests").delete().eq("id", testId);
      if (dErr) throw dErr;
      if (selectedChapter) refreshSelectedChapter(selectedChapter.id);
    } catch (err: any) {
      setError("Failed to delete chapter test: " + err.message);
      if (selectedChapter) refreshSelectedChapter(selectedChapter.id);
    }
  };

  const handleMoveChapterTest = async (index: number, direction: "up" | "down") => {
    if (!selectedChapter) return;
    const list = [...(selectedChapter.chapterTests || [])].sort(
      (a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0)
    );
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= list.length) return;

    const itemA = list[index];
    const itemB = list[targetIndex];
    list[index] = itemB;
    list[targetIndex] = itemA;
    const updated = list.map((ct: any, idx: number) => ({ ...ct, order_index: idx }));

    setSelectedChapter((prev: any) => (prev ? { ...prev, chapterTests: updated } : prev));
    try {
      await Promise.all([
        supabase.from("coaching_mock_tests").update({ order_index: targetIndex }).eq("id", itemA.id),
        supabase.from("coaching_mock_tests").update({ order_index: index }).eq("id", itemB.id),
      ]);
    } catch (err: any) {
      console.error("Failed to reorder chapter tests:", err);
      refreshSelectedChapter(selectedChapter.id);
    }
  };

  const handleAddChapterTestQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam || !selectedChapterTest) return;

    const currentQId = editingQuestionId;
    const qText = questionForm.question;
    const qOptions = [questionForm.optionA, questionForm.optionB, questionForm.optionC, questionForm.optionD];
    const qCorrect = questionForm.correctAnswer;
    const qExpl = questionForm.explanation;
    const qTopic = questionForm.topic;
    const qImageUrl = questionForm.imageUrl || "";

    if (currentQId) {
      setSelectedChapterTest((prev: any) => ({
        ...prev,
        questions: (prev?.questions || []).map((q: any) =>
          q.id === currentQId
            ? { ...q, question: qText, options: qOptions, correct_answer: qCorrect, explanation: qExpl, topic: qTopic, image_url: qImageUrl }
            : q
        ),
      }));
      setSuccess("Question updated.");
    } else {
      const tempId = `ctq-${Math.random().toString(36).substr(2, 9)}`;
      const newQ = {
        id: tempId,
        mock_test_id: selectedChapterTest.id,
        question: qText,
        options: qOptions,
        correct_answer: qCorrect,
        explanation: qExpl,
        subject: selectedSubject?.name || selectedExam.subjects?.[0]?.name || "General",
        topic: qTopic,
        image_url: qImageUrl,
      };
      setSelectedChapterTest((prev: any) => ({
        ...prev,
        questions: [...(prev?.questions || []), newQ],
        questions_count: (prev?.questions_count || prev?.questions?.length || 0) + 1,
      }));
      setSuccess("Question added to chapter test.");
    }

    setIsAddingQuestion(false);
    setEditingQuestionId(null);
    setQuestionForm({
      question: "",
      optionA: "",
      optionB: "",
      optionC: "",
      optionD: "",
      correctAnswer: 0,
      explanation: "",
      topic: "",
      imageUrl: "",
    });

    try {
      if (currentQId) {
        const { error: qErr } = await supabase
          .from("coaching_mock_questions")
          .update({
            question: qText,
            options: qOptions,
            correct_answer: qCorrect,
            explanation: qExpl,
            topic: qTopic,
            image_url: qImageUrl,
          })
          .eq("id", currentQId);
        if (qErr) throw qErr;
      } else {
        const { error: qErr } = await supabase.from("coaching_mock_questions").insert({
          mock_test_id: selectedChapterTest.id,
          question: qText,
          options: qOptions,
          correct_answer: qCorrect,
          explanation: qExpl,
          subject: selectedSubject?.name || selectedExam.subjects?.[0]?.name || "General",
          topic: qTopic,
          image_url: qImageUrl,
        });
        if (qErr) throw qErr;

        const { count } = await supabase
          .from("coaching_mock_questions")
          .select("*", { count: "exact", head: true })
          .eq("mock_test_id", selectedChapterTest.id);

        await supabase
          .from("coaching_mock_tests")
          .update({ questions_count: count || 0 })
          .eq("id", selectedChapterTest.id);
      }
      refreshSelectedChapterTest(selectedChapterTest.id);
      if (selectedChapter) refreshSelectedChapter(selectedChapter.id);
    } catch (err: any) {
      setError(err.message);
      refreshSelectedChapterTest(selectedChapterTest.id);
    }
  };

  const handleDeleteChapterTestQuestion = async (qId: string) => {
    if (!selectedChapterTest || !window.confirm("Delete this question?")) return;

    setSelectedChapterTest((prev: any) => ({
      ...prev,
      questions: (prev?.questions || []).filter((q: any) => q.id !== qId),
      questions_count: Math.max(0, (prev?.questions_count || prev?.questions?.length || 1) - 1),
    }));
    setSuccess("Question deleted.");

    try {
      const { error: delErr } = await supabase.from("coaching_mock_questions").delete().eq("id", qId);
      if (delErr) throw delErr;

      const { count } = await supabase
        .from("coaching_mock_questions")
        .select("*", { count: "exact", head: true })
        .eq("mock_test_id", selectedChapterTest.id);

      await supabase
        .from("coaching_mock_tests")
        .update({ questions_count: count || 0 })
        .eq("id", selectedChapterTest.id);

      refreshSelectedChapterTest(selectedChapterTest.id);
      if (selectedChapter) refreshSelectedChapter(selectedChapter.id);
    } catch (err: any) {
      setError("Failed to delete question: " + err.message);
      refreshSelectedChapterTest(selectedChapterTest.id);
    }
  };

  const extractThumbnailFromUrl = (url: string) => {
    if (!url) return "";
    const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/i);
    if (ytMatch && ytMatch[1]) {
      return `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
    }
    const gdMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
    if (gdMatch && gdMatch[1]) {
      return `https://drive.google.com/thumbnail?id=${gdMatch[1]}&sz=w800`;
    }
    return "";
  };

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam || !selectedChapter) return;

    const currentVidId = editingVideoId;
    const vTitle = videoForm.title;
    const vDesc = videoForm.description?.trim() || "";
    const vDuration = videoForm.duration;
    const vUrl = videoForm.url || "https://www.w3schools.com/html/mov_bbb.mp4";
    const vThumbnailUrl = videoForm.thumbnailUrl?.trim() || extractThumbnailFromUrl(vUrl);
    const vIsFreePreview = Boolean(videoForm.isFreePreview);

    if (currentVidId) {
      setSelectedChapter((prev: any) => ({
        ...prev,
        videos: (prev?.videos || []).map((v: any) =>
          v.id === currentVidId
            ? { ...v, title: vTitle, description: vDesc, duration: vDuration, url: vUrl, thumbnail_url: vThumbnailUrl, is_free_preview: vIsFreePreview }
            : vIsFreePreview
            ? { ...v, is_free_preview: false }
            : v
        ),
      }));
      setSuccess("Video updated successfully.");
    } else {
      const vidId = videoForm.id || `v-${Math.random().toString(36).substr(2, 9)}`;
      const newVideo = {
        id: vidId,
        chapter_id: selectedChapter.id,
        title: vTitle,
        description: vDesc,
        duration: vDuration,
        url: vUrl,
        thumbnail_url: vThumbnailUrl,
        is_free_preview: vIsFreePreview,
        is_watched: false,
      };
      setSelectedChapter((prev: any) => ({
        ...prev,
        videos: [
          ...(prev?.videos || []).map((v: any) => (vIsFreePreview ? { ...v, is_free_preview: false } : v)),
          newVideo,
        ],
      }));
      setSuccess("Video added to chapter.");
    }

    setIsAddingVideo(false);
    setEditingVideoId(null);
    setVideoForm({ id: "", title: "", description: "", duration: "15:00", url: "", thumbnailUrl: "", isFreePreview: false });

    try {
      if (vIsFreePreview) {
        await supabase.from("coaching_videos").update({ is_free_preview: false }).eq("chapter_id", selectedChapter.id);
      }

      if (currentVidId) {
        const { error: vErr } = await supabase
          .from("coaching_videos")
          .update({
            title: vTitle,
            description: vDesc,
            duration: vDuration,
            url: vUrl,
            thumbnail_url: vThumbnailUrl,
            is_free_preview: vIsFreePreview,
          })
          .eq("id", currentVidId);
        if (vErr) throw vErr;
      } else {
        const vidId = videoForm.id || `v-${Math.random().toString(36).substr(2, 9)}`;
        const { error: vErr } = await supabase.from("coaching_videos").insert({
          id: vidId,
          chapter_id: selectedChapter.id,
          title: vTitle,
          description: vDesc,
          duration: vDuration,
          url: vUrl,
          thumbnail_url: vThumbnailUrl,
          is_free_preview: vIsFreePreview,
          is_watched: false,
        });
        if (vErr) throw vErr;
      }
      refreshSelectedChapter(selectedChapter.id);
    } catch (err: any) {
      setError(err.message);
      refreshSelectedChapter(selectedChapter.id);
    }
  };

  const handleDeleteVideo = async (vidId: string, vidTitle: string) => {
    if (!window.confirm(`Delete video "${vidTitle}"?`)) return;

    setSelectedChapter((prev: any) => ({
      ...prev,
      videos: (prev?.videos || []).filter((v: any) => v.id !== vidId),
    }));
    setSuccess("Video deleted.");

    try {
      const { error: delErr } = await supabase.from("coaching_videos").delete().eq("id", vidId);
      if (delErr) throw delErr;
      if (selectedChapter) refreshSelectedChapter(selectedChapter.id);
    } catch (err: any) {
      setError("Failed to delete video: " + err.message);
      if (selectedChapter) refreshSelectedChapter(selectedChapter.id);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam || !selectedChapter) return;

    if (!noteForm.pdfUrl) {
      setError("Please upload a PDF document (under 2 MB) before saving.");
      return;
    }

    const currentNoteId = editingNoteId;
    const nTitle = noteForm.title.trim() || "Study Material";
    const nDesc = noteForm.description?.trim() || "";
    const nSize = noteForm.size || "1.0 MB";
    const nPdf = noteForm.pdfUrl;

    if (currentNoteId) {
      setSelectedChapter((prev: any) => ({
        ...prev,
        notes: (prev?.notes || []).map((n: any) => (n.id === currentNoteId ? { ...n, title: nTitle, description: nDesc, size: nSize, pdf_url: nPdf } : n)),
      }));
      setSuccess("Study material updated successfully.");
    } else {
      const noteId = noteForm.id || `n-${Math.random().toString(36).substr(2, 9)}`;
      const newNote = {
        id: noteId,
        chapter_id: selectedChapter.id,
        title: nTitle,
        description: nDesc,
        size: nSize,
        pdf_url: nPdf,
        is_bookmarked: false,
      };
      setSelectedChapter((prev: any) => ({
        ...prev,
        notes: [...(prev?.notes || []), newNote],
      }));
      setSuccess("Study material added.");
    }

    setIsAddingNote(false);
    setEditingNoteId(null);
    setNoteForm({ id: "", title: "", description: "", size: "1.5 MB", pdfUrl: "" });

    try {
      if (currentNoteId) {
        const { error: nErr } = await supabase
          .from("coaching_notes")
          .update({ title: nTitle, description: nDesc, size: nSize, pdf_url: nPdf })
          .eq("id", currentNoteId);
        if (nErr) throw nErr;
      } else {
        const noteId = noteForm.id || `n-${Math.random().toString(36).substr(2, 9)}`;
        const { error: nErr } = await supabase.from("coaching_notes").insert({
          id: noteId,
          chapter_id: selectedChapter.id,
          title: nTitle,
          description: nDesc,
          size: nSize,
          pdf_url: nPdf,
          is_bookmarked: false,
        });
        if (nErr) throw nErr;
      }
      refreshSelectedChapter(selectedChapter.id);
    } catch (err: any) {
      setError(err.message);
      refreshSelectedChapter(selectedChapter.id);
    }
  };

  const handleDeleteNote = async (noteId: string, noteTitle: string) => {
    if (!window.confirm(`Delete revision note "${noteTitle}"?`)) return;

    setSelectedChapter((prev: any) => ({
      ...prev,
      notes: (prev?.notes || []).filter((n: any) => n.id !== noteId),
    }));
    setSuccess("Revision note deleted.");

    try {
      const { error: delErr } = await supabase.from("coaching_notes").delete().eq("id", noteId);
      if (delErr) throw delErr;
      if (selectedChapter) refreshSelectedChapter(selectedChapter.id);
    } catch (err: any) {
      setError("Failed to delete note: " + err.message);
      if (selectedChapter) refreshSelectedChapter(selectedChapter.id);
    }
  };

  const handleAddPractice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam || !selectedChapter) return;

    const currentPracticeId = editingPracticeId;
    const pQuestion = practiceForm.question;
    const pOptions = [practiceForm.optionA, practiceForm.optionB, practiceForm.optionC, practiceForm.optionD];
    const pCorrect = practiceForm.correctAnswer;
    const pExpl = practiceForm.explanation;
    const pImageUrl = practiceForm.imageUrl || "";

    if (currentPracticeId) {
      setSelectedChapter((prev: any) => ({
        ...prev,
        practiceQuestions: (prev?.practiceQuestions || []).map((p: any) =>
          p.id === currentPracticeId
            ? { ...p, question: pQuestion, options: pOptions, correct_answer: pCorrect, explanation: pExpl, image_url: pImageUrl }
            : p
        ),
      }));
      setSuccess("Practice question updated.");
    } else {
      const tempId = `pq-${Math.random().toString(36).substr(2, 9)}`;
      const newPQ = {
        id: tempId,
        chapter_id: selectedChapter.id,
        question: pQuestion,
        options: pOptions,
        correct_answer: pCorrect,
        explanation: pExpl,
        image_url: pImageUrl,
      };
      setSelectedChapter((prev: any) => ({
        ...prev,
        practiceQuestions: [...(prev?.practiceQuestions || []), newPQ],
      }));
      setSuccess("Practice question added.");
    }

    setIsAddingPractice(false);
    setEditingPracticeId(null);
    setPracticeForm({
      question: "",
      optionA: "",
      optionB: "",
      optionC: "",
      optionD: "",
      correctAnswer: 0,
      explanation: "",
      imageUrl: "",
    });

    try {
      if (currentPracticeId) {
        const { error: prErr } = await supabase
          .from("coaching_practice_questions")
          .update({
            question: pQuestion,
            options: pOptions,
            correct_answer: pCorrect,
            explanation: pExpl,
            image_url: pImageUrl,
          })
          .eq("id", currentPracticeId);
        if (prErr) throw prErr;
      } else {
        const { error: prErr } = await supabase.from("coaching_practice_questions").insert({
          chapter_id: selectedChapter.id,
          question: pQuestion,
          options: pOptions,
          correct_answer: pCorrect,
          explanation: pExpl,
          image_url: pImageUrl,
        });
        if (prErr) throw prErr;
      }
      refreshSelectedChapter(selectedChapter.id);
    } catch (err: any) {
      setError(err.message);
      refreshSelectedChapter(selectedChapter.id);
    }
  };

  const handleDeletePractice = async (pracId: string) => {
    if (!window.confirm("Delete this practice question?")) return;

    setSelectedChapter((prev: any) => ({
      ...prev,
      practiceQuestions: (prev?.practiceQuestions || []).filter((p: any) => p.id !== pracId),
    }));
    setSuccess("Practice question deleted.");

    try {
      const { error: delErr } = await supabase.from("coaching_practice_questions").delete().eq("id", pracId);
      if (delErr) throw delErr;
      if (selectedChapter) refreshSelectedChapter(selectedChapter.id);
    } catch (err: any) {
      setError("Failed to delete question: " + err.message);
      if (selectedChapter) refreshSelectedChapter(selectedChapter.id);
    }
  };

  // ── Live Classes Operations ───────────────────────────────────────────────
  const handleScheduleLive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam) return;

    const currentLiveId = editingLiveId;
    const lTopic = liveForm.topic;
    const lTime = new Date(liveForm.scheduledTime).toISOString();
    const lDuration = Number(liveForm.duration);
    const lUrl = liveForm.url || "https://youtube.com/live";
    const lStatus = liveForm.status;

    if (currentLiveId) {
      setLiveClasses(prev =>
        prev.map((l: any) =>
          l.id === currentLiveId
            ? { ...l, topic: lTopic, scheduled_time: lTime, scheduledTime: liveForm.scheduledTime, duration: lDuration, url: lUrl, status: lStatus }
            : l
        )
      );
      setSuccess("Live session schedule updated.");
    } else {
      const tempLiveId = `live-${Math.random().toString(36).substr(2, 9)}`;
      const newLive = {
        id: tempLiveId,
        exam_id: selectedExam.id,
        subject_id: selectedExam.subjects?.[0]?.id || "math",
        topic: lTopic,
        scheduled_time: lTime,
        scheduledTime: liveForm.scheduledTime,
        duration: lDuration,
        url: lUrl,
        status: lStatus,
      };
      setLiveClasses(prev => [newLive, ...prev]);
      setSuccess("Live class scheduled successfully.");
    }

    setEditingLiveId(null);
    setLiveForm({ topic: "", scheduledTime: "", duration: 60, url: "", status: "scheduled" });

    try {
      if (currentLiveId) {
        const { error: liveErr } = await supabase
          .from("coaching_live_classes")
          .update({ topic: lTopic, scheduled_time: lTime, duration: lDuration, url: lUrl, status: lStatus })
          .eq("id", currentLiveId);
        if (liveErr) throw liveErr;
      } else {
        const { error: liveErr } = await supabase.from("coaching_live_classes").insert({
          exam_id: selectedExam.id,
          subject_id: selectedExam.subjects?.[0]?.id || "math",
          topic: lTopic,
          scheduled_time: lTime,
          duration: lDuration,
          url: lUrl,
          status: lStatus,
        });
        if (liveErr) throw liveErr;

        await supabase.from("coaching_notifications").insert({
          title: "Live Class Scheduled",
          message: `New class for ${selectedExam.id}: "${lTopic}"`,
          category: "live",
          exam_id: selectedExam.id,
        });
      }
    } catch (err: any) {
      setError(err.message);
      loadAllData(false);
    }
  };

  const handleDeleteLive = async (liveId: string, topic: string) => {
    if (!window.confirm(`Delete live class "${topic}"?`)) return;

    setLiveClasses(prev => prev.filter((l: any) => l.id !== liveId));
    setSuccess("Live class deleted.");
    if (editingLiveId === liveId) {
      setEditingLiveId(null);
      setLiveForm({ topic: "", scheduledTime: "", duration: 60, url: "", status: "scheduled" });
    }

    try {
      const { error: delErr } = await supabase.from("coaching_live_classes").delete().eq("id", liveId);
      if (delErr) throw delErr;
    } catch (err: any) {
      setError("Failed to delete live class: " + err.message);
      loadAllData(false);
    }
  };

  // ── Announcements Operations ──────────────────────────────────────────────
  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam) return;

    const currentAnnId = editingAnnouncementId;
    const aTitle = announcementForm.title;
    const aContent = announcementForm.content;

    if (currentAnnId) {
      setAnnouncements(prev => prev.map((a: any) => (a.id === currentAnnId ? { ...a, title: aTitle, content: aContent } : a)));
      setSuccess("Announcement updated.");
    } else {
      const tempAnnId = `ann-${Math.random().toString(36).substr(2, 9)}`;
      const newAnn = {
        id: tempAnnId,
        title: aTitle,
        content: aContent,
        exam_id: selectedExam.id,
        created_at: new Date().toISOString(),
      };
      setAnnouncements(prev => [newAnn, ...prev]);
      setSuccess("Announcement published.");
    }

    setEditingAnnouncementId(null);
    setAnnouncementForm({ title: "", content: "" });

    try {
      if (currentAnnId) {
        const { error: annErr } = await supabase
          .from("coaching_announcements")
          .update({ title: aTitle, content: aContent })
          .eq("id", currentAnnId);
        if (annErr) throw annErr;
      } else {
        const { error: annErr } = await supabase.from("coaching_announcements").insert({
          title: aTitle,
          content: aContent,
          exam_id: selectedExam.id,
        });
        if (annErr) throw annErr;

        await supabase.from("coaching_notifications").insert({
          title: "New Announcement",
          message: aTitle,
          category: "announcement",
          exam_id: selectedExam.id,
        });
      }
    } catch (err: any) {
      setError(err.message);
      loadAllData(false);
    }
  };

  const handleDeleteAnnouncement = async (annId: string, title: string) => {
    if (!window.confirm(`Delete announcement "${title}"?`)) return;

    setAnnouncements(prev => prev.filter((a: any) => a.id !== annId));
    setSuccess("Announcement deleted.");
    if (editingAnnouncementId === annId) {
      setEditingAnnouncementId(null);
      setAnnouncementForm({ title: "", content: "" });
    }

    try {
      const { error: delErr } = await supabase.from("coaching_announcements").delete().eq("id", annId);
      if (delErr) throw delErr;
    } catch (err: any) {
      setError("Failed to delete announcement: " + err.message);
      loadAllData(false);
    }
  };

  // ── Mock Tests Builder Operations ─────────────────────────────────────────
  const resetMockForm = () =>
    setMockForm({
      id: "",
      name: "",
      subjectId: "",
      testType: "mock",
      durationHours: 1,
      durationMinutes: 30,
      duration: 5400,
      attemptType: "multiple",
      isProctored: false,
      testCategory: "mock",
      scheduledDate: "",
      scheduledStartTime: "10:00 AM",
      scheduledEndTime: "01:00 PM",
      sendInAppNotification: true,
      sendEmailNotification: true,
    });

  const handleAddMockTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam) return;

    const currentMockId = editingMockId;
    const mName = mockForm.name;
    const mDuration =
      (Number(mockForm.durationHours || 0) * 60 + Number(mockForm.durationMinutes || 0)) * 60 ||
      Number(mockForm.duration) ||
      5400;
    const mTestType = mockForm.testType || "mock";
    const mAttemptType = mTestType === "mega" ? "once" : mockForm.attemptType || "multiple";
    const mIsProctored = mTestType === "mega" ? true : Boolean(mockForm.isProctored);
    const mTestCategory = mTestType === "mega" ? "final" : mockForm.testCategory || "mock";
    const mScheduledDate = mockForm.scheduledDate || null;
    const mScheduledStartTime = mockForm.scheduledStartTime || null;
    const mScheduledEndTime = mockForm.scheduledEndTime || null;
    const mSubjectId = mTestType === "mock" ? mockForm.subjectId?.trim() || null : null;

    try {
      if (currentMockId) {
        const patch = {
          name: mName,
          subject_id: mSubjectId,
          duration: mDuration,
          test_type: mTestType,
          attempt_type: mAttemptType,
          is_proctored: mIsProctored,
          test_category: mTestCategory,
          scheduled_date: mScheduledDate,
          scheduled_start_time: mScheduledStartTime,
          scheduled_end_time: mScheduledEndTime,
        };

        setSelectedExam((prev: any) => {
          if (!prev) return prev;
          return {
            ...prev,
            mockTests: (prev.mockTests || []).map((m: any) => (m.id === currentMockId ? { ...m, ...patch } : m)),
          };
        });
        setExams(prev =>
          prev.map(ex => {
            if (ex.id !== selectedExam.id) return ex;
            return {
              ...ex,
              mockTests: (ex.mockTests || []).map((m: any) => (m.id === currentMockId ? { ...m, ...patch } : m)),
            };
          })
        );
        if (selectedMockTest?.id === currentMockId) {
          setSelectedMockTest((prev: any) => (prev ? { ...prev, ...patch } : null));
        }
        setSuccess("Test updated successfully.");

        setIsAddingMock(false);
        setEditingMockId(null);
        resetMockForm();

        const { error: mockErr } = await supabase.from("coaching_mock_tests").update(patch).eq("id", currentMockId);
        if (mockErr) throw mockErr;

        if (mTestType === "mega" && mockForm.sendInAppNotification) {
          await supabase.from("coaching_notifications").insert({
            title: `🚨 Scheduled Mega Test: ${mName}`,
            message: `Mega Test updated: Scheduled on ${mScheduledDate || "date"} (${mScheduledStartTime || ""} to ${mScheduledEndTime || ""}). Duration: ${mockForm.durationHours}h ${mockForm.durationMinutes}m. One attempt only!`,
            category: "test",
            exam_id: selectedExam.id,
            test_id: currentMockId,
          });
        }
      } else {
        const mockId = mockForm.id || `mock-${Math.random().toString(36).substr(2, 9)}`;
        const newMock = {
          id: mockId,
          exam_id: selectedExam.id,
          name: mName,
          subject_id: mSubjectId,
          duration: mDuration,
          test_type: mTestType,
          attempt_type: mAttemptType,
          is_proctored: mIsProctored,
          test_category: mTestCategory,
          scheduled_date: mScheduledDate,
          scheduled_start_time: mScheduledStartTime,
          scheduled_end_time: mScheduledEndTime,
          questions_count: 0,
        };

        setSelectedExam((prev: any) => (prev ? { ...prev, mockTests: [...(prev.mockTests || []), newMock] } : prev));
        setExams(prev => prev.map(ex => (ex.id === selectedExam.id ? { ...ex, mockTests: [...(ex.mockTests || []), newMock] } : ex)));
        setSuccess("Test created successfully.");

        setIsAddingMock(false);
        setEditingMockId(null);
        resetMockForm();

        const { error: mockErr } = await supabase.from("coaching_mock_tests").insert(newMock);
        if (mockErr) throw mockErr;

        if (mTestType === "mega") {
          if (mockForm.sendInAppNotification) {
            await supabase.from("coaching_notifications").insert({
              title: `🚨 Scheduled Mega Test: ${mName}`,
              message: `Mega Test announced: Scheduled on ${mScheduledDate || "date"} (${mScheduledStartTime || ""} to ${mScheduledEndTime || ""}). Duration: ${Math.floor(mDuration / 60)} mins. Strict 1 attempt only!`,
              category: "test",
              exam_id: selectedExam.id,
              test_id: mockId,
            });
          }

          if (mockForm.sendEmailNotification) {
            const approvedEmails = enrollments
              .filter(en => en.status === "active" && Boolean(en.student_email))
              .map(en => en.student_email);

            const totSec = mDuration || 5400;
            const h = Math.floor(totSec / 3600);
            const m = Math.floor((totSec % 3600) / 60);
            const durStr = h > 0 ? (m > 0 ? `${h} hours ${m} mins` : `${h} hours`) : `${m} mins`;

            const blastPayload: EmailBlastData = {
              testName: mName,
              date: mScheduledDate || "Upcoming Date",
              startTime: mScheduledStartTime || "10:00 AM",
              endTime: mScheduledEndTime || "01:00 PM",
              duration: durStr,
              recipients: approvedEmails,
            };

            setEmailBlastData(blastPayload);
            setShowEmailBlastModal(true);

            if (approvedEmails.length > 0) {
              handleSendAutomatedEmail(blastPayload);
            }
          }
        }
      }
      loadAllData(false);
    } catch (err: any) {
      setError(err.message);
      loadAllData(false);
    }
  };

  const handleDeleteMockTest = async (mockId: string, mockName: string) => {
    if (!window.confirm(`Delete mock test "${mockName}" and all of its questions?`)) return;

    setSelectedExam((prev: any) => {
      if (!prev) return prev;
      return { ...prev, mockTests: (prev.mockTests || []).filter((m: any) => m.id !== mockId) };
    });
    setExams(prev =>
      prev.map(ex => {
        if (ex.id !== selectedExam?.id) return ex;
        return { ...ex, mockTests: (ex.mockTests || []).filter((m: any) => m.id !== mockId) };
      })
    );
    if (selectedMockTest?.id === mockId) {
      setSelectedMockTest(null);
    }
    setSuccess(`Mock test "${mockName}" deleted.`);

    try {
      const { error: delErr } = await supabase.from("coaching_mock_tests").delete().eq("id", mockId);
      if (delErr) throw delErr;
      loadAllData(false);
    } catch (err: any) {
      setError("Failed to delete mock test: " + err.message);
      loadAllData(false);
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam || !selectedMockTest) return;

    const currentQId = editingQuestionId;
    const qText = questionForm.question;
    const qOptions = [questionForm.optionA, questionForm.optionB, questionForm.optionC, questionForm.optionD];
    const qCorrect = questionForm.correctAnswer;
    const qExpl = questionForm.explanation;
    const qTopic = questionForm.topic;
    const qImageUrl = questionForm.imageUrl || "";

    if (currentQId) {
      setSelectedMockTest((prev: any) => ({
        ...prev,
        questions: (prev?.questions || []).map((q: any) =>
          q.id === currentQId
            ? { ...q, question: qText, options: qOptions, correct_answer: qCorrect, explanation: qExpl, topic: qTopic, image_url: qImageUrl }
            : q
        ),
      }));
      setSuccess("Mock question updated.");
    } else {
      const tempQId = `mq-${Math.random().toString(36).substr(2, 9)}`;
      const newQuestion = {
        id: tempQId,
        mock_test_id: selectedMockTest.id,
        question: qText,
        options: qOptions,
        correct_answer: qCorrect,
        explanation: qExpl,
        subject: selectedExam.subjects?.[0]?.name || "General",
        topic: qTopic,
        image_url: qImageUrl,
      };
      setSelectedMockTest((prev: any) => ({
        ...prev,
        questions: [...(prev?.questions || []), newQuestion],
        questions_count: (prev?.questions_count || prev?.questions?.length || 0) + 1,
      }));
      setSuccess("Question added to test.");
    }

    setIsAddingQuestion(false);
    setEditingQuestionId(null);
    setQuestionForm({
      question: "",
      optionA: "",
      optionB: "",
      optionC: "",
      optionD: "",
      correctAnswer: 0,
      explanation: "",
      topic: "",
      imageUrl: "",
    });

    try {
      if (currentQId) {
        const { error: qErr } = await supabase
          .from("coaching_mock_questions")
          .update({
            question: qText,
            options: qOptions,
            correct_answer: qCorrect,
            explanation: qExpl,
            topic: qTopic,
            image_url: qImageUrl,
          })
          .eq("id", currentQId);
        if (qErr) throw qErr;
      } else {
        const { error: qErr } = await supabase.from("coaching_mock_questions").insert({
          mock_test_id: selectedMockTest.id,
          question: qText,
          options: qOptions,
          correct_answer: qCorrect,
          explanation: qExpl,
          subject: selectedExam.subjects?.[0]?.name || "General",
          topic: qTopic,
          image_url: qImageUrl,
        });
        if (qErr) throw qErr;

        const { count } = await supabase
          .from("coaching_mock_questions")
          .select("*", { count: "exact", head: true })
          .eq("mock_test_id", selectedMockTest.id);

        await supabase
          .from("coaching_mock_tests")
          .update({ questions_count: count || 0 })
          .eq("id", selectedMockTest.id);
      }
      refreshSelectedMockTest(selectedMockTest.id);
    } catch (err: any) {
      setError(err.message);
      refreshSelectedMockTest(selectedMockTest.id);
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!window.confirm("Delete this question?")) return;

    setSelectedMockTest((prev: any) => ({
      ...prev,
      questions: (prev?.questions || []).filter((q: any) => q.id !== qId),
      questions_count: Math.max(0, (prev?.questions_count || prev?.questions?.length || 1) - 1),
    }));
    setSuccess("Question deleted.");

    try {
      const { error: delErr } = await supabase.from("coaching_mock_questions").delete().eq("id", qId);
      if (delErr) throw delErr;

      const { count } = await supabase
        .from("coaching_mock_questions")
        .select("*", { count: "exact", head: true })
        .eq("mock_test_id", selectedMockTest.id);

      await supabase
        .from("coaching_mock_tests")
        .update({ questions_count: count || 0 })
        .eq("id", selectedMockTest.id);

      refreshSelectedMockTest(selectedMockTest.id);
    } catch (err: any) {
      setError("Failed to delete question: " + err.message);
      refreshSelectedMockTest(selectedMockTest.id);
    }
  };

  // ── Bulk Excel / CSV Operations (Lazy-loaded SheetJS) ─────────────────────
  const handleDownloadTemplate = async () => {
    try {
      const XLSX = await import("xlsx");
      const sampleData = [
        {
          Question: "What is the primary function of the hippocampus in human memory?",
          "Option A": "Consolidation of short-term memory to long-term memory",
          "Option B": "Regulation of body temperature and hunger",
          "Option C": "Primary visual cortex processing",
          "Option D": "Reflexive motor coordination",
          "Correct Answer": "A",
          Explanation: "The hippocampus is essential for transferring information from short-term to long-term storage.",
          Topic: "Cognitive Psychology",
        },
        {
          Question: "Which neurotransmitter is primarily involved in motor control and Parkinson's disease?",
          "Option A": "Serotonin",
          "Option B": "Dopamine",
          "Option C": "GABA",
          "Option D": "Acetylcholine",
          "Correct Answer": "B",
          Explanation: "Dopamine deficiency in the substantia nigra leads to the symptoms of Parkinson's disease.",
          Topic: "Neuropsychology",
        },
        {
          Question: "According to Piaget, in which stage does a child develop object permanence?",
          "Option A": "Sensorimotor Stage",
          "Option B": "Preoperational Stage",
          "Option C": "Concrete Operational Stage",
          "Option D": "Formal Operational Stage",
          "Correct Answer": "A",
          Explanation: "Object permanence develops around 8 months of age in the sensorimotor stage.",
          Topic: "Developmental Psychology",
        },
      ];

      const ws = XLSX.utils.json_to_sheet(sampleData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Questions_Template");
      XLSX.writeFile(wb, "Relicus_Questions_Bulk_Template.xlsx");
    } catch (err: any) {
      setError("Failed to generate Excel template: " + (err?.message || "Unknown error"));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setBulkFileName(file.name);
    try {
      const [buffer, XLSX] = await Promise.all([file.arrayBuffer(), import("xlsx")]);
      const wb = XLSX.read(buffer, { type: "array" });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data: any[] = XLSX.utils.sheet_to_json(ws);

      const parsed = data
        .map((row: any, index: number) => {
          const question = row["Question"] || row["question"] || row["QUESTION"] || row["Question Text"] || "";
          const optionA = String(row["Option A"] || row["OptionA"] || row["optionA"] || row["A"] || "");
          const optionB = String(row["Option B"] || row["OptionB"] || row["optionB"] || row["B"] || "");
          const optionC = String(row["Option C"] || row["OptionC"] || row["optionC"] || row["C"] || "");
          const optionD = String(row["Option D"] || row["OptionD"] || row["optionD"] || row["D"] || "");

          const rawAnswer = String(
            row["Correct Answer"] || row["CorrectAnswer"] || row["Answer"] || row["correct_answer"] || row["Correct"] || "A"
          )
            .trim()
            .toUpperCase();
          let correctAnswer = 0;
          if (rawAnswer === "B" || rawAnswer === "1" || rawAnswer === "2") correctAnswer = rawAnswer === "1" ? 0 : 1;
          if (rawAnswer === "C" || rawAnswer === "3") correctAnswer = 2;
          if (rawAnswer === "D" || rawAnswer === "4") correctAnswer = 3;
          if (rawAnswer === "A" || rawAnswer === "0") correctAnswer = 0;

          const explanation = row["Explanation"] || row["explanation"] || row["Solution"] || "";
          const topic = row["Topic"] || row["topic"] || "General";
          const imageUrl = String(row["Image"] || row["Image URL"] || row["ImageUrl"] || row["image_url"] || "").trim();

          return {
            id: `imp-${index}-${Math.random().toString(36).substr(2, 6)}`,
            question,
            options: [optionA, optionB, optionC, optionD],
            correctAnswer,
            explanation,
            topic,
            imageUrl,
          };
        })
        .filter(q => q.question && q.options[0]);

      setParsedQuestions(parsed);
      if (parsed.length === 0) {
        setError(
          "No valid questions found in this sheet. Please check headers: Question, Option A, Option B, Option C, Option D, Correct Answer, Explanation."
        );
      } else {
        setSuccess(`Successfully parsed ${parsed.length} questions from ${file.name}. Review below and confirm import.`);
      }
    } catch (err: any) {
      setError("Failed to parse file: " + err.message);
    }
  };

  const handleConfirmBulkImport = async () => {
    if (parsedQuestions.length === 0) return;
    setIsImporting(true);

    try {
      if (bulkTarget === "mock" || bulkTarget === "chapter-test") {
        const targetTest = bulkTarget === "mock" ? selectedMockTest : selectedChapterTest;
        if (!targetTest) throw new Error("No test selected.");

        const rowsToInsert = parsedQuestions.map(q => ({
          mock_test_id: targetTest.id,
          question: q.question,
          options: q.options,
          correct_answer: q.correctAnswer,
          explanation: q.explanation,
          topic: q.topic,
          subject: selectedSubject?.name || selectedExam?.subjects?.[0]?.name || "General",
          image_url: q.imageUrl || null,
        }));

        const { error: insErr } = await supabase.from("coaching_mock_questions").insert(rowsToInsert);
        if (insErr) throw insErr;

        const { count } = await supabase
          .from("coaching_mock_questions")
          .select("*", { count: "exact", head: true })
          .eq("mock_test_id", targetTest.id);

        await supabase
          .from("coaching_mock_tests")
          .update({ questions_count: count || rowsToInsert.length })
          .eq("id", targetTest.id);

        if (bulkTarget === "mock") {
          await refreshSelectedMockTest(targetTest.id);
        } else {
          await refreshSelectedChapterTest(targetTest.id);
          if (selectedChapter) await refreshSelectedChapter(selectedChapter.id);
        }
        setSuccess(`Imported ${rowsToInsert.length} questions into "${targetTest.name}"!`);
      } else {
        if (!selectedChapter) throw new Error("No chapter selected.");

        const rowsToInsert = parsedQuestions.map(q => ({
          chapter_id: selectedChapter.id,
          question: q.question,
          options: q.options,
          correct_answer: q.correctAnswer,
          explanation: q.explanation,
        }));

        const { error: insErr } = await supabase.from("coaching_practice_questions").insert(rowsToInsert);
        if (insErr) throw insErr;

        await refreshSelectedChapter(selectedChapter.id);
        setSuccess(`Imported ${rowsToInsert.length} practice questions into "${selectedChapter.name}"!`);
      }

      await loadAllData(false);
      setBulkModalOpen(false);
      setParsedQuestions([]);
      setBulkFileName("");
    } catch (err: any) {
      setError("Failed to import questions: " + err.message);
    } finally {
      setIsImporting(false);
    }
  };

  const examFeedbacks = feedbacks.filter((f: any) => f.exam_id === selectedExam?.id);
  const avgRating =
    examFeedbacks.length > 0
      ? (examFeedbacks.reduce((acc, curr) => acc + curr.rating, 0) / examFeedbacks.length).toFixed(1)
      : "No ratings";

  return (
    <div className="space-y-6 animate-fade-in text-slate-800 dark:text-slate-100 w-full max-w-full overflow-hidden">
      {/* Top Banner */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <GraduationCap className="h-6 w-6 text-teal-500" /> Relicus Entrance Coaching Manager
          </h2>
          <p className="text-sm text-slate-500">
            Add exams, structure subjects/chapters, push announcements, schedule live webinars, and inspect reviews.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode("categories")}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-bold"
          >
            <Layers className="h-4 w-4" /> Categories
          </button>
          <button
            onClick={() => {
              setExamForm({
                id: "",
                fullName: "",
                tagline: "",
                overview: "",
                nextExamDate: "2027-05-01",
                difficultyLevel: 3,
                categoryId: "undergraduate",
                eligibility: "",
                careerOpportunities: "",
                syllabusTopics: "",
              });
              setViewMode("add-exam");
            }}
            className="flex items-center gap-1 px-3 py-1.5 bg-teal-600 text-white rounded-xl text-xs font-bold hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" /> New Exam
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-start gap-3 rounded-2xl bg-rose-50 p-4 text-sm font-medium text-rose-600 dark:bg-rose-950/20 dark:text-rose-400">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto text-rose-500">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 text-sm font-medium text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400">
          <Check className="h-5 w-5 shrink-0" />
          <span>{success}</span>
          <button onClick={() => setSuccess(null)} className="ml-auto text-emerald-500">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {viewMode === "categories" && (
        <CategoriesView
          categories={categories}
          exams={exams}
          categoryForm={categoryForm}
          setCategoryForm={setCategoryForm}
          editingCategoryId={editingCategoryId}
          setEditingCategoryId={setEditingCategoryId}
          onSaveCategory={handleSaveCategory}
          onDeleteCategory={handleDeleteCategory}
          onBack={() => setViewMode("exam")}
        />
      )}

      {viewMode === "add-exam" && (
        <ExamFormView
          mode="create"
          examForm={examForm}
          setExamForm={setExamForm}
          categories={categories}
          onSubmit={handleSaveExam}
          onCancel={() => setViewMode("exam")}
        />
      )}

      {/* Main Interactive Manager Layout */}
      {viewMode === "exam" && (
        <div className="grid gap-6 lg:grid-cols-4">
          {/* Left Panel: Exams Selector */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wide text-slate-400">Select Exam</h3>
            {loading ? (
              <p className="text-xs">Fetching dynamic list...</p>
            ) : (
              <div className="space-y-1.5">
                {exams.map((ex) => (
                  <div key={ex.id} className="relative group">
                    <button
                      onClick={() => handleSelectExam(ex)}
                      className={`w-full text-left px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                        selectedExam?.id === ex.id
                          ? "bg-teal-50 text-teal-800 dark:bg-teal-950/20 dark:text-teal-400"
                          : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <span>{ex.icon || "⚙️"}</span>
                        <span>{ex.id}</span>
                      </span>
                      <span className="block text-[10px] font-normal text-slate-400">{ex.fullName || ex.full_name}</span>
                    </button>
                    <button
                      onClick={() => handleDeleteExam(ex.id)}
                      className="absolute right-2 top-3 p-1.5 text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-50 rounded-lg dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Panel: Content Configurator */}
          <div className="lg:col-span-3 space-y-6">
            {selectedExam ? (
              <div className="space-y-6">
                {/* Horizontal tabs */}
                <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-px overflow-x-auto scrollbar-none">
                  {(["info", "syllabus", "mocktests", "live", "announcements", "feedbacks", "doubts", "enrollments"] as const).map(
                    (tab) => (
                      <button
                        key={tab}
                        onClick={() => {
                          setActiveTab(tab);
                          setSelectedSubject(null);
                          setSelectedChapter(null);
                        }}
                        className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all whitespace-nowrap flex items-center gap-1.5 ${
                          activeTab === tab
                            ? "border-teal-500 text-teal-600 dark:text-teal-400"
                            : "border-transparent text-slate-400 hover:text-slate-600"
                        }`}
                      >
                        {tab === "doubts" && <HelpCircle className="h-3.5 w-3.5" />}
                        {tab === "enrollments" && <Lock className="h-3.5 w-3.5 text-amber-600" />}
                        {tab === "info"
                          ? "Profile"
                          : tab === "syllabus"
                          ? "Syllabus & Chapters"
                          : tab === "mocktests"
                          ? "Mock Tests"
                          : tab === "live"
                          ? "Live Classes"
                          : tab === "announcements"
                          ? "Announcements"
                          : tab === "feedbacks"
                          ? "Reviews & Stars"
                          : tab === "doubts"
                          ? "Doubt Desk"
                          : "Course Access & Approvals"}
                      </button>
                    )
                  )}
                </div>

                {activeTab === "info" && (
                  <ExamFormView
                    mode="edit"
                    examId={selectedExam.id}
                    examForm={examForm}
                    setExamForm={setExamForm}
                    categories={categories}
                    onSubmit={handleSaveExam}
                  />
                )}

                {activeTab === "syllabus" && (
                  <SyllabusTab
                    selectedExam={selectedExam}
                    selectedSubject={selectedSubject}
                    setSelectedSubject={(sub) => {
                      setSelectedSubject(sub);
                      setSelectedChapterTest(null);
                    }}
                    selectedChapter={selectedChapter}
                    setSelectedChapter={(ch) => {
                      setSelectedChapter(ch);
                      setSelectedChapterTest(null);
                    }}
                    refreshSelectedChapter={refreshSelectedChapter}
                    subjectForm={subjectForm}
                    setSubjectForm={setSubjectForm}
                    editingSubjectId={editingSubjectId}
                    setEditingSubjectId={setEditingSubjectId}
                    isAddingSubject={isAddingSubject}
                    setIsAddingSubject={setIsAddingSubject}
                    onAddSubject={handleAddSubject}
                    onDeleteSubject={handleDeleteSubject}
                    onMoveSubject={handleMoveSubject}
                    chapterForm={chapterForm}
                    setChapterForm={setChapterForm}
                    editingChapterId={editingChapterId}
                    setEditingChapterId={setEditingChapterId}
                    isAddingChapter={isAddingChapter}
                    setIsAddingChapter={setIsAddingChapter}
                    onAddChapter={handleAddChapter}
                    onDeleteChapter={handleDeleteChapter}
                    onMoveChapter={handleMoveChapter}
                    topicForm={topicForm}
                    setTopicForm={setTopicForm}
                    editingTopicId={editingTopicId}
                    setEditingTopicId={setEditingTopicId}
                    isAddingTopic={isAddingTopic}
                    setIsAddingTopic={setIsAddingTopic}
                    onAddTopic={handleAddTopic}
                    onDeleteTopic={handleDeleteTopic}
                    onMoveTopic={handleMoveTopic}
                    videoForm={videoForm}
                    setVideoForm={setVideoForm}
                    editingVideoId={editingVideoId}
                    setEditingVideoId={setEditingVideoId}
                    isAddingVideo={isAddingVideo}
                    setIsAddingVideo={setIsAddingVideo}
                    onAddVideo={handleAddVideo}
                    onDeleteVideo={handleDeleteVideo}
                    extractThumbnailFromUrl={extractThumbnailFromUrl}
                    noteForm={noteForm}
                    setNoteForm={setNoteForm}
                    editingNoteId={editingNoteId}
                    setEditingNoteId={setEditingNoteId}
                    isAddingNote={isAddingNote}
                    setIsAddingNote={setIsAddingNote}
                    onAddNote={handleAddNote}
                    onDeleteNote={handleDeleteNote}
                    chapterTestForm={chapterTestForm}
                    setChapterTestForm={setChapterTestForm}
                    editingChapterTestId={editingChapterTestId}
                    setEditingChapterTestId={setEditingChapterTestId}
                    isAddingChapterTest={isAddingChapterTest}
                    setIsAddingChapterTest={setIsAddingChapterTest}
                    selectedChapterTest={selectedChapterTest}
                    setSelectedChapterTest={setSelectedChapterTest}
                    refreshSelectedChapterTest={refreshSelectedChapterTest}
                    onAddChapterTest={handleAddChapterTest}
                    onDeleteChapterTest={handleDeleteChapterTest}
                    onMoveChapterTest={handleMoveChapterTest}
                    questionForm={questionForm}
                    setQuestionForm={setQuestionForm}
                    editingQuestionId={editingQuestionId}
                    setEditingQuestionId={setEditingQuestionId}
                    isAddingQuestion={isAddingQuestion}
                    setIsAddingQuestion={setIsAddingQuestion}
                    onAddChapterTestQuestion={handleAddChapterTestQuestion}
                    onDeleteChapterTestQuestion={handleDeleteChapterTestQuestion}
                    onDownloadTemplate={handleDownloadTemplate}
                    onOpenBulkChapterTest={() => {
                      setBulkTarget("chapter-test");
                      setParsedQuestions([]);
                      setBulkModalOpen(true);
                    }}
                    practiceForm={practiceForm}
                    setPracticeForm={setPracticeForm}
                    editingPracticeId={editingPracticeId}
                    setEditingPracticeId={setEditingPracticeId}
                    isAddingPractice={isAddingPractice}
                    setIsAddingPractice={setIsAddingPractice}
                    onAddPractice={handleAddPractice}
                    onDeletePractice={handleDeletePractice}
                    onOpenBulkPractice={() => {
                      setBulkTarget("practice");
                      setParsedQuestions([]);
                      setBulkModalOpen(true);
                    }}
                  />
                )}

                {activeTab === "mocktests" && (
                  <MockTestsTab
                    selectedExam={selectedExam}
                    selectedMockTest={selectedMockTest}
                    setSelectedMockTest={setSelectedMockTest}
                    refreshSelectedMockTest={refreshSelectedMockTest}
                    mockForm={mockForm}
                    setMockForm={setMockForm}
                    editingMockId={editingMockId}
                    setEditingMockId={setEditingMockId}
                    isAddingMock={isAddingMock}
                    setIsAddingMock={setIsAddingMock}
                    onAddMockTest={handleAddMockTest}
                    onDeleteMockTest={handleDeleteMockTest}
                    questionForm={questionForm}
                    setQuestionForm={setQuestionForm}
                    editingQuestionId={editingQuestionId}
                    setEditingQuestionId={setEditingQuestionId}
                    isAddingQuestion={isAddingQuestion}
                    setIsAddingQuestion={setIsAddingQuestion}
                    onAddQuestion={handleAddQuestion}
                    onDeleteQuestion={handleDeleteQuestion}
                    onDownloadTemplate={handleDownloadTemplate}
                    onOpenBulkMock={() => {
                      setBulkTarget("mock");
                      setParsedQuestions([]);
                      setBulkModalOpen(true);
                    }}
                    onOpenExceptionsModal={handleOpenExceptionsModal}
                    onOpenEmailBlastModal={handleOpenEmailBlastModal}
                  />
                )}

                {activeTab === "live" && (
                  <LiveClassesTab
                    selectedExamId={selectedExam.id}
                    liveClasses={liveClasses}
                    liveForm={liveForm}
                    setLiveForm={setLiveForm}
                    editingLiveId={editingLiveId}
                    setEditingLiveId={setEditingLiveId}
                    onScheduleLive={handleScheduleLive}
                    onDeleteLive={handleDeleteLive}
                  />
                )}

                {activeTab === "announcements" && (
                  <AnnouncementsTab
                    selectedExamId={selectedExam.id}
                    announcements={announcements}
                    announcementForm={announcementForm}
                    setAnnouncementForm={setAnnouncementForm}
                    editingAnnouncementId={editingAnnouncementId}
                    setEditingAnnouncementId={setEditingAnnouncementId}
                    onPublishAnnouncement={handlePublishAnnouncement}
                    onDeleteAnnouncement={handleDeleteAnnouncement}
                  />
                )}

                {activeTab === "feedbacks" && <FeedbacksTab examFeedbacks={examFeedbacks} avgRating={avgRating} />}

                {activeTab === "doubts" && (
                  <DoubtsTab
                    selectedExam={selectedExam}
                    coachingDoubts={coachingDoubts}
                    loadingDoubts={loadingDoubts}
                    doubtReplyText={doubtReplyText}
                    setDoubtReplyText={setDoubtReplyText}
                    onRefreshDoubts={loadCoachingDoubts}
                    onReplyDoubt={handleReplyCoachingDoubt}
                  />
                )}

                {activeTab === "enrollments" && (
                  <EnrollmentsTab
                    selectedExam={selectedExam}
                    enrollments={enrollments}
                    loadingEnrollments={loadingEnrollments}
                    onRefreshEnrollments={loadEnrollments}
                    onOpenDirectEnroll={() => setShowDirectEnrollModal(true)}
                    onOpenCategoryModal={openStudentCategoryModal}
                    onApproveEnrollment={handleApproveEnrollment}
                    onRejectEnrollment={handleRejectEnrollment}
                  />
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center h-64 dark:border-slate-800 dark:bg-slate-900">
                <GraduationCap className="mb-4 h-12 w-12 text-slate-300" />
                <p className="text-sm font-semibold text-slate-400">
                  Select an exam intake from the left listing selector to configure chapters, mock tests, live classes, and announcements.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <BulkExcelModal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        bulkTarget={bulkTarget}
        targetName={
          bulkTarget === "mock"
            ? selectedMockTest?.name || ""
            : bulkTarget === "chapter-test"
            ? selectedChapterTest?.name || ""
            : selectedChapter?.name || ""
        }
        bulkFileName={bulkFileName}
        parsedQuestions={parsedQuestions}
        isImporting={isImporting}
        onDownloadTemplate={handleDownloadTemplate}
        onFileUpload={handleFileUpload}
        onConfirmImport={handleConfirmBulkImport}
      />

      <DirectEnrollModal
        open={showDirectEnrollModal}
        onClose={() => setShowDirectEnrollModal(false)}
        selectedExam={selectedExam}
        allRegisteredUsers={allRegisteredUsers}
        enrollments={enrollments}
        searchEnrollUser={searchEnrollUser}
        setSearchEnrollUser={setSearchEnrollUser}
        onDirectEnroll={handleDirectEnroll}
      />

      <MegaTestExceptionsModal
        open={showExceptionModal}
        onClose={() => setShowExceptionModal(false)}
        selectedTest={selectedTestForExceptions}
        enrollments={enrollments}
        testExceptions={testExceptions}
        testAttempts={testAttemptsForSelectedTest}
        loadingExceptions={loadingExceptions}
        selectedStudent={selectedStudentForException}
        setSelectedStudent={setSelectedStudentForException}
        exceptionHours={exceptionHours}
        setExceptionHours={setExceptionHours}
        exceptionReason={exceptionReason}
        setExceptionReason={setExceptionReason}
        onGrantException={handleGrantSingleStudentException}
      />

      <EmailBlastModal
        open={showEmailBlastModal}
        onClose={() => setShowEmailBlastModal(false)}
        selectedExam={selectedExam}
        emailBlastData={emailBlastData}
        isSendingEmail={isSendingEmail}
        emailSendStatus={emailSendStatus}
        emailFeedbackMessage={emailFeedbackMessage}
        onSendAutomatedEmail={() => handleSendAutomatedEmail()}
      />

      <CategoryAccessModal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        selectedStudent={selectedStudentForCat}
        categories={categories}
        exams={exams}
        catAccessMap={catAccessMap}
        loadingCatAccess={loadingCatAccess}
        savingCatAccess={savingCatAccess}
        onToggleCategory={handleToggleStudentCategory}
        onToggleAll={handleToggleAllStudentCategories}
        onSave={handleSaveStudentCategoryAccess}
      />
    </div>
  );
}

export default CoachingManager;
