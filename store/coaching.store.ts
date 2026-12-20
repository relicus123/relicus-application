import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { useAuthStore } from './auth.store';
import { useNotificationsStore } from './notifications.store';
import { getRedisCache, setRedisCache } from '../lib/redis';
import { recordCrashlyticsError } from '../lib/crashlytics';

export interface Doubt {
  id?: string;
  examType: string;
  title: string;
  description: string;
  status: string;
  createdAt?: string;
  responses: any[];
}

export interface TestAttempt {
  id?: string;
  testId: string;
  testName: string;
  examType: string;
  date?: string;
  score: number;
  maxScore: number;
  accuracy: number;
  rank: number;
  percentile: number;
  timeTaken: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  answers: any[];
  topicAnalysis: any[];
  sectionAnalysis: any[];
}

interface CoachingStore {
  selectedExam: string | null;
  learningStreak: number;
  lastActiveDate: string | null;
  doubts: Doubt[];
  testAttempts: TestAttempt[];
  isLoading: boolean;
  isSyncing: boolean;

  // Cached content
  categories: any[];
  exams: any[];
  subjectsByExam: Record<string, any[]>;
  chaptersBySubject: Record<string, any[]>;
  liveClassesByExam: Record<string, any[]>;
  mockTestsByExam: Record<string, any[]>;
  notesByExam: Record<string, any[]>;
  announcementsByExam: Record<string, any[]>;

  // Course Access & Enrollments
  userEnrollments: Record<string, { status: 'none' | 'pending' | 'active' | 'rejected'; id?: string }>;
  userAllowedCategoryIds: string[];
  studentExceptions: Record<string, any>;
  userWatchedVideoIds: Record<string, boolean>;

  fetchCoachingData: () => Promise<void>;
  toggleVideoWatched: (videoId: string) => Promise<void>;
  fetchCategoriesAndExams: (forceRefresh?: boolean) => Promise<void>;
  fetchExamDashboard: (examId: string, forceRefresh?: boolean) => Promise<void>;
  fetchChapters: (subjectId: string, forceRefresh?: boolean) => Promise<void>;
  setSelectedExam: (exam: string | null) => Promise<void>;
  recordDailyActivity: () => Promise<number>;
  addDoubt: (doubt: Doubt) => Promise<void>;
  addCoachingDoubtResponse: (doubtId: string, message: string) => Promise<void>;
  subscribeToCoachingDoubts: () => () => void;
  addTestAttempt: (attempt: TestAttempt) => Promise<TestAttempt | void>;
  clearTestAttempts: () => Promise<void>;
  hasAttemptedTest: (testId: string) => boolean;
  getLatestTestAttempt: (testId: string) => TestAttempt | undefined;

  fetchUserCategoryAccess: (forceRefresh?: boolean) => Promise<string[]>;
  fetchUserEnrollment: (examId: string, forceRefresh?: boolean) => Promise<'none' | 'pending' | 'active' | 'rejected'>;
  requestCourseEnrollment: (examId: string, studentName?: string, studentEmail?: string) => Promise<{ success: boolean; error?: string }>;
  fetchStudentExceptions: (forceRefresh?: boolean) => Promise<void>;
  getMegaTestAccessStatus: (test: any) => {
    status: 'mock' | 'upcoming' | 'live' | 'completed' | 'missed' | 'exception_granted';
    canAttempt: boolean;
    badgeText: string;
    exception?: any;
  };
  flushOfflineQueue: () => Promise<void>;
  resetUserSpecificData: () => void;
}

// Monotonic request tracking to prevent stale background responses from overwriting newer state
const latestDashboardRequestByExam: Record<string, number> = {};
const latestChapterRequestBySubject: Record<string, number> = {};
let latestCategoriesRequestTime = 0;
let latestCategoryAccessRequestTime = 0;
let latestExceptionsRequestTime = 0;

