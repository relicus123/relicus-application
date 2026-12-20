import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  BackHandler,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Video,
  FileText,
  Award,
  BookOpen,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Circle,
} from "lucide-react-native";

import { useCoachingStore } from "../../store/coaching.store";
import { Typography } from "../../components/Typography";
import { BentoCard } from "../../components/BentoCard";
import { GlossyMeshBackdrop } from "../../components/GlossyMeshBackdrop";
import { toTitleCase } from "../../constants/coaching/examFormatter";
import {
  useSafePreventScreenCapture,
  addScreenshotListenerSafe,
} from "../../lib/screenCapture";

type TopicStatus = "covered" | "current" | "upcoming";

interface HierarchyTopicItem {
  id: string;
  title: string;
  description?: string;
  source: "topic" | "video" | "material" | "test";
  status: TopicStatus;
}

/** Matches dashboard.tsx chapter progress calculation for consistent badges. */
function computeChapterProgress(
  ch: any,
  userWatchedVideoIds: Record<string, boolean>
): number {
  if (!ch) return 0;
  const chVideos: any[] = ch.videos || [];
  if (chVideos.length === 0) return Number(ch.progress) || 0;
  const watched = chVideos.filter((v: any) =>
    Boolean(userWatchedVideoIds[String(v.id)] || v.is_watched)
  ).length;
  return Math.min(100, Math.round((watched / chVideos.length) * 100));
}

/** Builds ordered Level-2 topics for a chapter, auto-falling back to its resources when coaching_topics is empty. */
function buildChapterTopicItems(
  ch: any,
  chapterProgress: number,
  userWatchedVideoIds: Record<string, boolean>,
  hasAttemptedTest: (testId: string) => boolean,
  isCurrentChapter: boolean
): HierarchyTopicItem[] {
  if (!ch) return [];

  const manualTopics: any[] = [...(ch.topics || [])].sort(
    (a, b) => (Number(a.order_index) || 0) - (Number(b.order_index) || 0)
  );

  if (manualTopics.length > 0) {
    const coveredCount =
      chapterProgress >= 100
        ? manualTopics.length
        : Math.floor((chapterProgress / 100) * manualTopics.length);

    return manualTopics.map((topic: any, idx: number) => {
      let status: TopicStatus = "upcoming";
      if (idx < coveredCount || chapterProgress >= 100) {
        status = "covered";
      } else if (isCurrentChapter && idx === coveredCount) {
        status = "current";
      }
      return {
        id: String(topic.id || `topic-${idx}`),
        title: toTitleCase(topic.title || `Topic ${idx + 1}`),
        description: topic.description || undefined,
        source: "topic",
        status,
      };
    });
  }

  // Auto-fallback from existing chapter videos, materials, and tests when manual topics aren't added yet
  const rawItems: Array<{
    id: string;
    title: string;
    description?: string;
    source: "video" | "material" | "test";
    isDone: boolean;
  }> = [];

  (ch.videos || []).forEach((v: any, idx: number) => {
    rawItems.push({
      id: `vid-${v.id || idx}`,
      title: toTitleCase(v.title || `Video Lesson ${idx + 1}`),
      description: v.description || "Video lesson",
      source: "video",
      isDone: Boolean(userWatchedVideoIds[String(v.id)] || v.is_watched),
    });
  });

  (ch.notes || []).forEach((n: any, idx: number) => {
    rawItems.push({
      id: `note-${n.id || idx}`,
      title: toTitleCase(n.title || `Study Material ${idx + 1}`),
      description: n.description || "Study material",
      source: "material",
      isDone: chapterProgress >= 100,
    });
  });

  (ch.chapterTests || []).forEach((t: any, idx: number) => {
    const testId = String(t.id || idx);
    const qCount = t.questions?.length || t.total_questions || 0;
    const rawDesc = String(t.description || "").trim();
    const sanitizedDesc = rawDesc
      .replace(/^migrated chapter practice test\s*/i, "")
      .replace(/^\((.+)\)$/, "$1")
      .trim();
    rawItems.push({
      id: `test-${testId}`,
      title: toTitleCase(t.title || `Chapter Test ${idx + 1}`),
      description:
        sanitizedDesc ||
        (qCount > 0 ? `${qCount} Questions test` : "Chapter test"),
      source: "test",
      isDone: chapterProgress >= 100 || hasAttemptedTest(testId),
    });
  });

  const legacyPractice: any[] =
    ch.practiceQuestions || ch.practice_questions || [];
  if ((ch.chapterTests || []).length === 0 && legacyPractice.length > 0) {
    rawItems.push({
      id: `legacy-test-${ch.id}`,
      title: `${toTitleCase(ch.name || "Chapter")} Practice Test`,
      description: `${legacyPractice.length} Questions`,
      source: "test",
      isDone: chapterProgress >= 100,
    });
  }

  let assignedCurrent = false;
  return rawItems.map((item) => {
    let status: TopicStatus = "upcoming";
    if (item.isDone) {
      status = "covered";
    } else if (isCurrentChapter && !assignedCurrent) {
      status = "current";
      assignedCurrent = true;
    }
    return {
      id: item.id,
      title: item.title,
      description: item.description,
      source: item.source,
      status,
    };
  });
}

