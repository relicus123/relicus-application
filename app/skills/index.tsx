import React, { useState, useMemo, useCallback } from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
  Alert,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { LinearGradient } from "expo-linear-gradient";
import { MotiView } from "moti";
import {
  ArrowLeft,
  Flame,
  Award,
  BookOpen,
  Star,
  Clock,
  Users,
  Activity,
  Download,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Typography } from "../../components/Typography";
import { BentoCard } from "../../components/BentoCard";
import { Button } from "../../components/Button";
import { useSkillsStore } from "../../store/skills.store";
import { useAuthStore } from "../../store/auth.store";

export default function SkillEnhancementLanding() {
  const router = useRouter();
  const store = useSkillsStore();
  const authStore = useAuthStore();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [refreshing, setRefreshing] = useState(false);

  const userId = authStore.currentUser?.id;

  useFocusEffect(
    useCallback(() => {
      store.fetchCourses();
      store.fetchCertificateRequests();
      store.incrementStreak();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await store.fetchCourses(true);
    await store.fetchCertificateRequests(true);
    setRefreshing(false);
  };

  const categories = useMemo(() => {
    const cats = new Set(store.courses.map((c) => c.category));
    return ["All", ...Array.from(cats)];
  }, [store.courses]);

  const filteredCourses = useMemo(() => {
    return store.courses.filter(
      (c) => selectedCategory === "All" || c.category === selectedCategory
    );
  }, [selectedCategory, store.courses]);

  const enrolledCourses = useMemo(() => {
    const userEnrolledIds = userId ? store.enrolledCourseIds[userId] || [] : [];
    return store.courses.filter((c) => userEnrolledIds.includes(c.id));
  }, [store.enrolledCourseIds, store.courses, userId]);

  const earnedCertificates = useMemo(() => {
    return userId ? store.certificates[userId] || [] : [];
  }, [store.certificates, userId]);

  const handleBack = () => {
    router.replace("/(tabs)/home");
  };

  const handleEnroll = (courseId: string) => {
    store.enrollInCourse(courseId);
    Alert.alert("Enrolled", "Successfully enrolled in course!");
  };

  const handleOpenCourse = (courseId: string) => {
    store.selectCourse(courseId);
    router.push({
      pathname: "/skills/course-dashboard" as any,
      params: { courseId },
    });
  };

  const handleDownloadCertificate = async (cert: any) => {
    try {
      const html = `
        <html>
          <body style="padding: 40px; font-family: sans-serif; text-align: center; border: 15px solid #1E293B; box-sizing: border-box; min-height: 90vh;">
            <div style="margin-top: 50px;">
              <h1 style="color: #1E293B; font-size: 50px;">Certificate of Completion</h1>
              <p style="font-size: 24px; margin-top: 40px;">This is to certify that</p>
              <h2 style="font-size: 40px; color: #3B4981; margin-top: 20px; text-decoration: underline;">${cert.recipientName}</h2>
              <p style="font-size: 24px; margin-top: 20px;">has successfully completed the course</p>
              <h2 style="font-size: 40px; color: #D97706; margin-top: 20px;">${cert.courseTitle}</h2>
              <p style="font-size: 20px; margin-top: 80px;">Issued on: ${new Date(cert.date).toLocaleDateString()}</p>
              <p style="font-size: 20px; margin-top: 10px; color: gray;">Credential ID: ${cert.id}</p>
            </div>
          </body>
        </html>
      `;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (error) {
      console.error("Error generating certificate", error);
      Alert.alert("Error", "Failed to download certificate.");
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFF" }}>
      {/* Base Luminous Backdrop Header */}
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
                  fontSize: 10,
                  fontWeight: "700",
                  color: "#64748B",
                  letterSpacing: 0.8,
                  textTransform: "uppercase",
                  marginBottom: 1,
                }}
              >
                Relicus Skills Academy
              </Typography>
              <Typography
                style={{
                  fontSize: 20,
                  fontWeight: "900",
                  color: "#1E293B",
                  letterSpacing: -0.3,
                }}
              >
                Skill Enhancement
              </Typography>
            </View>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                backgroundColor: "#FEF3C7",
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: "#FCD34D",
              }}
            >
              <Flame size={15} color="#D97706" fill="#D97706" />
              <Typography
                style={{ fontSize: 12, fontWeight: "800", color: "#92400E" }}
              >
                {(userId ? store.streakCount[userId] : 0) || 1} Days
              </Typography>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      {/* Main Glossy Pill Segmented Controller */}
      <View style={{ paddingHorizontal: 18, marginVertical: 6 }}>
        <View
          style={{
            flexDirection: "row",
            backgroundColor: "rgba(255, 255, 255, 0.95)",
            borderRadius: 20,
            padding: 4,
            borderWidth: 1,
            borderColor: "rgba(226, 232, 240, 0.9)",
            shadowColor: "#0F172A",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.05,
            shadowRadius: 10,
            elevation: 2,
          }}
        >
          {[
            { id: "catalog", label: "Catalog" },
            { id: "my-courses", label: "My Learning" },
            { id: "certificates", label: "Certificates" },
            { id: "analytics", label: "Analytics" },
          ].map((tab) => {
            const active = store.activeLandingTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => store.setActiveLandingTab(tab.id as any)}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  alignItems: "center",
                  borderRadius: 16,
                  backgroundColor: active ? "#1E293B" : "transparent",
                }}
                activeOpacity={0.8}
              >
                <Typography
                  style={{
                    fontSize: 11.5,
                    fontWeight: active ? "800" : "600",
                    color: active ? "#FFFFFF" : "#64748B",
                  }}
                >
                  {tab.label}
                </Typography>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#1E293B"
          />
        }
      >
        {/* TAB 1: CATALOG */}
        {store.activeLandingTab === "catalog" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {/* Category horizontal scrolling selector */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginVertical: 12 }}
              contentContainerStyle={{ paddingRight: 18 }}
            >
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    activeOpacity={0.8}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 20,
                      marginRight: 8,
                      backgroundColor: active ? "#1E293B" : "#FFFFFF",
                      borderWidth: 1,
                      borderColor: active ? "#1E293B" : "#E2E8F0",
                      shadowColor: active ? "#0F172A" : "transparent",
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.08,
                      shadowRadius: 4,
                      elevation: active ? 2 : 0,
                    }}
                  >
                    <Typography
                      style={{
                        fontSize: 12,
                        fontWeight: "700",
                        color: active ? "#FFFFFF" : "#475569",
                      }}
                    >
                      {cat}
                    </Typography>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Typography
              style={{
                fontSize: 13,
                fontWeight: "700",
                color: "#1E293B",
                marginBottom: 14,
              }}
            >
              {filteredCourses.length} courses available
            </Typography>

            {filteredCourses.map((course) => {
              const isEnrolled = userId
                ? (store.enrolledCourseIds[userId] || []).includes(course.id)
                : false;
              return (
                <TouchableOpacity
                  key={course.id}
                  activeOpacity={0.92}
                  onPress={() => handleOpenCourse(course.id)}
                  style={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: 24,
                    padding: 16,
                    marginBottom: 18,
                    borderWidth: 1.2,
                    borderColor: "rgba(226, 232, 240, 0.9)",
                    shadowColor: "#0F172A",
                    shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: 0.08,
                    shadowRadius: 16,
                    elevation: 4,
                    overflow: "hidden",
                    position: "relative",
                  }}
                >
                  {/* Specular Highlight */}
                  <View
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      right: 0,
                      height: 1,
                      backgroundColor: "rgba(255, 255, 255, 0.9)",
                      zIndex: 10,
                    }}
                    pointerEvents="none"
                  />

                  {/* Thumbnail Banner */}
                  <View
                    style={{
                      width: "100%",
                      height: 150,
                      borderRadius: 18,
                      overflow: "hidden",
                      position: "relative",
                      marginBottom: 14,
                      backgroundColor: "#F1F5F9",
                    }}
                  >
                    {course.thumbnail &&
                    String(course.thumbnail).trim().startsWith("http") ? (
                      <Image
                        source={{ uri: String(course.thumbnail).trim() }}
                        style={{ width: "100%", height: "100%" }}
                        resizeMode="cover"
                      />
                    ) : (
                      <View
                        style={{
                          width: "100%",
                          height: "100%",
                          backgroundColor: "#EEF2FF",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Typography style={{ fontSize: 44 }}>
                          {course.thumbnail || "📚"}
                        </Typography>
                      </View>
                    )}
                    <View
                      style={{
                        position: "absolute",
                        top: 10,
                        left: 10,
                        backgroundColor: "rgba(15, 23, 42, 0.85)",
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 12,
                      }}
                    >
                      <Typography
                        style={{
                          fontSize: 10,
                          fontWeight: "800",
                          color: "#FFFFFF",
                        }}
                      >
                        {course.category} • {course.level}
                      </Typography>
                    </View>
                  </View>

                  <View style={{ marginBottom: 10 }}>
                    <Typography
                      style={{
                        fontSize: 16,
                        fontWeight: "800",
                        color: "#1E293B",
                        marginBottom: 3,
                      }}
                    >
                      {course.title}
                    </Typography>
                    <Typography
                      style={{
                        fontSize: 12,
                        fontWeight: "500",
                        color: "#64748B",
                      }}
                    >
                      Instructor: {course.instructor}
                    </Typography>
                  </View>

                  {/* Skill Badges */}
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: 6,
                      marginBottom: 12,
                    }}
                  >
                    {course.skillsLearned.slice(0, 3).map((skill) => (
                      <View
                        key={skill}
                        style={{
                          backgroundColor: "#F5F3FF",
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: "#DDD6FE",
                        }}
                      >
                        <Typography
                          style={{
                            fontSize: 11,
                            fontWeight: "700",
                            color: "#6D28D9",
                          }}
                        >
                          {skill}
                        </Typography>
                      </View>
                    ))}
                    {course.skillsLearned.length > 3 && (
                      <View
                        style={{
                          backgroundColor: "#F1F5F9",
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 12,
                        }}
                      >
                        <Typography
                          style={{
                            fontSize: 11,
                            fontWeight: "600",
                            color: "#64748B",
                          }}
                        >
                          +{course.skillsLearned.length - 3} more
                        </Typography>
                      </View>
                    )}
                  </View>

                  <View
                    style={{
                      height: 1,
                      backgroundColor: "#F1F5F9",
                      marginVertical: 10,
                    }}
                  />

                  {/* Live Metrics */}
                  {(() => {
                    const totalLessons = course.modules.flatMap(
                      (m) => m.lessons
                    ).length;
                    const liveDuration =
                      Math.max(1, Math.ceil(totalLessons / 3)) + " weeks";
                    const courseReviews = store.reviews.filter(
                      (r) => r.courseId === course.id
                    );
                    const liveRating =
                      courseReviews.length > 0
                        ? (
                            courseReviews.reduce(
                              (sum, r) => sum + r.rating,
                              0
                            ) / courseReviews.length
                          ).toFixed(1)
                        : course.rating;
                    const liveLearnersCount =
                      course.learnersCount + (isEnrolled ? 1 : 0);

                    return (
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          marginBottom: 14,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 5,
                          }}
                        >
                          <Clock size={13} color="#64748B" />
                          <Typography
                            style={{
                              fontSize: 11,
                              fontWeight: "700",
                              color: "#64748B",
                            }}
                          >
                            {liveDuration}
                          </Typography>
                        </View>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 5,
                          }}
                        >
                          <Star size={13} color="#D97706" fill="#D97706" />
                          <Typography
                            style={{
                              fontSize: 11,
                              fontWeight: "700",
                              color: "#64748B",
                            }}
                          >
                            {liveRating}
                          </Typography>
                        </View>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 5,
                          }}
                        >
                          <Users size={13} color="#64748B" />
                          <Typography
                            style={{
                              fontSize: 11,
                              fontWeight: "700",
                              color: "#64748B",
                            }}
                          >
                            {liveLearnersCount} Enrolled
                          </Typography>
                        </View>
                      </View>
                    );
                  })()}

                  <TouchableOpacity
                    activeOpacity={0.88}
                    onPress={() =>
                      isEnrolled
                        ? handleOpenCourse(course.id)
                        : handleEnroll(course.id)
                    }
                    style={{ borderRadius: 16, overflow: "hidden" }}
                  >
                    <LinearGradient
                      colors={
                        isEnrolled
                          ? ["#3B4981", "#1E293B"]
                          : ["#24324D", "#111827", "#070B14"]
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={{
                        paddingVertical: 12,
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: 16,
                      }}
                    >
                      <Typography
                        style={{
                          fontSize: 13,
                          fontWeight: "800",
                          color: "#FFFFFF",
                        }}
                      >
                        {isEnrolled ? "Open Dashboard" : "Enroll Now"}
                      </Typography>
                    </LinearGradient>
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })}
          </MotiView>
        )}

        {/* TAB 2: MY LEARNING */}
        {store.activeLandingTab === "my-courses" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Typography
              style={{
                fontSize: 14,
                fontWeight: "800",
                color: "#1E293B",
                marginVertical: 12,
              }}
            >
              Enrolled Courses ({enrolledCourses.length})
            </Typography>

            {enrolledCourses.length > 0 ? (
              enrolledCourses.map((course) => {
                const allLessons = course.modules.flatMap((m) => m.lessons);
                const totalLessons = allLessons.length;
                let totalProgressSum = 0;
                allLessons.forEach((lesson) => {
                  const key = `${userId}_${course.id}_${lesson.id}`;
                  totalProgressSum +=
                    store.lessonProgress[key]?.progress || 0;
                });
                const progressPercent =
                  totalLessons > 0
                    ? Math.round(totalProgressSum / totalLessons)
                    : 0;
                const completedLessons = Object.keys(
                  store.lessonProgress
                ).filter(
                  (key) =>
                    key.startsWith(`${userId}_${course.id}_`) &&
                    store.lessonProgress[key].completed
                ).length;

                return (
                  <TouchableOpacity
                    key={course.id}
                    activeOpacity={0.92}
                    onPress={() => handleOpenCourse(course.id)}
                    style={{
                      backgroundColor: "#FFFFFF",
                      borderRadius: 24,
                      padding: 16,
                      marginBottom: 18,
                      borderWidth: 1.2,
                      borderColor: "rgba(226, 232, 240, 0.9)",
                      shadowColor: "#0F172A",
                      shadowOffset: { width: 0, height: 8 },
                      shadowOpacity: 0.08,
                      shadowRadius: 16,
                      elevation: 4,
                    }}
                  >
                    <View
                      style={{
                        width: "100%",
                        height: 120,
                        borderRadius: 18,
                        overflow: "hidden",
                        marginBottom: 12,
                        backgroundColor: "#F1F5F9",
                      }}
                    >
                      {course.thumbnail &&
                      String(course.thumbnail).trim().startsWith("http") ? (
                        <Image
                          source={{ uri: String(course.thumbnail).trim() }}
                          style={{ width: "100%", height: "100%" }}
                          resizeMode="cover"
                        />
                      ) : (
                        <View
                          style={{
                            width: "100%",
                            height: "100%",
                            backgroundColor: "#EEF2FF",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Typography style={{ fontSize: 40 }}>
                            {course.thumbnail || "📚"}
                          </Typography>
                        </View>
                      )}
                    </View>

                    <Typography
                      style={{
                        fontSize: 16,
                        fontWeight: "800",
                        color: "#1E293B",
                        marginBottom: 3,
                      }}
                    >
                      {course.title}
                    </Typography>
                    <Typography
                      style={{
                        fontSize: 12,
                        fontWeight: "500",
                        color: "#64748B",
                        marginBottom: 12,
                      }}
                    >
                      {completedLessons} of {totalLessons} lessons completed
                    </Typography>

                    <View
                      style={{
                        paddingTop: 10,
                        borderTopWidth: 1,
                        borderTopColor: "#F1F5F9",
                      }}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          marginBottom: 6,
                        }}
                      >
                        <Typography
                          style={{
                            fontSize: 12,
                            fontWeight: "600",
                            color: "#64748B",
                          }}
                        >
                          Progress
                        </Typography>
                        <Typography
                          style={{
                            fontSize: 12,
                            fontWeight: "800",
                            color: "#1E293B",
                          }}
                        >
                          {progressPercent}%
                        </Typography>
                      </View>
                      <View
                        style={{
                          height: 6,
                          backgroundColor: "#F1F5F9",
                          borderRadius: 3,
                          overflow: "hidden",
                        }}
                      >
                        <View
                          style={{
                            height: "100%",
                            backgroundColor: "#2563EB",
                            borderRadius: 3,
                            width: `${progressPercent}%`,
                          }}
                        />
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            ) : (
              <View
                style={{
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 32,
                  gap: 12,
                }}
              >
                <BookOpen size={44} color="#94A3B8" />
                <Typography
                  style={{
                    fontSize: 13,
                    fontWeight: "600",
                    color: "#64748B",
                    textAlign: "center",
                  }}
                >
                  You are not enrolled in any courses yet.
                </Typography>
                <Button
                  onPress={() => store.setActiveLandingTab("catalog")}
                  variant="primary"
                >
                  Browse Catalog
                </Button>
              </View>
            )}
          </MotiView>
        )}

        {/* TAB 3: CERTIFICATES */}
        {store.activeLandingTab === "certificates" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Typography
              style={{
                fontSize: 14,
                fontWeight: "800",
                color: "#1E293B",
                marginVertical: 12,
              }}
            >
              Earned Credentials ({earnedCertificates.length})
            </Typography>
            {earnedCertificates.length > 0 ? (
              earnedCertificates.map((cert) => (
                <View
                  key={cert.id}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#FFFFFF",
                    borderRadius: 20,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: "#E2E8F0",
                    marginBottom: 12,
                    shadowColor: "#0F172A",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.05,
                    shadowRadius: 10,
                    elevation: 2,
                  }}
                >
                  <Award size={32} color="#D97706" style={{ marginRight: 12 }} />
                  <View style={{ flex: 1 }}>
                    <Typography
                      style={{
                        fontSize: 9,
                        fontWeight: "800",
                        color: "#D97706",
                        letterSpacing: 0.8,
                        marginBottom: 2,
                      }}
                    >
                      PROFESSIONAL CREDENTIAL
                    </Typography>
                    <Typography
                      style={{
                        fontSize: 14,
                        fontWeight: "800",
                        color: "#1E293B",
                        marginBottom: 2,
                      }}
                    >
                      {cert.courseTitle}
                    </Typography>
                    <Typography
                      style={{
                        fontSize: 11,
                        fontWeight: "500",
                        color: "#64748B",
                      }}
                    >
                      Issued to {cert.recipientName} on{" "}
                      {new Date(cert.date).toLocaleDateString()}
                    </Typography>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDownloadCertificate(cert)}
                    style={{
                      padding: 10,
                      backgroundColor: "#F1F5F9",
                      borderRadius: 20,
                      marginLeft: 8,
                    }}
                  >
                    <Download size={18} color="#1E293B" />
                  </TouchableOpacity>
                </View>
              ))
            ) : (
              <View
                style={{
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 32,
                  gap: 12,
                }}
              >
                <Award size={44} color="#94A3B8" />
                <Typography
                  style={{
                    fontSize: 13,
                    fontWeight: "600",
                    color: "#64748B",
                    textAlign: "center",
                  }}
                >
                  No certificates earned yet.
                </Typography>
              </View>
            )}

            <View
              style={{
                height: 1,
                backgroundColor: "#E2E8F0",
                marginVertical: 20,
              }}
            />

            <Typography
              style={{
                fontSize: 14,
                fontWeight: "800",
                color: "#1E293B",
                marginBottom: 2,
              }}
            >
              Available for Certification
            </Typography>
            <Typography
              style={{
                fontSize: 12,
                fontWeight: "500",
                color: "#64748B",
                marginBottom: 14,
              }}
            >
              Request a certificate for courses you've completed.
            </Typography>

            {enrolledCourses.length > 0 ? (
              enrolledCourses.map((c) => {
                const request = store.certificateRequests.find(
                  (r) => r.courseId === c.id
                );
                const isEarned = earnedCertificates.some(
                  (cert) => cert.courseId === c.id
                );

                if (isEarned) return null;

                const allLessons = c.modules.flatMap((m) => m.lessons);
                const totalLessons = allLessons.length;
                let totalProgressSum = 0;
                allLessons.forEach((lesson) => {
                  const key = `${userId}_${c.id}_${lesson.id}`;
                  totalProgressSum +=
                    store.lessonProgress[key]?.progress || 0;
                });
                const progressPercent =
                  totalLessons > 0
                    ? Math.round(totalProgressSum / totalLessons)
                    : 0;

                return (
                  <View
                    key={c.id}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor: "#FFFFFF",
                      borderRadius: 20,
                      padding: 16,
                      borderWidth: 1,
                      borderColor: "#E2E8F0",
                      marginBottom: 12,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Typography
                        style={{
                          fontSize: 14,
                          fontWeight: "800",
                          color: "#1E293B",
                          marginBottom: 2,
                        }}
                      >
                        {c.title}
                      </Typography>
                      {request ? (
                        <Typography
                          style={{
                            fontSize: 11,
                            fontWeight: "700",
                            color: "#D97706",
                          }}
                        >
                          Status: {request.status}
                        </Typography>
                      ) : (
                        <Typography
                          style={{
                            fontSize: 11,
                            fontWeight: "600",
                            color:
                              progressPercent >= 100 ? "#16A34A" : "#64748B",
                          }}
                        >
                          {progressPercent >= 100
                            ? "Ready to claim!"
                            : `Course Progress: ${progressPercent}%`}
                        </Typography>
                      )}
                    </View>
                    {!request && (
                      <TouchableOpacity
                        onPress={() =>
                          progressPercent >= 100
                            ? store.requestCertificate(
                                c.id,
                                c.title,
                                authStore.currentUser?.username ||
                                  authStore.currentUser?.email ||
                                  "Student"
                              )
                            : Alert.alert(
                                "Course Incomplete",
                                "Please complete the course 100% to request a certificate."
                              )
                        }
                        activeOpacity={progressPercent >= 100 ? 0.8 : 1}
                        style={{
                          paddingHorizontal: 16,
                          paddingVertical: 8,
                          borderRadius: 14,
                          backgroundColor:
                            progressPercent >= 100 ? "#1E293B" : "#F1F5F9",
                        }}
                      >
                        <Typography
                          style={{
                            fontSize: 11,
                            fontWeight: "800",
                            color: progressPercent >= 100 ? "#FFFFFF" : "#64748B",
                          }}
                        >
                          Request
                        </Typography>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })
            ) : (
              <Typography
                style={{
                  fontSize: 12,
                  fontWeight: "500",
                  color: "#64748B",
                  textAlign: "center",
                }}
              >
                Enroll in courses to request certificates.
              </Typography>
            )}
          </MotiView>
        )}

        {/* TAB 4: ANALYTICS */}
        {store.activeLandingTab === "analytics" && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <View style={{ flexDirection: "row", gap: 12, marginVertical: 12 }}>
              <BentoCard
                variant="secondary"
                padding="lg"
                style={{
                  flex: 1,
                  backgroundColor: "#FFFFFF",
                  borderColor: "#E2E8F0",
                  alignItems: "center",
                }}
              >
                <Typography
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    color: "#64748B",
                    marginBottom: 6,
                  }}
                >
                  Study Duration
                </Typography>
                <Typography
                  style={{
                    fontSize: 20,
                    fontWeight: "900",
                    color: "#1E293B",
                    marginBottom: 2,
                  }}
                >
                  {userId
                    ? (store.learningHours[userId] || 0).toFixed(1)
                    : "0.0"}{" "}
                  hrs
                </Typography>
                <Typography
                  style={{ fontSize: 10, fontWeight: "500", color: "#64748B" }}
                >
                  Total hours spent
                </Typography>
              </BentoCard>

              <BentoCard
                variant="secondary"
                padding="lg"
                style={{
                  flex: 1,
                  backgroundColor: "#FFFFFF",
                  borderColor: "#E2E8F0",
                  alignItems: "center",
                }}
              >
                <Typography
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    color: "#64748B",
                    marginBottom: 6,
                  }}
                >
                  Weekly Streak
                </Typography>
                <Typography
                  style={{
                    fontSize: 20,
                    fontWeight: "900",
                    color: "#1E293B",
                    marginBottom: 2,
                  }}
                >
                  {(userId ? store.streakCount[userId] : 0) || 1} days
                </Typography>
                <Typography
                  style={{ fontSize: 10, fontWeight: "500", color: "#64748B" }}
                >
                  Daily consistency
                </Typography>
              </BentoCard>
            </View>

            {/* Recent Activities */}
            <BentoCard
              variant="secondary"
              padding="lg"
              style={{ backgroundColor: "#FFFFFF", borderColor: "#E2E8F0" }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 14,
                }}
              >
                <Activity size={18} color="#2563EB" />
                <Typography
                  style={{ fontSize: 14, fontWeight: "800", color: "#1E293B" }}
                >
                  Learning History Log
                </Typography>
              </View>
              <View>
                {store.activityFeed.slice(0, 8).map((activity, idx) => (
                  <View
                    key={activity.id}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                      paddingVertical: 10,
                      borderBottomWidth:
                        idx !== Math.min(store.activityFeed.length, 8) - 1
                          ? 1
                          : 0,
                      borderBottomColor: "#F1F5F9",
                    }}
                  >
                    <Typography
                      style={{ fontSize: 13, fontWeight: "900", color: "#16A34A" }}
                    >
                      ✓
                    </Typography>
                    <View style={{ flex: 1 }}>
                      <Typography
                        style={{
                          fontSize: 12,
                          fontWeight: "700",
                          color: "#1E293B",
                          marginBottom: 1,
                        }}
                      >
                        {activity.title}
                      </Typography>
                      <Typography
                        style={{
                          fontSize: 10,
                          fontWeight: "500",
                          color: "#64748B",
                        }}
                      >
                        {new Date(activity.timestamp).toLocaleDateString()}
                      </Typography>
                    </View>
                  </View>
                ))}
              </View>
            </BentoCard>
          </MotiView>
        )}
      </ScrollView>
    </View>
  );
}
