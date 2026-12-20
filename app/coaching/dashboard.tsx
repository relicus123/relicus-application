import React, { useState, useMemo, useEffect } from "react";
import {
  View,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
  Linking,
  Image,
  Modal,
  BackHandler,
  StyleSheet,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MotiView } from "moti";
import {
  ArrowLeft,
  BookOpen,
  Video,
  Award,
  FileText,
  MessageSquare,
  BarChart,
  ChevronRight,
  Trash2,
  Send,
  HelpCircle,
  CheckCircle,
  Bell,
  Calendar,
  Sparkles,
  Flame,
  Target,
  Shield,
  Lock,
  RotateCcw,
  Clock,
  Trophy,
  Info,
  Search,
  X,
  Check,
  Play,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useCoachingStore } from "../../store/coaching.store";
import { useAuthStore } from "../../store/auth.store";
import { supabase } from "../../lib/supabase";
import { Typography } from "../../components/Typography";
import { BentoCard, BentoCardPressable } from "../../components/BentoCard";
import { Button } from "../../components/Button";
import { GlossyMeshBackdrop } from "../../components/GlossyMeshBackdrop";
import { Skeleton, ChapterCardSkeleton, MockTestSkeleton } from "../../components/Skeleton";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  useSafePreventScreenCapture,
  addScreenshotListenerSafe,
} from "../../lib/screenCapture";
import { toTitleCase } from "../../constants/coaching/examFormatter";
import { getExamDataset } from "./data/examRegistry";