export const useCoachingStore = create<CoachingStore>()(
  persist(
    (set, get) => ({
      selectedExam: null,
      learningStreak: 0,
      lastActiveDate: null,
      doubts: [],
      testAttempts: [],
      userEnrollments: {},
      userAllowedCategoryIds: [],
      studentExceptions: {},
      userWatchedVideoIds: {},
      isLoading: false,
      isSyncing: false,

      resetUserSpecificData: () => {
        set({
          selectedExam: null,
          learningStreak: 0,
          lastActiveDate: null,
          doubts: [],
          testAttempts: [],
          userEnrollments: {},
          userAllowedCategoryIds: [],
          studentExceptions: {},
          userWatchedVideoIds: {},
        });
      },

      toggleVideoWatched: async (videoId: string) => {
        const currentUser = useAuthStore.getState().currentUser;
        const initiatingUserId = currentUser?.id;

        const { userWatchedVideoIds } = get();
        const currentStatus = Boolean(userWatchedVideoIds[videoId]);
        const newStatus = !currentStatus;

        const updatedMap = {
          ...userWatchedVideoIds,
          [videoId]: newStatus,
        };
        set({ userWatchedVideoIds: updatedMap });

        if (!initiatingUserId) return;

        try {
          if (newStatus) {
            await supabase.from('coaching_user_video_progress').upsert(
              [{ user_id: initiatingUserId, video_id: videoId, watched_at: new Date().toISOString() }],
              { onConflict: 'user_id,video_id' }
            );
          } else {
            await supabase
              .from('coaching_user_video_progress')
              .delete()
              .eq('user_id', initiatingUserId)
              .eq('video_id', videoId);
          }
        } catch (e) {
          console.warn('Video progress update notice:', e);
        }
      },

      hasAttemptedTest: (testId: string) => {
        const { testAttempts } = get();
        return testAttempts.some((a) => String(a.testId) === String(testId));
      },

      getLatestTestAttempt: (testId: string) => {
        const { testAttempts } = get();
        return testAttempts.find((a) => String(a.testId) === String(testId));
      },

      categories: [],
      exams: [],
      subjectsByExam: {},
      chaptersBySubject: {},
      liveClassesByExam: {},
      mockTestsByExam: {},
      notesByExam: {},
      announcementsByExam: {},

      fetchCategoriesAndExams: async (forceRefresh = false) => {
        const reqTime = Date.now();
        latestCategoriesRequestTime = reqTime;

        const { categories, exams } = get();
        const hasCache = categories.length > 0 && exams.length > 0;

        if (hasCache && !forceRefresh) return;

        set({ isLoading: !hasCache, isSyncing: true });

        // 1. Try Upstash Redis cache first if not forceRefresh
        if (!forceRefresh) {
          const cached = await getRedisCache<{ categories: any[]; exams: any[] }>("coaching:categories_and_exams");
          if (latestCategoriesRequestTime !== reqTime) return;
          if (cached?.categories?.length && cached?.exams?.length) {
            set({
              categories: cached.categories,
              exams: cached.exams,
              isLoading: false,
              isSyncing: false,
            });
            return;
          }
        }

        try {
          const [catsRes, examsRes] = await Promise.all([
            supabase.from('coaching_exam_categories').select('*').order('sequence_number', { ascending: true }),
            supabase.from('coaching_exams').select('*'),
          ]);

          // Monotonic Request Guard: Discard if newer category request was initiated
          if (latestCategoriesRequestTime !== reqTime) return;

          if (!catsRes.error && catsRes.data) {
            // Filter out any corrupted test categories client-side as safety guard
            const validCats = catsRes.data.filter((c: any) => c.id !== 'dfssdf' && c.id !== 'sdfa');
            set({ categories: validCats });
            if (!examsRes.error && examsRes.data) {
              set({ exams: examsRes.data });
              // Cache in Upstash Redis for 1 hour
              setRedisCache("coaching:categories_and_exams", { categories: validCats, exams: examsRes.data }, 3600);
            }
          }
        } catch (err) {
          console.error('Error fetching categories & exams:', err);
        } finally {
          if (latestCategoriesRequestTime === reqTime) {
            set({ isLoading: false, isSyncing: false });
          }
        }
      },

      fetchExamDashboard: async (examId: string, forceRefresh = false) => {
        const reqId = Date.now();
        latestDashboardRequestByExam[examId] = reqId;

        const { subjectsByExam } = get();
        const hasCache = !!subjectsByExam[examId] && subjectsByExam[examId].length > 0;

        if (hasCache && !forceRefresh) return;

        set({ isSyncing: true });

        try {
          const [examRes, subjectsRes, liveRes, testsRes, announcementsRes] = await Promise.all([
            supabase.from('coaching_exams').select('*').eq('id', examId).maybeSingle(),
            supabase.from('coaching_subjects').select('*').eq('exam_id', examId),
            supabase.from('coaching_live_classes').select('*').eq('exam_id', examId),
            supabase.from('coaching_mock_tests').select('*, questions:coaching_mock_questions(id)').eq('exam_id', examId),
            supabase.from('coaching_announcements').select('*').eq('exam_id', examId).order('created_at', { ascending: false }),
          ]);

          // Race condition guard: discard if a newer request for this exam was initiated
          if (latestDashboardRequestByExam[examId] !== reqId) return;

          if (examRes.data) {
            set((state) => ({
              exams: state.exams.some((e) => e.id === examId)
                ? state.exams.map((e) => (e.id === examId ? { ...e, ...examRes.data } : e))
                : [...state.exams, examRes.data],
            }));
          }

          if (subjectsRes.data) {
            const sortedSubjects = [...(subjectsRes.data || [])].sort(
              (a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0)
            );
            set((state) => ({
              subjectsByExam: {
                ...state.subjectsByExam,
                [examId]: sortedSubjects,
              },
            }));
          }

          if (liveRes.data) {
            set((state) => ({
              liveClassesByExam: {
                ...state.liveClassesByExam,
                [examId]: liveRes.data || [],
              },
            }));
          }

          if (announcementsRes.data) {
            set((state) => ({
              announcementsByExam: {
                ...state.announcementsByExam,
                [examId]: announcementsRes.data || [],
              },
            }));
          }

          if (testsRes.data) {
            const mappedTests = (testsRes.data || []).map((t: any) => ({
              ...t,
              questions_count: t.questions ? t.questions.length : (t.questions_count || 0),
            }));
            set((state) => ({
              mockTestsByExam: {
                ...state.mockTestsByExam,
                [examId]: mappedTests,
              },
            }));
          }

          // Fetch notes asynchronously in parallel without blocking main dashboard render
          const subjectIds = (subjectsRes.data || []).map((s: any) => s.id);
          if (subjectIds.length > 0) {
            (async () => {
              try {
                const { data: examChapters } = await supabase
                  .from('coaching_chapters')
                  .select('id')
                  .in('subject_id', subjectIds);

                if (latestDashboardRequestByExam[examId] !== reqId) return;
                const chapterIds = (examChapters || []).map((c: any) => c.id);
                if (chapterIds.length > 0) {
                  const { data: examNotes } = await supabase
                    .from('coaching_notes')
                    .select('*, chapter:coaching_chapters(name, subject_id)')
                    .in('chapter_id', chapterIds);

                  if (latestDashboardRequestByExam[examId] !== reqId) return;

                  if (examNotes) {
                    set((state) => ({
                      notesByExam: {
                        ...state.notesByExam,
                        [examId]: examNotes,
                      },
                    }));
                  }
                } else {
                  set((state) => ({
                    notesByExam: {
                      ...state.notesByExam,
                      [examId]: [],
                    },
                  }));
                }
              } catch (err) {
                console.warn('Exam notes fetch notice:', err);
              }
            })();
          } else {
            set((state) => ({
              notesByExam: {
                ...state.notesByExam,
                [examId]: [],
              },
            }));
          }
        } catch (err) {
          console.error('Error fetching exam dashboard:', err);
        } finally {
          if (latestDashboardRequestByExam[examId] === reqId) {
            set({ isSyncing: false });
          }
        }
      },

      fetchChapters: async (subjectId: string, forceRefresh = false) => {
        const reqId = Date.now();
        latestChapterRequestBySubject[subjectId] = reqId;

        const { chaptersBySubject } = get();
        if (chaptersBySubject[subjectId] !== undefined && !forceRefresh) return;

        try {
          const { data, error } = await supabase
            .from('coaching_chapters')
            .select('*, videos:coaching_videos(*), notes:coaching_notes(*), practiceQuestions:coaching_practice_questions(id)')
            .eq('subject_id', subjectId);

          if (latestChapterRequestBySubject[subjectId] !== reqId) return;

          if (!error && data) {
            const chapterIds = data.map((c: any) => c.id).filter(Boolean);
            let topicsByChapter: Record<string, any[]> = {};
            let testsByChapter: Record<string, any[]> = {};

            if (chapterIds.length > 0) {
              const [topicsRes, testsRes] = await Promise.allSettled([
                supabase
                  .from('coaching_topics')
                  .select('*')
                  .in('chapter_id', chapterIds),
                supabase
                  .from('coaching_mock_tests')
                  .select('*, questions:coaching_mock_questions(id)')
                  .in('chapter_id', chapterIds),
              ]);

              if (latestChapterRequestBySubject[subjectId] !== reqId) return;

              if (topicsRes.status === 'fulfilled' && !topicsRes.value.error && topicsRes.value.data) {
                topicsRes.value.data.forEach((t: any) => {
                  const key = String(t.chapter_id);
                  if (!topicsByChapter[key]) topicsByChapter[key] = [];
                  topicsByChapter[key].push(t);
                });
              }

              if (testsRes.status === 'fulfilled' && !testsRes.value.error && testsRes.value.data) {
                testsRes.value.data.forEach((mt: any) => {
                  const key = String(mt.chapter_id);
                  if (!testsByChapter[key]) testsByChapter[key] = [];
                  testsByChapter[key].push({
                    ...mt,
                    questions_count: mt.questions ? mt.questions.length : (mt.questions_count || 0),
                  });
                });
              }
            }

            const sortByOrder = (arr: any[]) =>
              [...(arr || [])].sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0));

            const sortedChapters = sortByOrder(data).map((ch: any) => ({
              ...ch,
              videos: sortByOrder(ch.videos || []),
              notes: sortByOrder(ch.notes || []),
              topics: sortByOrder(topicsByChapter[String(ch.id)] || []),
              chapterTests: sortByOrder(testsByChapter[String(ch.id)] || []),
            }));

            set((state) => ({
              chaptersBySubject: {
                ...state.chaptersBySubject,
                [subjectId]: sortedChapters,
              },
            }));
          }
        } catch (err) {
          console.error('Error fetching chapters:', err);
        }
      },

      fetchCoachingData: async () => {
        try {
          const currentUser = useAuthStore.getState().currentUser;
          if (!currentUser?.id) return;
          const initiatingUserId = currentUser.id;

          const [
            { data: profile },
            { data: doubtsData },
            { data: testsData },
          ] = await Promise.all([
            supabase.from('coaching_profiles').select('*').eq('user_id', initiatingUserId).maybeSingle(),
            supabase.from('coaching_doubts').select('*').eq('user_id', initiatingUserId).order('created_at', { ascending: false }),
            supabase.from('coaching_test_attempts').select('*').eq('user_id', initiatingUserId).order('created_at', { ascending: false }),
          ]);

          // User-ID Guard: Discard response if user logged out or switched during fetch
          if (useAuthStore.getState().currentUser?.id !== initiatingUserId) {
            return;
          }

          if (profile) {
            let streakVal = profile.learning_streak ?? profile.study_streak ?? profile.streak_count ?? 1;
            if (profile.updated_at) {
              try {
                const lastActiveDay = new Date(profile.updated_at).toISOString().split('T')[0];
                const todayDay = new Date().toISOString().split('T')[0];
                const diffDays = Math.round((new Date(todayDay).getTime() - new Date(lastActiveDay).getTime()) / (1000 * 60 * 60 * 24));
                if (diffDays > 1) {
                  streakVal = 1;
                }
              } catch (_) { }
            }
            set({
              selectedExam: profile.selected_exam || profile.selected_exam_id || profile.target_exam || null,
              learningStreak: streakVal,
            });
          } else {
            set({
              selectedExam: null,
              learningStreak: 1,
            });
          }

          if (doubtsData) {
            set({
              doubts: doubtsData.map((d) => ({
                id: d.id,
                examType: d.exam_type,
                title: d.title,
                description: d.description,
                status: d.status,
                createdAt: d.created_at,
                responses: d.responses || [],
              })),
            });
          }

          if (testsData) {
            set({
              testAttempts: testsData.map((t) => ({
                id: t.id,
                testId: t.test_id,
                testName: t.test_name,
                examType: t.exam_type,
                date: t.created_at,
                score: t.score,
                maxScore: t.max_score,
                accuracy: t.accuracy,
                rank: t.rank,
                percentile: t.percentile,
                timeTaken: t.time_taken,
                correctCount: t.correct_count,
                incorrectCount: t.incorrect_count,
                unattemptedCount: t.unattempted_count,
                answers: t.answers || [],
                topicAnalysis: t.topic_analysis || [],
                sectionAnalysis: t.section_analysis || [],
              })),
            });
          }
          // Fetch user watched video progress
          try {
            const { data: watchedData } = await supabase
              .from('coaching_user_video_progress')
              .select('video_id')
              .eq('user_id', initiatingUserId);

            if (useAuthStore.getState().currentUser?.id === initiatingUserId && watchedData) {
              const watchedMap: Record<string, boolean> = {};
              watchedData.forEach((w: any) => {
                if (w.video_id) watchedMap[w.video_id] = true;
              });
              set({ userWatchedVideoIds: watchedMap });
            }
          } catch (_) {}

          if (useAuthStore.getState().currentUser?.id === initiatingUserId) {
            get().fetchUserCategoryAccess();
            get().flushOfflineQueue();
          }
        } catch (e) {
          console.error(e);
        }
      },

      setSelectedExam: async (exam) => {
        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser?.id) return;
        const initiatingUserId = currentUser.id;

        if (useAuthStore.getState().currentUser?.id !== initiatingUserId) return;
        set({ selectedExam: exam });
        try {
          const { error } = await supabase.from('coaching_profiles').upsert(
            [
              {
                user_id: initiatingUserId,
                selected_exam: exam,
                selected_exam_id: exam,
                target_exam: exam,
                learning_streak: get().learningStreak,
                study_streak: get().learningStreak,
                streak_count: get().learningStreak,
                updated_at: new Date().toISOString(),
              },
            ],
            { onConflict: 'user_id' }
          );

          if (error?.code === '42703') {
            // Schema fallback when coaching_profiles still uses legacy column set
            await supabase.from('coaching_profiles').upsert(
              [
                {
                  user_id: initiatingUserId,
                  selected_exam_id: exam,
                  study_streak: get().learningStreak,
                  updated_at: new Date().toISOString(),
                },
              ],
              { onConflict: 'user_id' }
            );
          } else if (error) {
            recordCrashlyticsError(new Error(error.message), 'coaching_set_selected_exam');
          }
        } catch (e) {
          console.warn('Coaching profile upsert notice:', e);
          recordCrashlyticsError(e, 'coaching_set_selected_exam_exception');
        }
      },

      recordDailyActivity: async () => {
        const currentUser = useAuthStore.getState().currentUser;
        const initiatingUserId = currentUser?.id;

        const todayStr = new Date().toISOString().split('T')[0];
        const { lastActiveDate, learningStreak } = get();

        let newStreak = 1;
        if (!lastActiveDate) {
          newStreak = 1;
        } else if (lastActiveDate === todayStr) {
          newStreak = Math.max(1, learningStreak || 1);
        } else {
          try {
            const lastDate = new Date(lastActiveDate);
            const today = new Date(todayStr);
            const diffDays = Math.round((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
            if (diffDays === 1) {
              newStreak = (learningStreak || 0) + 1;
            } else {
              newStreak = 1;
            }
          } catch (_) {
            newStreak = 1;
          }
        }

        // Only update local state if user is still the same
        if (initiatingUserId && useAuthStore.getState().currentUser?.id !== initiatingUserId) {
          return newStreak;
        }

        set({ learningStreak: newStreak, lastActiveDate: todayStr });

        if (initiatingUserId) {
          try {
            const { data: rpcStreak, error: rpcError } = await supabase.rpc('record_coaching_activity', {
              p_user_id: initiatingUserId,
              p_exam: get().selectedExam,
            });

            if (!rpcError && typeof rpcStreak === 'number') {
              newStreak = rpcStreak;
              set({ learningStreak: newStreak, lastActiveDate: todayStr });
            } else {
              const { error: upsertErr } = await supabase.from('coaching_profiles').upsert(
                [
                  {
                    user_id: initiatingUserId,
                    learning_streak: newStreak,
                    study_streak: newStreak,
                    streak_count: newStreak,
                    updated_at: new Date().toISOString(),
                  },
                ],
                { onConflict: 'user_id' }
              );

              if (upsertErr?.code === '42703') {
                await supabase.from('coaching_profiles').upsert(
                  [
                    {
                      user_id: initiatingUserId,
                      study_streak: newStreak,
                      updated_at: new Date().toISOString(),
                    },
                  ],
                  { onConflict: 'user_id' }
                );
              } else if (upsertErr) {
                recordCrashlyticsError(new Error(upsertErr.message), 'coaching_streak_upsert');
              }
            }
          } catch (e) {
            console.warn('Coaching streak sync notice:', e);
          }
        }
        return newStreak;
      },

      addDoubt: async (doubt) => {
        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser?.id) return;
        const initiatingUserId = currentUser.id;

        try {
          // Pre-emptively ensure user exists in public.users in case legacy foreign key constraint is active
          try {
            await supabase.from("users").upsert([
              {
                id: initiatingUserId,
                email: currentUser.email,
                username: currentUser.username,
                phone: currentUser.phone || "",
              },
            ], { onConflict: "id" });
          } catch { }

          const payload: any = {
            user_id: initiatingUserId,
            exam_type: doubt.examType,
            title: doubt.title,
            description: doubt.description,
            question: doubt.description || doubt.title,
            user_email: currentUser.email,
            user_name: currentUser.username,
            status: doubt.status || "open",
            responses: doubt.responses || [],
          };

          const { data, error } = await supabase
            .from('coaching_doubts')
            .insert([payload])
            .select()
            .single();

          if (error) throw error;

          // User-ID Guard: Discard state update if user logged out or switched during async insert
          if (useAuthStore.getState().currentUser?.id !== initiatingUserId) {
            return;
          }

          const newDoubt: Doubt = {
            id: data.id,
            examType: data.exam_type,
            title: data.title,
            description: data.description || data.question,
            status: data.status,
            createdAt: data.created_at,
            responses: data.responses || [],
          };

          set((state) => ({ doubts: [newDoubt, ...state.doubts] }));
        } catch (e: any) {
          console.warn("Doubt remote sync failed, enqueueing offline:", e);
          try {
            const queueRaw = await AsyncStorage.getItem("coaching_offline_queue").catch(() => null);
            const queue = queueRaw ? JSON.parse(queueRaw) : [];
            queue.push({
              type: "doubt",
              payload: {
                user_id: initiatingUserId,
                exam_type: doubt.examType,
                title: doubt.title,
                description: doubt.description,
                question: doubt.description || doubt.title,
                user_email: currentUser.email,
                user_name: currentUser.username,
                status: "open",
                responses: [],
              },
            });
            await AsyncStorage.setItem("coaching_offline_queue", JSON.stringify(queue));
          } catch (_) {}

          const localDoubt: Doubt = {
            id: `offline-${Date.now()}`,
            examType: doubt.examType,
            title: doubt.title,
            description: doubt.description,
            status: "open",
            createdAt: new Date().toISOString(),
            responses: [],
          };
          set((state) => ({ doubts: [localDoubt, ...state.doubts] }));
        }
      },

      addCoachingDoubtResponse: async (doubtId, message) => {
        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser?.id || !message.trim()) return;

        try {
          const { data: doubtData } = await supabase
            .from("coaching_doubts")
            .select("responses")
            .eq("id", doubtId)
            .single();

          const existingResponses = Array.isArray(doubtData?.responses) ? doubtData.responses : [];
          const updatedResponses = [
            ...existingResponses,
            {
              author: currentUser.username || currentUser.email?.split("@")[0] || "Student",
              message: message.trim(),
              createdAt: new Date().toISOString(),
            },
          ];

          const { error } = await supabase
            .from("coaching_doubts")
            .update({
              responses: updatedResponses,
              status: "open",
            })
            .eq("id", doubtId);

          if (error) throw error;

          set((state) => ({
            doubts: state.doubts.map((d) =>
              d.id === doubtId
                ? { ...d, status: "open", responses: updatedResponses }
                : d
            ),
          }));
        } catch (err) {
          console.error("Failed to post coaching doubt response:", err);
          throw err;
        }
      },

      subscribeToCoachingDoubts: () => {
        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser?.id) return () => {};

        const channel = supabase
          .channel(`student_coaching_doubts_${currentUser.id}`)
          .on(
            "postgres_changes",
            { event: "UPDATE", schema: "public", table: "coaching_doubts" },
            (payload: any) => {
              const updatedDoubt = payload.new;
              if (updatedDoubt && updatedDoubt.user_id === currentUser.id) {
                const responses = Array.isArray(updatedDoubt.responses) ? updatedDoubt.responses : [];
                const lastResp = responses[responses.length - 1];
                if (lastResp) {
                  const author = lastResp.author || "";
                  if (author.includes("Mentor") || author.includes("Admin") || author.includes("Faculty") || author.includes("Relicus")) {
                    useNotificationsStore.getState().addNotification({
                      type: "message",
                      title: "🎓 Faculty Mentor Replied to Your Doubt",
                      message: `Mentor ${author}: "${(lastResp.message || "").substring(0, 60)}..."`,
                    });
                  }
                }
                get().fetchCoachingData();
              }
            }
          )
          .subscribe();

        return () => {
          supabase.removeChannel(channel);
        };
      },

      flushOfflineQueue: async () => {
        try {
          const queueRaw = await AsyncStorage.getItem("coaching_offline_queue");
          if (!queueRaw) return;
          const queue = JSON.parse(queueRaw);
          if (!Array.isArray(queue) || queue.length === 0) return;

          const remainingQueue = [];
          for (const item of queue) {
            try {
              if (item.type === "doubt") {
                await supabase.from("coaching_doubts").insert([item.payload]);
              } else if (item.type === "test_attempt") {
                await supabase.from("coaching_test_attempts").insert([item.payload]);
              }
            } catch (err) {
              remainingQueue.push(item);
            }
          }

          if (remainingQueue.length > 0) {
            await AsyncStorage.setItem("coaching_offline_queue", JSON.stringify(remainingQueue));
          } else {
            await AsyncStorage.removeItem("coaching_offline_queue");
          }
        } catch (err) {
          console.warn("Error flushing offline coaching queue:", err);
        }
      },

      addTestAttempt: async (attempt) => {
        const currentUser = useAuthStore.getState().currentUser;
        const initiatingUserId = currentUser?.id;

        const localId = attempt.id || `attempt-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
        const localDate = attempt.date || new Date().toISOString();

        const newAttempt: TestAttempt = {
          id: localId,
          testId: attempt.testId,
          testName: attempt.testName,
          examType: attempt.examType,
          date: localDate,
          score: attempt.score,
          maxScore: attempt.maxScore ?? (attempt as any).max_score ?? 100,
          accuracy: attempt.accuracy,
          rank: attempt.rank || 1,
          percentile: attempt.percentile || attempt.accuracy || 100,
          timeTaken: attempt.timeTaken,
          correctCount: attempt.correctCount,
          incorrectCount: attempt.incorrectCount,
          unattemptedCount: attempt.unattemptedCount,
          answers: attempt.answers || [],
          topicAnalysis: attempt.topicAnalysis || [],
          sectionAnalysis: attempt.sectionAnalysis || [],
        };

        // Instantly add to local state and cache
        set((state) => ({ testAttempts: [newAttempt, ...state.testAttempts] }));

        // Reward test completion with streak progress!
        await get().recordDailyActivity();

        if (!initiatingUserId) return newAttempt;

        try {
          // Prefer authoritative server-side scoring RPC when available
          let data: any = null;
          let error: any = null;

          const rpcRes = await supabase.rpc('submit_coaching_test_attempt', {
            p_test_id: attempt.testId,
            p_test_name: attempt.testName,
            p_exam_type: attempt.examType,
            p_time_taken: attempt.timeTaken,
            p_answers: attempt.answers || [],
          });

          if (!rpcRes.error && rpcRes.data) {
            data = rpcRes.data;
          } else {
            // Fallback to direct insert (also protected by BEFORE INSERT trigger when deployed)
            const insertRes = await supabase
              .from('coaching_test_attempts')
              .insert([
                {
                  user_id: initiatingUserId,
                  test_id: attempt.testId,
                  test_name: attempt.testName,
                  exam_type: attempt.examType,
                  score: attempt.score,
                  max_score: attempt.maxScore ?? (attempt as any).max_score ?? 100,
                  accuracy: attempt.accuracy,
                  rank: attempt.rank,
                  percentile: attempt.percentile,
                  time_taken: attempt.timeTaken,
                  correct_count: attempt.correctCount,
                  incorrect_count: attempt.incorrectCount,
                  unattempted_count: attempt.unattemptedCount,
                  answers: attempt.answers,
                  topic_analysis: attempt.topicAnalysis,
                  section_analysis: attempt.sectionAnalysis,
                },
              ])
              .select()
              .single();
            data = insertRes.data;
            error = insertRes.error;
          }

          // User-ID Guard: Discard state update if user logged out or switched during async insert
          if (useAuthStore.getState().currentUser?.id !== initiatingUserId) {
            return;
          }

          if (!error && data?.id) {
            const verifiedAttempt: TestAttempt = {
              ...newAttempt,
              id: data.id,
              date: data.created_at || localDate,
              score: Number(data.score ?? newAttempt.score),
              maxScore: Number(data.max_score ?? newAttempt.maxScore),
              accuracy: Number(data.accuracy ?? newAttempt.accuracy),
              rank: Number(data.rank ?? newAttempt.rank),
              percentile: Number(data.percentile ?? newAttempt.percentile),
              correctCount: Number(data.correct_count ?? newAttempt.correctCount),
              incorrectCount: Number(data.incorrect_count ?? newAttempt.incorrectCount),
              unattemptedCount: Number(data.unattempted_count ?? newAttempt.unattemptedCount),
              answers: Array.isArray(data.answers) ? data.answers : newAttempt.answers,
            };

            set((state) => ({
              testAttempts: state.testAttempts.map((t) =>
                t.id === localId ? verifiedAttempt : t
              ),
            }));
            return verifiedAttempt;
          }
        } catch (e) {
          console.warn('Coaching test attempt remote sync notice:', e);
        }
        return newAttempt;
      },

      fetchUserCategoryAccess: async (forceRefresh = false) => {
        const { userAllowedCategoryIds } = get();
        if (userAllowedCategoryIds.length > 0 && !forceRefresh) {
          return userAllowedCategoryIds;
        }

        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser?.id) {
          set({ userAllowedCategoryIds: [] });
          return [];
        }
        const initiatingUserId = currentUser.id;

        try {
          const { data, error } = await supabase
            .from('coaching_category_access')
            .select('category_id, status')
            .eq('user_id', initiatingUserId)
            .eq('status', 'active');

          // User-ID Guard: Discard if user changed/logged out while request was in-flight
          if (useAuthStore.getState().currentUser?.id !== initiatingUserId) {
            return [];
          }

          if (!error && data) {
            const catIds = data.map((d: any) => String(d.category_id));
            set({ userAllowedCategoryIds: catIds });
            return catIds;
          }
          return [];
        } catch (e) {
          console.warn('Error fetching user category access:', e);
          return [];
        }
      },

      fetchUserEnrollment: async (examId: string, forceRefresh = false) => {
        const { userEnrollments } = get();
        if (userEnrollments[examId] && !forceRefresh) {
          return userEnrollments[examId].status;
        }

        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser?.id || !examId) return 'none';
        const initiatingUserId = currentUser.id;

        try {
          const { data, error } = await supabase
            .from('coaching_enrollments')
            .select('id, status')
            .eq('user_id', initiatingUserId)
            .eq('exam_id', examId)
            .maybeSingle();

          // User-ID Guard: Discard if user changed/logged out while request was in-flight
          if (useAuthStore.getState().currentUser?.id !== initiatingUserId) {
            return 'none';
          }

          if (error && error.code !== 'PGRST116') {
            console.warn('Enrollment fetch notice:', error);
          }

          const status = (data?.status as 'none' | 'pending' | 'active' | 'rejected') || 'none';
          set((state) => ({
            userEnrollments: {
              ...state.userEnrollments,
              [examId]: { status, id: data?.id },
            },
          }));
          return status;
        } catch (err) {
          console.warn('Error fetching enrollment:', err);
          return 'none';
        }
      },

      requestCourseEnrollment: async (examId: string, studentName?: string, studentEmail?: string) => {
        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser?.id || !examId) {
          return { success: false, error: 'User not logged in' };
        }
        const initiatingUserId = currentUser.id;

        const name = studentName || currentUser.username || currentUser.email?.split('@')[0] || 'Student';
        const email = studentEmail || currentUser.email || '';

        try {
          const { data: existing } = await supabase
            .from('coaching_enrollments')
            .select('*')
            .eq('user_id', initiatingUserId)
            .eq('exam_id', examId)
            .maybeSingle();

          // User-ID Guard
          if (useAuthStore.getState().currentUser?.id !== initiatingUserId) {
            return { success: false, error: 'User session changed' };
          }

          if (existing) {
            set((state) => ({
              userEnrollments: {
                ...state.userEnrollments,
                [examId]: { status: existing.status, id: existing.id },
              },
            }));
            return { success: true };
          }

          const { data, error } = await supabase
            .from('coaching_enrollments')
            .insert([
              {
                user_id: initiatingUserId,
                exam_id: examId,
                student_name: name,
                student_email: email,
                status: 'pending',
                requested_at: new Date().toISOString(),
              },
            ])
            .select()
            .single();

          // User-ID Guard
          if (useAuthStore.getState().currentUser?.id !== initiatingUserId) {
            return { success: false, error: 'User session changed' };
          }

          if (error) throw error;

          set((state) => ({
            userEnrollments: {
              ...state.userEnrollments,
              [examId]: { status: 'pending', id: data?.id },
            },
          }));

          return { success: true };
        } catch (err: any) {
          console.error('Failed to request course access:', err);
          return { success: false, error: err.message || 'Failed to submit request' };
        }
      },

      fetchStudentExceptions: async (forceRefresh = false) => {
        const { studentExceptions } = get();
        if (Object.keys(studentExceptions).length > 0 && !forceRefresh) return;

        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser?.id) return;
        const initiatingUserId = currentUser.id;

        try {
          const { data, error } = await supabase
            .from('coaching_test_exceptions')
            .select('*')
            .eq('user_id', initiatingUserId)
            .eq('is_active', true);

          // User-ID Guard: Discard if user changed/logged out while request was in-flight
          if (useAuthStore.getState().currentUser?.id !== initiatingUserId) {
            return;
          }

          if (!error && data) {
            const exceptionsMap: Record<string, any> = {};
            data.forEach((item: any) => {
              if (new Date(item.valid_until).getTime() > Date.now()) {
                exceptionsMap[item.mock_test_id] = item;
              }
            });
            set({ studentExceptions: exceptionsMap });
          }
        } catch (e) {
          console.warn('Error fetching test exceptions:', e);
        }
      },

      getMegaTestAccessStatus: (test: any) => {
        const isMega = test.test_type === 'mega' || (test.attempt_type === 'once' && (test.scheduled_date || test.scheduled_start_time));
        if (!isMega) {
          return {
            status: 'mock',
            canAttempt: true,
            badgeText: 'Mock Test (Multiple Attempts)',
          };
        }

        const { hasAttemptedTest, studentExceptions } = get();
        const attempted = hasAttemptedTest(test.id);

        if (attempted) {
          return {
            status: 'completed',
            canAttempt: false,
            badgeText: 'Attempted (Score Saved)',
          };
        }

        // Check if student has an active exception from admin
        const exception = studentExceptions[test.id];
        if (exception && new Date(exception.valid_until).getTime() > Date.now()) {
          return {
            status: 'exception_granted',
            canAttempt: true,
            badgeText: '⭐ Special Permission Granted',
            exception,
          };
        }

        // If no scheduled date is set, treat as open
        if (!test.scheduled_date) {
          return {
            status: 'live',
            canAttempt: true,
            badgeText: 'Mega Test (1 Attempt Only)',
          };
        }

        // Helper to robustly parse both 12-hour AM/PM (e.g. "10:00 AM", "01:30 PM") and 24-hour (e.g. "13:30") on Hermes
        const parseScheduledDateTime = (dateStr: string, timeStr?: string, defaultHour = 0, defaultMin = 0): Date => {
          const parts = (dateStr || '').split('-');
          const year = parseInt(parts[0], 10) || new Date().getFullYear();
          const month = (parseInt(parts[1], 10) || 1) - 1;
          const day = parseInt(parts[2], 10) || 1;

          let hours = defaultHour;
          let minutes = defaultMin;

          if (timeStr && timeStr.trim()) {
            const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
            if (match) {
              let h = parseInt(match[1], 10);
              const m = parseInt(match[2], 10);
              const meridiem = match[4]?.toUpperCase();

              if (meridiem === 'PM' && h < 12) h += 12;
              if (meridiem === 'AM' && h === 12) h = 0;

              hours = h;
              minutes = m;
            }
          }

          return new Date(year, month, day, hours, minutes, defaultHour === 23 ? 59 : 0);
        };

        // Compute schedule window
        const now = new Date();
        const datePart = test.scheduled_date; // YYYY-MM-DD
        const startTime = parseScheduledDateTime(datePart, test.scheduled_start_time, 0, 0);
        const endTime = parseScheduledDateTime(datePart, test.scheduled_end_time, 23, 59);

        if (now.getTime() < startTime.getTime()) {
          return {
            status: 'upcoming',
            canAttempt: false,
            badgeText: `Starts on ${test.scheduled_date} at ${test.scheduled_start_time || 'scheduled time'}`,
          };
        }

        if (now.getTime() > endTime.getTime()) {
          return {
            status: 'missed',
            canAttempt: false,
            badgeText: 'Test Window Closed (Missed)',
          };
        }

        return {
          status: 'live',
          canAttempt: true,
          badgeText: '🔴 LIVE NOW - Mega Test',
        };
      },

      clearTestAttempts: async () => {
        const currentUser = useAuthStore.getState().currentUser;
        const initiatingUserId = currentUser?.id;
        if (!initiatingUserId) return;

        try {
          await supabase.from('coaching_test_attempts').delete().eq('user_id', initiatingUserId);
        } catch (e) {
          console.error('Error clearing test attempts in db:', e);
        }

        // User-ID Guard: Discard if user logged out or session changed
        if (useAuthStore.getState().currentUser?.id !== initiatingUserId) {
          return;
        }

        set({ testAttempts: [] });
      },
    }),
    {
      name: 'relicus-coaching-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        selectedExam: state.selectedExam,
        learningStreak: state.learningStreak,
        lastActiveDate: state.lastActiveDate,
        userAllowedCategoryIds: state.userAllowedCategoryIds,
        userEnrollments: state.userEnrollments,
        userWatchedVideoIds: state.userWatchedVideoIds,
        categories: state.categories,
        exams: state.exams,
        subjectsByExam: state.subjectsByExam,
        chaptersBySubject: state.chaptersBySubject,
        liveClassesByExam: state.liveClassesByExam,
        mockTestsByExam: state.mockTestsByExam,
        notesByExam: state.notesByExam,
        announcementsByExam: state.announcementsByExam,
      }),
    }
  )
);
