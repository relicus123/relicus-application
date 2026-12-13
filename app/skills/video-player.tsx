import React, { useState, useCallback, useRef, useEffect } from "react";
import {
  View,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  StatusBar,
  BackHandler,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import YoutubePlayer from "react-native-youtube-iframe";
import {
  ArrowLeft,
  Minimize,
} from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

import { useSkillsStore } from "../../store/skills.store";
import { Typography } from "../../components/Typography";
import { Button } from "../../components/Button";

const { width, height: screenHeight } = Dimensions.get("window");
const VIDEO_HEIGHT = width * (9 / 16);

export default function VideoPlayerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const store = useSkillsStore();

  const courseId = params.courseId as string;
  const lessonId = params.lessonId as string;
  const videoUrl = params.videoUrl as string;
  const lessonTitle = params.lessonTitle as string;

  const [playing, setPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(1);
  const [hasCompleted, setHasCompleted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const playerRef = useRef<any>(null);
  const sessionHoursRef = useRef<number>(0);
  const lastUpdateRef = useRef<number>(0);

  // Extract YouTube ID
  const getYoutubeId = (url: string) => {
    if (!url) return null;
    const regExp =
      /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  };

  const videoId = getYoutubeId(videoUrl);

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const handleBack = () => {
    if (isFullscreen) {
      setIsFullscreen(false);
    } else {
      router.back();
    }
  };

  // Handle hardware back button for fullscreen
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (isFullscreen) {
          toggleFullscreen();
          return true;
        }
        return false;
      }
    );
    return () => backHandler.remove();
  }, [isFullscreen]);

  const onStateChange = useCallback(
    (state: string) => {
      if (state === "ended") {
        setPlaying(false);
        if (!hasCompleted) {
          setHasCompleted(true);
          useSkillsStore
            .getState()
            .updateLessonProgress(courseId, lessonId, 100, true);
        }
      } else if (state === "playing" || state === "buffering") {
        setPlaying(true);
      } else if (state === "paused" || state === "unstarted") {
        setPlaying(false);
      }
    },
    [courseId, lessonId, hasCompleted]
  );

  // Handle unmount to save accumulated hours
  useEffect(() => {
    return () => {
      if (sessionHoursRef.current > 0) {
        useSkillsStore.getState().addLearningHours(sessionHoursRef.current);
      }
    };
  }, []);

  const onReady = useCallback(async () => {
    setIsReady(true);
    try {
      const duration = await playerRef.current?.getDuration();
      if (duration && duration > 0) {
        setDuration(duration);
        const progressKey = `${userId}_${courseId}_${lessonId}`;
        const savedProgress =
          useSkillsStore.getState().lessonProgress[progressKey]?.progress ||
          0;
        if (savedProgress > 0 && savedProgress < 95) {
          const seekTime = (savedProgress / 100) * duration;
          playerRef.current?.seekTo(seekTime, true);
        }
      }
    } catch (e) {}
  }, [courseId, lessonId]);

  // Track progress
  useEffect(() => {
    const interval = setInterval(async () => {
      if (playing) {
        sessionHoursRef.current += 1 / 3600;
      }

      if (playing && playerRef.current && isReady) {
        try {
          const currentTime = await playerRef.current.getCurrentTime();
          const duration = await playerRef.current.getDuration();
          if (duration > 0) {
            setDuration(duration);
            setProgress(currentTime);

            const progressPercent = (currentTime / duration) * 100;

            if (
              currentTime - lastUpdateRef.current > 5 ||
              progressPercent > 95
            ) {
              lastUpdateRef.current = currentTime;
              useSkillsStore
                .getState()
                .updateLessonProgress(
                  courseId,
                  lessonId,
                  Math.floor(progressPercent),
                  progressPercent > 95
                );
            }
          }
        } catch (e) {}
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [playing, isReady, courseId, lessonId]);

  const userId = useSkillsStore.getState().certificates ? Object.keys(useSkillsStore.getState().certificates)[0] : "usr";

  if (!videoId) {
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
        <Typography
          style={{
            fontSize: 13,
            color: "#64748B",
            marginBottom: 16,
            textAlign: "center",
          }}
        >
          Invalid video format. Cannot play this video directly.
        </Typography>
        <Button onPress={handleBack} variant="primary">
          Go Back
        </Button>
      </View>
    );
  }

  const progressPercentage = duration > 0 ? (progress / duration) * 100 : 0;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: isFullscreen ? "#000000" : "#F8FAFF",
      }}
    >
      <StatusBar hidden={isFullscreen} />

      {!isFullscreen && (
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
                  Now Playing
                </Typography>
                <Typography
                  style={{
                    fontSize: 18,
                    fontWeight: "900",
                    color: "#1E293B",
                    letterSpacing: -0.2,
                  }}
                  numberOfLines={1}
                >
                  {lessonTitle}
                </Typography>
              </View>
            </View>
          </SafeAreaView>
        </LinearGradient>
      )}

      {/* Video Player Container */}
      <View
        style={
          isFullscreen
            ? {
                position: "absolute",
                zIndex: 50,
                top: (screenHeight - width) / 2,
                left: (width - screenHeight) / 2,
                width: screenHeight,
                height: width,
                transform: [{ rotate: "90deg" }],
                backgroundColor: "#000000",
              }
            : {
                width: width,
                height: VIDEO_HEIGHT,
                backgroundColor: "#000000",
                position: "relative",
              }
        }
      >
        {!isReady && (
          <View
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: "#000000",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 10,
            }}
          >
            <ActivityIndicator size="large" color="#2563EB" />
            <Typography
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: "#FFFFFF",
                marginTop: 8,
              }}
            >
              Loading Video...
            </Typography>
          </View>
        )}

        {Platform.OS === "web" ? (
          <iframe
            src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1&autoplay=1`}
            title={lessonTitle || "Lesson Video"}
            style={{
              width: "100%",
              height: "100%",
              border: "none",
              backgroundColor: "#000",
            }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            onLoad={() => setIsReady(true)}
          />
        ) : (
          <YoutubePlayer
            ref={playerRef}
            height={isFullscreen ? width : VIDEO_HEIGHT}
            width={isFullscreen ? screenHeight : width}
            play={playing}
            videoId={videoId}
            onChangeState={onStateChange}
            onReady={onReady}
            forceAndroidAutoplay={true}
            initialPlayerParams={{
              controls: true,
              rel: false,
              preventFullScreen: false,
              iv_load_policy: 3,
            }}
          />
        )}

        {/* Overlay controls for Fullscreen mode */}
        {isFullscreen && (
          <View
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 10,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "rgba(0, 0, 0, 0.5)",
            }}
            pointerEvents="box-none"
          >
            <TouchableOpacity
              onPress={toggleFullscreen}
              style={{
                position: "absolute",
                right: 20,
                top: 20,
                zIndex: 101,
                backgroundColor: "rgba(0,0,0,0.6)",
                padding: 12,
                borderRadius: 24,
              }}
            >
              <Minimize size={22} color="white" />
            </TouchableOpacity>

            <View
              style={{
                position: "absolute",
                bottom: 40,
                left: 40,
                right: 40,
                height: 6,
                backgroundColor: "rgba(255,255,255,0.3)",
                borderRadius: 3,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  height: "100%",
                  backgroundColor: "#2563EB",
                  width: `${progressPercentage}%`,
                }}
              />
            </View>
          </View>
        )}
      </View>

      {/* Progress Bar (Portrait) */}
      {!isFullscreen && (
        <View
          style={{
            paddingHorizontal: 20,
            paddingVertical: 12,
            backgroundColor: "#FFFFFF",
            borderBottomWidth: 1,
            borderBottomColor: "#E2E8F0",
          }}
        >
          <View
            style={{
              width: "100%",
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
                width: `${progressPercentage}%`,
              }}
            />
          </View>
        </View>
      )}

      {!isFullscreen && (
        <View style={{ padding: 20 }}>
          <Typography
            style={{
              fontSize: 16,
              fontWeight: "800",
              color: "#1E293B",
              marginBottom: 8,
            }}
          >
            {lessonTitle}
          </Typography>
          <Typography
            style={{
              fontSize: 13,
              fontWeight: "500",
              color: "#64748B",
              lineHeight: 20,
            }}
          >
            Watch this lesson to automatically track your progress. Completing the
            video will earn you a lesson badge and update your analytics!
          </Typography>
        </View>
      )}
    </View>
  );
}
