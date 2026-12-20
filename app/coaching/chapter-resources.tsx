import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Image,
  Modal,
  BackHandler,
  StyleSheet,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  ArrowLeft,
  Video,
  FileText,
  Award,
  Play,
  Lock,
  CheckCircle,
  Sparkles,
  Clock,
  Shield,
  RotateCcw,
} from "lucide-react-native";

import { useCoachingStore } from "../../store/coaching.store";
import { useAuthStore } from "../../store/auth.store";
import { Typography } from "../../components/Typography";
import { BentoCard } from "../../components/BentoCard";
import { Button } from "../../components/Button";
import { GlossyMeshBackdrop } from "../../components/GlossyMeshBackdrop";
import { CoachingVideoPlayerModal } from "../../components/coaching/CoachingVideoPlayerModal";
import { CoachingPDFViewerModal } from "../../components/coaching/CoachingPDFViewerModal";
import { toTitleCase } from "../../constants/coaching/examFormatter";
import {
  checkHasExamAccess,
  getVideoThumbnailUrl,
  formatDurationSeconds,
} from "../../constants/coaching/examHelpers";
import {
  useSafePreventScreenCapture,
  addScreenshotListenerSafe,
} from "../../lib/screenCapture";

const VideoThumbnailCard = ({ thumb }: { thumb: string | null }) => {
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

export default function ChapterResourcesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    type?: "videos" | "materials" | "tests";
    examType?: string;
    subjectId?: string;
    chapterId?: string;
    chapterName?: string;
  }>();

  const resourceType = params.type || "videos";
  const examType = params.examType || "";
  const subjectId = params.subjectId || "";
  const chapterId = params.chapterId || "";

  const currentUser = useAuthStore((s) => s.currentUser);
  const {
    exams,
    chaptersBySubject,
    fetchChapters,
    userEnrollments,
    userAllowedCategoryIds,
    requestCourseEnrollment,
    userWatchedVideoIds,
    toggleVideoWatched,
    testAttempts,
  } = useCoachingStore();

  const exam = exams.find(
    (e) => e.id?.toLowerCase() === examType.toLowerCase()
  );
  const enrollmentStatus = userEnrollments[examType]?.status || "none";
  const hasAccess = checkHasExamAccess({
    role: currentUser?.role,
    examCategoryId: exam?.category_id || exam?.categoryId,
    userAllowedCategoryIds,
    enrollmentStatus,
  });

  const [refreshing, setRefreshing] = useState(false);
  const [isRequestingAccess, setIsRequestingAccess] = useState(false);

  const [activeVideo, setActiveVideo] = useState<any>(null);
  const [videoModalVisible, setVideoModalVisible] = useState(false);
  const [activePdfNote, setActivePdfNote] = useState<any>(null);
  const [pdfModalVisible, setPdfModalVisible] = useState(false);

  const [lockedModalVisible, setLockedModalVisible] = useState(false);
  const [lockedItemTitle, setLockedItemTitle] = useState("");

  useSafePreventScreenCapture("coaching_chapter_resources");

  useEffect(() => {
    const sub = addScreenshotListenerSafe(() => {
      Alert.alert(
        "Security Policy Notice 🔒",
        "Screenshots and screen recordings are strictly disabled to protect learning materials.",
        [{ text: "I Understand" }]
      );
    });
    return () => sub?.remove();
  }, []);

  useEffect(() => {
    if (subjectId) {
      fetchChapters(subjectId, false);
    }
  }, [subjectId, fetchChapters]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (pdfModalVisible) {
        setPdfModalVisible(false);
        setActivePdfNote(null);
        return true;
      }
      if (videoModalVisible) {
        setVideoModalVisible(false);
        setActiveVideo(null);
        return true;
      }
      if (lockedModalVisible) {
        setLockedModalVisible(false);
        return true;
      }
      router.back();
      return true;
    });
    return () => sub.remove();
  }, [pdfModalVisible, videoModalVisible, lockedModalVisible, router]);

  const onRefresh = async () => {
    if (!subjectId) return;
    setRefreshing(true);
    await fetchChapters(subjectId, true);
    setRefreshing(false);
  };

  const subjectChapters = chaptersBySubject[subjectId] || [];
  const chapter = useMemo(
    () =>
      subjectChapters.find((c: any) => String(c.id) === String(chapterId)) ||
      null,
    [subjectChapters, chapterId]
  );

  const cleanChapterName = toTitleCase(
    chapter?.name || params.chapterName || "Chapter"
  );

  // Free Demo Video logic across the subject's chapters
  const freePreviewVideoId = useMemo(() => {
    for (const ch of subjectChapters) {
      const found = (ch.videos || []).find((v: any) =>
        Boolean(v.is_free_preview)
      );
      if (found) return String(found.id);
    }
    for (const ch of subjectChapters) {
      if (ch.videos && ch.videos.length > 0) {
        return String(ch.videos[0].id);
      }
    }
    return null;
  }, [subjectChapters]);

  const videos: any[] = chapter?.videos || [];
  const notes: any[] = chapter?.notes || [];
  const chapterTests: any[] = chapter?.chapterTests || [];
  const legacyPractice: any[] =
    chapter?.practiceQuestions || chapter?.practice_questions || [];

  const handleLockedPress = (title: string) => {
    setLockedItemTitle(title);
    setLockedModalVisible(true);
  };

  const handleOpenVideo = (video: any) => {
    const isFree =
      String(video.id) === freePreviewVideoId || Boolean(video.is_free_preview);
    if (!hasAccess && !isFree) {
      handleLockedPress(video.title);
      return;
    }
    if (!video.url) {
      Alert.alert("Video Lesson", "No video URL specified for this lesson.");
      return;
    }
    setActiveVideo(video);
    setVideoModalVisible(true);
  };

  const handleOpenPdf = (note: any) => {
    if (!hasAccess) {
      handleLockedPress(note.title);
      return;
    }
    if (!note.pdf_url) {
      Alert.alert(
        "Document",
        "No PDF document attached to this study material."
      );
      return;
    }
    setActivePdfNote(note);
    setPdfModalVisible(true);
  };

  const handleStartChapterTest = (test: any) => {
    if (!hasAccess) {
      handleLockedPress(test.name);
      return;
    }
    const qCount = test.questions_count ?? test.questions?.length ?? 0;
    if (qCount === 0) {
      Alert.alert(
        "No Questions Added",
        `"${test.name}" does not have any questions yet. Please add questions from the Admin Panel first.`
      );
      return;
    }
    router.push({
      pathname: "/coaching/test" as any,
      params: {
        id: test.id,
        title: test.name,
        duration: String(test.duration || Math.max(60, qCount * 60)),
        examType,
        attemptType: test.attempt_type || "multiple",
        isProctored: test.is_proctored ? "1" : "0",
        viewOnly: "0",
      },
    });
  };

  const headerTitle =
    resourceType === "videos"
      ? "Chapter Videos"
      : resourceType === "materials"
      ? "Study Materials"
      : "Chapter Tests";

  return (
    <View className="flex-1">
      <GlossyMeshBackdrop tone="cobalt" />

      {/* Header */}
      <View className="px-6 pb-4 pt-3 bg-white/65 border-b border-white shadow-xs">
        <SafeAreaView edges={["top"]}>
          <View className="flex-row items-center gap-3">
            <TouchableOpacity
              onPress={() => router.back()}
              className="w-10 h-10 rounded-full bg-white/95 items-center justify-center border border-white shadow-sm"
              activeOpacity={0.8}
            >
              <ArrowLeft color="#1C4966" size={20} />
            </TouchableOpacity>
            <View className="flex-1">
              <Typography
                variant="caption"
                color="secondary"
                numberOfLines={1}
                className="text-xs"
              >
                {cleanChapterName}
              </Typography>
              <Typography
                variant="title"
                weight="bold"
                color="primary"
                className="text-lg leading-snug"
              >
                {headerTitle}
              </Typography>
            </View>
          </View>
        </SafeAreaView>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 80 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#1C4966"
          />
        }
      >
        {/* VIDEOS LIST */}
        {resourceType === "videos" && (
          <View className="gap-3">
            {videos.length > 0 ? (
              videos.map((v: any) => {
                const thumb = getVideoThumbnailUrl(v);
                const isFreeLecture =
                  String(v.id) === freePreviewVideoId ||
                  Boolean(v.is_free_preview);
                const isVideoUnlocked = hasAccess || isFreeLecture;
                const isWatched = Boolean(
                  userWatchedVideoIds[String(v.id)] || v.is_watched
                );

                return (
                  <TouchableOpacity
                    key={v.id}
                    onPress={() => handleOpenVideo(v)}
                    className={twMerge(
                      clsx(
                        "p-3 rounded-2xl border gap-2.5 shadow-2xs overflow-hidden bg-white",
                        isVideoUnlocked
                          ? "border-border-subtle"
                          : "border-slate-200/80"
                      )
                    )}
                    activeOpacity={0.82}
                  >
                    <View className="relative w-full h-40 rounded-xl overflow-hidden bg-slate-900 border border-border-subtle">
                      <VideoThumbnailCard thumb={thumb} />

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
                        <View
                          className={twMerge(
                            clsx(
                              "w-12 h-12 rounded-full items-center justify-center shadow-md",
                              isVideoUnlocked
                                ? "bg-white/95"
                                : "bg-slate-900/85"
                            )
                          )}
                        >
                          {isVideoUnlocked ? (
                            <Play
                              size={20}
                              color="#1C4966"
                              fill="#1C4966"
                              className="ml-0.5"
                            />
                          ) : (
                            <Lock size={19} color="#D97706" />
                          )}
                        </View>
                      </View>

                      {Boolean(v.duration) && (
                        <View className="absolute bottom-2 right-2 bg-black/75 px-2 py-0.5 rounded-md">
                          <Typography
                            variant="caption"
                            className="text-white text-[10px] font-bold"
                          >
                            {v.duration}
                          </Typography>
                        </View>
                      )}
                    </View>

                    <View className="flex-row items-start justify-between px-0.5 gap-2">
                      <View className="flex-1">
                        <Typography
                          weight="bold"
                          color="primary"
                          className="text-sm leading-snug"
                        >
                          {v.title}
                        </Typography>
                        {Boolean(v.description) && (
                          <Typography
                            variant="caption"
                            color="secondary"
                            className="text-xs leading-relaxed mt-0.5"
                          >
                            {v.description}
                          </Typography>
                        )}
                      </View>
                    </View>

                    <View className="flex-row items-center justify-between pt-2 border-t border-slate-100">
                      <View className="flex-row items-center gap-1.5">
                        {!hasAccess && isFreeLecture && (
                          <View className="flex-row items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            <Sparkles size={10} color="#059669" />
                            <Typography
                              variant="caption"
                              weight="bold"
                              className="text-emerald-700 text-[10px]"
                            >
                              Free Demo
                            </Typography>
                          </View>
                        )}

                        <TouchableOpacity
                          onPress={(e) => {
                            e.stopPropagation();
                            toggleVideoWatched(String(v.id));
                          }}
                          activeOpacity={0.7}
                          className={twMerge(
                            clsx(
                              "flex-row items-center gap-1 px-2.5 py-1 rounded-full border",
                              isWatched
                                ? "bg-emerald-50 border-emerald-200"
                                : "bg-slate-100 border-slate-200"
                            )
                          )}
                        >
                          <CheckCircle
                            size={11}
                            color={isWatched ? "#059669" : "#64748B"}
                          />
                          <Typography
                            variant="caption"
                            weight="bold"
                            className={
                              isWatched
                                ? "text-emerald-700 text-[10px]"
                                : "text-slate-600 text-[10px]"
                            }
                          >
                            {isWatched ? "Watched" : "Mark Watched"}
                          </Typography>
                        </TouchableOpacity>
                      </View>

                      {isVideoUnlocked ? (
                        <View className="flex-row items-center gap-1 bg-primary px-3 py-1.5 rounded-xl">
                          <Play size={11} color="white" fill="white" />
                          <Typography
                            variant="caption"
                            weight="bold"
                            color="inverse"
                            className="text-xs"
                          >
                            Play
                          </Typography>
                        </View>
                      ) : (
                        <View className="flex-row items-center gap-1 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
                          <Lock size={11} color="#D97706" />
                          <Typography
                            variant="caption"
                            weight="bold"
                            className="text-amber-800 text-xs"
                          >
                            Unlock
                          </Typography>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })
            ) : (
              <BentoCard
                variant="secondary"
                padding="lg"
                className="border border-border-subtle bg-white items-center py-10"
              >
                <Video size={26} color="#1C4966" />
                <Typography
                  weight="bold"
                  color="primary"
                  className="text-sm mt-3 mb-1"
                >
                  No Videos Uploaded Yet
                </Typography>
                <Typography
                  variant="caption"
                  color="secondary"
                  className="text-xs text-center"
                >
                  Video lessons for this chapter will appear here.
                </Typography>
              </BentoCard>
            )}
          </View>
        )}

        {/* STUDY MATERIALS LIST */}
        {resourceType === "materials" && (
          <View className="gap-3">
            {notes.length > 0 ? (
              notes.map((n: any) => (
                <TouchableOpacity
                  key={n.id}
                  onPress={() => handleOpenPdf(n)}
                  activeOpacity={0.82}
                  className="bg-white rounded-2xl p-4 border border-border-subtle shadow-2xs flex-row items-center justify-between gap-3"
                >
                  <View className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 items-center justify-center shrink-0">
                    <FileText size={20} color="#4338CA" />
                  </View>
                  <View className="flex-1">
                    <Typography
                      weight="bold"
                      color="primary"
                      className="text-sm leading-snug"
                    >
                      {n.title}
                    </Typography>
                    {Boolean(n.description) && (
                      <Typography
                        variant="caption"
                        color="secondary"
                        className="text-xs mt-0.5 leading-relaxed"
                      >
                        {n.description}
                      </Typography>
                    )}
                    <Typography
                      variant="caption"
                      color="secondary"
                      className="text-[10px] mt-1"
                    >
                      {n.size || "PDF Document"}
                    </Typography>
                  </View>

                  {hasAccess ? (
                    <View className="bg-primary/10 px-3 py-1.5 rounded-xl shrink-0">
                      <Typography
                        variant="caption"
                        weight="bold"
                        color="primary"
                        className="text-xs"
                      >
                        Open 📥
                      </Typography>
                    </View>
                  ) : (
                    <View className="bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200 flex-row items-center gap-1 shrink-0">
                      <Lock size={11} color="#D97706" />
                      <Typography
                        variant="caption"
                        weight="bold"
                        className="text-amber-800 text-xs"
                      >
                        Unlock
                      </Typography>
                    </View>
                  )}
                </TouchableOpacity>
              ))
            ) : (
              <BentoCard
                variant="secondary"
                padding="lg"
                className="border border-border-subtle bg-white items-center py-10"
              >
                <FileText size={26} color="#4338CA" />
                <Typography
                  weight="bold"
                  color="primary"
                  className="text-sm mt-3 mb-1"
                >
                  No Study Materials Yet
                </Typography>
                <Typography
                  variant="caption"
                  color="secondary"
                  className="text-xs text-center"
                >
                  PDF notes and study sheets for this chapter will appear here.
                </Typography>
              </BentoCard>
            )}
          </View>
        )}

        {/* CHAPTER TESTS LIST */}
        {resourceType === "tests" && (
          <View className="gap-3">
            {chapterTests.length > 0 ? (
              chapterTests.map((test: any) => {
                const qCount =
                  test.questions_count ?? test.questions?.length ?? 0;
                const timeStr = formatDurationSeconds(
                  test.duration || Math.max(60, qCount * 60)
                );
                const pastAttempt = testAttempts.find(
                  (a) => String(a.testId) === String(test.id)
                );
                const isProc = Boolean(test.is_proctored || test.isProctored);

                return (
                  <View
                    key={test.id}
                    className="p-4 bg-white rounded-2xl border border-border-subtle shadow-2xs"
                  >
                    <View className="flex-row items-center justify-between mb-2">
                      <View className="flex-row items-center gap-1.5 flex-wrap">
                        <View className="flex-row items-center gap-1 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200/60">
                          <RotateCcw size={10} color="#0F766E" />
                          <Typography
                            variant="caption"
                            weight="bold"
                            className="text-teal-900 text-[10px] uppercase tracking-wider"
                          >
                            Chapter Test
                          </Typography>
                        </View>
                        {isProc && (
                          <View className="flex-row items-center gap-1 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                            <Shield size={10} color="#4F46E5" />
                            <Typography
                              variant="caption"
                              weight="bold"
                              className="text-indigo-700 text-[10px]"
                            >
                              Proctored
                            </Typography>
                          </View>
                        )}
                      </View>
                      {pastAttempt && (
                        <View className="flex-row items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          <CheckCircle size={10} color="#059669" />
                          <Typography
                            variant="caption"
                            weight="bold"
                            className="text-emerald-700 text-[10px]"
                          >
                            Attempted
                          </Typography>
                        </View>
                      )}
                    </View>

                    <Typography
                      weight="bold"
                      color="primary"
                      className="text-base leading-snug mb-1"
                    >
                      {test.name}
                    </Typography>

                    {Boolean(test.description) && (
                      <Typography
                        variant="caption"
                        color="secondary"
                        className="text-xs mb-2.5 leading-relaxed"
                      >
                        {test.description}
                      </Typography>
                    )}

                    <View className="flex-row items-center gap-2 mb-3 flex-wrap">
                      <View className="flex-row items-center gap-1 bg-surface-secondary/70 px-2 py-0.5 rounded-md border border-border-subtle">
                        <Clock size={11} color="#64748B" />
                        <Typography
                          variant="caption"
                          className="text-slate-700 text-[10px] font-bold"
                        >
                          {timeStr}
                        </Typography>
                      </View>
                      <View className="bg-surface-secondary/70 px-2 py-0.5 rounded-md border border-border-subtle">
                        <Typography
                          variant="caption"
                          className="text-slate-700 text-[10px] font-bold"
                        >
                          {qCount} {qCount === 1 ? "Question" : "Questions"}
                        </Typography>
                      </View>
                    </View>

                    <View className="flex-row items-center justify-between pt-2.5 border-t border-border-subtle/80">
                      {pastAttempt ? (
                        <View className="flex-1 mr-2">
                          <Typography
                            variant="caption"
                            color="secondary"
                            className="text-[10px]"
                          >
                            Latest Score:
                          </Typography>
                          <Typography
                            weight="bold"
                            className="text-xs text-primary"
                          >
                            {pastAttempt.score} / {pastAttempt.maxScore} (
                            {Math.round(
                              ((pastAttempt.score || 0) /
                                (pastAttempt.maxScore || 1)) *
                                100
                            )}
                            %)
                          </Typography>
                        </View>
                      ) : (
                        <View className="flex-1 mr-2">
                          <Typography
                            variant="caption"
                            color="secondary"
                            className="text-[10px]"
                          >
                            Answers shown after submit
                          </Typography>
                        </View>
                      )}

                      <Button
                        size="sm"
                        variant={pastAttempt ? "glass" : "primary"}
                        tone="cobalt"
                        onPress={() => handleStartChapterTest(test)}
                      >
                        {pastAttempt ? "Retake Test 🔄" : "Start Test"}
                      </Button>
                    </View>
                  </View>
                );
              })
            ) : legacyPractice.length > 0 ? (
              /* Fallback if SQL migration has not yet converted legacy practice questions */
              <View className="p-4 bg-white rounded-2xl border border-border-subtle shadow-2xs">
                <Typography
                  weight="bold"
                  color="primary"
                  className="text-base leading-snug mb-1"
                >
                  {cleanChapterName} — Chapter Test
                </Typography>
                <Typography
                  variant="caption"
                  color="secondary"
                  className="text-xs mb-3"
                >
                  {legacyPractice.length} Questions • {legacyPractice.length}m
                  Timed Assessment
                </Typography>
                <Button
                  size="sm"
                  variant="primary"
                  tone="cobalt"
                  onPress={() => {
                    if (!hasAccess) {
                      handleLockedPress(`${cleanChapterName} Chapter Test`);
                      return;
                    }
                    router.push({
                      pathname: "/coaching/practice" as any,
                      params: {
                        chapterId,
                        chapterName: cleanChapterName,
                        examType,
                      },
                    });
                  }}
                >
                  Start Test
                </Button>
              </View>
            ) : (
              <BentoCard
                variant="secondary"
                padding="lg"
                className="border border-border-subtle bg-white items-center py-10"
              >
                <Award size={26} color="#0F766E" />
                <Typography
                  weight="bold"
                  color="primary"
                  className="text-sm mt-3 mb-1"
                >
                  No Chapter Tests Yet
                </Typography>
                <Typography
                  variant="caption"
                  color="secondary"
                  className="text-xs text-center"
                >
                  Topic-wise and chapter tests will appear here once added.
                </Typography>
              </BentoCard>
            )}
          </View>
        )}
      </ScrollView>

      {/* Protected Video Player Modal */}
      <CoachingVideoPlayerModal
        visible={videoModalVisible}
        video={activeVideo}
        chapter={chapter}
        isFreePreviewMode={!hasAccess}
        onRequestAccess={() => {
          setVideoModalVisible(false);
          handleLockedPress(activeVideo?.title || "Video Lecture");
        }}
        onClose={() => {
          setVideoModalVisible(false);
          setActiveVideo(null);
        }}
        onVideoWatched={() => {
          if (subjectId) fetchChapters(subjectId, true);
        }}
      />

      {/* Protected PDF Viewer Modal */}
      <CoachingPDFViewerModal
        visible={pdfModalVisible}
        note={activePdfNote}
        chapterName={cleanChapterName}
        onClose={() => {
          setPdfModalVisible(false);
          setActivePdfNote(null);
        }}
      />

      {/* Locked / Request Full Access Modal */}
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
              style={StyleSheet.absoluteFillObject}
              pointerEvents="none"
            />
            <View className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 items-center justify-center mb-4">
              <Lock size={30} color="#D97706" />
            </View>
            <Typography
              variant="title"
              weight="bold"
              color="primary"
              className="text-lg text-center mb-1.5"
            >
              Unlock Full Course
            </Typography>
            <Typography
              color="secondary"
              className="text-center text-xs mb-5 leading-relaxed px-2"
            >
              {enrollmentStatus === "pending"
                ? "Your access request to this program is pending Admin approval. You will receive an in-app notification once approved!"
                : `"${lockedItemTitle || "This resource"}" is part of the full course curriculum. Request access from the admin to unlock all videos, study materials, and tests!`}
            </Typography>
            <View className="w-full gap-2.5">
              {enrollmentStatus === "pending" ? (
                <View className="w-full py-3 rounded-2xl bg-amber-50 border border-amber-200 items-center justify-center flex-row gap-2">
                  <Clock size={16} color="#D97706" />
                  <Typography weight="bold" className="text-amber-900 text-xs">
                    Access Request Pending Approval
                  </Typography>
                </View>
              ) : (
                <Button
                  onPress={async () => {
                    setIsRequestingAccess(true);
                    const res = await requestCourseEnrollment(
                      examType,
                      currentUser?.username,
                      currentUser?.email
                    );
                    setIsRequestingAccess(false);
                    if (res.success) {
                      Alert.alert(
                        "Request Submitted! 🎉",
                        "Admin has been notified of your access request."
                      );
                    } else {
                      Alert.alert(
                        "Notice",
                        res.error || "Could not submit request. Please try again."
                      );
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
                  <Typography
                    weight="bold"
                    color="inverse"
                    className="text-xs"
                  >
                    Request Full Course Access 🚀
                  </Typography>
                </Button>
              )}

              <Button
                onPress={() => setLockedModalVisible(false)}
                variant="glass"
                tone="cobalt"
                size="md"
                className="w-full"
              >
                <Typography
                  weight="bold"
                  color="secondary"
                  className="text-xs"
                >
                  Continue Free Preview
                </Typography>
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