export default function ChapterDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    examType?: string;
    subjectId?: string;
    chapterId?: string;
    chapterName?: string;
  }>();

  const examType = params.examType || "";
  const subjectId = params.subjectId || "";
  const chapterId = params.chapterId || "";

  const {
    subjectsByExam,
    chaptersBySubject,
    fetchChapters,
    userWatchedVideoIds,
    hasAttemptedTest,
  } = useCoachingStore();

  const [refreshing, setRefreshing] = useState(false);
  const [showAllPrevious, setShowAllPrevious] = useState(false);

  useSafePreventScreenCapture("coaching_chapter_screen");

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
      router.back();
      return true;
    });
    return () => sub.remove();
  }, [router]);

  const onRefresh = async () => {
    if (!subjectId) return;
    setRefreshing(true);
    await fetchChapters(subjectId, true);
    setRefreshing(false);
  };

  const subjectChapters: any[] = chaptersBySubject[subjectId] || [];

  const currentChapterIndex = useMemo(() => {
    return subjectChapters.findIndex(
      (c: any) => String(c.id) === String(chapterId)
    );
  }, [subjectChapters, chapterId]);

  const chapter = useMemo(() => {
    if (currentChapterIndex >= 0) return subjectChapters[currentChapterIndex];
    return null;
  }, [subjectChapters, currentChapterIndex]);

  const subjectObj = useMemo(() => {
    const subjects = subjectsByExam[examType] || [];
    return (
      subjects.find((s: any) => String(s.id) === String(subjectId)) || null
    );
  }, [subjectsByExam, examType, subjectId]);

  const cleanSubjectTitle = toTitleCase(subjectObj?.name || "");
  const cleanChapterTitle = toTitleCase(
    chapter?.name || params.chapterName || "Chapter"
  );
  const currentChapterNumber =
    currentChapterIndex >= 0 ? currentChapterIndex + 1 : 1;

  const videos: any[] = chapter?.videos || [];
  const notes: any[] = chapter?.notes || [];
  const chapterTests: any[] = chapter?.chapterTests || [];
  const legacyPractice: any[] =
    chapter?.practiceQuestions || chapter?.practice_questions || [];

  const testsCount =
    chapterTests.length > 0
      ? chapterTests.length
      : legacyPractice.length > 0
      ? 1
      : 0;

  const chapterProgress = useMemo(
    () => computeChapterProgress(chapter, userWatchedVideoIds),
    [chapter, userWatchedVideoIds]
  );

  // Build hierarchical previous chapters + current chapter nodes (2 levels: Chapter -> Topics)
  const previousChapterNodes = useMemo(() => {
    if (currentChapterIndex <= 0) return [];
    return subjectChapters.slice(0, currentChapterIndex).map((prevCh: any, idx: number) => {
      const progress = computeChapterProgress(prevCh, userWatchedVideoIds);
      return {
        chapter: prevCh,
        chapterNumber: idx + 1,
        title: toTitleCase(prevCh.name || `Chapter ${idx + 1}`),
        progress,
        topics: buildChapterTopicItems(
          prevCh,
          progress,
          userWatchedVideoIds,
          hasAttemptedTest,
          false
        ),
      };
    });
  }, [
    subjectChapters,
    currentChapterIndex,
    userWatchedVideoIds,
    hasAttemptedTest,
  ]);

  const visiblePreviousNodes = useMemo(() => {
    if (showAllPrevious || previousChapterNodes.length <= 1) {
      return previousChapterNodes;
    }
    // Always show the immediately preceding chapter unless expanded to earlier ones
    return previousChapterNodes.slice(-1);
  }, [previousChapterNodes, showAllPrevious]);

  const hiddenPreviousCount = Math.max(
    0,
    previousChapterNodes.length - visiblePreviousNodes.length
  );

  const currentChapterTopics = useMemo(
    () =>
      buildChapterTopicItems(
        chapter,
        chapterProgress,
        userWatchedVideoIds,
        hasAttemptedTest,
        true
      ),
    [chapter, chapterProgress, userWatchedVideoIds, hasAttemptedTest]
  );

  const nextChapter = useMemo(() => {
    if (
      currentChapterIndex < 0 ||
      currentChapterIndex >= subjectChapters.length - 1
    ) {
      return null;
    }
    return {
      chapter: subjectChapters[currentChapterIndex + 1],
      chapterNumber: currentChapterIndex + 2,
      title: toTitleCase(
        subjectChapters[currentChapterIndex + 1]?.name ||
          `Chapter ${currentChapterIndex + 2}`
      ),
    };
  }, [subjectChapters, currentChapterIndex]);

  const totalCoveredTopicsCount = useMemo(() => {
    const prevCovered = previousChapterNodes.reduce(
      (sum, node) =>
        sum + node.topics.filter((t) => t.status === "covered").length,
      0
    );
    const currCovered = currentChapterTopics.filter(
      (t) => t.status === "covered"
    ).length;
    return prevCovered + currCovered;
  }, [previousChapterNodes, currentChapterTopics]);

  const navigateToChapter = (targetChapter: any) => {
    if (!targetChapter?.id) return;
    router.replace({
      pathname: "/coaching/chapter" as any,
      params: {
        examType,
        subjectId,
        chapterId: String(targetChapter.id),
        chapterName: toTitleCase(targetChapter.name || "Chapter"),
      },
    });
  };

  const openResourceBox = (type: "videos" | "materials" | "tests") => {
    router.push({
      pathname: "/coaching/chapter-resources" as any,
      params: {
        type,
        examType,
        subjectId,
        chapterId,
        chapterName: cleanChapterTitle,
      },
    });
  };

  const handleTopicTap = (item: HierarchyTopicItem) => {
    if (item.source === "video") openResourceBox("videos");
    else if (item.source === "material") openResourceBox("materials");
    else if (item.source === "test") openResourceBox("tests");
  };

  return (
    <View className="flex-1">
      <GlossyMeshBackdrop tone="cobalt" />

      {/* Frosted Header */}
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
              <View className="flex-row items-center gap-2 mb-1 flex-wrap">
                {Boolean(examType) && (
                  <View className="bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200/70">
                    <Typography
                      variant="caption"
                      weight="bold"
                      color="primary"
                      className="text-[11px]"
                    >
                      {examType}
                    </Typography>
                  </View>
                )}
                <View className="bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-200/70 flex-row items-center gap-1">
                  <CheckCircle2 size={10} color="#059669" />
                  <Typography
                    variant="caption"
                    weight="bold"
                    className="text-emerald-700 text-[10px]"
                  >
                    {chapterProgress}% Done
                  </Typography>
                </View>
              </View>

              <Typography
                variant="title"
                weight="bold"
                color="primary"
                className="text-lg leading-snug"
              >
                {cleanChapterTitle}
              </Typography>
              {(Boolean(cleanSubjectTitle) || subjectChapters.length > 0) && (
                <Typography
                  variant="caption"
                  color="secondary"
                  className="text-[11px] mt-0.5"
                  numberOfLines={1}
                >
                  {cleanSubjectTitle ? `${cleanSubjectTitle} • ` : ""}
                  Chapter {currentChapterNumber}
                  {subjectChapters.length > 0
                    ? ` of ${subjectChapters.length}`
                    : ""}
                </Typography>
              )}
            </View>
          </View>
        </SafeAreaView>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 80 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#1C4966"
          />
        }
      >
        {/* TOP SECTION: Clean Unified Syllabus Progression (Chapter -> Topics) */}
        <View className="mb-6">
          <View className="flex-row items-center justify-between mb-2.5 px-1">
            <View className="flex-row items-center gap-2">
              <BookOpen size={16} color="#1C4966" />
              <Typography
                variant="heading"
                weight="bold"
                color="primary"
                className="text-base"
              >
                Topics Covered
              </Typography>
            </View>
            <Typography
              variant="caption"
              weight="semibold"
              className={`text-xs ${
                totalCoveredTopicsCount > 0 ? "text-[#287A5A]" : "text-[#71818B]"
              }`}
            >
              {totalCoveredTopicsCount > 0
                ? `${totalCoveredTopicsCount} Covered`
                : `${currentChapterTopics.length} ${
                    currentChapterTopics.length === 1 ? "Topic" : "Topics"
                  }`}
            </Typography>
          </View>

          <BentoCard
            variant="secondary"
            padding="md"
            className="border border-[#DCE5EA] bg-white shadow-2xs"
          >
            {/* Previous Covered Chapters & Topics */}
            {previousChapterNodes.length > 0 && (
              <View className="pb-3.5 mb-3.5 border-b border-[#DCE5EA]/80">
                {previousChapterNodes.length > 1 && (
                  <TouchableOpacity
                    onPress={() => setShowAllPrevious((prev) => !prev)}
                    activeOpacity={0.7}
                    className="flex-row items-center justify-between pb-2.5 mb-2.5 border-b border-[#DCE5EA]/50"
                  >
                    <Typography
                      variant="caption"
                      weight="semibold"
                      color="secondary"
                      className="text-xs"
                    >
                      {showAllPrevious
                        ? "Hide earlier chapters"
                        : `View ${hiddenPreviousCount} earlier ${
                            hiddenPreviousCount === 1 ? "chapter" : "chapters"
                          } (Ch. 1${
                            hiddenPreviousCount > 1
                              ? `–${hiddenPreviousCount}`
                              : ""
                          })`}
                    </Typography>
                    {showAllPrevious ? (
                      <ChevronUp size={14} color="#71818B" />
                    ) : (
                      <ChevronDown size={14} color="#71818B" />
                    )}
                  </TouchableOpacity>
                )}

                <View className="gap-3">
                  {visiblePreviousNodes.map((node, pIdx) => {
                    const isChapterDone = node.progress >= 100;
                    return (
                      <View key={`prev-ch-${node.chapter.id || pIdx}`}>
                        <TouchableOpacity
                          onPress={() => navigateToChapter(node.chapter)}
                          activeOpacity={0.7}
                          className="flex-row items-center justify-between gap-2"
                        >
                          <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
                            <View
                              className={`w-6 h-6 rounded-lg items-center justify-center shrink-0 ${
                                isChapterDone ? "bg-[#E8F4EE]" : "bg-[#EDF5F8]"
                              }`}
                            >
                              {isChapterDone ? (
                                <CheckCircle2 size={13} color="#287A5A" />
                              ) : (
                                <Typography
                                  variant="caption"
                                  weight="bold"
                                  color="primary"
                                  className="text-[11px]"
                                >
                                  {node.chapterNumber}
                                </Typography>
                              )}
                            </View>
                            <Typography
                              variant="caption"
                              weight="bold"
                              color="primary"
                              className="text-xs flex-1"
                              numberOfLines={1}
                            >
                              Ch. {node.chapterNumber}: {node.title}
                            </Typography>
                          </View>

                          <View className="flex-row items-center gap-1 shrink-0">
                            <Typography
                              variant="caption"
                              weight="semibold"
                              className={`text-[11px] ${
                                isChapterDone
                                  ? "text-[#287A5A]"
                                  : "text-[#71818B]"
                              }`}
                            >
                              {isChapterDone ? "Done" : "Previous"}
                            </Typography>
                            <ChevronRight size={13} color="#71818B" />
                          </View>
                        </TouchableOpacity>

                        {node.topics.length > 0 && (
                          <View className="mt-2 ml-3 pl-3.5 border-l border-[#DCE5EA] gap-1.5">
                            {node.topics.map((topic, tIdx) => (
                              <View
                                key={topic.id}
                                className="flex-row items-center justify-between gap-2"
                              >
                                <View className="flex-row items-center gap-2 flex-1 min-w-0">
                                  {topic.status === "covered" ? (
                                    <CheckCircle2 size={12} color="#287A5A" />
                                  ) : (
                                    <Circle size={11} color="#94A3B8" />
                                  )}
                                  <Typography
                                    variant="caption"
                                    color={
                                      topic.status === "covered"
                                        ? "primary"
                                        : "secondary"
                                    }
                                    className="text-xs flex-1"
                                    numberOfLines={1}
                                  >
                                    {node.chapterNumber}.{tIdx + 1}{" "}
                                    {topic.title}
                                  </Typography>
                                </View>
                                {topic.status === "covered" && (
                                  <Typography
                                    variant="caption"
                                    weight="semibold"
                                    className="text-[10px] text-[#287A5A]"
                                  >
                                    Covered
                                  </Typography>
                                )}
                              </View>
                            ))}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Current Chapter Level 1 + Nested Level 2 Topics */}
            <View>
              <View className="flex-row items-center gap-2.5 mb-2.5">
                <View className="w-6 h-6 rounded-lg bg-[#1C4966] items-center justify-center shrink-0">
                  <Typography
                    variant="caption"
                    weight="bold"
                    className="text-white text-[11px]"
                  >
                    {currentChapterNumber}
                  </Typography>
                </View>
                <Typography
                  weight="bold"
                  color="primary"
                  className="text-sm flex-1"
                  numberOfLines={1}
                >
                  Ch. {currentChapterNumber}: {cleanChapterTitle}
                </Typography>
              </View>

              {currentChapterTopics.length > 0 ? (
                <View className="ml-3 pl-3.5 border-l-2 border-[#1C4966]/20 gap-2.5">
                  {currentChapterTopics.map((topic, idx) => {
                    const isInteractive = topic.source !== "topic";
                    const itemRow = (
                      <View className="flex-row items-start justify-between gap-2 py-0.5">
                        <View className="flex-row items-start gap-2.5 flex-1 min-w-0">
                          <View className="mt-0.5 shrink-0">
                            {topic.status === "covered" ? (
                              <CheckCircle2 size={14} color="#287A5A" />
                            ) : topic.status === "current" ? (
                              <View className="w-3.5 h-3.5 rounded-full border-2 border-[#1C4966] items-center justify-center bg-white">
                                <View className="w-1.5 h-1.5 rounded-full bg-[#1C4966]" />
                              </View>
                            ) : (
                              <Circle size={14} color="#94A3B8" />
                            )}
                          </View>
                          <View className="flex-1 min-w-0">
                            <Typography
                              weight="semibold"
                              color="primary"
                              className="text-xs leading-snug"
                            >
                              {currentChapterNumber}.{idx + 1} {topic.title}
                            </Typography>
                            {Boolean(topic.description) && (
                              <Typography
                                variant="caption"
                                color="secondary"
                                className="text-[11px] leading-snug mt-0.5"
                              >
                                {topic.description}
                              </Typography>
                            )}
                          </View>
                        </View>

                        <View className="flex-row items-center gap-1 shrink-0 mt-0.5">
                          {topic.status === "covered" && (
                            <Typography
                              variant="caption"
                              weight="semibold"
                              className="text-[11px] text-[#287A5A]"
                            >
                              Covered
                            </Typography>
                          )}
                          {isInteractive && (
                            <ChevronRight size={13} color="#71818B" />
                          )}
                        </View>
                      </View>
                    );

                    if (isInteractive) {
                      return (
                        <TouchableOpacity
                          key={topic.id}
                          onPress={() => handleTopicTap(topic)}
                          activeOpacity={0.7}
                        >
                          {itemRow}
                        </TouchableOpacity>
                      );
                    }

                    return <View key={topic.id}>{itemRow}</View>;
                  })}
                </View>
              ) : (
                <View className="ml-3 pl-3.5 border-l border-[#DCE5EA] py-1">
                  <Typography
                    variant="caption"
                    color="secondary"
                    className="text-xs"
                  >
                    No topics added yet. Use the resources below to study this chapter.
                  </Typography>
                </View>
              )}
            </View>

            {/* Next Chapter Hairline Footer */}
            {nextChapter && (
              <TouchableOpacity
                onPress={() => navigateToChapter(nextChapter.chapter)}
                activeOpacity={0.7}
                className="mt-3.5 pt-3 border-t border-[#DCE5EA]/80 flex-row items-center justify-between gap-2"
              >
                <Typography
                  variant="caption"
                  color="secondary"
                  className="text-xs flex-1"
                  numberOfLines={1}
                >
                  Up Next:{" "}
                  <Typography
                    variant="caption"
                    weight="semibold"
                    color="primary"
                    className="text-xs"
                  >
                    Ch. {nextChapter.chapterNumber}: {nextChapter.title}
                  </Typography>
                </Typography>
                <ChevronRight size={14} color="#71818B" />
              </TouchableOpacity>
            )}
          </BentoCard>
        </View>

        {/* BOTTOM SECTION (After Last Topic): 3 Side-by-Side Boxes */}
        <View className="mb-2 px-1">
          <Typography
            variant="heading"
            weight="bold"
            color="primary"
            className="text-base mb-3"
          >
            Chapter Resources
          </Typography>

          <View className="flex-row gap-2.5">
            {/* Box 1: Videos */}
            <TouchableOpacity
              onPress={() => openResourceBox("videos")}
              activeOpacity={0.85}
              className="flex-1 bg-white rounded-2xl p-3.5 border border-blue-200/80 shadow-xs items-center justify-between"
            >
              <View className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-100 items-center justify-center mb-2.5">
                <Video size={20} color="#1C4966" />
              </View>
              <Typography
                weight="bold"
                color="primary"
                className="text-xs text-center mb-0.5"
                numberOfLines={1}
              >
                Videos
              </Typography>
              <Typography
                variant="caption"
                color="secondary"
                className="text-[10px] text-center mb-2"
              >
                {videos.length} {videos.length === 1 ? "Video" : "Videos"}
              </Typography>
              <View className="flex-row items-center gap-0.5 bg-primary/10 px-2.5 py-1 rounded-full">
                <Typography
                  variant="caption"
                  weight="bold"
                  color="primary"
                  className="text-[10px]"
                >
                  Open
                </Typography>
                <ChevronRight size={10} color="#1C4966" />
              </View>
            </TouchableOpacity>

            {/* Box 2: Study Materials */}
            <TouchableOpacity
              onPress={() => openResourceBox("materials")}
              activeOpacity={0.85}
              className="flex-1 bg-white rounded-2xl p-3.5 border border-indigo-200/80 shadow-xs items-center justify-between"
            >
              <View className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 items-center justify-center mb-2.5">
                <FileText size={20} color="#4338CA" />
              </View>
              <Typography
                weight="bold"
                color="primary"
                className="text-xs text-center mb-0.5"
                numberOfLines={2}
              >
                Study Materials
              </Typography>
              <Typography
                variant="caption"
                color="secondary"
                className="text-[10px] text-center mb-2"
              >
                {notes.length} {notes.length === 1 ? "File" : "Files"}
              </Typography>
              <View className="flex-row items-center gap-0.5 bg-indigo-50 px-2.5 py-1 rounded-full">
                <Typography
                  variant="caption"
                  weight="bold"
                  className="text-indigo-700 text-[10px]"
                >
                  Open
                </Typography>
                <ChevronRight size={10} color="#4338CA" />
              </View>
            </TouchableOpacity>

            {/* Box 3: Tests */}
            <TouchableOpacity
              onPress={() => openResourceBox("tests")}
              activeOpacity={0.85}
              className="flex-1 bg-white rounded-2xl p-3.5 border border-teal-200/80 shadow-xs items-center justify-between"
            >
              <View className="w-11 h-11 rounded-2xl bg-teal-50 border border-teal-100 items-center justify-center mb-2.5">
                <Award size={20} color="#0F766E" />
              </View>
              <Typography
                weight="bold"
                color="primary"
                className="text-xs text-center mb-0.5"
                numberOfLines={1}
              >
                Tests
              </Typography>
              <Typography
                variant="caption"
                color="secondary"
                className="text-[10px] text-center mb-2"
              >
                {testsCount} {testsCount === 1 ? "Test" : "Tests"}
              </Typography>
              <View className="flex-row items-center gap-0.5 bg-teal-50 px-2.5 py-1 rounded-full">
                <Typography
                  variant="caption"
                  weight="bold"
                  className="text-teal-800 text-[10px]"
                >
                  Open
                </Typography>
                <ChevronRight size={10} color="#0F766E" />
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
