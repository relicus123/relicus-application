import React, { useState, useEffect, useRef } from "react";
import {
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { MotiView } from "moti";
import {
  ArrowLeft,
  Clock,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Check,
  X,
} from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useSafePreventScreenCapture,
  addScreenshotListenerSafe,
} from "../../lib/screenCapture";

import { Typography } from "../../components/Typography";
import { BentoCard } from "../../components/BentoCard";
import { Button } from "../../components/Button";
import { GlossyMeshBackdrop } from "../../components/GlossyMeshBackdrop";
import { supabase } from "../../lib/supabase";
import { useCoachingStore } from "../../store/coaching.store";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface PracticeQuestionItem {
  id: string | number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  imageUrl?: string;
}

export default function ChapterPracticeScreen() {
  const router = useRouter();
  const { chapterId, chapterName, examType, duration } = useLocalSearchParams<{
    chapterId?: string;
    chapterName?: string;
    examType?: string;
    duration?: string;
  }>();

  const { addTestAttempt } = useCoachingStore();

  const [questions, setQuestions] = useState<PracticeQuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const [result, setResult] = useState<{
    scorePercent: number;
    correct: number;
    incorrect: number;
    unattempted: number;
    total: number;
    timeSpent: number;
  } | null>(null);

  const questionsRef = useRef<PracticeQuestionItem[]>(questions);
  const userAnswersRef = useRef<Record<number, number>>(userAnswers);
  const timeRemainingRef = useRef<number>(timeRemaining);
  const isSubmittedRef = useRef<boolean>(isSubmitted);
  const totalDurationRef = useRef<number>(0);

  questionsRef.current = questions;
  userAnswersRef.current = userAnswers;
  timeRemainingRef.current = timeRemaining;
  isSubmittedRef.current = isSubmitted;

  useSafePreventScreenCapture("coaching_practice_page");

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
    async function loadQuestions() {
      if (!chapterId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("coaching_practice_questions")
          .select("*")
          .eq("chapter_id", chapterId);

        if (error) throw error;

        if (data && data.length > 0) {
          const mapped: PracticeQuestionItem[] = data.map((q: any, index: number) => {
            let rawOptions: string[] = [];
            if (Array.isArray(q.options)) {
              rawOptions = q.options;
            } else if (typeof q.options === "string") {
              try {
                const parsed = JSON.parse(q.options);
                if (Array.isArray(parsed)) rawOptions = parsed;
              } catch (_) {
                rawOptions = [q.options];
              }
            }

            const rawAns = q.correct_answer ?? q.correctAnswer;
            let correctIdx = 0;
            if (typeof rawAns === "number") {
              correctIdx = rawAns;
            } else if (typeof rawAns === "string") {
              const trimmed = rawAns.trim().toUpperCase();
              if (trimmed === "A" || trimmed === "0") correctIdx = 0;
              else if (trimmed === "B" || trimmed === "1") correctIdx = 1;
              else if (trimmed === "C" || trimmed === "2") correctIdx = 2;
              else if (trimmed === "D" || trimmed === "3") correctIdx = 3;
            }

            return {
              id: q.id || `q-${index}`,
              question: q.question || "",
              options: rawOptions,
              correctAnswer: correctIdx,
              explanation: q.explanation || "",
              imageUrl: q.image_url || q.imageUrl || "",
            };
          });

          const totalSec =
            Number(duration) > 0
              ? Number(duration)
              : Math.max(60, mapped.length * 60);
          totalDurationRef.current = totalSec;
          setQuestions(mapped);
          setTimeRemaining(totalSec);
        } else {
          setQuestions([]);
        }
      } catch (err: any) {
        console.error("Error loading chapter practice questions:", err);
      } finally {
        setLoading(false);
      }
    }

    loadQuestions();
  }, [chapterId, duration]);

  const handleSubmit = async () => {
    const activeQuestions = questionsRef.current;
    if (isSubmittedRef.current || activeQuestions.length === 0) return;
    isSubmittedRef.current = true;

    const latestAnswers = userAnswersRef.current;
    const latestRemaining = timeRemainingRef.current;

    let correct = 0;
    let incorrect = 0;
    let unattempted = 0;

    activeQuestions.forEach((q, idx) => {
      const selected = latestAnswers[idx];
      if (selected === undefined || selected === null) {
        unattempted++;
      } else if (selected === q.correctAnswer) {
        correct++;
      } else {
        incorrect++;
      }
    });

    const scorePercent = Math.round((correct / activeQuestions.length) * 100);
    const totalDur = totalDurationRef.current || activeQuestions.length * 60;
    const timeSpent = Math.max(0, totalDur - latestRemaining);

    try {
      await addTestAttempt({
        testId: `ch-test-${chapterId}`,
        testName: `${chapterName || "Chapter"} — Chapter Test`,
        examType: String(examType || "CUET"),
        score: correct,
        maxScore: activeQuestions.length,
        accuracy: scorePercent,
        rank: 1,
        percentile: scorePercent,
        timeTaken: timeSpent,
        correctCount: correct,
        incorrectCount: incorrect,
        unattemptedCount: unattempted,
        answers: activeQuestions.map((q, idx) => ({
          questionId: q.id,
          selected: latestAnswers[idx] ?? null,
          correct: q.correctAnswer,
        })),
        topicAnalysis: [],
        sectionAnalysis: [],
      });
    } catch (_) {}

    setResult({
      scorePercent,
      correct,
      incorrect,
      unattempted,
      total: activeQuestions.length,
      timeSpent,
    });
    setIsSubmitted(true);
  };

  // Live countdown timer — auto-submits at 00:00
  useEffect(() => {
    if (loading || isSubmitted || questions.length === 0) return;
    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          timeRemainingRef.current = 0;
          handleSubmit();
          return 0;
        }
        timeRemainingRef.current = prev - 1;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, isSubmitted, questions.length]);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSelectOption = (optionIndex: number) => {
    if (isSubmitted) return;
    setUserAnswers((prev) => ({
      ...prev,
      [currentQuestion]: optionIndex,
    }));
  };

  const handleSubmitConfirm = () => {
    const answeredCount = Object.keys(userAnswers).length;
    const unansweredCount = questions.length - answeredCount;

    Alert.alert(
      "Submit Chapter Test",
      unansweredCount > 0
        ? `You have ${unansweredCount} unanswered questions out of ${questions.length}. Are you sure you want to submit?`
        : "Are you sure you want to submit your test and view your score?",
      [
        { text: "Continue Test", style: "cancel" },
        { text: "Submit Now", style: "default", onPress: handleSubmit },
      ]
    );
  };

  const handleRetake = () => {
    const totalSec =
      Number(duration) > 0
        ? Number(duration)
        : Math.max(60, questions.length * 60);
    totalDurationRef.current = totalSec;
    setUserAnswers({});
    setCurrentQuestion(0);
    setIsSubmitted(false);
    isSubmittedRef.current = false;
    setResult(null);
    setTimeRemaining(totalSec);
  };

  if (loading) {
    return (
      <View className="flex-1 bg-surface-primary justify-center items-center">
        <ActivityIndicator size="large" color="#1C4966" />
        <Typography color="secondary" className="mt-4 text-xs">
          Loading chapter test...
        </Typography>
      </View>
    );
  }

  if (questions.length === 0) {
    return (
      <View className="flex-1 bg-surface-primary justify-center items-center px-6">
        <View className="w-16 h-16 rounded-2xl bg-white border border-white shadow-sm items-center justify-center mb-4">
          <HelpCircle size={32} color="#1C4966" />
        </View>
        <Typography
          variant="heading"
          weight="bold"
          color="primary"
          className="mb-2 text-center text-base"
        >
          No Test Questions Yet
        </Typography>
        <Typography
          color="secondary"
          className="text-center mb-6 text-xs leading-relaxed max-w-[260px]"
        >
          No questions have been added to this chapter test yet.
        </Typography>
        <Button
          onPress={() => router.back()}
          variant="primary"
          tone="cobalt"
          size="md"
        >
          Go Back
        </Button>
      </View>
    );
  }

  // POST-SUBMISSION RESULT & REVIEW SCREEN (Shown ONLY after submitting)
  if (isSubmitted && result) {
    const isPassed = result.scorePercent >= 40;

    return (
      <View className="flex-1 bg-surface-primary">
        <LinearGradient
          colors={["#FFFFFF", "#EDF5F8", "#E1EFF5"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="px-6 pb-6 pt-4 rounded-b-[36px] shadow-sm"
        >
          <SafeAreaView edges={["top"]}>
            <View className="flex-row items-center justify-between mb-3">
              <TouchableOpacity
                onPress={() => router.back()}
                className="w-9 h-9 rounded-full bg-white/90 items-center justify-center border border-border-subtle shadow-xs"
              >
                <ArrowLeft color="#1C4966" size={18} />
              </TouchableOpacity>
              <View className="bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                <Typography
                  variant="caption"
                  weight="bold"
                  className="text-emerald-700 text-[10px]"
                >
                  Chapter Test Result
                </Typography>
              </View>
            </View>

            <View className="items-center justify-center bg-white rounded-3xl p-5 border border-border-subtle mx-1 shadow-xs">
              <Typography
                variant="caption"
                weight="bold"
                color="secondary"
                className="uppercase tracking-wider text-[11px] mb-1"
              >
                {chapterName || "Chapter Test"}
              </Typography>
              <Typography
                variant="display"
                weight="bold"
                className="text-primary text-5xl my-1"
              >
                {result.scorePercent}%
              </Typography>
              <View className="flex-row items-center gap-1.5 mt-1">
                <View
                  className={`px-2 py-0.5 rounded-md ${
                    isPassed ? "bg-emerald-100" : "bg-amber-100"
                  }`}
                >
                  <Typography
                    variant="caption"
                    weight="bold"
                    className={`text-xs ${
                      isPassed ? "text-emerald-800" : "text-amber-800"
                    }`}
                  >
                    {isPassed ? "PASSED" : "NEEDS IMPROVEMENT"}
                  </Typography>
                </View>
                <Typography
                  variant="caption"
                  color="secondary"
                  className="text-xs"
                >
                  • {result.correct} / {result.total} Correct
                </Typography>
              </View>
            </View>
          </SafeAreaView>
        </LinearGradient>

        <ScrollView
          contentContainerStyle={{ padding: 18, paddingBottom: 60 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row gap-2.5 mb-4">
            <BentoCard
              variant="secondary"
              padding="md"
              className="flex-1 items-center bg-emerald-50/70 border border-emerald-200"
            >
              <CheckCircle2 size={20} color="#059669" />
              <Typography
                weight="bold"
                className="text-emerald-700 text-base mt-1"
              >
                {result.correct}
              </Typography>
              <Typography
                variant="caption"
                color="secondary"
                className="text-[11px]"
              >
                Correct
              </Typography>
            </BentoCard>

            <BentoCard
              variant="secondary"
              padding="md"
              className="flex-1 items-center bg-red-50/70 border border-red-200"
            >
              <XCircle size={20} color="#DC2626" />
              <Typography weight="bold" className="text-red-700 text-base mt-1">
                {result.incorrect}
              </Typography>
              <Typography
                variant="caption"
                color="secondary"
                className="text-[11px]"
              >
                Incorrect
              </Typography>
            </BentoCard>

            <BentoCard
              variant="secondary"
              padding="md"
              className="flex-1 items-center bg-surface-secondary border border-border-subtle"
            >
              <HelpCircle size={20} color="#71818B" />
              <Typography weight="bold" color="primary" className="text-base mt-1">
                {result.unattempted}
              </Typography>
              <Typography
                variant="caption"
                color="secondary"
                className="text-[11px]"
              >
                Skipped
              </Typography>
            </BentoCard>
          </View>

          <BentoCard
            variant="secondary"
            padding="md"
            className="border border-border-subtle mb-5 bg-white shadow-xs"
          >
            <View className="flex-row justify-between items-center py-1.5 border-b border-border-subtle">
              <Typography color="secondary" className="text-xs">
                Time Spent
              </Typography>
              <Typography weight="bold" color="primary" className="text-xs">
                {formatTime(result.timeSpent)}
              </Typography>
            </View>
            <View className="flex-row justify-between items-center py-1.5">
              <Typography color="secondary" className="text-xs">
                Accuracy
              </Typography>
              <Typography weight="bold" color="primary" className="text-xs">
                {result.scorePercent}%
              </Typography>
            </View>
          </BentoCard>

          <View className="flex-row items-center justify-between mb-3 px-1">
            <Typography
              variant="heading"
              weight="bold"
              color="primary"
              className="text-sm"
            >
              Your Answers & Solutions
            </Typography>
            <Typography
              variant="caption"
              color="secondary"
              className="text-xs"
            >
              {questions.length} Questions
            </Typography>
          </View>

          <View className="gap-3.5 mb-5">
            {questions.map((q, idx) => {
              const userAns = userAnswers[idx];
              const isCorrect = userAns === q.correctAnswer;
              const isSkipped = userAns === undefined || userAns === null;

              return (
                <BentoCard
                  key={q.id || idx}
                  variant="secondary"
                  padding="md"
                  className="border border-border-subtle bg-white shadow-xs"
                >
                  <View className="flex-row items-center justify-between mb-2">
                    <View className="w-6 h-6 rounded bg-primary/10 items-center justify-center">
                      <Typography
                        weight="bold"
                        color="primary"
                        className="text-[11px]"
                      >
                        {idx + 1}
                      </Typography>
                    </View>
                    <View
                      className={`px-2 py-0.5 rounded-full flex-row items-center gap-1 ${
                        isSkipped
                          ? "bg-slate-100 border border-slate-200"
                          : isCorrect
                          ? "bg-emerald-50 border border-emerald-200"
                          : "bg-red-50 border border-red-200"
                      }`}
                    >
                      {isSkipped ? (
                        <HelpCircle size={10} color="#64748B" />
                      ) : isCorrect ? (
                        <Check size={10} color="#059669" />
                      ) : (
                        <X size={10} color="#DC2626" />
                      )}
                      <Typography
                        variant="caption"
                        weight="bold"
                        className={`text-[10px] ${
                          isSkipped
                            ? "text-slate-600"
                            : isCorrect
                            ? "text-emerald-700"
                            : "text-red-700"
                        }`}
                      >
                        {isSkipped
                          ? "SKIPPED"
                          : isCorrect
                          ? "CORRECT"
                          : "INCORRECT"}
                      </Typography>
                    </View>
                  </View>

                  <Typography
                    weight="bold"
                    color="primary"
                    className="text-xs leading-snug mb-2"
                  >
                    {q.question}
                  </Typography>

                  {Boolean(q.imageUrl) && (
                    <View className="mb-2 rounded-xl overflow-hidden border border-border-subtle bg-slate-50 items-center justify-center p-2">
                      <Image
                        source={{ uri: q.imageUrl }}
                        style={{ width: "100%", height: 150 }}
                        resizeMode="contain"
                        className="rounded-lg"
                      />
                    </View>
                  )}

                  <View className="gap-1.5 mb-2.5">
                    {q.options.map((opt, optIdx) => {
                      const isUserChoice = userAns === optIdx;
                      const isCorrectChoice = optIdx === q.correctAnswer;

                      let rowClass =
                        "bg-surface-secondary/40 border-border-subtle";
                      let badgeClass = "bg-white text-secondary";

                      if (isCorrectChoice) {
                        rowClass = "bg-emerald-50/80 border-emerald-300";
                        badgeClass = "bg-emerald-600 text-white";
                      } else if (isUserChoice && !isCorrect) {
                        rowClass = "bg-red-50/80 border-red-300";
                        badgeClass = "bg-red-600 text-white";
                      }

                      return (
                        <View
                          key={optIdx}
                          className={`p-2 rounded-xl flex-row items-center gap-2 border ${rowClass}`}
                        >
                          <View
                            className={`w-5 h-5 rounded-md items-center justify-center ${badgeClass}`}
                          >
                            <Typography
                              weight="bold"
                              className="text-[10px]"
                            >
                              {String.fromCharCode(65 + optIdx)}
                            </Typography>
                          </View>
                          <Typography
                            className={`flex-1 text-[11px] leading-snug ${
                              isCorrectChoice
                                ? "font-bold text-emerald-900"
                                : isUserChoice
                                ? "font-bold text-red-900"
                                : "text-primary"
                            }`}
                          >
                            {opt}
                          </Typography>
                        </View>
                      );
                    })}
                  </View>

                  {Boolean(q.explanation) && (
                    <View className="p-2.5 rounded-xl bg-teal-50/60 border border-teal-200/80">
                      <Typography
                        variant="caption"
                        weight="bold"
                        className="text-teal-800 text-[10px] mb-0.5"
                      >
                        💡 Explanation:
                      </Typography>
                      <Typography
                        variant="caption"
                        color="secondary"
                        className="text-xs leading-relaxed text-slate-700"
                      >
                        {q.explanation}
                      </Typography>
                    </View>
                  )}
                </BentoCard>
              );
            })}
          </View>

          <View className="gap-3">
            <Button
              onPress={handleRetake}
              variant="primary"
              tone="cobalt"
              size="lg"
              className="w-full"
            >
              Retake Test 🔄
            </Button>
            <Button
              onPress={() => router.back()}
              variant="glass"
              tone="cobalt"
              size="lg"
              className="w-full"
            >
              Back to Chapter
            </Button>
          </View>
        </ScrollView>
      </View>
    );
  }

  // ACTIVE TEST ARENA (Zero answer reveal until submission)
  const currentQ = questions[currentQuestion];
  const currentSelected = userAnswers[currentQuestion];
  const progressPercentage =
    questions.length > 0 ? ((currentQuestion + 1) / questions.length) * 100 : 0;

  return (
    <View className="flex-1">
      <GlossyMeshBackdrop tone="cobalt" />

      <View className="px-6 pb-4 pt-3 bg-white/65 border-b border-white shadow-xs">
        <SafeAreaView edges={["top"]}>
          <View className="flex-row justify-between items-center mb-3">
            <TouchableOpacity
              onPress={() => {
                Alert.alert(
                  "Leave Test",
                  "Are you sure you want to exit? Your test progress will not be saved.",
                  [
                    { text: "Continue Test", style: "cancel" },
                    {
                      text: "Exit",
                      style: "destructive",
                      onPress: () => router.back(),
                    },
                  ]
                );
              }}
              className="w-10 h-10 rounded-full bg-white/95 items-center justify-center border border-white shadow-sm"
            >
              <ArrowLeft color="#1C4966" size={18} />
            </TouchableOpacity>

            <View className="flex-row items-center gap-1.5 bg-white/95 px-3.5 py-1.5 rounded-full border border-white shadow-xs">
              <Clock color="#1C4966" size={14} />
              <Typography
                variant="body"
                weight="bold"
                color="primary"
                className="text-xs"
              >
                {formatTime(timeRemaining)}
              </Typography>
            </View>
          </View>

          <BentoCard variant="glass" tone="cobalt" padding="md">
            <View className="flex-row justify-between items-center mb-1.5">
              <Typography
                variant="caption"
                weight="bold"
                color="secondary"
                className="uppercase tracking-wider text-[10px]"
              >
                Question {currentQuestion + 1} of {questions.length}
              </Typography>
              <Typography
                variant="caption"
                weight="bold"
                color="primary"
                className="text-[10px]"
              >
                {chapterName || "Chapter Test"}
              </Typography>
            </View>
            <View className="h-1.5 bg-surface-secondary rounded-full overflow-hidden">
              <MotiView
                from={{ width: "0%" }}
                animate={{ width: `${progressPercentage}%` }}
                transition={{ type: "timing", duration: 250 }}
                className="h-full bg-primary rounded-full"
              />
            </View>
          </BentoCard>
        </SafeAreaView>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 30 }}
        showsVerticalScrollIndicator={false}
      >
        <MotiView
          key={currentQuestion}
          from={{ opacity: 0, translateX: 15 }}
          animate={{ opacity: 1, translateX: 0 }}
        >
          <BentoCard
            variant="secondary"
            padding="lg"
            className="border border-border-subtle mb-4 bg-white shadow-xs"
          >
            <Typography
              variant="title"
              weight="bold"
              color="primary"
              className="text-base leading-relaxed"
            >
              {currentQ?.question}
            </Typography>

            {Boolean(currentQ?.imageUrl) && (
              <View className="mt-3 rounded-2xl overflow-hidden border border-border-subtle bg-slate-50 items-center justify-center p-2">
                <Image
                  source={{ uri: currentQ.imageUrl }}
                  style={{ width: "100%", height: 180 }}
                  resizeMode="contain"
                  className="rounded-xl"
                />
              </View>
            )}
          </BentoCard>

          <View className="gap-2.5">
            {currentQ?.options?.map((option, index) => {
              const isSelected = currentSelected === index;
              return (
                <TouchableOpacity
                  key={index}
                  onPress={() => handleSelectOption(index)}
                  className={twMerge(
                    clsx(
                      "w-full p-3.5 rounded-2xl flex-row items-center gap-3.5 border transition-colors shadow-xs",
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border-subtle bg-white"
                    )
                  )}
                  activeOpacity={0.75}
                >
                  <View
                    className={twMerge(
                      clsx(
                        "w-8 h-8 rounded-xl items-center justify-center transition-colors",
                        isSelected ? "bg-primary" : "bg-surface-secondary"
                      )
                    )}
                  >
                    <Typography
                      weight="bold"
                      color={isSelected ? "inverse" : "primary"}
                      className="text-xs"
                    >
                      {String.fromCharCode(65 + index)}
                    </Typography>
                  </View>
                  <Typography
                    variant="body"
                    weight={isSelected ? "bold" : "regular"}
                    color="primary"
                    className="flex-1 text-xs leading-relaxed"
                  >
                    {option}
                  </Typography>
                </TouchableOpacity>
              );
            })}
          </View>
        </MotiView>
      </ScrollView>

      <View className="bg-white/95 border-t border-white px-5 py-3 pb-7 shadow-lg">
        <View className="flex-row gap-2.5 mb-3">
          <Button
            variant="glass"
            tone="cobalt"
            size="sm"
            onPress={() =>
              currentQuestion > 0 && setCurrentQuestion((prev) => prev - 1)
            }
            disabled={currentQuestion === 0}
            className="flex-1"
          >
            <ChevronLeft size={14} color="#1C4966" /> Previous
          </Button>

          {currentQuestion < questions.length - 1 ? (
            <Button
              variant="primary"
              tone="cobalt"
              size="sm"
              onPress={() =>
                currentQuestion < questions.length - 1 &&
                setCurrentQuestion((prev) => prev + 1)
              }
              className="flex-1"
            >
              Next <ChevronRight size={14} color="white" />
            </Button>
          ) : (
            <Button
              variant="primary"
              tone="emerald"
              size="sm"
              onPress={handleSubmitConfirm}
              className="flex-1"
            >
              Finish & Submit 🏁
            </Button>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="pt-1"
        >
          <View className="flex-row gap-1.5">
            {questions.map((_, idx) => {
              const isAnswered =
                userAnswers[idx] !== undefined && userAnswers[idx] !== null;
              const isCurrent = idx === currentQuestion;

              return (
                <TouchableOpacity
                  key={idx}
                  onPress={() => setCurrentQuestion(idx)}
                  className={`w-7 h-7 rounded-lg items-center justify-center border ${
                    isCurrent
                      ? "border-primary bg-primary"
                      : isAnswered
                      ? "border-emerald-400 bg-emerald-50"
                      : "border-border-subtle bg-surface-secondary/40"
                  }`}
                >
                  <Typography
                    weight="bold"
                    className={`text-[10px] ${
                      isCurrent
                        ? "text-white"
                        : isAnswered
                        ? "text-emerald-700"
                        : "text-secondary"
                    }`}
                  >
                    {idx + 1}
                  </Typography>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
