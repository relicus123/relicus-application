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
  ChevronDown,
  Play,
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
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useCoachingStore } from "../../store/coaching.store";
import { useAuthStore } from "../../store/auth.store";
import { supabase } from "../../lib/supabase";
import { Typography } from "../../components/Typography";
import { BentoCard, BentoCardPressable } from "../../components/BentoCard";
import { Button } from "../../components/Button";
import { Skeleton, ChapterCardSkeleton, MockTestSkeleton } from "../../components/Skeleton";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import * as ScreenCapture from "expo-screen-capture";
import { toTitleCase } from "../../constants/coaching/examFormatter";
import { CoachingVideoPlayerModal } from "../../components/coaching/CoachingVideoPlayerModal";
import { CoachingPDFViewerModal } from "../../components/coaching/CoachingPDFViewerModal";
import { getExamDataset } from "./data/examRegistry";

const getVideoThumbnail = (v: any): string | null => {
  if (v?.thumbnail_url && typeof v.thumbnail_url === "string" && v.thumbnail_url.trim().length > 0) {
    return v.thumbnail_url.trim();
  }
  if (v?.thumbnailUrl && typeof v.thumbnailUrl === "string" && v.thumbnailUrl.trim().length > 0) {
    return v.thumbnailUrl.trim();
  }
  const url = v?.url || v?.video_url || "";
  if (!url) return null;

  const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/i);
  if (ytMatch && ytMatch[1]) {
    return `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
  }

  const gdMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (gdMatch && gdMatch[1]) {
    return `https://drive.google.com/thumbnail?id=${gdMatch[1]}&sz=w800`;
  }

  return null;
};

