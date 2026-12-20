import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  StyleSheet,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MotiView } from "moti";
import {
  ChevronDown,
  ChevronUp,
  ChevronRight,
  GraduationCap,
  Search,
  X,
  Calendar,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useCoachingStore } from "../../store/coaching.store";
import { useAuthStore } from "../../store/auth.store";
import { Typography } from "../../components/Typography";
import { BentoCard } from "../../components/BentoCard";
import { GlossyMeshBackdrop } from "../../components/GlossyMeshBackdrop";
import { CategoryCardSkeleton } from "../../components/Skeleton";
import { toTitleCase } from "../../constants/coaching/examFormatter";
import { checkHasExamAccess } from "../../constants/coaching/examHelpers";

export default function LearningScreen() {
  const router = useRouter();
  const {
    categories,
    exams,
    fetchCategoriesAndExams,
    setSelectedExam,
    isLoading,
    userAllowedCategoryIds,
    userEnrollments,
    fetchUserCategoryAccess,
    fetchUserEnrollment,
  } = useCoachingStore();
  const currentUser = useAuthStore((s) => s.currentUser);
  const isAdmin = currentUser?.role === "admin";

  const [searchQuery, setSearchQuery] = useState("");
  const [collapsedCategories, setCollapsedCategories] = useState<
    Record<string, boolean>
  >({});
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchCategoriesAndExams(false);
      fetchUserCategoryAccess(false);
    }, [fetchCategoriesAndExams, fetchUserCategoryAccess])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchCategoriesAndExams(true),
      fetchUserCategoryAccess(true),
    ]);
    setRefreshing(false);
  };

  const toggleCategory = (id: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleSelectExam = async (exam: any) => {
    const examType = exam.id;
    setSelectedExam(examType);

    let enrollmentStatus = userEnrollments[examType]?.status;
    if (!enrollmentStatus) {
      enrollmentStatus = await fetchUserEnrollment(examType, false);
    }

    const hasAccess = checkHasExamAccess({
      role: currentUser?.role,
      examCategoryId: exam.category_id || exam.categoryId,
      userAllowedCategoryIds,
      enrollmentStatus,
    });

    if (hasAccess) {
      router.push({
        pathname: "/coaching/dashboard" as any,
        params: { examType, initialTab: "chapters" },
      });
    } else {
      router.push({
        pathname: "/coaching/exam-info" as any,
        params: { examType },
      });
    }
  };

  const filteredExams = useMemo(() => {
    if (!searchQuery.trim()) return exams;
    const q = searchQuery.toLowerCase().trim();
    return exams.filter((exam) => {
      const name = (exam.full_name || exam.id || "").toLowerCase();
      const tag = (exam.tagline || "").toLowerCase();
      return name.includes(q) || tag.includes(q);
    });
  }, [exams, searchQuery]);

  const visibleCategories = useMemo(() => {
    return categories.filter((category) => {
      if (category.id === "dfssdf" || category.id === "sdfa") return false;
      const categoryExams = filteredExams.filter(
        (e) => e.category_id === category.id
      );
      return categoryExams.length > 0;
    });
  }, [categories, filteredExams]);

  return (
    <View className="flex-1">
      <GlossyMeshBackdrop tone="cobalt" />

      {/* Glossy Frosted Header */}
      <SafeAreaView edges={["top"]}>
        <View className="px-5 pt-3 pb-3">
          <View className="flex-row items-center gap-3.5 mb-4">
            <LinearGradient
              colors={["#2B6A94", "#1C4966", "#102E42"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.headerIconPill}
            >
              <GraduationCap color="#FFFFFF" size={23} strokeWidth={2.2} />
            </LinearGradient>
            <View className="flex-1">
              <Typography
                variant="title"
                weight="bold"
                color="primary"
                className="text-xl"
              >
                Entrance Coaching
              </Typography>
              <Typography
                variant="caption"
                color="secondary"
                className="text-xs"
              >
                Select an exam category to start preparation
              </Typography>
            </View>
          </View>

          {exams.length > 1 && (
            <View style={styles.searchPill}>
              <Search size={18} color="#2563EB" className="mr-2.5" />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search exams..."
                placeholderTextColor="#87959D"
                className="flex-1 text-sm text-text-primary py-0"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchQuery("")}
                  className="p-1"
                >
                  <X size={16} color="#71818B" />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </SafeAreaView>

      {/* Main Categories & Exams List */}
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#1C4966"
          />
        }
      >
        {isLoading && categories.length === 0 ? (
          <View className="gap-3.5">
            <CategoryCardSkeleton />
            <CategoryCardSkeleton />
            <CategoryCardSkeleton />
          </View>
        ) : visibleCategories.length === 0 ? (
          <View className="py-12 items-center px-4">
            <Typography color="secondary" className="text-center text-sm">
              {searchQuery
                ? "No exams match your search."
                : "No exam categories currently open for preparation."}
            </Typography>
          </View>
        ) : (
          <View className="gap-4">
            {visibleCategories.map((category, index) => {
              const isCollapsed = collapsedCategories[category.id] ?? false;
              const categoryExams = filteredExams.filter(
                (e) => e.category_id === category.id
              );
              const isCategoryUnlocked =
                isAdmin || userAllowedCategoryIds.includes(category.id);

              return (
                <MotiView
                  key={category.id}
                  from={{ opacity: 0, translateY: 10 }}
                  animate={{ opacity: 1, translateY: 0 }}
                  transition={{ delay: index * 50 }}
                >
                  <BentoCard
                    variant="glass"
                    tone="cobalt"
                    rounded="3xl"
                    padding="none"
                  >
                    {/* Category Accordion Header */}
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => toggleCategory(category.id)}
                      className="p-4 border-b border-white/80"
                    >
                      <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center flex-1 mr-3">
                          <View style={styles.catEmojiPill}>
                            <Typography className="text-2xl">
                              {category.icon || "🎓"}
                            </Typography>
                          </View>
                          <View className="flex-1 justify-center">
                            <Typography
                              weight="bold"
                              color="primary"
                              numberOfLines={1}
                              className="text-[15px] tracking-tight leading-snug"
                            >
                              {category.title}
                            </Typography>

                            <View className="flex-row items-center gap-1.5 mt-1.5 flex-wrap">
                              {isCategoryUnlocked ? (
                                <View className="bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-full flex-row items-center">
                                  <Typography
                                    variant="caption"
                                    weight="bold"
                                    className="text-[10px] text-emerald-700"
                                  >
                                    Unlocked 🔓
                                  </Typography>
                                </View>
                              ) : (
                                <View className="bg-amber-50 border border-amber-200/80 px-2.5 py-0.5 rounded-full flex-row items-center">
                                  <Typography
                                    variant="caption"
                                    weight="bold"
                                    className="text-[10px] text-amber-700"
                                  >
                                    Demo 🎬
                                  </Typography>
                                </View>
                              )}

                              <View className="bg-white/90 px-2.5 py-0.5 rounded-full border border-blue-100">
                                <Typography
                                  variant="caption"
                                  weight="bold"
                                  color="primary"
                                  className="text-[10px]"
                                >
                                  {categoryExams.length}{" "}
                                  {categoryExams.length === 1
                                    ? "Course"
                                    : "Courses"}
                                </Typography>
                              </View>
                            </View>
                          </View>
                        </View>

                        <View style={styles.chevronCircle}>
                          {isCollapsed ? (
                            <ChevronDown
                              size={16}
                              color="#71818B"
                              strokeWidth={2.2}
                            />
                          ) : (
                            <ChevronUp
                              size={16}
                              color="#1C4966"
                              strokeWidth={2.2}
                            />
                          )}
                        </View>
                      </View>
                    </TouchableOpacity>

                    {/* Category Exam Items */}
                    {!isCollapsed && (
                      <View className="p-3.5 gap-2.5">
                        {categoryExams.length === 0 ? (
                          <View className="py-4 items-center">
                            <Typography variant="caption" color="secondary">
                              No exams added under this category yet.
                            </Typography>
                          </View>
                        ) : (
                          categoryExams.map((exam) => {
                            const examType = exam.id;
                            const rawTitle = toTitleCase(
                              exam.full_name || exam.id
                            );
                            let cleanTitle = rawTitle;
                            if (
                              exam.id &&
                              cleanTitle
                                .toLowerCase()
                                .startsWith(exam.id.toLowerCase())
                            ) {
                              const stripped = cleanTitle
                                .slice(exam.id.length)
                                .trim()
                                .replace(/^[-–—:]\s*/, "");
                              if (stripped.length > 0) {
                                cleanTitle = stripped;
                              }
                            }
                            const tagline = exam.tagline?.trim();

                            return (
                              <TouchableOpacity
                                key={examType}
                                activeOpacity={0.82}
                                onPress={() => handleSelectExam(exam)}
                                style={styles.examItemShell}
                              >
                                <LinearGradient
                                  colors={["#FFFFFF", "#F4F8FF", "#E9F2FF"]}
                                  start={{ x: 0, y: 0 }}
                                  end={{ x: 1, y: 1 }}
                                  style={styles.examItemGradient}
                                >
                                  <View className="flex-row items-center justify-between">
                                    <View className="flex-1 mr-3">
                                      <View className="flex-row items-center gap-2 mb-1.5 flex-wrap">
                                        <View className="bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 rounded-full">
                                          <Typography
                                            variant="caption"
                                            weight="bold"
                                            color="primary"
                                            className="text-[11px]"
                                          >
                                            {exam.id}
                                          </Typography>
                                        </View>
                                        {exam.next_exam_date && (
                                          <View className="flex-row items-center gap-1 bg-white/90 px-2.5 py-0.5 rounded-full border border-slate-200/80">
                                            <Calendar
                                              size={10}
                                              color="#2563EB"
                                            />
                                            <Typography
                                              variant="caption"
                                              color="secondary"
                                              className="text-[10px]"
                                            >
                                              Target: {exam.next_exam_date}
                                            </Typography>
                                          </View>
                                        )}
                                      </View>

                                      <Typography
                                        weight="bold"
                                        color="primary"
                                        className="text-base leading-snug mb-1"
                                      >
                                        {cleanTitle}
                                      </Typography>

                                      {tagline ? (
                                        <Typography
                                          variant="caption"
                                          color="secondary"
                                          numberOfLines={2}
                                          className="text-xs leading-relaxed"
                                        >
                                          {tagline}
                                        </Typography>
                                      ) : null}
                                    </View>

                                    <LinearGradient
                                      colors={["#2B6A94", "#1C4966", "#102E42"]}
                                      style={styles.examArrowPill}
                                    >
                                      <ChevronRight size={16} color="#FFFFFF" />
                                    </LinearGradient>
                                  </View>
                                </LinearGradient>
                              </TouchableOpacity>
                            );
                          })
                        )}
                      </View>
                    )}
                  </BentoCard>
                </MotiView>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerIconPill: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.2,
    borderColor: "rgba(255,255,255,0.35)",
    shadowColor: "#1C4966",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 5,
  },
  searchPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1.3,
    borderColor: "#FFFFFF",
    shadowColor: "#1E3A8A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  catEmojiPill: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.2,
    borderColor: "#E0EEFF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    shadowColor: "#1E3A8A",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  chevronCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  examItemShell: {
    borderRadius: 20,
    borderWidth: 1.3,
    borderColor: "#FFFFFF",
    overflow: "hidden",
    shadowColor: "#2563EB",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  examItemGradient: {
    padding: 14,
  },
  examArrowPill: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1C4966",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
});
