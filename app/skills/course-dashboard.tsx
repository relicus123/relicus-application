import React, { useState, useMemo, useCallback, useEffect } from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Linking,
  RefreshControl,
  Image,
  Alert,
} from "react-native";
import { useRouter, useLocalSearchParams, useFocusEffect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MotiView } from "moti";
import {
  ArrowLeft,
  BookOpen,
  Award,
  Check,
  Send,
  Download,
  Star,
  Play,
  Clock,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Typography } from "../../components/Typography";
import { BentoCard } from "../../components/BentoCard";
import { Button } from "../../components/Button";
import { useSkillsStore, Lesson, Quiz } from "../../store/skills.store";
import { useAuthStore } from "../../store/auth.store";

const DynamicDuration = ({ videoUrl }: { videoUrl: string }) => {
  const [durationText, setDurationText] = useState("Loading...");
  const fetchVideoDuration = useSkillsStore((s) => s.fetchVideoDuration);

  useEffect(() => {
    fetchVideoDuration("dummy", videoUrl).then((d: string) => {
      setDurationText(d !== "Video" ? `${d} mins` : "Video Lecture");
    });
  }, [videoUrl, fetchVideoDuration]);

  return (
    <Typography
      style={{
        fontSize: 11,
        fontWeight: "500",
        color: "#64748B",
        marginTop: 2,
      }}
    >
      {durationText}
    </Typography>
  );
};