const VideoThumbnail = ({ thumb }: { thumb: string | null }) => {
  const [failed, setFailed] = useState(false);

  if (thumb && !failed) {
    return (
      <Image
        source={{ uri: thumb }}
        className="w-full h-full"
        resizeMode="cover"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <LinearGradient
      colors={["#0F283C", "#1C4966", "#2B6387"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      className="w-full h-full items-center justify-center"
    >
      <View className="opacity-20 items-center">
        <Video size={48} color="white" />
      </View>
    </LinearGradient>
  );
};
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
    learningStreak,
    testAttempts,
    fetchCoachingData,
    notesByExam,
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

  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [loading, setLoading] = useState(!exam && subjects.length === 0);

  const practiceMockTests = useMemo(() => {
    return mockTests.filter((test: any) => {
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
      try {
        const { data } = await supabase
          .from("coaching_announcements")
          .select("*")
          .eq("exam_id", examType)
          .order("created_at", { ascending: false });
        if (isMounted && data) {
          setAnnouncements(data);
        }
      } catch (_) {}
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [examType]);

  // Realtime Subscriptions for live announcements and live stream updates
  useEffect(() => {
    let channel: any = null;
    try {
      channel = supabase
        .channel(`coaching_live_${examType}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'coaching_announcements', filter: `exam_id=eq.${examType}` },
          () => {
            supabase
              .from('coaching_announcements')
              .select('*')
              .eq('exam_id', examType)
              .order('created_at', { ascending: false })
              .then(({ data }) => {
                if (data) setAnnouncements(data);
              });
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
    };
  }, [examType, fetchExamDashboard]);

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
    await Promise.all([
      fetchExamDashboard(examType, true),
      selectedSubjectId ? fetchChapters(selectedSubjectId, true) : Promise.resolve(),
      fetchUserCategoryAccess(),
      fetchUserEnrollment(examType),
    ]);
    setRefreshing(false);
  };

  const hasLoadedDbChapters = Boolean(selectedSubjectId && chaptersBySubject[selectedSubjectId] !== undefined);
  const dbChapters = (selectedSubjectId && chaptersBySubject[selectedSubjectId]) || [];
  const chapters = hasLoadedDbChapters
    ? dbChapters
    : (localDataset?.chapters?.filter((c: any) => c.subjectId === selectedSubjectId || c.subject === selectedSubjectId) || []);

  const currentNotes = useMemo(() => {
    return allExamNotes.filter((n: any) => n.chapter?.subject_id === selectedSubjectId || !selectedSubjectId);
  }, [allExamNotes, selectedSubjectId]);

  const [activeTab, setActiveTab] = useState<"overview" | "chapters" | "live" | "tests" | "mega" | "doubt" | "analytics">("overview");
  const [doubtText, setDoubtText] = useState("");
  const [expandedChapterId, setExpandedChapterId] = useState<string | null>(null);
  const [announcements, setAnnouncements] = useState<any[]>([]);

  // In-App Secure Video & PDF Player States
  const [activeVideo, setActiveVideo] = useState<any>(null);
  const [activeVideoChapter, setActiveVideoChapter] = useState<any>(null);
  const [videoModalVisible, setVideoModalVisible] = useState(false);

  const [activePdfNote, setActivePdfNote] = useState<any>(null);
  const [activePdfChapterName, setActivePdfChapterName] = useState<string>("");
  const [pdfModalVisible, setPdfModalVisible] = useState(false);

  // Free Preview & Locked Item States
  const [lockedModalVisible, setLockedModalVisible] = useState(false);
  const [lockedItemTitle, setLockedItemTitle] = useState("");
  const [lockedItemType, setLockedItemType] = useState<"video" | "note" | "test" | "question">("video");

  const handleLockedItemPress = (type: "video" | "note" | "test" | "question", title: string) => {
    setLockedItemType(type);
    setLockedItemTitle(title);
    setLockedModalVisible(true);
  };

  // Free Preview Lecture logic: Identify the single free preview video
  const freePreviewVideoId = useMemo(() => {
    // 1. Search for a video with is_free_preview explicitly marked true
    for (const ch of chapters) {
      const found = (ch.videos || []).find((v: any) => Boolean(v.is_free_preview));
      if (found) return String(found.id);
    }
    // 2. Fallback: First video of the first chapter
    for (const ch of chapters) {
      if (ch.videos && ch.videos.length > 0) {
        return String(ch.videos[0].id);
      }
    }
    return null;
  }, [chapters]);

  // Strict anti-screenshot and screen recording protection across Preparation Hub
  ScreenCapture.usePreventScreenCapture("coaching_preparation_hub");

  useEffect(() => {
    let sub: any = null;
    try {
      sub = ScreenCapture.addScreenshotListener(() => {
        Alert.alert(
          "Security Policy Notice 🔒",
          "Screenshots and screen recordings are strictly disabled on the Preparation Hub to protect learning materials.",
          [{ text: "I Understand" }]
        );
      });
    } catch (_) { }
    return () => {
      if (sub) sub.remove();
    };
  }, []);

  const handleOpenVideo = (video: any, chapter: any) => {
    const isFree = String(video.id) === freePreviewVideoId || Boolean(video.is_free_preview);
    if (!hasAccess && !isFree) {
      handleLockedItemPress("video", video.title);
      return;
    }
    if (!video.url) {
      Alert.alert("Video Lesson", "No video URL specified for this lesson.");
      return;
    }
    setActiveVideo(video);
    setActiveVideoChapter(chapter);
    setVideoModalVisible(true);
  };

  const handleOpenPdf = (note: any, chapterName?: string) => {
    if (!hasAccess) {
      handleLockedItemPress("note", note.title);
      return;
    }
    if (!note.pdf_url) {
      Alert.alert("Document", "No PDF document attached to this revision note.");
      return;
    }
    setActivePdfNote(note);
    setActivePdfChapterName(chapterName || note.chapter?.name || "");
    setPdfModalVisible(true);
  };



  const handleToggleVideoWatched = async (video: any) => {
    try {
      await toggleVideoWatched(String(video.id));
    } catch { }
  };

  const handleBack = () => {
    if (pdfModalVisible) {
      setPdfModalVisible(false);
      setActivePdfNote(null);
      return;
    }
    if (videoModalVisible) {
      setVideoModalVisible(false);
      setActiveVideo(null);
      return;
    }
    if (lockedModalVisible) {
      setLockedModalVisible(false);
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({
        pathname: "/coaching/exam-info" as any,
        params: { examType },
      });
    }
  };

  useEffect(() => {
    const onBackPress = () => {
      handleBack();
      return true;
    };

    const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => sub.remove();
  }, [pdfModalVisible, videoModalVisible, lockedModalVisible, examType]);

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
    return chapters.map((ch: any) => {
      const videos = ch.videos || [];
      if (videos.length === 0) {
        return { ...ch, computedProgress: Number(ch.progress) || 0 };
      }
      const watchedCount = videos.filter((v: any) => Boolean(userWatchedVideoIds[String(v.id)] || v.is_watched)).length;
      const pct = Math.min(100, Math.round((watchedCount / videos.length) * 100));
      return { ...ch, computedProgress: pct };
    });
  }, [chapters, userWatchedVideoIds]);

  const coveragePercent = useMemo(() => {
    if (chapterProgressList.length === 0) return 0;
    const totalProgress = chapterProgressList.reduce((sum: number, ch: any) => sum + ch.computedProgress, 0);
    return Math.min(100, Math.max(0, Math.round(totalProgress / chapterProgressList.length)));
  }, [chapterProgressList]);

  // Real streak calculation (clean string)
  const streakText = learningStreak > 0 ? `Streak: ${learningStreak} days 🔥` : "Day 1 🔥";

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
    { id: "overview", label: "Overview", icon: BookOpen },
    { id: "chapters", label: "Chapters", icon: BookOpen },
    { id: "live", label: "Live", icon: Video },
    { id: "tests", label: "Mock Tests", icon: Award },
    { id: "mega", label: "Mega Exams", icon: Trophy },
    { id: "doubt", label: "Doubts Desk", icon: MessageSquare },
    { id: "analytics", label: "Analytics", icon: BarChart },
  ];

  return (
    <View className="flex-1 bg-surface-primary">
      {/* Header Banner */}
      <LinearGradient
        colors={["#FFFFFF", "#EDF5F8", "#E1EFF5"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="px-6 pb-5 pt-3 rounded-b-[32px] shadow-xs"
      >
        <SafeAreaView edges={["top"]}>
          {/* Top Bar */}
          <View className="flex-row items-center gap-3.5 mb-3">
            <TouchableOpacity
              onPress={handleBack}
              className="w-10 h-10 rounded-full bg-white/90 items-center justify-center border border-border-subtle shadow-xs"
              activeOpacity={0.8}
            >
              <ArrowLeft color="#1C4966" size={20} />
            </TouchableOpacity>

            <View className="flex-1">
              <View className="flex-row items-center gap-2 mb-1 flex-wrap">
                <View className="bg-primary/10 px-2.5 py-0.5 rounded-md border border-primary/15">
                  <Typography variant="caption" weight="bold" color="primary" className="text-xs">
                    {examBadge}
                  </Typography>
                </View>
                <View className="flex-row items-center gap-1 bg-white/80 px-2.5 py-0.5 rounded-md border border-border-subtle">
                  <Flame size={12} color="#D97706" />
                  <Typography variant="caption" weight="bold" className="text-amber-800 text-[11px]">
                    {streakText}
                  </Typography>
                </View>
              </View>

              <Typography variant="title" weight="bold" color="primary" className="text-xl leading-snug">
                Preparation Hub
              </Typography>
              <Typography variant="caption" color="secondary" numberOfLines={2} className="text-xs leading-tight mt-0.5">
                {examTitle}
              </Typography>
            </View>
          </View>

          {/* Subject Streams Horizontal Selector (Deduplicated) */}
          {subjects.length > 0 && (
            <View className="mt-2">
              <Typography variant="caption" weight="medium" color="secondary" className="mb-2 text-xs">
                Select Stream / Subject:
              </Typography>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="overflow-visible">
                <View className="flex-row gap-2">
                  {subjects.map((subject) => {
                    const active = selectedSubjectId === subject.id;
                    const cleanSubName = toTitleCase(subject.name);
                    return (
                      <Pressable
                        key={subject.id}
                        onPress={() => setSelectedSubjectId(subject.id)}
                        className={twMerge(clsx(
                          "px-4 py-2 rounded-xl border flex-row items-center gap-1.5 transition-colors shadow-2xs",
                          active
                            ? "bg-primary border-primary"
                            : "bg-white/90 border-border-subtle"
                        ))}
                      >
                        <Typography
                          variant="caption"
                          weight="bold"
                          color={active ? "inverse" : "primary"}
                          className="text-xs"
                        >
                          {cleanSubName}
                        </Typography>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          )}
        </SafeAreaView>
      </LinearGradient>

      {/* Free Demo Mode Banner for Unenrolled Students */}
      {!hasAccess && (
        <View className="mx-5 mt-3 mb-1 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/30 shadow-2xs">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2.5 flex-1 mr-2">
              <View className="w-8 h-8 rounded-xl bg-amber-500/20 items-center justify-center">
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
              <View className="bg-amber-100/90 px-2.5 py-1.5 rounded-xl border border-amber-300 shrink-0">
                <Typography weight="bold" className="text-amber-900 text-[10px]">Pending ⏳</Typography>
              </View>
            ) : (
              <TouchableOpacity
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
                className="bg-primary px-3 py-1.5 rounded-xl active:opacity-90 shrink-0"
              >
                {isRequestingAccess ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Typography weight="bold" color="inverse" className="text-[11px]">Request Access 🚀</Typography>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Tabs Selector */}
      <View className="bg-surface-primary border-b border-border-subtle/80 py-2.5">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-5" contentContainerStyle={{ paddingRight: 40 }}>
          <View className="flex-row gap-2">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setActiveTab(tab.id as any)}
                  className={twMerge(clsx(
                    "px-3.5 py-2 rounded-xl flex-row items-center gap-1.5 transition-colors",
                    active
                      ? "bg-primary shadow-xs"
                      : "bg-white border border-border-subtle"
                  ))}
                >
                  <tab.icon color={active ? "white" : "#1C4966"} size={14} />
                  <Typography
                    variant="caption"
                    weight="bold"
                    color={active ? "inverse" : "primary"}
                    className="text-xs"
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
              chapterProgressList.map((chapter: any) => {
                const isExpanded = expandedChapterId === chapter.id;
                const chapterVideos = chapter.videos || [];
                const chapterNotes = chapter.notes || [];
                const chapterQuestions = chapter.practiceQuestions || chapter.practice_questions || [];
                const cleanChName = toTitleCase(chapter.name);

                return (
                  <BentoCard key={chapter.id} variant="secondary" padding="md" className="border border-border-subtle bg-white shadow-xs">
                    <View className="flex-row justify-between items-center mb-2.5">
                      <Typography weight="bold" color="primary" className="flex-1 mr-2 text-sm leading-snug">
                        {cleanChName}
                      </Typography>
                      <View className="bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                        <Typography variant="caption" weight="bold" className="text-emerald-700 text-[10px]">
                          {chapter.computedProgress}% Done
                        </Typography>
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={() => setExpandedChapterId(isExpanded ? null : chapter.id)}
                      className="flex-row items-center justify-between py-2 px-3 rounded-xl bg-surface-secondary/80 border border-border-subtle"
                      activeOpacity={0.7}
                    >
                      <View className="flex-row items-center gap-2">
                        <BookOpen size={15} color="#1C4966" />
                        <Typography weight="bold" color="primary" className="text-xs">
                          {isExpanded ? "Hide Resources" : "Study Materials & Questions"}
                        </Typography>
                      </View>
                      <View className="flex-row items-center gap-1.5">
                        <Typography variant="caption" color="secondary" className="text-[11px]">
                          {chapterVideos.length} v • {chapterNotes.length} n{chapterQuestions.length > 0 ? ` • ${chapterQuestions.length} q` : ""}
                        </Typography>
                        {isExpanded ? <ChevronDown size={15} color="#1C4966" /> : <ChevronRight size={15} color="#1C4966" />}
                      </View>
                    </TouchableOpacity>

                    {isExpanded && (
                      <View className="mt-3.5 pt-3 border-t border-border-subtle gap-3">
                        {/* Video Lectures */}
                        <View>
                          <View className="flex-row items-center gap-1.5 mb-2">
                            <Video size={14} color="#1C4966" />
                            <Typography weight="bold" color="primary" className="text-xs">Video Lessons</Typography>
                          </View>
                          {chapterVideos.length > 0 ? (
                            <View className="gap-2.5">
                              {chapterVideos.map((v: any) => {
                                const thumb = getVideoThumbnail(v);
                                const isFreeLecture = String(v.id) === freePreviewVideoId || Boolean(v.is_free_preview);
                                const isVideoUnlocked = hasAccess || isFreeLecture;
                                const isWatched = Boolean(userWatchedVideoIds[String(v.id)] || v.is_watched);

                                return (
                                  <TouchableOpacity
                                    key={v.id}
                                    onPress={() => handleOpenVideo(v, chapter)}
                                    className={twMerge(clsx(
                                      "p-2.5 rounded-2xl border gap-2.5 shadow-2xs overflow-hidden",
                                      isVideoUnlocked
                                        ? "bg-surface-secondary/40 border-border-subtle active:bg-surface-secondary"
                                        : "bg-slate-50/80 border-slate-200/80 active:bg-slate-100"
                                    ))}
                                    activeOpacity={0.8}
                                  >
                                    <View className="relative w-full h-36 rounded-xl overflow-hidden bg-slate-900 border border-border-subtle">
                                      <VideoThumbnail thumb={thumb} />

                                      <View
                                        style={[
                                          StyleSheet.absoluteFillObject,
                                          {
                                            justifyContent: "center",
                                            alignItems: "center",
                                            backgroundColor: "rgba(0, 0, 0, 0.25)",
                                          },
                                        ]}
                                      >
                                        <View className={twMerge(clsx(
                                          "w-11 h-11 rounded-full items-center justify-center shadow-md",
                                          isVideoUnlocked ? "bg-white/95" : "bg-slate-900/85"
                                        ))}>
                                          {isVideoUnlocked ? (
                                            <Play size={18} color="#1C4966" fill="#1C4966" className="ml-0.5" />
                                          ) : (
                                            <Lock size={18} color="#D97706" />
                                          )}
                                        </View>
                                      </View>

                                      {Boolean(v.duration) && (
                                        <View className="absolute bottom-2 right-2 bg-black/75 px-2 py-0.5 rounded-md">
                                          <Typography variant="caption" className="text-white text-[10px] font-bold">
                                            {v.duration}
                                          </Typography>
                                        </View>
                                      )}
                                    </View>

                                    <View className="flex-row items-center justify-between px-1">
                                      <View className="flex-1 mr-2">
                                        <Typography weight="bold" color="primary" numberOfLines={2} className="text-xs leading-snug">
                                          {v.title}
                                        </Typography>
                                        <Typography variant="caption" color="secondary" className="text-[10px] mt-0.5">
                                          {v.duration || "Video Lesson"}
                                        </Typography>
                                      </View>
                                      <View className="flex-row items-center gap-1.5 shrink-0">
                                        {!hasAccess && isFreeLecture && (
                                          <View className="flex-row items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                            <Sparkles size={10} color="#059669" />
                                            <Typography variant="caption" weight="bold" className="text-emerald-700 text-[10px]">Free Demo</Typography>
                                          </View>
                                        )}
                                        <TouchableOpacity
                                          onPress={(e) => {
                                            e.stopPropagation();
                                            handleToggleVideoWatched(v);
                                          }}
                                          activeOpacity={0.7}
                                          className={twMerge(clsx(
                                            "flex-row items-center gap-1 px-2 py-0.5 rounded-full border",
                                            isWatched
                                              ? "bg-emerald-50 border-emerald-200"
                                              : "bg-slate-100 border-slate-200"
                                          ))}
                                        >
                                          <CheckCircle size={10} color={isWatched ? "#059669" : "#64748B"} />
                                          <Typography
                                            variant="caption"
                                            weight="bold"
                                            className={isWatched ? "text-emerald-700 text-[10px]" : "text-slate-600 text-[10px]"}
                                          >
                                            {isWatched ? "Watched" : "Mark Watched"}
                                          </Typography>
                                        </TouchableOpacity>
                                        {isVideoUnlocked ? (
                                          <View className="flex-row items-center gap-1 bg-primary px-2.5 py-1 rounded-lg">
                                            <Play size={10} color="white" fill="white" />
                                            <Typography variant="caption" weight="bold" color="inverse" className="text-[10px]">Play</Typography>
                                          </View>
                                        ) : (
                                          <View className="flex-row items-center gap-1 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200">
                                            <Lock size={10} color="#D97706" />
                                            <Typography variant="caption" weight="bold" className="text-amber-800 text-[10px]">Unlock</Typography>
                                          </View>
                                        )}
                                      </View>
                                    </View>
                                  </TouchableOpacity>
                                );
                              })}
                            </View>
                          ) : (
                            <Typography variant="caption" color="secondary" className="italic px-1 text-xs">
                              No video lessons uploaded for this chapter yet.
                            </Typography>
                          )}
                        </View>

                        {/* Study Materials & Notes */}
                        <View>
                          <View className="flex-row items-center gap-1.5 mb-2">
                            <FileText size={14} color="#1C4966" />
                            <Typography weight="bold" color="primary" className="text-xs">Revision Notes & PDFs</Typography>
                          </View>
                          {chapterNotes.length > 0 ? (
                            <View className="gap-2">
                              {chapterNotes.map((n: any) => (
                                <TouchableOpacity
                                  key={n.id}
                                  onPress={() => handleOpenPdf(n, chapter.name)}
                                  className="flex-row items-center justify-between p-2.5 rounded-xl bg-surface-secondary/50 border border-border-subtle active:bg-surface-secondary"
                                >
                                  <View className="flex-1 mr-2">
                                    <Typography weight="bold" color="primary" numberOfLines={1} className="text-xs">{n.title}</Typography>
                                    <Typography variant="caption" color="secondary" className="text-[10px]">{n.size || "PDF Document"}</Typography>
                                  </View>
                                  <View className="bg-primary/10 px-2.5 py-1 rounded-lg">
                                    <Typography variant="caption" weight="bold" color="primary" className="text-[10px]">Open 📥</Typography>
                                  </View>
                                </TouchableOpacity>
                              ))}
                            </View>
                          ) : (
                            <Typography variant="caption" color="secondary" className="italic px-1 text-xs">
                              No revision notes uploaded for this chapter yet.
                            </Typography>
                          )}
                        </View>

                        {/* Chapter Practice Questions & PYQs Navigation Card */}
                        <View>
                          <View className="flex-row items-center justify-between mb-2">
                            <View className="flex-row items-center gap-1.5">
                              <HelpCircle size={14} color="#1C4966" />
                              <Typography weight="bold" color="primary" className="text-xs">Practice Questions & PYQs</Typography>
                            </View>
                            {chapterQuestions.length > 0 && (
                              <View className="bg-primary/10 px-2 py-0.5 rounded-full">
                                <Typography variant="caption" weight="bold" color="primary" className="text-[10px]">
                                  {chapterQuestions.length} {chapterQuestions.length === 1 ? "Question" : "Questions"}
                                </Typography>
                              </View>
                            )}
                          </View>

                          <TouchableOpacity
                            onPress={() => {
                              if (!hasAccess) {
                                handleLockedItemPress("question", `${cleanChName} Practice Questions`);
                                return;
                              }
                              router.push({
                                pathname: "/coaching/practice" as any,
                                params: {
                                  chapterId: chapter.id,
                                  chapterName: cleanChName,
                                  examType: examType,
                                },
                              });
                            }}
                            className="flex-row items-center justify-between p-3 rounded-xl bg-surface-secondary/60 border border-border-subtle active:bg-surface-secondary"
                            activeOpacity={0.7}
                          >
                            <View className="flex-1 mr-2">
                              <Typography weight="bold" color="primary" numberOfLines={1} className="text-xs">
                                {cleanChName} Practice Questions
                              </Typography>
                              <Typography variant="caption" color="secondary" className="text-[10px]">
                                {chapterQuestions.length > 0
                                  ? `${chapterQuestions.length} questions available • PYQ & Practice`
                                  : "No questions uploaded yet"}
                              </Typography>
                            </View>
                            <View className="flex-row items-center gap-1 bg-primary px-3 py-1.5 rounded-lg">
                              <Typography variant="caption" weight="bold" color="inverse" className="text-[10px]">
                                Practice 📝
                              </Typography>
                              <ChevronRight size={12} color="white" />
                            </View>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </BentoCard>
                );
              })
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

        {/* SEGMENTED SWITCH HELPER COMPONENT FOR TESTS */}
        {(activeTab === "tests" || activeTab === "mega") && (
          <View className="flex-row p-1 bg-surface-secondary/70 rounded-2xl mb-4 border border-border-subtle">
            <TouchableOpacity
              onPress={() => setActiveTab("tests")}
              className={twMerge(clsx(
                "flex-1 py-2 rounded-xl flex-row items-center justify-center gap-1.5 transition-colors",
                activeTab === "tests" ? "bg-white shadow-xs" : "bg-transparent"
              ))}
              activeOpacity={0.8}
            >
              <Award size={14} color={activeTab === "tests" ? "#0F766E" : "#64748B"} />
              <Typography
                variant="caption"
                weight="bold"
                className={activeTab === "tests" ? "text-teal-900 text-xs" : "text-slate-500 text-xs"}
              >
                Mock Tests ({practiceMockTests.length})
              </Typography>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab("mega")}
              className={twMerge(clsx(
                "flex-1 py-2 rounded-xl flex-row items-center justify-center gap-1.5 transition-colors",
                activeTab === "mega" ? "bg-white shadow-xs" : "bg-transparent"
              ))}
              activeOpacity={0.8}
            >
              <Trophy size={14} color={activeTab === "mega" ? "#B45309" : "#64748B"} />
              <Typography
                variant="caption"
                weight="bold"
                className={activeTab === "mega" ? "text-amber-900 text-xs" : "text-slate-500 text-xs"}
              >
                Mega Exams ({megaTestsList.length})
              </Typography>
            </TouchableOpacity>
          </View>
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
                    className="p-4 bg-white rounded-2xl border border-border-subtle shadow-2xs"
                  >
                    {/* Header Tags */}
                    <View className="flex-row items-center justify-between mb-2">
                      <View className="flex-row items-center gap-1.5 flex-wrap flex-1 mr-2">
                        <View className="flex-row items-center gap-1 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200/60">
                          <RotateCcw size={10} color="#0F766E" />
                          <Typography variant="caption" weight="bold" className="text-teal-900 text-[10px] uppercase tracking-wider">
                            Practice Mock
                          </Typography>
                        </View>
                        {test.subject_id && (
                          <View className="bg-primary/10 px-2 py-0.5 rounded-md border border-primary/15">
                            <Typography variant="caption" weight="bold" color="primary" className="text-[10px]">
                              {subjects.find((s: any) => s.id === test.subject_id)?.name || "Subject Mock"}
                            </Typography>
                          </View>
                        )}
                      </View>

                      {pastAttempt && (
                        <View className="flex-row items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          <CheckCircle size={10} color="#059669" />
                          <Typography variant="caption" weight="bold" className="text-emerald-700 text-[10px]">
                            Attempted
                          </Typography>
                        </View>
                      )}
                    </View>

                    {/* Title */}
                    <Typography weight="bold" color="primary" className="text-base leading-snug mb-1.5">
                      {test.name}
                    </Typography>

                    {/* Meta Details Row */}
                    <View className="flex-row items-center gap-2 mb-3 flex-wrap">
                      <View className="flex-row items-center gap-1 bg-surface-secondary/70 px-2 py-0.5 rounded-md border border-border-subtle">
                        <Clock size={11} color="#64748B" />
                        <Typography variant="caption" className="text-slate-700 text-[10px] font-bold">
                          {timeStr}
                        </Typography>
                      </View>

                      <View className="bg-surface-secondary/70 px-2 py-0.5 rounded-md border border-border-subtle">
                        <Typography variant="caption" className="text-slate-700 text-[10px] font-bold">
                          {qCount} Questions
                        </Typography>
                      </View>

                      <View className="bg-surface-secondary/50 px-2 py-0.5 rounded-md">
                        <Typography variant="caption" color="secondary" className="text-[10px]">
                          Self-Paced
                        </Typography>
                      </View>
                    </View>

                    {/* Footer Action Bar */}
                    <View className="flex-row items-center justify-between pt-2.5 border-t border-border-subtle/80">
                      {pastAttempt ? (
                        <View className="flex-1 mr-2">
                          <Typography variant="caption" color="secondary" className="text-[10px]">
                            Latest Performance:
                          </Typography>
                          <Typography weight="bold" className="text-xs text-primary">
                            {pastAttempt.score} / {pastAttempt.maxScore} ({Math.round(((pastAttempt.score || 0) / (pastAttempt.maxScore || 1)) * 100)}%)
                          </Typography>
                        </View>
                      ) : (
                        <View className="flex-1 mr-2">
                          <Typography variant="caption" color="secondary" className="text-[10px]">
                            Status:
                          </Typography>
                          <Typography weight="bold" className="text-xs text-slate-500">
                            Available anytime
                          </Typography>
                        </View>
                      )}

                      <Button
                        size="sm"
                        variant={pastAttempt ? "outline" : "primary"}
                        onPress={() => handleStartTest(test, false)}
                        className="px-4 py-1.5 rounded-xl"
                      >
                        {pastAttempt ? "Retake Test 🔄" : "Start Test"}
                      </Button>
                    </View>
                  </View>
                );
              })
            ) : (
              <BentoCard variant="secondary" padding="lg" className="border border-border-subtle bg-white items-center py-10 shadow-xs">
                <View className="w-12 h-12 rounded-2xl bg-teal-500/10 items-center justify-center mb-3">
                  <Award size={22} color="#0F766E" />
                </View>
                <Typography weight="bold" color="primary" className="text-sm mb-1 text-center">
                  No Practice Mock Tests Yet
                </Typography>
                <Typography variant="caption" color="secondary" className="text-center text-xs mb-3">
                  Practice tests for {activeSubjectName} will appear here when configured.
                </Typography>
                {megaTestsList.length > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => setActiveTab("mega")}
                  >
                    View Mega Exams ({megaTestsList.length})
                  </Button>
                )}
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
                      isSpecial ? "border-amber-400 bg-amber-50/15" : "border-border-subtle"
                    )}
                  >
                    {/* Header Badges & Live Status */}
                    <View className="flex-row items-center justify-between mb-2">
                      <View className="flex-row items-center gap-1.5 flex-wrap">
                        <View className="flex-row items-center gap-1 bg-amber-500/10 px-2.5 py-0.5 rounded-md border border-amber-500/30">
                          <Trophy size={11} color="#B45309" />
                          <Typography variant="caption" weight="bold" className="text-amber-950 text-[10px] uppercase tracking-wider">
                            Mega Exam • 1 Attempt
                          </Typography>
                        </View>

                        {isProc && (
                          <View className="flex-row items-center gap-1 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                            <Shield size={10} color="#4F46E5" />
                            <Typography variant="caption" weight="bold" className="text-indigo-700 text-[10px]">
                              Proctored
                            </Typography>
                          </View>
                        )}
                      </View>

                      {/* Unified Status Badge */}
                      {pastAttempt ? (
                        <View className="bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          <Typography variant="caption" weight="bold" className="text-emerald-700 text-[10px]">
                            Completed
                          </Typography>
                        </View>
                      ) : isSpecial ? (
                        <View className="bg-amber-100 px-2 py-0.5 rounded-md border border-amber-300">
                          <Typography variant="caption" weight="bold" className="text-amber-950 text-[10px]">
                            ⭐ Special Access
                          </Typography>
                        </View>
                      ) : accessStatus.status === "live" ? (
                        <View className="bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200 flex-row items-center gap-1">
                          <View className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                          <Typography variant="caption" weight="bold" className="text-rose-700 text-[10px]">
                            LIVE NOW
                          </Typography>
                        </View>
                      ) : accessStatus.status === "upcoming" ? (
                        <View className="bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                          <Typography variant="caption" weight="bold" className="text-slate-600 text-[10px]">
                            Upcoming
                          </Typography>
                        </View>
                      ) : (
                        <View className="bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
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

                    {/* Metadata Row */}
                    <View className="flex-row items-center gap-2 mb-2 flex-wrap">
                      <View className="flex-row items-center gap-1 bg-surface-secondary/70 px-2 py-0.5 rounded-md border border-border-subtle">
                        <Clock size={11} color="#64748B" />
                        <Typography variant="caption" className="text-slate-700 text-[10px] font-bold">
                          {timeStr}
                        </Typography>
                      </View>

                      <View className="bg-surface-secondary/70 px-2 py-0.5 rounded-md border border-border-subtle">
                        <Typography variant="caption" className="text-slate-700 text-[10px] font-bold">
                          {qCount} Questions
                        </Typography>
                      </View>

                      {test.scheduled_date && (
                        <View className="flex-row items-center gap-1 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                          <Calendar size={10} color="#2563EB" />
                          <Typography variant="caption" weight="bold" className="text-blue-800 text-[10px]">
                            {test.scheduled_date} {test.scheduled_start_time ? `• ${test.scheduled_start_time}` : ""}{test.scheduled_end_time ? ` - ${test.scheduled_end_time}` : ""}
                          </Typography>
                        </View>
                      )}
                    </View>

                    {/* Clean Special Access Banner (if granted) */}
                    {isSpecial && (
                      <View className="flex-row items-center gap-1.5 bg-amber-100/90 border border-amber-300 p-2 rounded-xl mb-2">
                        <Sparkles size={12} color="#B45309" />
                        <Typography variant="caption" weight="bold" className="text-amber-950 text-[10px] flex-1">
                          Valid until {new Date(accessStatus.exception.valid_until).toLocaleDateString()} {new Date(accessStatus.exception.valid_until).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </Typography>
                      </View>
                    )}

                    {/* Footer Action Bar */}
                    <View className="flex-row items-center justify-between pt-2.5 border-t border-border-subtle/80">
                      {pastAttempt ? (
                        <View className="flex-1 mr-2">
                          <Typography variant="caption" color="secondary" className="text-[10px]">
                            Final Score:
                          </Typography>
                          <Typography weight="bold" className="text-xs text-primary">
                            {pastAttempt.score} / {pastAttempt.maxScore} ({Math.round(((pastAttempt.score || 0) / (pastAttempt.maxScore || 1)) * 100)}%)
                          </Typography>
                        </View>
                      ) : (
                        <View className="flex-1 mr-2">
                          <Typography variant="caption" color="secondary" className="text-[10px]">
                            {isSpecial ? "Exception status:" : "Access status:"}
                          </Typography>
                          <Typography weight="bold" className="text-xs text-slate-500">
                            {accessStatus.status === "upcoming"
                              ? `Opens ${test.scheduled_start_time || "Scheduled"}`
                              : accessStatus.status === "missed"
                                ? "Window Closed"
                                : isSpecial
                                  ? "Authorized ⭐"
                                  : accessStatus.status === "live"
                                    ? "Exam In Session"
                                    : "1 Attempt Only"}
                          </Typography>
                        </View>
                      )}

                      {pastAttempt ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onPress={() => handleStartTest(test, true)}
                          className="px-3.5 py-1.5 rounded-xl border border-border-subtle"
                        >
                          View Results 📊
                        </Button>
                      ) : accessStatus.status === "upcoming" ? (
                        <Button
                          size="sm"
                          disabled
                          variant="secondary"
                          className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 opacity-60"
                        >
                          <Typography variant="caption" weight="bold" className="text-slate-600 text-[10px]">
                            Upcoming ⏳
                          </Typography>
                        </Button>
                      ) : accessStatus.status === "missed" ? (
                        <Button
                          size="sm"
                          disabled
                          variant="secondary"
                          className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 opacity-70"
                        >
                          <Typography variant="caption" weight="bold" className="text-rose-700 text-[10px]">
                            Window Closed ⛔
                          </Typography>
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="primary"
                          onPress={() => handleStartTest(test, false)}
                          className={`px-4 py-1.5 rounded-xl ${isSpecial ? "bg-amber-600" : "bg-emerald-600"}`}
                        >
                          {isSpecial ? "Start Exam (Special) 🚀" : "Start Mega Exam 🚀"}
                        </Button>
                      )}
                    </View>
                  </View>
                );
              })
            ) : (
              <BentoCard variant="secondary" padding="lg" className="border border-border-subtle bg-white items-center py-10 shadow-xs">
                <View className="w-12 h-12 rounded-2xl bg-amber-500/10 items-center justify-center mb-3">
                  <Trophy size={22} color="#D97706" />
                </View>
                <Typography weight="bold" color="primary" className="text-sm mb-1 text-center">
                  No Mega Exams Scheduled
                </Typography>
                <Typography variant="caption" color="secondary" className="text-center text-xs mb-3">
                  Proctored grand examinations and institutional mega tests will appear here.
                </Typography>
                {practiceMockTests.length > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => setActiveTab("tests")}
                  >
                    Take a Practice Mock ({practiceMockTests.length})
                  </Button>
                )}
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
                  className="w-10 h-10 bg-primary rounded-xl items-center justify-center shadow-xs"
                >
                  <Send size={15} color="white" />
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
                      <View className="mt-2.5 pt-2 border-t border-border-subtle/80 bg-teal-500/5 p-2.5 rounded-xl border border-teal-500/20">
                        <Typography variant="caption" weight="bold" className="text-teal-800 text-[10px] mb-1">
                          Mentor Answer:
                        </Typography>
                        {doubt.responses.map((resp: any, idx: number) => (
                          <Typography key={idx} variant="caption" color="primary" className="text-xs text-text-primary">
                            {resp.message || resp.response || String(resp)}
                          </Typography>
                        ))}
                      </View>
                    )}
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
                {testAttempts.map((attempt: any) => (
                  <BentoCard key={attempt.testId || attempt.id} variant="secondary" padding="md" className="border border-border-subtle flex-row items-center bg-white shadow-xs">
                    <View className="flex-1">
                      <Typography weight="bold" color="primary" className="text-xs mb-0.5">{attempt.testName}</Typography>
                      <Typography variant="caption" color="secondary" className="text-[10px]">{new Date(attempt.date || Date.now()).toLocaleDateString()}</Typography>
                    </View>
                    <View className="items-end">
                      <Typography variant="heading" weight="bold" className="text-primary text-sm">{attempt.score}%</Typography>
                      <Typography variant="caption" color="secondary" className="text-[9px]">Score</Typography>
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

      {/* In-App DRM Video Player Modal */}
      <CoachingVideoPlayerModal
        visible={videoModalVisible}
        video={activeVideo}
        chapter={activeVideoChapter}
        isFreePreviewMode={!hasAccess}
        onRequestAccess={() => {
          setVideoModalVisible(false);
          handleLockedItemPress("video", activeVideo?.title || "Video Lecture");
        }}
        onClose={() => {
          setVideoModalVisible(false);
          setActiveVideo(null);
          setActiveVideoChapter(null);
        }}
        onVideoWatched={(videoId, newWatched, chapterProgress) => {
          if (selectedSubjectId) {
            fetchChapters(selectedSubjectId, true);
          }
        }}
      />

      {/* In-App Protected PDF Viewer Modal */}
      <CoachingPDFViewerModal
        visible={pdfModalVisible}
        note={activePdfNote}
        chapterName={activePdfChapterName}
        onClose={() => {
          setPdfModalVisible(false);
          setActivePdfNote(null);
        }}
      />

      {/* Course Access Request Modal for Preview Mode */}
      <Modal
        visible={lockedModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLockedModalVisible(false)}
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-6">
          <View className="bg-white rounded-3xl p-6 w-full max-w-sm items-center shadow-xl border border-border-subtle">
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
                  className="w-full py-3.5 rounded-2xl bg-teal-700"
                  disabled={isRequestingAccess}
                >
                  {isRequestingAccess ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <View className="flex-row items-center justify-center gap-2">
                      <Lock size={15} color="white" />
                      <Typography weight="bold" color="inverse" className="text-xs">Request Full Course Access 🚀</Typography>
                    </View>
                  )}
                </Button>
              )}

              <Button
                onPress={() => setLockedModalVisible(false)}
                variant="outline"
                className="w-full py-2.5 rounded-2xl border border-border-subtle"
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
