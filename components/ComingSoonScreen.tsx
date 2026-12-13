import React from "react";
import { View, TouchableOpacity, ScrollView, Image, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MotiView } from "moti";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Sparkles,
  GraduationCap,
  CheckCircle2,
} from "lucide-react-native";

import { Typography } from "./Typography";
import { BentoCard } from "./BentoCard";
import { Button, ButtonTone } from "./Button";
import { GlossyMeshBackdrop, GlossyTone } from "./GlossyMeshBackdrop";
import { Illustration3D } from "./Illustration3D";

interface ComingSoonScreenProps {
  title: string;
  subtitle?: string;
  tagline?: string;
  feature?: "skills" | "knowNext" | "default";
  hideBack?: boolean;
  illustration?: any;
}

const DEFAULT_ILLUSTRATIONS = {
  skills: require("../assets/illustrations/relicus_rocket.jpg"),
  knowNext: require("../assets/illustrations/career_guidance.jpg"),
  default: require("../assets/illustrations/relicus_rocket.jpg"),
};

export function ComingSoonScreen({
  title,
  subtitle,
  tagline = "We are on the way!",
  feature = "default",
  hideBack = false,
  illustration,
}: ComingSoonScreenProps) {
  const router = useRouter();

  const isSkills = feature === "skills";
  const isKnowNext = feature === "knowNext";

  const backdropTone: GlossyTone = isSkills
    ? "emerald"
    : isKnowNext
    ? "amber"
    : "cobalt";
  const accentTone: ButtonTone = isSkills
    ? "emerald"
    : isKnowNext
    ? "amber"
    : "cobalt";
  const accentHex = isSkills ? "#059669" : isKnowNext ? "#D97706" : "#1C4966";

  const heroImage =
    illustration ||
    (isSkills
      ? DEFAULT_ILLUSTRATIONS.skills
      : isKnowNext
      ? DEFAULT_ILLUSTRATIONS.knowNext
      : DEFAULT_ILLUSTRATIONS.default);

  const defaultSubtitle = isSkills
    ? "We're curating top-tier masterclasses, industry-certified mentors, and practical hands-on projects. See you very soon!"
    : isKnowNext
    ? "Intelligent career roadmaps, college trackers, and scholarship guidance are being prepared for your bright future. See you soon!"
    : "Exciting learning tools and personalized student resources are on the way. Stay tuned!";

  return (
    <View className="flex-1">
      <GlossyMeshBackdrop tone={backdropTone} />

      <ScrollView
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        <SafeAreaView edges={["top"]}>
          <View className="px-6 pt-3 pb-4">
            {/* Header Bar */}
            <View
              className={`flex-row items-center ${
                hideBack ? "justify-end" : "justify-between"
              } mb-5`}
            >
              {!hideBack && (
                <TouchableOpacity
                  onPress={() => {
                    if (router.canGoBack()) {
                      router.back();
                    } else {
                      router.replace("/(tabs)/home");
                    }
                  }}
                  style={styles.frostedCircleBtn}
                  activeOpacity={0.8}
                >
                  <ArrowLeft color={accentHex} size={20} />
                </TouchableOpacity>
              )}

              <View style={styles.frostedBadge}>
                <Sparkles size={13} color={accentHex} />
                <Typography
                  variant="caption"
                  weight="bold"
                  style={{ color: accentHex }}
                >
                  COMING SOON
                </Typography>
              </View>
            </View>

            {/* Hero Illustration */}
            <MotiView
              from={{ opacity: 0, scale: 0.92, translateY: 10 }}
              animate={{ opacity: 1, scale: 1, translateY: 0 }}
              transition={{ type: "spring", damping: 15 }}
              className="items-center"
            >
              <MotiView
                from={{ translateY: -4 }}
                animate={{ translateY: 4 }}
                transition={{
                  loop: true,
                  type: "timing",
                  duration: 2500,
                  repeatReverse: true,
                }}
                className="items-center justify-center mb-4"
              >
                <View style={styles.illustrationFrame}>
                  <LinearGradient
                    colors={["#FFFFFF", "#F8FAFF"]}
                    style={StyleSheet.absoluteFillObject}
                  />
                  <Illustration3D
                    name={isSkills ? "rocket" : isKnowNext ? "compass" : "idea"}
                    size={150}
                  />
                </View>
              </MotiView>

              <Typography
                variant="display"
                weight="bold"
                color="primary"
                className="text-center text-2xl font-extrabold mb-1.5"
              >
                {tagline}
              </Typography>

              <Typography
                variant="heading"
                weight="bold"
                style={{ color: accentHex }}
                className="text-center mb-2 text-xl"
              >
                {title}
              </Typography>

              <Typography
                color="secondary"
                className="text-center px-4 leading-relaxed text-sm max-w-sm"
              >
                {subtitle || defaultSubtitle}
              </Typography>
            </MotiView>
          </View>
        </SafeAreaView>

        {/* Content Body */}
        <View className="px-6 mt-2">
          <MotiView
            from={{ opacity: 0, translateY: 20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ delay: 150 }}
            className="gap-4"
          >
            {/* Highlights Card */}
            <BentoCard
              variant="glass"
              tone={isSkills ? "emerald" : isKnowNext ? "amber" : "cobalt"}
              padding="lg"
            >
              <Typography
                variant="heading"
                weight="bold"
                color="primary"
                className="mb-4"
              >
                What's Arriving Next
              </Typography>

              {isSkills ? (
                <View className="gap-3">
                  <View className="flex-row items-center gap-3">
                    <CheckCircle2 size={18} color="#10B981" />
                    <Typography color="secondary" className="flex-1 font-medium">
                      Certified tech, creative, and business courses
                    </Typography>
                  </View>
                  <View className="flex-row items-center gap-3">
                    <CheckCircle2 size={18} color="#10B981" />
                    <Typography color="secondary" className="flex-1 font-medium">
                      Interactive project reviews & certificates
                    </Typography>
                  </View>
                  <View className="flex-row items-center gap-3">
                    <CheckCircle2 size={18} color="#10B981" />
                    <Typography color="secondary" className="flex-1 font-medium">
                      1-on-1 industry mentor sessions
                    </Typography>
                  </View>
                </View>
              ) : isKnowNext ? (
                <View className="gap-3">
                  <View className="flex-row items-center gap-3">
                    <CheckCircle2 size={18} color="#D97706" />
                    <Typography color="secondary" className="flex-1 font-medium">
                      Personalized AI career roadmaps & salaries
                    </Typography>
                  </View>
                  <View className="flex-row items-center gap-3">
                    <CheckCircle2 size={18} color="#D97706" />
                    <Typography color="secondary" className="flex-1 font-medium">
                      Top universities, cutoff tracker & ratings
                    </Typography>
                  </View>
                  <View className="flex-row items-center gap-3">
                    <CheckCircle2 size={18} color="#D97706" />
                    <Typography color="secondary" className="flex-1 font-medium">
                      National scholarship eligibility alerts
                    </Typography>
                  </View>
                </View>
              ) : (
                <View className="gap-3">
                  <View className="flex-row items-center gap-3">
                    <CheckCircle2 size={18} color="#1C4966" />
                    <Typography color="secondary" className="flex-1 font-medium">
                      Personalized study recommendations
                    </Typography>
                  </View>
                </View>
              )}
            </BentoCard>

            {/* Active Module Banner */}
            <BentoCard variant="glass" tone="cobalt" padding="lg">
              <View className="flex-row items-center gap-3 mb-2">
                <View style={{ width: 40, height: 40, borderRadius: 14, overflow: "hidden" }}>
                  <LinearGradient
                    colors={["#2B6A94", "#1C4966"]}
                    style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
                  >
                    <GraduationCap size={20} color="white" />
                  </LinearGradient>
                </View>
                <View className="flex-1">
                  <Typography weight="bold" color="primary">
                    Entrance Coaching is Live!
                  </Typography>
                  <Typography variant="caption" color="secondary">
                    CUET, JEE, NEET syllabus, video lessons & mock tests
                  </Typography>
                </View>
              </View>
              <Typography
                variant="caption"
                color="secondary"
                className="leading-relaxed mt-1"
              >
                While we finalize this module, your full Entrance Coaching suite
                is 100% active and ready.
              </Typography>
            </BentoCard>

            {/* Action CTAs */}
            <View className="gap-3 mt-2">
              <Button
                onPress={() => router.push("/(tabs)/learning" as any)}
                variant="primary"
                tone={accentTone}
                size="lg"
                className="w-full"
              >
                <GraduationCap size={18} color="white" />
                <Typography weight="bold" color="inverse">
                  Explore Entrance Coaching
                </Typography>
              </Button>

              <Button
                onPress={() => router.push("/(tabs)/home" as any)}
                variant="glass"
                tone={accentTone}
                size="md"
                className="w-full"
              >
                Return to Home
              </Button>
            </View>
          </MotiView>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  frostedCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderWidth: 1.2,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1E3A8A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  frostedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    borderWidth: 1.2,
    borderColor: "#FFFFFF",
    shadowColor: "#1E3A8A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  illustrationFrame: {
    width: 204,
    height: 204,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    overflow: "hidden",
    padding: 8,
    shadowColor: "#1E3A8A",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 22,
    elevation: 6,
  },
});