export default function CourseDashboardScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const courseId = params.courseId as string;

  const store = useSkillsStore();
  const authStore = useAuthStore();
  const userId = authStore.currentUser?.id;
  const course = useMemo(
    () => store.courses.find((c) => c.id === courseId),
    [courseId, store.courses]
  );
  const activeTab = store.activeDashboardTab;

  const [refreshing, setRefreshing] = useState(false);

  // Local state
  const [selectedModuleIdx, setSelectedModuleIdx] = useState(0);
  const [githubUrl, setGithubUrl] = useState("");
  const [doubtText, setDoubtText] = useState("");
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});

  // Quiz state
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  useFocusEffect(
    useCallback(() => {
      store.fetchCourses();
      store.fetchDoubts(true);
      const unsub = store.subscribeToDoubts();
      return () => {
        if (typeof unsub === "function") unsub();
      };
    }, [])
  );

  useEffect(() => {
    if (activeTab !== "doubt") return;
    const interval = setInterval(() => {
      store.fetchDoubts(true);
    }, 4000);
    return () => clearInterval(interval);
  }, [activeTab]);

  const onRefresh = async () => {
    setRefreshing(true);
    await store.fetchCourses(true);
    await store.fetchDoubts(true);
    setRefreshing(false);
  };

  const handleBack = () => {
    store.selectCourse(null);
    router.back();
  };

  const handlePlayLesson = (lesson: Lesson, moduleId: string) => {
    router.push({
      pathname: "/skills/video-player" as any,
      params: {
        courseId,
        lessonId: lesson.id,
        videoUrl: lesson.videoUrl,
        lessonTitle: lesson.title,
      },
    });
  };

  const handleStartQuiz = (quiz: Quiz) => {
    setActiveQuiz(quiz);
    setCurrentQuestionIdx(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setScore(0);
    setQuizFinished(false);
  };

  const handleAnswerOption = (index: number) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(index);
    setShowExplanation(true);
    if (
      index === activeQuiz!.questions[currentQuestionIdx].correctAnswerIndex
    ) {
      setScore((s) => s + 1);
    }
  };

  const handleNextQuestion = () => {
    setSelectedAnswer(null);
    setShowExplanation(false);
    if (currentQuestionIdx + 1 < activeQuiz!.questions.length) {
      setCurrentQuestionIdx((i) => i + 1);
    } else {
      setQuizFinished(true);
      const passed = score / activeQuiz!.questions.length >= 0.5;
      store.saveQuizProgress(courseId, activeQuiz!.id, score, passed);
      store.addLearningHours(0.25);
      store.logActivity(
        "Quiz Passed",
        `Scored ${score}/${activeQuiz!.questions.length} in ${activeQuiz!.title}`
      );
    }
  };

  const handleSubmitAssignment = (assignmentId: string) => {
    if (!githubUrl.trim()) return;
    store.submitAssignment({
      courseId,
      assignmentId,
      type: "github",
      content: githubUrl,
      status: "Submitted",
    });
    setGithubUrl("");
    Alert.alert("Success", "Assignment submitted successfully!");
  };

  const handleAddDoubt = () => {
    if (!doubtText.trim()) return;
    store.addDoubt({
      courseId,
      question: doubtText,
      status: "Pending",
    });
    setDoubtText("");
    Alert.alert("Submitted", "Doubt submitted to course Q&A panel!");
  };

  const handleSendReply = async (doubtId: string) => {
    const text = replyInputs[doubtId]?.trim();
    if (!text) return;
    try {
      await store.addDoubtResponse(doubtId, text);
      setReplyInputs((prev) => ({ ...prev, [doubtId]: "" }));
    } catch (err: any) {
      Alert.alert("Error", "Failed to send response: " + (err?.message || "Please try again"));
    }
  };

  if (!course) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#F8FAFF",
          alignItems: "center",
          justifyContent: "center",
          padding: 32,
        }}
      >
        <Typography style={{ fontSize: 14, color: "#64748B", marginBottom: 16 }}>
          Course details not found.
        </Typography>
        <Button onPress={handleBack} variant="primary">
          Go Back
        </Button>
      </View>
    );
  }

  const courseSubmissions = store.submissions.filter(
    (s) => s.courseId === courseId
  );
  const courseDoubts = store.doubts.filter((d) => d.courseId === courseId);

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFF" }}>
      {/* Header Backdrop */}
      <LinearGradient
        colors={["#E7F0FF", "#EFF4FF", "#F8FAFF", "#FFFDF8"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ paddingHorizontal: 20, paddingTop: 48, paddingBottom: 16 }}
      >
        <SafeAreaView edges={["top"]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <TouchableOpacity
              onPress={handleBack}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: "rgba(255, 255, 255, 0.9)",
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: "rgba(226, 232, 240, 0.9)",
                shadowColor: "#0F172A",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.06,
                shadowRadius: 6,
                elevation: 2,
              }}
              activeOpacity={0.75}
              accessibilityLabel="Back"
            >
              <ArrowLeft color="#1E293B" size={18} strokeWidth={2.2} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Typography
                style={{
                  fontSize: 18,
                  fontWeight: "900",
                  color: "#1E293B",
                  letterSpacing: -0.2,
                }}
                numberOfLines={1}
              >
                {course.title}
              </Typography>
              <Typography
                style={{ fontSize: 12, fontWeight: "500", color: "#64748B" }}
              >
                By {course.instructor}
              </Typography>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      {/* Tabs Segmented Controller */}
      <View style={{ paddingHorizontal: 16, marginVertical: 6 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingRight: 16 }}
        >
          {[
            { id: "overview", label: "Overview" },
            { id: "curriculum", label: "Curriculum" },
            { id: "assignments", label: "Assignments" },
            { id: "quizzes", label: "Quizzes" },
            { id: "doubt", label: "Doubts Desk" },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => store.setActiveDashboardTab(tab.id as any)}
                activeOpacity={0.8}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 18,
                  backgroundColor: active ? "#1E293B" : "#FFFFFF",
                  borderWidth: 1,
                  borderColor: active ? "#1E293B" : "#E2E8F0",
                  shadowColor: active ? "#0F172A" : "transparent",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.06,
                  shadowRadius: 4,
                  elevation: active ? 2 : 0,
                }}
              >
                <Typography
                  style={{
                    fontSize: 12,
                    fontWeight: active ? "800" : "600",
                    color: active ? "#FFFFFF" : "#475569",
                  }}
                >
                  {tab.label}
                </Typography>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#1E293B"
          />
        }
      >
        {/* Render Active Tab Contents */}
        {activeTab === "overview" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ gap: 14 }}>
            <BentoCard
              variant="secondary"
              padding="lg"
              style={{
                backgroundColor: "#FFFFFF",
                borderColor: "#E2E8F0",
                borderRadius: 20,
              }}
            >
              <Typography
                style={{
                  fontSize: 15,
                  fontWeight: "800",
                  color: "#1E293B",
                  marginBottom: 8,
                }}
              >
                Course Description
              </Typography>
              <Typography
                style={{
                  fontSize: 13,
                  fontWeight: "500",
                  color: "#475569",
                  lineHeight: 20,
                }}
              >
                {course.description}
              </Typography>
            </BentoCard>

            <BentoCard
              variant="secondary"
              padding="lg"
              style={{
                backgroundColor: "#FFFFFF",
                borderColor: "#E2E8F0",
                borderRadius: 20,
              }}
            >
              <Typography
                style={{
                  fontSize: 15,
                  fontWeight: "800",
                  color: "#1E293B",
                  marginBottom: 10,
                }}
              >
                What you will learn
              </Typography>
              <View style={{ gap: 8 }}>
                {course.objectives.map((objective, idx) => (
                  <View
                    key={idx}
                    style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}
                  >
                    <Check size={16} color="#16A34A" style={{ marginTop: 2 }} />
                    <Typography
                      style={{
                        flex: 1,
                        fontSize: 12,
                        fontWeight: "500",
                        color: "#475569",
                        lineHeight: 18,
                      }}
                    >
                      {objective}
                    </Typography>
                  </View>
                ))}
              </View>
            </BentoCard>

            {/* Rate this Course */}
            <BentoCard
              variant="secondary"
              padding="lg"
              style={{
                backgroundColor: "#FFFFFF",
                borderColor: "#E2E8F0",
                borderRadius: 20,
              }}
            >
              <Typography
                style={{ fontSize: 15, fontWeight: "800", color: "#1E293B" }}
              >
                Rate this Course
              </Typography>
              <Typography
                style={{
                  fontSize: 12,
                  fontWeight: "500",
                  color: "#64748B",
                  marginTop: 2,
                }}
              >
                How would you rate your learning experience?
              </Typography>
              <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
                {[1, 2, 3, 4, 5].map((starIdx) => {
                  const userReview = store.reviews.find(
                    (r) => r.courseId === courseId && r.userId === userId
                  );
                  const isFilled =
                    userReview && userReview.rating >= starIdx;
                  return (
                    <TouchableOpacity
                      key={starIdx}
                      onPress={() => {
                        if (!userId) return;
                        store.submitReview({
                          id: `rev-${Math.random()}`,
                          courseId,
                          userId,
                          rating: starIdx,
                          comment: "",
                          date: new Date().toISOString(),
                        });
                      }}
                    >
                      <Star
                        size={28}
                        color={isFilled ? "#D97706" : "#CBD5E1"}
                        fill={isFilled ? "#D97706" : "transparent"}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>
            </BentoCard>
          </MotiView>
        )}

        {activeTab === "curriculum" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {/* Modules picker */}
            {course.modules && course.modules.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginVertical: 10 }}
                contentContainerStyle={{ gap: 8, paddingRight: 16 }}
              >
                {course.modules.map((mod, index) => {
                  const active = selectedModuleIdx === index;
                  return (
                    <TouchableOpacity
                      key={mod.id}
                      onPress={() => setSelectedModuleIdx(index)}
                      style={{
                        paddingHorizontal: 16,
                        paddingVertical: 8,
                        borderRadius: 18,
                        backgroundColor: active ? "#1E293B" : "#FFFFFF",
                        borderWidth: 1,
                        borderColor: active ? "#1E293B" : "#E2E8F0",
                      }}
                    >
                      <Typography
                        style={{
                          fontSize: 12,
                          fontWeight: "800",
                          color: active ? "#FFFFFF" : "#64748B",
                        }}
                      >
                        Module {index + 1}
                      </Typography>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            ) : null}

            {/* Selected Module Detail */}
            {course.modules &&
            course.modules.length > 0 &&
            course.modules[selectedModuleIdx] ? (
              <BentoCard
                variant="secondary"
                padding="lg"
                style={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#E2E8F0",
                  borderRadius: 20,
                }}
              >
                <Typography
                  style={{ fontSize: 16, fontWeight: "800", color: "#1E293B" }}
                >
                  {course.modules[selectedModuleIdx].title}
                </Typography>
                <Typography
                  style={{
                    fontSize: 12,
                    fontWeight: "500",
                    color: "#64748B",
                    marginTop: 4,
                  }}
                >
                  {course.modules[selectedModuleIdx].description}
                </Typography>

                <Typography
                  style={{
                    fontSize: 14,
                    fontWeight: "800",
                    color: "#1E293B",
                    marginTop: 18,
                    marginBottom: 10,
                  }}
                >
                  Lectures
                </Typography>
                <View style={{ gap: 10 }}>
                  {course.modules[selectedModuleIdx].lessons.map((lesson) => {
                    const progressKey = `${userId}_${courseId}_${lesson.id}`;
                    const isCompleted =
                      store.lessonProgress[progressKey]?.completed;

                    return (
                      <View
                        key={lesson.id}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          backgroundColor: "#FFFFFF",
                          borderWidth: 1,
                          borderColor: "#E2E8F0",
                          borderRadius: 16,
                          padding: 10,
                          gap: 12,
                        }}
                      >
                        <TouchableOpacity
                          onPress={() =>
                            handlePlayLesson(
                              lesson,
                              course.modules[selectedModuleIdx].id
                            )
                          }
                          style={{
                            width: 90,
                            height: 60,
                            borderRadius: 12,
                            overflow: "hidden",
                            position: "relative",
                          }}
                        >
                          {lesson.thumbnail &&
                          String(lesson.thumbnail).trim().startsWith("http") ? (
                            <Image
                              source={{
                                uri: String(lesson.thumbnail).trim(),
                              }}
                              style={{ width: "100%", height: "100%" }}
                              resizeMode="cover"
                            />
                          ) : (
                            <View
                              style={{
                                width: "100%",
                                height: "100%",
                                backgroundColor: "#EEF2FF",
                              }}
                            />
                          )}
                          <View
                            style={{
                              position: "absolute",
                              inset: 0,
                              backgroundColor: "rgba(15, 23, 42, 0.4)",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <Play size={16} color="white" fill="white" />
                          </View>
                        </TouchableOpacity>

                        <View style={{ flex: 1 }}>
                          <Typography
                            style={{
                              fontSize: 13,
                              fontWeight: "700",
                              color: "#1E293B",
                            }}
                            numberOfLines={2}
                          >
                            {lesson.title}
                          </Typography>
                          <DynamicDuration videoUrl={lesson.videoUrl} />
                          {/* Mini Progress Bar */}
                          <View
                            style={{
                              width: "100%",
                              height: 4,
                              backgroundColor: "#F1F5F9",
                              borderRadius: 2,
                              marginTop: 6,
                              overflow: "hidden",
                            }}
                          >
                            <View
                              style={{
                                height: "100%",
                                backgroundColor: "#2563EB",
                                width: `${
                                  store.lessonProgress[progressKey]?.progress ||
                                  0
                                }%`,
                              }}
                            />
                          </View>
                        </View>
                        {isCompleted && (
                          <View
                            style={{
                              backgroundColor: "#DCFCE7",
                              paddingHorizontal: 8,
                              paddingVertical: 4,
                              borderRadius: 8,
                            }}
                          >
                            <Typography
                              style={{
                                fontSize: 10,
                                fontWeight: "800",
                                color: "#16A34A",
                              }}
                            >
                              Completed
                            </Typography>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </BentoCard>
            ) : (
              <BentoCard
                variant="secondary"
                padding="lg"
                style={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#E2E8F0",
                  alignItems: "center",
                  paddingVertical: 32,
                  borderRadius: 20,
                }}
              >
                <BookOpen size={44} color="#94A3B8" style={{ marginBottom: 12 }} />
                <Typography
                  style={{ fontSize: 15, fontWeight: "800", color: "#1E293B" }}
                >
                  Curriculum Coming Soon
                </Typography>
                <Typography
                  style={{
                    fontSize: 12,
                    fontWeight: "500",
                    color: "#64748B",
                    textAlign: "center",
                    marginTop: 6,
                  }}
                >
                  The instructor has not added any modules or lectures to this course yet.
                </Typography>
              </BentoCard>
            )}
          </MotiView>
        )}

        {activeTab === "assignments" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ gap: 14 }}>
            {course.modules
              .flatMap((m) => m.assignments)
              .map((assignment) => {
                const submission = courseSubmissions.find(
                  (s) => s.assignmentId === assignment.id
                );

                return (
                  <BentoCard
                    key={assignment.id}
                    variant="secondary"
                    padding="lg"
                    style={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#E2E8F0",
                      borderRadius: 20,
                    }}
                  >
                    <Typography
                      style={{ fontSize: 15, fontWeight: "800", color: "#1E293B" }}
                    >
                      {assignment.title}
                    </Typography>
                    <Typography
                      style={{
                        fontSize: 12,
                        fontWeight: "500",
                        color: "#475569",
                        marginTop: 4,
                        lineHeight: 18,
                      }}
                    >
                      {assignment.instructions}
                    </Typography>

                    {assignment.downloadUrl ? (
                      <TouchableOpacity
                        onPress={() => Linking.openURL(assignment.downloadUrl)}
                        style={{
                          marginTop: 10,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <Download size={15} color="#2563EB" />
                        <Typography
                          style={{
                            fontSize: 12,
                            fontWeight: "700",
                            color: "#2563EB",
                          }}
                        >
                          Download Resources / View Link
                        </Typography>
                      </TouchableOpacity>
                    ) : null}

                    <View
                      style={{
                        height: 1,
                        backgroundColor: "#F1F5F9",
                        marginVertical: 12,
                      }}
                    />

                    {submission ? (
                      <View
                        style={{
                          backgroundColor: "#F8FAFC",
                          padding: 14,
                          borderRadius: 16,
                          borderWidth: 1,
                          borderColor: "#E2E8F0",
                        }}
                      >
                        <Typography
                          style={{
                            fontSize: 12,
                            fontWeight: "800",
                            color: "#1E293B",
                          }}
                        >
                          Status: {submission.status}
                        </Typography>
                        {submission.grade && (
                          <Typography
                            style={{
                              fontSize: 12,
                              fontWeight: "800",
                              color: "#16A34A",
                              marginTop: 4,
                            }}
                          >
                            Grade: {submission.grade}
                          </Typography>
                        )}
                        {submission.feedback && (
                          <Typography
                            style={{
                              fontSize: 12,
                              fontWeight: "500",
                              color: "#64748B",
                              marginTop: 4,
                            }}
                          >
                            Feedback: {submission.feedback}
                          </Typography>
                        )}
                      </View>
                    ) : (
                      <View style={{ gap: 8 }}>
                        <Typography
                          style={{
                            fontSize: 10,
                            fontWeight: "800",
                            color: "#64748B",
                            letterSpacing: 0.8,
                          }}
                        >
                          SUBMIT PROJECTS (GITHUB / TEXT LINK)
                        </Typography>
                        <TextInput
                          placeholder="Enter GitHub URL or project details..."
                          placeholderTextColor="#94A3B8"
                          value={githubUrl}
                          onChangeText={setGithubUrl}
                          style={{
                            borderWidth: 1,
                            borderColor: "#CBD5E1",
                            borderRadius: 14,
                            paddingHorizontal: 12,
                            height: 44,
                            fontSize: 13,
                            color: "#1E293B",
                            backgroundColor: "#FFFFFF",
                          }}
                        />
                        <Button
                          onPress={() => handleSubmitAssignment(assignment.id)}
                          variant="primary"
                          className="mt-1"
                        >
                          Submit Assignment
                        </Button>
                      </View>
                    )}
                  </BentoCard>
                );
              })}
          </MotiView>
        )}

        {activeTab === "quizzes" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ gap: 14 }}>
            {activeQuiz ? (
              <BentoCard
                variant="secondary"
                padding="lg"
                style={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#E2E8F0",
                  borderRadius: 20,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    marginBottom: 12,
                  }}
                >
                  <Typography
                    style={{ fontSize: 15, fontWeight: "800", color: "#1E293B" }}
                  >
                    {activeQuiz.title}
                  </Typography>
                  {!quizFinished && (
                    <Typography
                      style={{ fontSize: 12, fontWeight: "600", color: "#64748B" }}
                    >
                      Question {currentQuestionIdx + 1} of{" "}
                      {activeQuiz.questions.length}
                    </Typography>
                  )}
                </View>

                {!quizFinished ? (
                  <View>
                    <Typography
                      style={{
                        fontSize: 14,
                        fontWeight: "700",
                        color: "#1E293B",
                        lineHeight: 20,
                      }}
                    >
                      {activeQuiz.questions[currentQuestionIdx].question}
                    </Typography>
                    <View style={{ gap: 8, marginTop: 14 }}>
                      {activeQuiz.questions[currentQuestionIdx].options.map(
                        (option, index) => {
                          const isSelected = selectedAnswer === index;
                          const isCorrect =
                            index ===
                            activeQuiz.questions[currentQuestionIdx]
                              .correctAnswerIndex;
                          let optionBg = "#F8FAFC";
                          let optionBorder = "#E2E8F0";
                          let optionTextColor = "#1E293B";

                          if (selectedAnswer !== null) {
                            if (isCorrect) {
                              optionBg = "#DCFCE7";
                              optionBorder = "#86EFAC";
                              optionTextColor = "#15803D";
                            } else if (isSelected) {
                              optionBg = "#FEE2E2";
                              optionBorder = "#FCA5A5";
                              optionTextColor = "#B91C1C";
                            }
                          }

                          return (
                            <TouchableOpacity
                              key={index}
                              onPress={() => handleAnswerOption(index)}
                              disabled={selectedAnswer !== null}
                              style={{
                                padding: 12,
                                borderRadius: 14,
                                backgroundColor: optionBg,
                                borderWidth: 1,
                                borderColor: optionBorder,
                              }}
                            >
                              <Typography
                                style={{
                                  fontSize: 13,
                                  fontWeight: "700",
                                  color: optionTextColor,
                                }}
                              >
                                {option}
                              </Typography>
                            </TouchableOpacity>
                          );
                        }
                      )}
                    </View>

                    {showExplanation && (
                      <View
                        style={{
                          marginTop: 14,
                          backgroundColor: "#F1F5F9",
                          padding: 14,
                          borderRadius: 16,
                          borderWidth: 1,
                          borderColor: "#CBD5E1",
                        }}
                      >
                        <Typography
                          style={{
                            fontSize: 12,
                            fontWeight: "800",
                            color: "#1E293B",
                            marginBottom: 4,
                          }}
                        >
                          Explanation
                        </Typography>
                        <Typography
                          style={{
                            fontSize: 12,
                            fontWeight: "500",
                            color: "#475569",
                            lineHeight: 18,
                          }}
                        >
                          {
                            activeQuiz.questions[currentQuestionIdx]
                              .explanation
                          }
                        </Typography>
                        <Button
                          onPress={handleNextQuestion}
                          variant="primary"
                          className="mt-3"
                        >
                          {currentQuestionIdx + 1 < activeQuiz.questions.length
                            ? "Next Question"
                            : "Finish Quiz"}
                        </Button>
                      </View>
                    )}
                  </View>
                ) : (
                  <View style={{ alignItems: "center", paddingVertical: 20 }}>
                    <Award size={44} color="#D97706" />
                    <Typography
                      style={{
                        fontSize: 18,
                        fontWeight: "900",
                        color: "#1E293B",
                        marginTop: 10,
                      }}
                    >
                      Quiz Completed!
                    </Typography>
                    <Typography
                      style={{
                        fontSize: 13,
                        fontWeight: "600",
                        color: "#64748B",
                        marginTop: 4,
                      }}
                    >
                      You scored {score} out of {activeQuiz.questions.length}
                    </Typography>
                    <Button
                      onPress={() => setActiveQuiz(null)}
                      variant="primary"
                      className="mt-4"
                    >
                      Back to Quizzes
                    </Button>
                  </View>
                )}
              </BentoCard>
            ) : (
              course.modules
                .flatMap((m) => m.quizzes)
                .map((quiz) => (
                  <BentoCard
                    key={quiz.id}
                    variant="secondary"
                    padding="lg"
                    style={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#E2E8F0",
                      borderRadius: 20,
                    }}
                  >
                    <Typography
                      style={{
                        fontSize: 15,
                        fontWeight: "800",
                        color: "#1E293B",
                      }}
                    >
                      {quiz.title}
                    </Typography>
                    <Typography
                      style={{
                        fontSize: 12,
                        fontWeight: "500",
                        color: "#64748B",
                        marginTop: 2,
                      }}
                    >
                      {quiz.questions.length} Questions • Practice Assessment
                    </Typography>
                    <Button
                      onPress={() => handleStartQuiz(quiz)}
                      variant="primary"
                      className="mt-3"
                    >
                      Start Quiz
                    </Button>
                  </BentoCard>
                ))
            )}
          </MotiView>
        )}

        {activeTab === "doubt" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ gap: 14 }}>
            <BentoCard
              variant="secondary"
              padding="lg"
              style={{
                backgroundColor: "#FFFFFF",
                borderColor: "#E2E8F0",
                borderRadius: 20,
              }}
            >
              <Typography
                style={{
                  fontSize: 15,
                  fontWeight: "800",
                  color: "#1E293B",
                  marginBottom: 8,
                }}
              >
                Ask Course Instructor
              </Typography>
              <TextInput
                placeholder="Type your question or doubt here..."
                placeholderTextColor="#94A3B8"
                value={doubtText}
                onChangeText={setDoubtText}
                multiline
                numberOfLines={3}
                style={{
                  borderWidth: 1,
                  borderColor: "#CBD5E1",
                  borderRadius: 14,
                  padding: 12,
                  fontSize: 13,
                  color: "#1E293B",
                  backgroundColor: "#FFFFFF",
                  textAlignVertical: "top",
                  minHeight: 80,
                }}
              />
              <Button onPress={handleAddDoubt} variant="primary" className="mt-3">
                Send Question
              </Button>
            </BentoCard>

            <Typography
              style={{
                fontSize: 14,
                fontWeight: "800",
                color: "#1E293B",
                marginTop: 6,
              }}
            >
              Previous Questions ({courseDoubts.length})
            </Typography>

            {courseDoubts.map((doubt) => (
              <BentoCard
                key={doubt.id}
                variant="secondary"
                padding="lg"
                style={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#E2E8F0",
                  borderRadius: 20,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 6,
                  }}
                >
                  <Typography
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: "#1E293B",
                      flex: 1,
                    }}
                  >
                    {doubt.question}
                  </Typography>
                  <View
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 8,
                      backgroundColor:
                        doubt.status === "Resolved" ? "#DCFCE7" : "#FEF3C7",
                    }}
                  >
                    <Typography
                      style={{
                        fontSize: 10,
                        fontWeight: "800",
                        color:
                          doubt.status === "Resolved" ? "#16A34A" : "#D97706",
                      }}
                    >
                      {doubt.status}
                    </Typography>
                  </View>
                </View>

                {doubt.responses && doubt.responses.length > 0 && (
                  <View
                    style={{
                      marginTop: 10,
                      paddingTop: 10,
                      borderTopWidth: 1,
                      borderTopColor: "#F1F5F9",
                    }}
                  >
                    <Typography style={{ fontSize: 11, fontWeight: "800", color: "#64748B", marginBottom: 6 }}>
                      Conversation Thread ({doubt.responses.length})
                    </Typography>
                    <ScrollView
                      nestedScrollEnabled
                      style={{ maxHeight: 220 }}
                      contentContainerStyle={{ gap: 8 }}
                      showsVerticalScrollIndicator={true}
                    >
                      {doubt.responses.map((resp, idx) => {
                        const isInstructor =
                          resp.author?.includes("Admin") ||
                          resp.author?.includes("Instructor") ||
                          resp.author?.includes("Faculty");
                        return (
                          <View
                            key={resp.id || idx}
                            style={{
                              backgroundColor: isInstructor ? "#EFF6FF" : "#F0FDF4",
                              borderWidth: 1,
                              borderColor: isInstructor ? "#BFDBFE" : "#BBF7D0",
                              padding: 10,
                              borderRadius: 14,
                            }}
                          >
                            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                              <Typography
                                style={{
                                  fontSize: 11,
                                  fontWeight: "800",
                                  color: isInstructor ? "#1D4ED8" : "#15803D",
                                }}
                              >
                                {isInstructor ? "👨‍🏫 Instructor / Admin" : `🧑‍🎓 Student (${resp.author || "You"})`}
                              </Typography>
                              {resp.timestamp && (
                                <Typography style={{ fontSize: 9, color: "#94A3B8" }}>
                                  {new Date(resp.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                </Typography>
                              )}
                            </View>
                            <Typography
                              style={{
                                fontSize: 12,
                                fontWeight: "500",
                                color: "#1E293B",
                                lineHeight: 17,
                              }}
                            >
                              {resp.message}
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
                    value={replyInputs[doubt.id] || ""}
                    onChangeText={(text) =>
                      setReplyInputs((prev) => ({ ...prev, [doubt.id]: text }))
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
                    onPress={() => handleSendReply(doubt.id)}
                    style={{
                      backgroundColor: "#2563EB",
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
            ))}
          </MotiView>
        )}
      </ScrollView>
    </View>
  );
}