export default function CoachingDashboard() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const {
    exams,
    selectedExam,
    subjectsByExam,
    chaptersBySubject,
    liveClassesByExam,
    mockTestsByExam,
    fetchExamDashboard,
    fetchChapters,
    doubts,
    addDoubt,
    addCoachingDoubtResponse,
    subscribeToCoachingDoubts,
    learningStreak,
    testAttempts,
    fetchCoachingData,
    notesByExam,
    announcementsByExam,
    clearTestAttempts,
    hasAttemptedTest,
    getLatestTestAttempt,
    userEnrollments,
    fetchUserEnrollment,
    requestCourseEnrollment,
    getMegaTestAccessStatus,
    fetchStudentExceptions,
    userAllowedCategoryIds,
    fetchUserCategoryAccess,
    userWatchedVideoIds,
    toggleVideoWatched,
  } = useCoachingStore();

  const rawExamType = params.examType as string;
  const examType = rawExamType || selectedExam || (exams.length > 0 ? exams[0].id : "CUET PG");

  const currentUser = useAuthStore((s) => s.currentUser);
  const isAdmin = currentUser?.role === "admin";
  const enrollmentStatus = userEnrollments[examType]?.status || "none";
  const exam = exams.find((e) => e.id?.toLowerCase() === examType.toLowerCase()) || null;
  const examCategoryId = exam?.category_id || exam?.categoryId;
  const hasCategoryAccess = Boolean(examCategoryId && userAllowedCategoryIds.includes(examCategoryId));
  const hasAccess = isAdmin || hasCategoryAccess || enrollmentStatus === "active";
  const [isRequestingAccess, setIsRequestingAccess] = useState(false);

  const examTitle = toTitleCase(exam?.full_name || exam?.id || examType);
  const examBadge = exam?.id || examType;

  // Fallback to local offline dataset if database has not yet seeded or network is offline
  const localDataset = useMemo(() => {
    try {
      return getExamDataset(examType as any);
    } catch {
      return null;
    }
  }, [examType]);

  // Deduplicate subjects cleanly by ID and normalized name (with fallback)
  const rawSubjects = (subjectsByExam[examType] && subjectsByExam[examType].length > 0)
    ? subjectsByExam[examType]
    : (localDataset?.subjects || []);

  const subjects = useMemo(() => {
    const seenIds = new Set<string>();
    const seenNames = new Set<string>();
    return rawSubjects.filter((s: any) => {
      if (!s || !s.id) return false;
      const normName = (s.name || "").toLowerCase().trim();
      if (seenIds.has(s.id) || seenNames.has(normName)) return false;
      seenIds.add(s.id);
      seenNames.add(normName);
      return true;
    });
  }, [rawSubjects]);

  const liveClasses = liveClassesByExam[examType] || [];
  const mockTests = (mockTestsByExam[examType] && mockTestsByExam[examType].length > 0)
    ? mockTestsByExam[examType]
    : (localDataset?.mockTests || []);
  const allExamNotes = notesByExam[examType] || [];
  const announcements = announcementsByExam[examType] || [];

  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [loading, setLoading] = useState(!exam && subjects.length === 0);

  const practiceMockTests = useMemo(() => {
    return mockTests.filter((test: any) => {
      if (test.chapter_id || test.test_type === "chapter") return false;
      const isOnce = (test.attempt_type || test.attemptType) === "once";
      const isMega = test.test_type === "mega" || (isOnce && (test.scheduled_date || test.scheduled_start_time));
      if (isMega) return false;

      // Subject Filtering:
      // If mock test has no subject_id (null/empty), it is an all-subjects/general mock test.
      // If assigned to a specific subject, only show if that subject is selected!
      const testSubjectId = test.subject_id || test.subjectId;
      if (!testSubjectId) return true;
      return testSubjectId === selectedSubjectId;
    });
  }, [mockTests, selectedSubjectId]);

  const megaTestsList = useMemo(() => {
    return mockTests.filter((test: any) => {
      const isOnce = (test.attempt_type || test.attemptType) === "once";
      const isMega = test.test_type === "mega" || (isOnce && (test.scheduled_date || test.scheduled_start_time));
      return isMega;
    });
  }, [mockTests]);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      const hasUsableCache = (Boolean(exam) || exams.some((e) => e.id?.toLowerCase() === examType.toLowerCase())) && subjects.length > 0;
      if (!hasUsableCache) {
        setLoading(true);
      }
      await Promise.all([
        fetchExamDashboard(examType, false),
        fetchCoachingData(),
        fetchUserEnrollment(examType, false),
        fetchUserCategoryAccess(false),
        fetchStudentExceptions(false),
      ]);
      if (isMounted) {
        setLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [examType]);

  // Realtime Subscriptions for live announcements, live stream updates, and doubts
  useEffect(() => {
    let channel: any = null;
    let unsubDoubts: any = null;
    try {
      unsubDoubts = subscribeToCoachingDoubts();
      channel = supabase
        .channel(`coaching_live_${examType}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'coaching_announcements', filter: `exam_id=eq.${examType}` },
          () => {
            fetchExamDashboard(examType, true);
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'coaching_live_classes', filter: `exam_id=eq.${examType}` },
          () => {
            fetchExamDashboard(examType, true);
          }
        )
        .subscribe();
    } catch (_) {}

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
      if (typeof unsubDoubts === "function") {
        unsubDoubts();
      }
    };
  }, [examType, fetchExamDashboard, subscribeToCoachingDoubts]);

  const initialTabParam = params.initialTab as string | undefined;
  const [activeTab, setActiveTab] = useState<"overview" | "chapters" | "live" | "tests" | "mega" | "doubt" | "analytics">(
    initialTabParam === "chapters" ? "chapters" : "overview"
  );
  const [doubtText, setDoubtText] = useState("");
  const [coachingReplyInputs, setCoachingReplyInputs] = useState<Record<string, string>>({});
  const [chapterSearch, setChapterSearch] = useState("");
  const [chapterFilter, setChapterFilter] = useState<"all" | "remaining" | "done">("all");

  useEffect(() => {
    if (initialTabParam === "chapters") {
      setActiveTab("chapters");
    }
  }, [initialTabParam]);

  useEffect(() => {
    if (activeTab !== "doubt") return;
    const interval = setInterval(() => {
      fetchCoachingData();
    }, 4000);
    return () => clearInterval(interval);
  }, [activeTab, fetchCoachingData]);

  // Keep selectedSubjectId synchronized with valid subjects list
  useEffect(() => {
    if (subjects.length > 0) {
      if (!selectedSubjectId || !subjects.some((s) => s.id === selectedSubjectId)) {
        setSelectedSubjectId(subjects[0].id);
      }
    }
  }, [subjects, selectedSubjectId]);

  useEffect(() => {
    if (selectedSubjectId) {
      fetchChapters(selectedSubjectId, false);
    }
  }, [selectedSubjectId, fetchChapters]);

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    const timeoutId = setTimeout(() => setRefreshing(false), 2500);
    try {
      await Promise.all([
        fetchExamDashboard(examType, true),
        selectedSubjectId ? fetchChapters(selectedSubjectId, true) : Promise.resolve(),
        fetchUserCategoryAccess(),
        fetchUserEnrollment(examType),
      ]);
    } catch (err) {
      console.error("[Dashboard Refresh Error]", err);
    } finally {
      clearTimeout(timeoutId);
      setRefreshing(false);
    }
  };

  const hasLoadedDbChapters = Boolean(selectedSubjectId && chaptersBySubject[selectedSubjectId] !== undefined);
  const chapters = (selectedSubjectId && chaptersBySubject[selectedSubjectId]) || [];

  const currentNotes = useMemo(() => {
    return allExamNotes.filter((n: any) => n.chapter?.subject_id === selectedSubjectId || !selectedSubjectId);
  }, [allExamNotes, selectedSubjectId]);

  // Locked Item Modal State
  const [lockedModalVisible, setLockedModalVisible] = useState(false);
  const [lockedItemTitle, setLockedItemTitle] = useState("");
  const [lockedItemType, setLockedItemType] = useState<"video" | "note" | "test" | "question">("video");

  const handleLockedItemPress = (type: "video" | "note" | "test" | "question", title: string) => {
    setLockedItemType(type);
    setLockedItemTitle(title);
    setLockedModalVisible(true);
  };

  // Strict anti-screenshot and screen recording protection across Preparation Hub (native only)
  useSafePreventScreenCapture("coaching_preparation_hub");

  useEffect(() => {
    const sub = addScreenshotListenerSafe(() => {
      Alert.alert(
        "Security Policy Notice 🔒",
        "Screenshots and screen recordings are strictly disabled on the Preparation Hub to protect learning materials.",
        [{ text: "I Understand" }]
      );
    });
    return () => {
      sub?.remove();
    };
  }, []);

  const handleBack = () => {
    if (lockedModalVisible) {
      setLockedModalVisible(false);
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/learning" as any);
    }
  };

  useEffect(() => {
    const onBackPress = () => {
      handleBack();
      return true;
    };

    const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => sub.remove();
  }, [lockedModalVisible, examType]);

  const handleAddDoubt = async () => {
    if (!hasAccess) {
      handleLockedItemPress("question", "Doubt Desk");
      return;
    }
    if (!doubtText.trim()) return;
    try {
      await addDoubt({
        id: Math.random().toString(),
        examType: examType as any,
        title: `${activeSubjectName} Doubt`,
        description: doubtText,
        status: "open",
        createdAt: new Date().toISOString(),
        responses: [],
      });
      setDoubtText("");
      Alert.alert("Submitted", "Your doubt has been submitted to the Doubt Desk!");
    } catch (err: any) {
      Alert.alert("Submission Failed", err?.message || "Could not submit doubt. Please try again.");
    }
  };

  const handleSendCoachingReply = async (doubtId: string) => {
    const text = coachingReplyInputs[doubtId]?.trim();
    if (!text) return;
    try {
      await addCoachingDoubtResponse(doubtId, text);
      setCoachingReplyInputs((prev) => ({ ...prev, [doubtId]: "" }));
    } catch (err: any) {
      Alert.alert("Error", "Failed to send response: " + (err?.message || "Please try again"));
    }
  };

  const handleStartTest = (test: any, viewOnly = false) => {
    if (!hasAccess && !viewOnly) {
      handleLockedItemPress("test", test.name);
      return;
    }
    const questionCount = test.questions_count ?? test.questions?.length ?? 0;
    if (questionCount === 0 && !viewOnly) {
      Alert.alert(
        "No Questions Added",
        `"${test.name}" does not have any questions yet. Please add questions to this test from the Admin Panel first.`
      );
      return;
    }
    router.push({
      pathname: "/coaching/test" as any,
      params: {
        id: test.id,
        title: test.name,
        duration: String(test.duration || 5400),
        examType: examType,
        attemptType: test.attempt_type || "multiple",
        isProctored: test.is_proctored ? "1" : "0",
        viewOnly: viewOnly ? "1" : "0",
      },
    });
  };

  const activeSubjectObj = subjects.find((s) => s.id === selectedSubjectId);
  const activeSubjectName = activeSubjectObj ? toTitleCase(activeSubjectObj.name) : "General";

  const currentDoubts = useMemo(() => {
    return doubts.filter((d) => d.examType === examType && (!selectedSubjectId || d.title.startsWith(activeSubjectName)));
  }, [doubts, examType, selectedSubjectId, activeSubjectName]);

  // Calculate real per-user chapter progress and syllabus coverage percent
  const chapterProgressList = useMemo(() => {
    if (!chapters || chapters.length === 0) return [];
    return chapters.map((ch: any, idx: number) => {
      const videos = ch.videos || [];
      const pct =
        videos.length === 0
          ? Number(ch.progress) || 0
          : Math.min(
              100,
              Math.round(
                (videos.filter((v: any) =>
                  Boolean(userWatchedVideoIds[String(v.id)] || v.is_watched)
                ).length /
                  videos.length) *
                  100
              )
            );
      return { ...ch, originalNumber: idx + 1, computedProgress: pct };
    });
  }, [chapters, userWatchedVideoIds]);

  const completedChaptersCount = useMemo(
    () => chapterProgressList.filter((ch: any) => ch.computedProgress >= 100).length,
    [chapterProgressList]
  );

  const nextUnfinishedChapter = useMemo(
    () =>
      chapterProgressList.find((ch: any) => ch.computedProgress < 100) ||
      chapterProgressList[0] ||
      null,
    [chapterProgressList]
  );

  const filteredChapters = useMemo(() => {
    const q = chapterSearch.trim().toLowerCase();
    return chapterProgressList.filter((ch: any) => {
      if (chapterFilter === "remaining" && ch.computedProgress >= 100) return false;
      if (chapterFilter === "done" && ch.computedProgress < 100) return false;
      if (!q) return true;
      const nameMatch = (ch.name || "").toLowerCase().includes(q);
      const numMatch = String(ch.originalNumber).includes(q);
      const topicMatch = (ch.topics || []).some((t: any) =>
        (t.title || "").toLowerCase().includes(q)
      );
      return nameMatch || numMatch || topicMatch;
    });
  }, [chapterProgressList, chapterFilter, chapterSearch]);

  const coveragePercent = useMemo(() => {
    if (chapterProgressList.length === 0) return 0;
    const totalProgress = chapterProgressList.reduce((sum: number, ch: any) => sum + ch.computedProgress, 0);
    return Math.min(100, Math.max(0, Math.round(totalProgress / chapterProgressList.length)));
  }, [chapterProgressList]);

  // Real streak calculation (clean singular/plural string, icon rendered separately)
  const streakDays = Math.max(1, learningStreak || 1);
  const streakText = `${streakDays} ${streakDays === 1 ? "day" : "days"}`;

  if (loading) {
    return (
      <View className="flex-1 bg-surface-primary">
        <View className="px-6 pb-5 pt-3 bg-white border-b border-border-subtle/80 gap-3">
          <SafeAreaView edges={["top"]}>
            <View className="flex-row items-center gap-3.5 mb-2">
              <Skeleton width={40} height={40} borderRadius={20} />
              <View className="flex-1 gap-1.5">
                <Skeleton width={80} height={16} borderRadius={6} />
                <Skeleton width="60%" height={22} borderRadius={8} />
              </View>
            </View>
            <View className="flex-row gap-2 mt-2">
              <Skeleton width={110} height={32} borderRadius={12} />
              <Skeleton width={130} height={32} borderRadius={12} />
              <Skeleton width={120} height={32} borderRadius={12} />
            </View>
          </SafeAreaView>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
          <ChapterCardSkeleton />
          <ChapterCardSkeleton />
          <MockTestSkeleton />
        </ScrollView>
      </View>
    );
  }

  const tabs = [
    { id: "chapters", label: "Chapters", icon: BookOpen },
    { id: "live", label: "Live", icon: Video },
    { id: "tests", label: "Mock Tests", icon: Award },
    { id: "mega", label: "Mega Exams", icon: Trophy },
    { id: "doubt", label: "Doubts", icon: MessageSquare },
    { id: "analytics", label: "Analytics", icon: BarChart },
    { id: "overview", label: "Overview", icon: Target },
  ];

  return (
    <View className="flex-1">
      <GlossyMeshBackdrop tone="cobalt" />

      {/* Relicus Frosted Top Header */}
      <View className="px-5 pt-3 pb-3.5 bg-white/75 border-b border-white shadow-xs">
        <SafeAreaView edges={["top"]}>
          {/* 40px Symmetric Nav Row */}
          <View className="flex-row items-center gap-3">
            <TouchableOpacity
              onPress={handleBack}
              className="w-10 h-10 rounded-full bg-white/95 items-center justify-center border border-white shadow-sm shrink-0"
              activeOpacity={0.8}
              accessibilityLabel="Go back"
            >
              <ArrowLeft color="#1C4966" size={20} />
            </TouchableOpacity>

            <View className="flex-1 min-w-0 justify-center">
              <Typography
                variant="title"
                weight="bold"
                numberOfLines={1}
                className="text-[17px] leading-tight text-[#172F3D]"
              >
                {examTitle}
              </Typography>

              <View className="flex-row items-center gap-2 mt-1">
                <View className="bg-[#EDF5F8] px-2 py-0.5 rounded-md border border-[#DCE5EA]">
                  <Typography
                    variant="caption"
                    weight="bold"
                    className="text-[10px] text-[#1C4966] tracking-wide"
                  >
                    {examBadge}
                  </Typography>
                </View>

                <View className="flex-row items-center gap-1 bg-[#FBF1DF] px-2 py-0.5 rounded-md border border-[#C99545]/30">
                  <Flame size={11} color="#9A6C2D" />
                  <Typography
                    variant="caption"
                    weight="bold"
                    className="text-[10px] text-[#9A6C2D]"
                  >
                    {streakText}
                  </Typography>
                </View>
              </View>
            </View>

            <TouchableOpacity
              onPress={() =>
                router.push({
                  pathname: "/coaching/exam-info" as any,
                  params: { examType, viewInfo: "1" },
                })
              }
              className="w-10 h-10 rounded-full bg-white/95 items-center justify-center border border-white shadow-sm shrink-0"
              activeOpacity={0.8}
              accessibilityLabel="Exam Info and Rate"
            >
              <Info size={18} color="#1C4966" />
            </TouchableOpacity>
          </View>

          {/* Balanced Segmented Subject Switcher (Hidden when exam has 1 subject) */}
          {subjects.length > 1 && (
            subjects.length <= 3 ? (
              <View className="mt-3 flex-row p-1 bg-[#EDF5F8] rounded-2xl border border-[#DCE5EA]">
                {subjects.map((subject) => {
                  const active = selectedSubjectId === subject.id;
                  const cleanSubName = toTitleCase(subject.name);
                  return (
                    <Pressable
                      key={subject.id}
                      onPress={() => setSelectedSubjectId(subject.id)}
                      className={twMerge(
                        clsx(
                          "flex-1 py-2 px-2 rounded-xl items-center justify-center",
                          active ? "bg-white shadow-xs border border-[#DCE5EA]/60" : ""
                        )
                      )}
                    >
                      <Typography
                        variant="caption"
                        weight="bold"
                        numberOfLines={1}
                        className={active ? "text-[#1C4966] text-xs" : "text-[#71818B] text-xs"}
                      >
                        {cleanSubName}
                      </Typography>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3">
                <View className="flex-row gap-2">
                  {subjects.map((subject) => {
                    const active = selectedSubjectId === subject.id;
                    const cleanSubName = toTitleCase(subject.name);
                    return (
                      <Pressable
                        key={subject.id}
                        onPress={() => setSelectedSubjectId(subject.id)}
                        className={twMerge(
                          clsx(
                            "px-3.5 py-1.5 rounded-full border",
                            active
                              ? "bg-[#1C4966] border-[#1C4966]"
                              : "bg-white border-[#DCE5EA]"
                          )
                        )}
                      >
                        <Typography
                          variant="caption"
                          weight="bold"
                          className={active ? "text-white text-xs" : "text-[#405563] text-xs"}
                        >
                          {cleanSubName}
                        </Typography>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            )
          )}
        </SafeAreaView>
      </View>

      {/* Free Demo Mode Banner for Unenrolled Students */}
      {!hasAccess && (
        <View className="mx-5 mt-3 mb-1 p-3.5 rounded-3xl bg-amber-50/90 border border-amber-200/80 shadow-xs">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2.5 flex-1 mr-2">
              <View className="w-8 h-8 rounded-xl bg-amber-100 items-center justify-center">
                <Sparkles size={16} color="#D97706" />
              </View>
              <View className="flex-1">
                <Typography weight="bold" color="primary" className="text-xs">
                  Free Preview Mode 🎓
                </Typography>
                <Typography variant="caption" color="secondary" className="text-[11px] leading-tight mt-0.5">
                  You can watch 1 free demo lecture. Request full course access to unlock all lessons, notes & tests.
                </Typography>
              </View>
            </View>

            {enrollmentStatus === "pending" ? (
              <View className="bg-amber-100/90 px-3 py-1.5 rounded-full border border-amber-300 shrink-0">
                <Typography weight="bold" className="text-amber-900 text-[10px]">Pending ⏳</Typography>
              </View>
            ) : (
              <Button
                size="sm"
                variant="primary"
                tone="amber"
                loading={isRequestingAccess}
                onPress={async () => {
                  setIsRequestingAccess(true);
                  const res = await requestCourseEnrollment(examType, currentUser?.username, currentUser?.email);
                  setIsRequestingAccess(false);
                  if (res.success) {
                    Alert.alert("Request Submitted! 🎉", "Admin has been notified of your access request.");
                  } else {
                    Alert.alert("Notice", res.error || "Could not submit request. Please try again.");
                  }
                }}
                disabled={isRequestingAccess}
              >
                <Typography weight="bold" color="inverse" className="text-[11px]">Request Access 🚀</Typography>
              </Button>
            )}
          </View>
        </View>
      )}

      {/* Clean Underline Section Tabs */}
      <View className="bg-white border-b border-slate-200/80">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
          <View className="flex-row gap-5">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setActiveTab(tab.id as any)}
                  className={twMerge(
                    clsx(
                      "py-3 flex-row items-center gap-1.5 border-b-2",
                      active ? "border-[#1C4966]" : "border-transparent"
                    )
                  )}
                >
                  <tab.icon color={active ? "#1C4966" : "#64748B"} size={14} />
                  <Typography
                    variant="caption"
                    weight="bold"
                    className={active ? "text-[#1C4966] text-xs" : "text-slate-500 text-xs"}
                  >
                    {tab.label}
                  </Typography>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {/* Main Tab Content */}
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#1C4966" />
        }
      >
        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} className="gap-3.5">
            {/* Announcements (if any) */}
            {announcements.length > 0 && (
              <BentoCard variant="secondary" padding="md" className="border border-border-subtle bg-white shadow-xs">
                <View className="flex-row items-center justify-between mb-3">
                  <View className="flex-row items-center gap-2">
                    <Bell size={17} color="#1C4966" />
                    <Typography variant="heading" weight="bold" color="primary" className="text-sm">
                      Faculty Announcements
                    </Typography>
                  </View>
                  <View className="bg-primary/10 px-2 py-0.5 rounded-full">
                    <Typography variant="caption" weight="bold" color="primary" className="text-[10px]">
                      {announcements.length} New
                    </Typography>
                  </View>
                </View>
                <View className="gap-2">
                  {announcements.map((ann: any) => (
                    <View key={ann.id} className="p-3 bg-surface-secondary/60 rounded-xl border border-border-subtle">
                      <View className="flex-row justify-between items-start mb-1">
                        <Typography weight="bold" color="primary" className="flex-1 mr-2 text-xs">{ann.title}</Typography>
                        <Typography variant="caption" color="secondary" className="text-[10px]">
                          {new Date(ann.created_at).toLocaleDateString()}
                        </Typography>
                      </View>
                      <Typography variant="caption" color="secondary" className="leading-relaxed text-[11px]">
                        {ann.content}
                      </Typography>
                    </View>
                  ))}
                </View>
              </BentoCard>
            )}

            {/* Real Dynamic Syllabus Coverage Card */}
            <BentoCard variant="secondary" padding="lg" className="border border-border-subtle bg-white shadow-xs">
              <View className="flex-row justify-between items-center mb-1">
                <View className="flex-row items-center gap-2">
                  <Target size={18} color="#1C4966" />
                  <Typography variant="heading" weight="bold" color="primary" className="text-base">
                    Syllabus Coverage
                  </Typography>
                </View>
                <View className="bg-primary/10 px-2.5 py-0.5 rounded-full">
                  <Typography variant="caption" weight="bold" color="primary" className="text-xs">
                    {coveragePercent}%
                  </Typography>
                </View>
              </View>

              <Typography variant="caption" color="secondary" className="mb-3 text-xs">
                Active Subject: {activeSubjectName} • {chapters.length} {chapters.length === 1 ? "Chapter" : "Chapters"}
              </Typography>

              {/* Dynamic Progress Bar */}
              <View className="h-2.5 bg-surface-secondary rounded-full overflow-hidden mb-2.5">
                <View
                  className="h-full bg-primary rounded-full"
                  style={{ width: `${coveragePercent}%` }}
                />
              </View>

              <Typography variant="caption" color="secondary" className="text-xs leading-relaxed">
                {coveragePercent === 0
                  ? "You just started coaching! Open chapter lessons to begin building your progress."
                  : `${coveragePercent}% of ${activeSubjectName} curriculum completed.`}
              </Typography>

              {chapters.length > 0 && (
                <TouchableOpacity
                  onPress={() => setActiveTab("chapters")}
                  className="mt-3.5 pt-3 border-t border-border-subtle/70 flex-row items-center justify-between"
                  activeOpacity={0.7}
                >
                  <Typography weight="bold" color="primary" className="text-xs">
                    Open {activeSubjectName} Chapters
                  </Typography>
                  <ChevronRight size={14} color="#1C4966" />
                </TouchableOpacity>
              )}
            </BentoCard>

            {/* Quick Action Navigation Grid */}
            <View className="flex-row flex-wrap gap-2.5">
              <TouchableOpacity
                onPress={() => setActiveTab("chapters")}
                className="w-[48%] bg-white p-3.5 rounded-2xl border border-border-subtle shadow-xs"
                activeOpacity={0.8}
              >
                <View className="w-8 h-8 rounded-xl bg-primary/10 items-center justify-center mb-2">
                  <BookOpen size={16} color="#1C4966" />
                </View>
                <Typography weight="bold" color="primary" className="text-xs mb-0.5">Chapters</Typography>
                <Typography variant="caption" color="secondary" className="text-[10px]">
                  {chapters.length} available
                </Typography>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveTab("tests")}
                className="w-[48%] bg-white p-3.5 rounded-2xl border border-border-subtle shadow-xs"
                activeOpacity={0.8}
              >
                <View className="w-8 h-8 rounded-xl bg-amber-500/10 items-center justify-center mb-2">
                  <Award size={16} color="#D97706" />
                </View>
                <Typography weight="bold" color="primary" className="text-xs mb-0.5">Mock Tests</Typography>
                <Typography variant="caption" color="secondary" className="text-[10px]">
                  {practiceMockTests.length} practice tests
                </Typography>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveTab("chapters")}
                className="w-[48%] bg-white p-3.5 rounded-2xl border border-border-subtle shadow-xs"
                activeOpacity={0.8}
              >
                <View className="w-8 h-8 rounded-xl bg-indigo-500/10 items-center justify-center mb-2">
                  <FileText size={16} color="#4338CA" />
                </View>
                <Typography weight="bold" color="primary" className="text-xs mb-0.5">Revision Notes</Typography>
                <Typography variant="caption" color="secondary" className="text-[10px]">
                  {currentNotes.length} documents
                </Typography>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveTab("doubt")}
                className="w-[48%] bg-white p-3.5 rounded-2xl border border-border-subtle shadow-xs"
                activeOpacity={0.8}
              >
                <View className="w-8 h-8 rounded-xl bg-emerald-500/10 items-center justify-center mb-2">
                  <MessageSquare size={16} color="#059669" />
                </View>
                <Typography weight="bold" color="primary" className="text-xs mb-0.5">Doubt Desk</Typography>
                <Typography variant="caption" color="secondary" className="text-[10px]">
                  Ask faculty
                </Typography>
              </TouchableOpacity>
            </View>

            {/* Daily Study Goals Card */}
            <BentoCard variant="secondary" padding="lg" className="border border-border-subtle bg-white shadow-xs">
              <Typography variant="heading" weight="bold" color="primary" className="text-base mb-3">
                Daily Study Goals
              </Typography>
              <View className="flex-row gap-3 items-center mb-2.5 bg-surface-secondary/40 p-3 rounded-xl border border-border-subtle/50">
                <CheckCircle size={16} color="#059669" />
                <Typography color="secondary" className="flex-1 text-xs leading-relaxed">
                  Complete chapter lessons in {activeSubjectName}
                </Typography>
              </View>
              <View className="flex-row gap-3 items-center bg-surface-secondary/40 p-3 rounded-xl border border-border-subtle/50">
                <HelpCircle size={16} color="#1C4966" />
                <Typography color="secondary" className="flex-1 text-xs leading-relaxed">
                  Attempt a practice mock quiz on {activeSubjectName}
                </Typography>
              </View>
            </BentoCard>
          </MotiView>
        )}

        {/* CHAPTERS TAB */}
        {activeTab === "chapters" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} className="gap-3">
            {!hasLoadedDbChapters ? (
              <View className="gap-3">
                <ChapterCardSkeleton />
                <ChapterCardSkeleton />
                <ChapterCardSkeleton />
              </View>
            ) : chapterProgressList.length > 0 ? (
              <View className="gap-3">
                {/* Compact Subject Progress & Quick-Jump Continue Card */}
                <View className="bg-white rounded-2xl p-3.5 border border-[#DCE5EA] shadow-2xs">
                  <View className="flex-row items-center justify-between gap-2 mb-2">
                    <View className="flex-1">
                      <Typography variant="caption" weight="bold" className="text-[#172F3D] text-xs">
                        {completedChaptersCount} of {chapterProgressList.length}{" "}
                        {chapterProgressList.length === 1 ? "Chapter" : "Chapters"} Completed
                      </Typography>
                      <Typography variant="caption" className="text-[#71818B] text-[11px] mt-0.5">
                        {coveragePercent}% overall progress
                      </Typography>
                    </View>

                    {nextUnfinishedChapter && (
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() =>
                          router.push({
                            pathname: "/coaching/chapter" as any,
                            params: {
                              examType,
                              subjectId: selectedSubjectId,
                              chapterId: nextUnfinishedChapter.id,
                              chapterName: toTitleCase(nextUnfinishedChapter.name),
                            },
                          })
                        }
                        className="flex-row items-center gap-1.5 bg-[#1C4966] px-3 py-1.5 rounded-full shrink-0"
                      >
                        <Play size={10} color="#FFFFFF" fill="#FFFFFF" />
                        <Typography variant="caption" weight="bold" color="inverse" className="text-[11px]">
                          {completedChaptersCount > 0 ? `Continue Ch. ${nextUnfinishedChapter.originalNumber}` : "Start Ch. 1"}
                        </Typography>
                      </TouchableOpacity>
                    )}
                  </View>

                  <View className="h-1.5 bg-[#EDF5F8] rounded-full overflow-hidden">
                    <View
                      className="h-full bg-[#1C4966] rounded-full"
                      style={{ width: `${coveragePercent}%` }}
                    />
                  </View>
                </View>

                {/* Chapter Search & 3-Chip Status Filter (Essential for long syllabi) */}
                {chapterProgressList.length > 3 && (
                  <View className="gap-2.5">
                    <View className="flex-row items-center bg-white rounded-2xl px-3.5 py-2.5 border border-[#DCE5EA] shadow-2xs">
                      <Search size={16} color="#1C4966" style={{ marginRight: 8 }} />
                      <TextInput
                        value={chapterSearch}
                        onChangeText={setChapterSearch}
                        placeholder="Search chapters or topics..."
                        placeholderTextColor="#87959D"
                        className="flex-1 text-sm text-[#172F3D] py-0"
                      />
                      {chapterSearch.length > 0 && (
                        <TouchableOpacity onPress={() => setChapterSearch("")} className="p-0.5">
                          <X size={15} color="#71818B" />
                        </TouchableOpacity>
                      )}
                    </View>

                    <View className="flex-row items-center gap-2">
                      {[
                        { id: "all", label: `All (${chapterProgressList.length})` },
                        { id: "remaining", label: `Remaining (${chapterProgressList.length - completedChaptersCount})` },
                        { id: "done", label: `Done (${completedChaptersCount})` },
                      ].map((chip) => {
                        const isActive = chapterFilter === chip.id;
                        return (
                          <TouchableOpacity
                            key={chip.id}
                            activeOpacity={0.8}
                            onPress={() => setChapterFilter(chip.id as any)}
                            className={twMerge(
                              clsx(
                                "px-3 py-1.5 rounded-full border",
                                isActive
                                  ? "bg-[#1C4966] border-[#1C4966]"
                                  : "bg-white border-[#DCE5EA]"
                              )
                            )}
                          >
                            <Typography
                              variant="caption"
                              weight="bold"
                              className={isActive ? "text-white text-[11px]" : "text-[#405563] text-[11px]"}
                            >
                              {chip.label}
                            </Typography>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Compact Scannable Chapter Rows */}
                {filteredChapters.length > 0 ? (
                  filteredChapters.map((chapter: any) => {
                    const chapterTopics = chapter.topics || [];
                    const chapterVideos = chapter.videos || [];
                    const chapterNotes = chapter.notes || [];
                    const chapterTestsList = chapter.chapterTests || [];
                    const chapterQuestions = chapter.practiceQuestions || chapter.practice_questions || [];
                    const testsCount =
                      chapterTestsList.length > 0
                        ? chapterTestsList.length
                        : chapterQuestions.length > 0
                        ? 1
                        : 0;
                    const cleanChName = toTitleCase(chapter.name);
                    const isDone = chapter.computedProgress >= 100;
                    const isInProgress = chapter.computedProgress > 0 && chapter.computedProgress < 100;

                    return (
                      <TouchableOpacity
                        key={chapter.id}
                        activeOpacity={0.82}
                        onPress={() =>
                          router.push({
                            pathname: "/coaching/chapter" as any,
                            params: {
                              examType,
                              subjectId: selectedSubjectId,
                              chapterId: chapter.id,
                              chapterName: cleanChName,
                            },
                          })
                        }
                        className="bg-white rounded-2xl p-3.5 border border-[#DCE5EA] shadow-2xs flex-row items-center gap-3"
                      >
                        <View
                          className={twMerge(
                            clsx(
                              "w-9 h-9 rounded-xl items-center justify-center shrink-0",
                              isDone ? "bg-[#E8F4EE]" : "bg-[#EDF5F8]"
                            )
                          )}
                        >
                          {isDone ? (
                            <Check size={16} color="#287A5A" strokeWidth={2.5} />
                          ) : (
                            <Typography weight="bold" className="text-xs text-[#1C4966]">
                              {chapter.originalNumber}
                            </Typography>
                          )}
                        </View>

                        <View className="flex-1 min-w-0">
                          <Typography weight="bold" numberOfLines={1} className="text-sm leading-snug text-[#172F3D]">
                            {cleanChName}
                          </Typography>
                          <Typography variant="caption" numberOfLines={1} className="text-[11px] text-[#71818B] mt-0.5">
                            {chapterTopics.length > 0
                              ? `${chapterTopics.length} ${chapterTopics.length === 1 ? "Topic" : "Topics"} • `
                              : ""}
                            {chapterVideos.length} {chapterVideos.length === 1 ? "Video" : "Videos"} •{" "}
                            {chapterNotes.length} {chapterNotes.length === 1 ? "Material" : "Materials"} •{" "}
                            {testsCount} {testsCount === 1 ? "Test" : "Tests"}
                          </Typography>
                        </View>

                        <View className="flex-row items-center gap-2 shrink-0">
                          {isDone ? (
                            <View className="bg-[#E8F4EE] px-2 py-0.5 rounded-full">
                              <Typography variant="caption" weight="bold" className="text-[#287A5A] text-[10px]">
                                Done
                              </Typography>
                            </View>
                          ) : isInProgress ? (
                            <View className="bg-[#EDF5F8] px-2 py-0.5 rounded-full">
                              <Typography variant="caption" weight="bold" className="text-[#1C4966] text-[10px]">
                                {chapter.computedProgress}%
                              </Typography>
                            </View>
                          ) : null}
                          <ChevronRight size={16} color="#71818B" />
                        </View>
                      </TouchableOpacity>
                    );
                  })
                ) : (
                  <View className="bg-white rounded-2xl p-6 border border-[#DCE5EA] items-center">
                    <Typography weight="bold" className="text-sm text-[#172F3D] mb-1">
                      No Matching Chapters
                    </Typography>
                    <Typography variant="caption" className="text-xs text-[#71818B] text-center mb-3">
                      Try a different search term or reset the filter.
                    </Typography>
                    <Button
                      size="sm"
                      variant="outline"
                      onPress={() => {
                        setChapterSearch("");
                        setChapterFilter("all");
                      }}
                    >
                      Reset Filters
                    </Button>
                  </View>
                )}
              </View>
            ) : (
              <BentoCard variant="secondary" padding="lg" className="border border-border-subtle bg-white items-center py-10 shadow-xs">
                <View className="w-12 h-12 rounded-2xl bg-primary/10 items-center justify-center mb-3">
                  <BookOpen size={22} color="#1C4966" />
                </View>
                <Typography weight="bold" color="primary" className="text-sm mb-1 text-center">
                  No Chapters Published Yet
                </Typography>
                <Typography variant="caption" color="secondary" className="text-center text-xs mb-4 max-w-[260px] leading-relaxed">
                  Study chapters for {activeSubjectName} are currently being configured by the coaching faculty.
                </Typography>
                {practiceMockTests.length > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => setActiveTab("tests")}
                  >
                    Take a Mock Test
                  </Button>
                )}
              </BentoCard>
            )}
          </MotiView>
        )}

        {/* LIVE TAB */}
        {activeTab === "live" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} className="gap-3">
            {liveClasses.length > 0 ? (
              liveClasses.map((cls: any) => (
                <BentoCard key={cls.id} variant="secondary" padding="md" className="border border-border-subtle bg-white flex-row items-center shadow-xs">
                  <View className="flex-1 pr-3">
                    <Typography variant="caption" weight="bold" color="primary" className="mb-0.5 text-xs uppercase tracking-wider">
                      {activeSubjectName}
                    </Typography>
                    <Typography weight="bold" color="primary" className="text-sm mb-1">{cls.topic}</Typography>
                    <Typography variant="caption" color="secondary" className="text-xs">{new Date(cls.scheduled_time).toLocaleString()}</Typography>
                  </View>
                  <Button
                    size="sm"
                    variant={cls.status === "ongoing" ? "primary" : "outline"}
                    onPress={() => {
                      if (!hasAccess) {
                        handleLockedItemPress("live" as any, cls.topic);
                        return;
                      }
                      if (cls.url) {
                        Linking.openURL(cls.url).catch(() => Alert.alert("Error", "Could not open broadcast URL."));
                      } else {
                        Alert.alert("Live Session", "Stream link will become active when session begins.");
                      }
                    }}
                  >
                    {cls.status === "ongoing" ? "🔴 Join Live" : "View Stream"}
                  </Button>
                </BentoCard>
              ))
            ) : (
              <BentoCard variant="secondary" padding="lg" className="border border-border-subtle bg-white items-center py-10 shadow-xs">
                <View className="w-12 h-12 rounded-2xl bg-primary/10 items-center justify-center mb-3">
                  <Video size={22} color="#1C4966" />
                </View>
                <Typography weight="bold" color="primary" className="text-sm mb-1 text-center">
                  No Live Classes Scheduled
                </Typography>
                <Typography variant="caption" color="secondary" className="text-center text-xs">
                  Upcoming faculty sessions for {activeSubjectName} will appear here.
                </Typography>
              </BentoCard>
            )}
          </MotiView>
        )}

        {/* MOCK TESTS (PRACTICE) TAB */}
        {activeTab === "tests" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} className="gap-3">
            {practiceMockTests.length > 0 ? (
              practiceMockTests.map((test: any) => {
                const totSec = test.duration || 5400;
                const h = Math.floor(totSec / 3600);
                const m = Math.floor((totSec % 3600) / 60);
                const timeStr = h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
                const pastAttempt = testAttempts.find((a) => String(a.testId) === String(test.id));
                const qCount = test.questions_count ?? test.questions?.length ?? 0;

                return (
                  <View
                    key={test.id}
                    className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs"
                  >
                    <View className="flex-row items-center justify-between mb-1.5">
                      <Typography variant="caption" weight="bold" className="text-teal-700 text-[10px] uppercase tracking-wider">
                        {test.subject_id
                          ? subjects.find((s: any) => s.id === test.subject_id)?.name || "Subject Mock"
                          : "Practice Mock"}
                      </Typography>

                      {pastAttempt && (
                        <View className="flex-row items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full">
                          <CheckCircle size={10} color="#059669" />
                          <Typography variant="caption" weight="bold" className="text-emerald-700 text-[10px]">
                            {Math.round(((pastAttempt.score || 0) / (pastAttempt.maxScore || 1)) * 100)}% Scored
                          </Typography>
                        </View>
                      )}
                    </View>

                    <Typography weight="bold" color="primary" className="text-base leading-snug mb-1.5">
                      {test.name}
                    </Typography>

                    <View className="flex-row items-center gap-2 mb-3.5">
                      <View className="flex-row items-center gap-1">
                        <Clock size={12} color="#64748B" />
                        <Typography variant="caption" color="secondary" className="text-xs">
                          {timeStr}
                        </Typography>
                      </View>
                      <Typography variant="caption" color="secondary" className="text-xs">•</Typography>
                      <Typography variant="caption" color="secondary" className="text-xs">
                        {qCount} Questions
                      </Typography>
                      <Typography variant="caption" color="secondary" className="text-xs">•</Typography>
                      <Typography variant="caption" color="secondary" className="text-xs">
                        Unlimited Retakes
                      </Typography>
                    </View>

                    <View className="flex-row items-center justify-between pt-3 border-t border-slate-100">
                      <Typography variant="caption" color="secondary" className="text-xs">
                        {pastAttempt
                          ? `Best: ${pastAttempt.score}/${pastAttempt.maxScore}`
                          : "Available anytime"}
                      </Typography>

                      <Button
                        size="sm"
                        variant={pastAttempt ? "glass" : "primary"}
                        tone="cobalt"
                        onPress={() => handleStartTest(test, false)}
                      >
                        {pastAttempt ? "Retake Test" : "Start Test"}
                      </Button>
                    </View>
                  </View>
                );
              })
            ) : (
              <BentoCard variant="glass" tone="emerald" padding="lg" className="items-center py-10">
                <View className="w-12 h-12 rounded-2xl bg-teal-500/10 items-center justify-center mb-3">
                  <Award size={22} color="#0F766E" />
                </View>
                <Typography weight="bold" color="primary" className="text-sm mb-1 text-center">
                  No Practice Mock Tests Yet
                </Typography>
                <Typography variant="caption" color="secondary" className="text-center text-xs">
                  Practice tests for {activeSubjectName} will appear here when configured.
                </Typography>
              </BentoCard>
            )}
          </MotiView>
        )}

        {/* MEGA EXAMS (OFFICIAL & PROCTORED) TAB */}
        {activeTab === "mega" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} className="gap-3">
            {megaTestsList.length > 0 ? (
              megaTestsList.map((test: any) => {
                const isProc = Boolean(test.is_proctored || test.isProctored);
                const accessStatus = getMegaTestAccessStatus(test);
                const totSec = test.duration || 5400;
                const h = Math.floor(totSec / 3600);
                const m = Math.floor((totSec % 3600) / 60);
                const timeStr = h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
                const pastAttempt = testAttempts.find((a) => String(a.testId) === String(test.id));
                const qCount = test.questions_count ?? test.questions?.length ?? 0;
                const isSpecial = accessStatus.status === "exception_granted";

                return (
                  <View
                    key={test.id}
                    className={clsx(
                      "p-4 bg-white rounded-2xl border shadow-2xs",
                      isSpecial ? "border-amber-400 bg-amber-50/30" : "border-slate-200/80"
                    )}
                  >
                    {/* Clean Top Row */}
                    <View className="flex-row items-center justify-between mb-1.5">
                      <View className="flex-row items-center gap-1.5">
                        <Trophy size={12} color="#B45309" />
                        <Typography variant="caption" weight="bold" className="text-amber-800 text-[10px] uppercase tracking-wider">
                          Mega Exam • 1 Attempt{isProc ? " • Proctored" : ""}
                        </Typography>
                      </View>

                      {pastAttempt ? (
                        <View className="bg-emerald-50 px-2.5 py-0.5 rounded-full">
                          <Typography variant="caption" weight="bold" className="text-emerald-700 text-[10px]">
                            Completed
                          </Typography>
                        </View>
                      ) : isSpecial ? (
                        <View className="bg-amber-100 px-2.5 py-0.5 rounded-full">
                          <Typography variant="caption" weight="bold" className="text-amber-900 text-[10px]">
                            Special Access
                          </Typography>
                        </View>
                      ) : accessStatus.status === "live" ? (
                        <View className="bg-rose-50 px-2.5 py-0.5 rounded-full flex-row items-center gap-1">
                          <View className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                          <Typography variant="caption" weight="bold" className="text-rose-700 text-[10px]">
                            LIVE NOW
                          </Typography>
                        </View>
                      ) : accessStatus.status === "upcoming" ? (
                        <View className="bg-slate-100 px-2.5 py-0.5 rounded-full">
                          <Typography variant="caption" weight="bold" className="text-slate-600 text-[10px]">
                            Upcoming
                          </Typography>
                        </View>
                      ) : (
                        <View className="bg-rose-50 px-2.5 py-0.5 rounded-full">
                          <Typography variant="caption" weight="bold" className="text-rose-700 text-[10px]">
                            Window Closed
                          </Typography>
                        </View>
                      )}
                    </View>

                    {/* Exam Title */}
                    <Typography weight="bold" color="primary" className="text-base leading-snug mb-1.5">
                      {test.name}
                    </Typography>

                    {/* Clean Single Metadata Line */}
                    <View className="flex-row items-center gap-2 flex-wrap mb-3">
                      <View className="flex-row items-center gap-1">
                        <Clock size={12} color="#64748B" />
                        <Typography variant="caption" color="secondary" className="text-xs">
                          {timeStr}
                        </Typography>
                      </View>
                      <Typography variant="caption" color="secondary" className="text-xs">•</Typography>
                      <Typography variant="caption" color="secondary" className="text-xs">
                        {qCount} Questions
                      </Typography>
                      {test.scheduled_date && (
                        <>
                          <Typography variant="caption" color="secondary" className="text-xs">•</Typography>
                          <View className="flex-row items-center gap-1">
                            <Calendar size={11} color="#2563EB" />
                            <Typography variant="caption" className="text-blue-700 text-xs font-medium">
                              {test.scheduled_date}
                              {test.scheduled_start_time ? `, ${test.scheduled_start_time}` : ""}
                              {test.scheduled_end_time ? ` – ${test.scheduled_end_time}` : ""}
                            </Typography>
                          </View>
                        </>
                      )}
                    </View>

                    {isSpecial && (
                      <View className="flex-row items-center gap-1.5 bg-amber-100/80 px-3 py-1.5 rounded-xl mb-3">
                        <Sparkles size={12} color="#B45309" />
                        <Typography variant="caption" weight="bold" className="text-amber-950 text-[11px] flex-1">
                          Valid until {new Date(accessStatus.exception.valid_until).toLocaleDateString()} {new Date(accessStatus.exception.valid_until).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </Typography>
                      </View>
                    )}

                    {/* Clean Footer */}
                    <View className="flex-row items-center justify-between pt-3 border-t border-slate-100">
                      {pastAttempt ? (
                        <>
                          <Typography variant="caption" weight="bold" className="text-primary text-xs">
                            Score: {pastAttempt.score}/{pastAttempt.maxScore} ({Math.round(((pastAttempt.score || 0) / (pastAttempt.maxScore || 1)) * 100)}%)
                          </Typography>
                          <Button
                            size="sm"
                            variant="glass"
                            tone="cobalt"
                            onPress={() => handleStartTest(test, true)}
                          >
                            View Results
                          </Button>
                        </>
                      ) : accessStatus.status === "upcoming" ? (
                        <Typography variant="caption" color="secondary" className="text-xs">
                          Opens on {test.scheduled_date} at {test.scheduled_start_time || "scheduled time"}
                        </Typography>
                      ) : accessStatus.status === "missed" ? (
                        <Typography variant="caption" className="text-rose-600 text-xs font-medium">
                          Exam window has ended
                        </Typography>
                      ) : (
                        <>
                          <Typography variant="caption" color="secondary" className="text-xs">
                            {isSpecial ? "Special permission active" : "Ready to begin"}
                          </Typography>
                          <Button
                            size="sm"
                            variant="primary"
                            tone={isSpecial ? "amber" : "emerald"}
                            onPress={() => handleStartTest(test, false)}
                          >
                            {isSpecial ? "Start Exam" : "Start Mega Exam"}
                          </Button>
                        </>
                      )}
                    </View>
                  </View>
                );
              })
            ) : (
              <BentoCard variant="glass" tone="amber" padding="lg" className="items-center py-10">
                <View className="w-12 h-12 rounded-2xl bg-amber-500/10 items-center justify-center mb-3">
                  <Trophy size={22} color="#D97706" />
                </View>
                <Typography weight="bold" color="primary" className="text-sm mb-1 text-center">
                  No Mega Exams Scheduled
                </Typography>
                <Typography variant="caption" color="secondary" className="text-center text-xs">
                  Proctored grand examinations and institutional mega tests will appear here.
                </Typography>
              </BentoCard>
            )}
          </MotiView>
        )}


        {/* DOUBT DESK TAB */}
        {activeTab === "doubt" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} className="gap-3.5">
            <BentoCard variant="secondary" padding="md" className="border border-border-subtle bg-white shadow-xs">
              <Typography variant="heading" weight="bold" color="primary" className="text-base mb-1">
                Ask a Doubt
              </Typography>
              <Typography variant="caption" color="secondary" className="mb-3 text-xs">
                Post your question to faculty mentors.
              </Typography>
              <View className="flex-row gap-2">
                <TextInput
                  placeholder={`Question about ${activeSubjectName}...`}
                  placeholderTextColor="#87959D"
                  value={doubtText}
                  onChangeText={setDoubtText}
                  className="flex-1 bg-surface-secondary/60 border border-border-subtle rounded-xl px-3.5 py-2 text-xs text-text-primary"
                />
                <TouchableOpacity
                  onPress={handleAddDoubt}
                  activeOpacity={0.85}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    overflow: "hidden",
                    borderWidth: 1.2,
                    borderColor: "rgba(255,255,255,0.45)",
                  }}
                >
                  <LinearGradient
                    colors={["#2B6A94", "#1C4966", "#102E42"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
                  >
                    <Send size={15} color="white" />
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </BentoCard>

            <View className="gap-2">
              <Typography variant="heading" weight="bold" color="primary" className="text-xs">
                Your Doubt Queue
              </Typography>
              {currentDoubts.length > 0 ? (
                currentDoubts.map((doubt: any) => (
                  <BentoCard key={doubt.id} variant="secondary" padding="md" className="border border-border-subtle bg-white shadow-xs">
                    <Typography weight="bold" color="primary" className="text-xs mb-1.5">{doubt.description}</Typography>
                    <View className="flex-row justify-between items-center pt-2 border-t border-border-subtle">
                      <View className={`px-2 py-0.5 rounded-md ${doubt.status?.toLowerCase() === 'resolved' ? 'bg-emerald-500/15' : 'bg-amber-500/10'}`}>
                        <Typography variant="caption" weight="bold" className={`text-[10px] ${doubt.status?.toLowerCase() === 'resolved' ? 'text-emerald-800' : 'text-amber-800'}`}>
                          STATUS: {doubt.status?.toUpperCase() || 'OPEN'}
                        </Typography>
                      </View>
                      <Typography variant="caption" color="secondary" className="text-[10px]">
                        {new Date(doubt.createdAt).toLocaleDateString()}
                      </Typography>
                    </View>
                    {doubt.responses && Array.isArray(doubt.responses) && doubt.responses.length > 0 && (
                      <View className="mt-2.5 pt-2 border-t border-border-subtle/80">
                        <Typography variant="caption" weight="bold" className="text-slate-500 text-[10px] mb-1.5">
                          Conversation History ({doubt.responses.length})
                        </Typography>
                        <ScrollView
                          nestedScrollEnabled
                          style={{ maxHeight: 200 }}
                          contentContainerStyle={{ gap: 6 }}
                          showsVerticalScrollIndicator={true}
                        >
                          {doubt.responses.map((resp: any, idx: number) => {
                            const isFaculty =
                              resp.author?.includes("Mentor") ||
                              resp.author?.includes("Admin") ||
                              resp.author?.includes("Faculty") ||
                              resp.author?.includes("Relicus");
                            return (
                              <View
                                key={idx}
                                style={{
                                  backgroundColor: isFaculty ? "#F0FDF4" : "#EFF6FF",
                                  borderWidth: 1,
                                  borderColor: isFaculty ? "#BBF7D0" : "#BFDBFE",
                                  padding: 8,
                                  borderRadius: 12,
                                }}
                              >
                                <Typography variant="caption" weight="bold" style={{ fontSize: 10, color: isFaculty ? "#15803D" : "#1D4ED8", marginBottom: 2 }}>
                                  {isFaculty ? "👨‍🏫 Faculty Mentor" : `🧑‍🎓 Student (${resp.author || "You"})`}
                                </Typography>
                                <Typography variant="caption" color="primary" className="text-xs text-text-primary">
                                  {resp.message || resp.response || String(resp)}
                                </Typography>
                              </View>
                            );
                          })}
                        </ScrollView>
                      </View>
                    )}

                    {/* In-Thread Follow-up Reply Input */}
                    <View
                      style={{
                        marginTop: 10,
                        paddingTop: 10,
                        borderTopWidth: 1,
                        borderTopColor: "#F1F5F9",
                        flexDirection: "row",
                        gap: 8,
                        alignItems: "center",
                      }}
                    >
                      <TextInput
                        placeholder="Type a follow-up reply..."
                        placeholderTextColor="#94A3B8"
                        value={coachingReplyInputs[doubt.id] || ""}
                        onChangeText={(text) =>
                          setCoachingReplyInputs((prev) => ({ ...prev, [doubt.id]: text }))
                        }
                        style={{
                          flex: 1,
                          backgroundColor: "#F8FAFC",
                          borderWidth: 1,
                          borderColor: "#CBD5E1",
                          borderRadius: 12,
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          fontSize: 12,
                          color: "#1E293B",
                        }}
                      />
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => handleSendCoachingReply(doubt.id)}
                        style={{
                          backgroundColor: "#1C4966",
                          paddingHorizontal: 14,
                          paddingVertical: 9,
                          borderRadius: 12,
                        }}
                      >
                        <Typography style={{ fontSize: 12, fontWeight: "700", color: "#FFFFFF" }}>
                          Reply
                        </Typography>
                      </TouchableOpacity>
                    </View>
                  </BentoCard>
                ))
              ) : (
                <Typography color="secondary" className="text-center py-4 text-xs">
                  No doubts submitted yet for {activeSubjectName}.
                </Typography>
              )}
            </View>
          </MotiView>
        )}

        {/* ANALYTICS TAB */}
        {activeTab === "analytics" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} className="gap-3.5">
            <View className="flex-row justify-between items-center">
              <Typography variant="heading" weight="bold" color="primary" className="text-sm">
                Mock Test History
              </Typography>
              {testAttempts.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    Alert.alert(
                      "Clear History",
                      "Are you sure you want to clear test attempts?",
                      [
                        { text: "Cancel", style: "cancel" },
                        { text: "Clear", style: "destructive", onPress: () => clearTestAttempts() },
                      ]
                    );
                  }}
                  className="flex-row items-center gap-1 bg-red-500/10 px-2.5 py-1 rounded-lg border border-red-200"
                >
                  <Trash2 size={12} color="#EF4444" />
                  <Typography variant="caption" weight="bold" className="text-red-500 text-[10px]">Clear</Typography>
                </TouchableOpacity>
              )}
            </View>
            {testAttempts.length > 0 ? (
              <View className="gap-2">
                {testAttempts.map((attempt: any, idx: number) => (
                  <BentoCard key={attempt.id || `${attempt.testId}-${idx}`} variant="secondary" padding="md" className="border border-border-subtle flex-row items-center bg-white shadow-xs">
                    <View className="flex-1">
                      <Typography weight="bold" color="primary" className="text-xs mb-0.5">{attempt.testName}</Typography>
                      <Typography variant="caption" color="secondary" className="text-[10px]">{new Date(attempt.date || Date.now()).toLocaleDateString()}</Typography>
                    </View>
                    <View className="items-end">
                      <Typography variant="heading" weight="bold" className="text-primary text-sm">
                        {attempt.accuracy ?? Math.round(((attempt.score || 0) / (attempt.maxScore || 1)) * 100)}%
                      </Typography>
                      <Typography variant="caption" color="secondary" className="text-[9px]">
                        {attempt.score}/{attempt.maxScore} Score
                      </Typography>
                    </View>
                  </BentoCard>
                ))}
              </View>
            ) : (
              <BentoCard variant="secondary" padding="lg" className="border border-border-subtle bg-white items-center py-10 shadow-xs">
                <View className="w-12 h-12 rounded-2xl bg-primary/10 items-center justify-center mb-3">
                  <BarChart size={22} color="#1C4966" />
                </View>
                <Typography weight="bold" color="primary" className="text-sm mb-1 text-center">
                  No Tests Attempted Yet
                </Typography>
                <Typography variant="caption" color="secondary" className="text-center text-xs">
                  Attempt a mock test to track your analytics and percentile.
                </Typography>
              </BentoCard>
            )}
          </MotiView>
        )}
      </ScrollView>

      {/* Course Access Request Modal for Preview Mode */}
      <Modal
        visible={lockedModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLockedModalVisible(false)}
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-6">
          <View className="bg-white rounded-[28px] p-6 w-full max-w-sm items-center shadow-2xl border border-white overflow-hidden">
            <LinearGradient
              colors={["#FFFFFF", "#FFFBEB", "#FEF3C7"]}
              style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
              pointerEvents="none"
            />
            <View className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 items-center justify-center mb-4">
              <Lock size={30} color="#D97706" />
            </View>

            <Typography variant="title" weight="bold" color="primary" className="text-lg text-center mb-1.5">
              Unlock Full Course
            </Typography>

            <Typography color="secondary" className="text-center text-xs mb-5 leading-relaxed px-2">
              {enrollmentStatus === "pending"
                ? "Your access request to this entrance coaching program is pending Admin approval. You will receive an in-app notification once approved!"
                : `"${lockedItemTitle || "This lesson"}" is part of the full course curriculum. Request access from the admin to unlock all remaining video lectures, revision notes, and mock tests!`}
            </Typography>

            <View className="w-full gap-2.5">
              {enrollmentStatus === "pending" ? (
                <View className="w-full py-3 rounded-2xl bg-amber-50 border border-amber-200 items-center justify-center flex-row gap-2">
                  <Clock size={16} color="#D97706" />
                  <Typography weight="bold" className="text-amber-900 text-xs">Access Request Pending Approval</Typography>
                </View>
              ) : (
                <Button
                  onPress={async () => {
                    setIsRequestingAccess(true);
                    const res = await requestCourseEnrollment(examType, currentUser?.username, currentUser?.email);
                    setIsRequestingAccess(false);
                    if (res.success) {
                      Alert.alert("Request Submitted! 🎉", "Admin has been notified of your access request.");
                    } else {
                      Alert.alert("Notice", res.error || "Could not submit request. Please try again.");
                    }
                  }}
                  variant="primary"
                  tone="emerald"
                  size="lg"
                  loading={isRequestingAccess}
                  className="w-full"
                  disabled={isRequestingAccess}
                >
                  <Lock size={15} color="white" />
                  <Typography weight="bold" color="inverse" className="text-xs">Request Full Course Access 🚀</Typography>
                </Button>
              )}

              <Button
                onPress={() => setLockedModalVisible(false)}
                variant="glass"
                tone="cobalt"
                size="md"
                className="w-full"
              >
                <Typography weight="bold" color="secondary" className="text-xs">Continue Free Preview</Typography>
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
