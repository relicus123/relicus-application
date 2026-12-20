import React, { useMemo, useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  StyleSheet,
  Image,
  Platform,
  TextInput,
  Modal,
  Alert,
  Linking,
} from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Stop, Circle } from "react-native-svg";
import {
  Heart,
  GraduationCap,
  Leaf,
  BookOpen,
  ArrowRight,
  Bell,
  Plus,
  Mic,
  Sparkles,
  Wind,
  Globe,
  X,
} from "lucide-react-native";
import { Icon3D } from "../../components/Icon3D";
import { Illustration3D } from "../../components/Illustration3D";
import { MotiView } from "moti";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuthStore } from "../../store/auth.store";
import { useNotificationsStore } from "../../store/notifications.store";

const { width } = Dimensions.get("window");
const CARD_WIDTH = (width - 40 - 12) / 2; // 20px screen horizontal padding + 12px gap

const FEELING_TAGS = [
  "Anxious",
  "Overwhelmed",
  "Exam Stress",
  "Low Mood",
  "Sleep Issues",
  "Overthinking",
];

const AI_PROMPTS = [
  "I've been feeling overwhelmed lately and finding it hard to stay focused on my daily routine.",
  "I've been dealing with a lot of stress and anxiety around exams and future decisions.",
  "My mind feels heavy and restless, and I'd like someone to talk through what I'm experiencing.",
];

export default function Home() {
  const router = useRouter();
  const { currentUser } = useAuthStore();

  const rawName =
    currentUser?.username || currentUser?.email?.split("@")[0] || "Learner";
  const displayName = useMemo(() => {
    if (!rawName) return "Learner";
    return rawName
      .trim()
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }, [rawName]);

  const firstName = useMemo(
    () => (displayName ? displayName.split(" ")[0] : "Learner"),
    [displayName]
  );

  const initials = useMemo(() => {
    const parts = displayName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "R";
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (
      parts[0].charAt(0).toUpperCase() +
      parts[parts.length - 1].charAt(0).toUpperCase()
    );
  }, [displayName]);

  // Notifications
  const { notifications, fetchLiveNotifications } = useNotificationsStore();
  const unreadCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  );

  useEffect(() => {
    fetchLiveNotifications();
  }, []);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return "Good Morning,";
    if (hour >= 12 && hour < 17) return "Good Afternoon,";
    if (hour >= 17 && hour < 22) return "Good Evening,";
    return "Peaceful Night,";
  }, []);

  // "What's feeling heavy?" interactive state
  const [feelingText, setFeelingText] = useState("");
  const [showTags, setShowTags] = useState(false);
  const [aiPromptIndex, setAiPromptIndex] = useState(0);
  const [showAllServices, setShowAllServices] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const handleToggleTag = (tag: string) => {
    setFeelingText((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return `I've been dealing with ${tag.toLowerCase()} lately...`;
      if (trimmed.toLowerCase().includes(tag.toLowerCase())) return prev;
      return `${trimmed} (${tag})`;
    });
    inputRef.current?.focus();
  };

  const handleWriteWithAI = () => {
    const trimmed = feelingText.trim();
    if (trimmed.length > 0 && trimmed.length < 40) {
      setFeelingText(
        `I've been experiencing ${trimmed.replace(/\.+$/, "")}, and I'd like guidance to understand and manage it better.`
      );
    } else {
      const nextPrompt = AI_PROMPTS[aiPromptIndex % AI_PROMPTS.length];
      setFeelingText(nextPrompt);
      setAiPromptIndex((prev) => prev + 1);
    }
    inputRef.current?.focus();
  };

  const handleMicPress = () => {
    Alert.alert(
      "Voice Input",
      "Voice dictation is coming soon. You can type what's on your mind or tap Write with AI.",
      [{ text: "OK" }]
    );
  };

  const handleOpenMindfulness = () => {
    router.push("/mindfulness" as any);
  };

  const gridServices = useMemo(
    () => [
      {
        title: "Entrance Coaching",
        subtitle: "CUET PG, UGC-NET & Psychology prep",
        cta: "Start Learning",
        route: "/(tabs)/learning",
        gradient: ["#FFFFFF", "#EBF3FF", "#DBEAFE"] as const,
        border: "#93C5FD",
        shadow: "#2563EB",
        iconBg: "#DBEAFE",
        accent: "#2563EB",
        Icon: GraduationCap,
        icon3dName: "graduation-cap",
      },
      {
        title: "Skills Academy",
        subtitle: "Career development courses",
        cta: "Build Skills",
        route: "/(tabs)/skills",
        gradient: ["#FFFFFF", "#EAFCF1", "#D1FAE5"] as const,
        border: "#86EFAC",
        shadow: "#16A34A",
        iconBg: "#D1FAE5",
        accent: "#16A34A",
        Icon: Leaf,
        icon3dName: "sparkles",
      },
      {
        title: "KnowNext",
        subtitle: "Tuition, career & college guidance",
        cta: "Explore Now",
        route: "/(tabs)/knownext",
        gradient: ["#FFFFFF", "#FFF7DE", "#FDE68A"] as const,
        border: "#FCD34D",
        shadow: "#D97706",
        iconBg: "#FEF3C7",
        accent: "#D97706",
        Icon: BookOpen,
        icon3dName: "compass",
      },
      {
        title: "Mindfulness",
        subtitle: "Breathing & focus tools",
        cta: "Open Mindfulness",
        route: "/mindfulness",
        gradient: ["#FFFFFF", "#F5F3FF", "#DDD6FE"] as const,
        border: "#C4B5FD",
        shadow: "#6D28D9",
        iconBg: "#E9D5FF",
        accent: "#6D28D9",
        Icon: Wind,
        icon3dName: "brain",
      },
    ],
    []
  );

  const allServices = useMemo(
    () => [
      {
        title: "Entrance Coaching",
        subtitle: "CUET PG, UGC-NET Psychology video lessons, notes & mock tests",
        cta: "Start Learning",
        route: "/(tabs)/learning",
        bg: "#F3F6FF",
        border: "#BFDBFE",
        iconBg: "#DBEAFE",
        accent: "#2563EB",
        Icon: GraduationCap,
        icon3dName: "graduation-cap",
      },
      {
        title: "Skills Academy",
        subtitle: "Career development & practical skill courses",
        cta: "Build Skills",
        route: "/(tabs)/skills",
        bg: "#F2FBF5",
        border: "#BBF7D0",
        iconBg: "#D1FAE5",
        accent: "#16A34A",
        Icon: Leaf,
        icon3dName: "sparkles",
      },
      {
        title: "KnowNext",
        subtitle: "Tuition, career roadmaps, colleges & scholarships",
        cta: "Explore Now",
        route: "/(tabs)/knownext",
        bg: "#FFFBEB",
        border: "#FDE68A",
        iconBg: "#FEF3C7",
        accent: "#D97706",
        Icon: BookOpen,
        icon3dName: "compass",
      },
      {
        title: "Mindfulness & Wellness",
        subtitle: "Guided breathing, affirmations & calm focus tools",
        cta: "Open Mindfulness",
        route: "/mindfulness",
        bg: "#F5F3FF",
        border: "#DDD6FE",
        iconBg: "#E9D5FF",
        accent: "#6D28D9",
        Icon: Wind,
        icon3dName: "brain",
      },
      {
        title: "Relicus Web Portal",
        subtitle: "Visit www.relicus.in for programs & support",
        cta: "Open Website",
        route: "https://www.relicus.in/",
        bg: "#F8FAFC",
        border: "#CBD5E1",
        iconBg: "#E2E8F0",
        accent: "#1E293B",
        Icon: Globe,
        icon3dName: "globe",
      },
    ],
    []
  );

  return (
    <View style={styles.rootContainer}>
      {/* Base Luminous Pastel Backdrop */}
      <LinearGradient
        colors={["#E7F0FF", "#EFF4FF", "#F8FAFF", "#FFFDF8"]}
        locations={[0, 0.32, 0.68, 1]}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Ambient Luminous Mesh Glows Behind Top Header & Hero Card */}
      <View style={styles.meshBackdrop} pointerEvents="none">
        <Svg width={width} height={540} viewBox="0 0 400 540">
          <Defs>
            <RadialGradient id="glowSky" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#93C5FD" stopOpacity="0.48" />
              <Stop offset="60%" stopColor="#BFDBFE" stopOpacity="0.18" />
              <Stop offset="100%" stopColor="#BFDBFE" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="glowViolet" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#C4B5FD" stopOpacity="0.42" />
              <Stop offset="60%" stopColor="#DDD6FE" stopOpacity="0.16" />
              <Stop offset="100%" stopColor="#DDD6FE" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="glowPearl" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <Stop offset="65%" stopColor="#E0F2FE" stopOpacity="0.35" />
              <Stop offset="100%" stopColor="#E0F2FE" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="340" cy="70" r="190" fill="url(#glowSky)" />
          <Circle cx="55" cy="240" r="180" fill="url(#glowViolet)" />
          <Circle cx="240" cy="340" r="210" fill="url(#glowPearl)" />
        </Svg>
      </View>

      <SafeAreaView edges={["top"]} style={styles.safeArea}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          {/* =============================================================== */}
          {/* 1. BRAND HEADER (Relicus Logo + Frosted Glass Bell)             */}
          {/* =============================================================== */}
          <View style={styles.brandRow}>
            <View style={styles.brandLeft}>
              <View style={styles.brandLogoPill}>
                <Image
                  source={require("../../assets/relicus-icon.png")}
                  style={styles.brandLogo}
                  resizeMode="contain"
                />
              </View>
              <Text style={styles.brandName}>Relicus</Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => router.push("/(tabs)/notifications" as any)}
              style={styles.notifBtn}
              accessibilityLabel="Notifications"
              accessibilityRole="button"
            >
              <Icon3D name="bell" size={24} />
              {unreadCount > 0 && (
                <View style={styles.notifBadge}>
                  <Text style={styles.notifBadgeText}>
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* =============================================================== */}
          {/* 2. GREETING HERO (Good Afternoon / Hey Name + Luminous Avatar) */}
          {/* =============================================================== */}
          <View style={styles.greetingBlock}>
            <Text style={styles.greetingPreText}>{greeting}</Text>
            <View style={styles.greetingNameRow}>
              <Text
                style={styles.greetingNameText}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                Hey {firstName},
              </Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push("/(tabs)/profile" as any)}
                accessibilityLabel="Open Profile"
                style={styles.avatarRing}
              >
                {currentUser?.avatar_url ? (
                  <Image
                    source={{ uri: currentUser.avatar_url }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <LinearGradient
                    colors={["#FFFFFF", "#DBEAFE", "#C7D2FE"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.avatarFallback}
                  >
                    <Text style={styles.avatarInitials}>{initials}</Text>
                  </LinearGradient>
                )}
              </TouchableOpacity>
            </View>
            <Text style={styles.greetingSubText}>
              A healthier, brighter you every day.
            </Text>
          </View>

          {/* =============================================================== */}
          {/* 4. "WHAT'S FEELING HEAVY?" PREMIUM GLOSSY GLASS HERO CARD       */}
          {/* =============================================================== */}
          <MotiView
            from={{ opacity: 0, translateY: 14 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: "timing", duration: 380 }}
            style={styles.heavyCardShell}
          >
            <LinearGradient
              colors={["#FFFFFF", "#EEF4FF", "#E5ECFF"]}
              locations={[0, 0.52, 1]}
              start={{ x: 0.05, y: 0 }}
              end={{ x: 0.95, y: 1 }}
              style={styles.heavyCardGradient}
            >
              {/* Diagonal Specular Gloss Streak */}
              <LinearGradient
                colors={[
                  "rgba(255, 255, 255, 0.96)",
                  "rgba(255, 255, 255, 0.48)",
                  "rgba(255, 255, 255, 0.0)",
                ]}
                locations={[0, 0.35, 0.78]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.9, y: 0.65 }}
                style={styles.cardShineOverlay}
                pointerEvents="none"
              />

              {/* Top Specular Edge Highlight */}
              <View style={styles.topSpecularLine} pointerEvents="none" />

              <Illustration3D
                name="brain"
                size={72}
                containerStyle={{ position: "absolute", top: 16, right: 16, zIndex: 2 }}
              />

              <Text style={[styles.heavyTitle, { paddingRight: 75 }]}>What's feeling heavy?</Text>
              <Text style={[styles.heavySubtitle, { paddingRight: 75 }]}>
                Talk through what you're experiencing and explore guided wellness &amp; focus tools.
              </Text>

              {/* Inner Porcelain-White Gloss Composer Box */}
              <View style={styles.composerBox}>
                <TextInput
                  ref={inputRef}
                  value={feelingText}
                  onChangeText={setFeelingText}
                  placeholder="I've been feeling overwhelmed and anxious lately..."
                  placeholderTextColor="#94A3B8"
                  multiline
                  textAlignVertical="top"
                  style={styles.composerInput}
                />

                {showTags && (
                  <View style={styles.tagsWrap}>
                    {FEELING_TAGS.map((tag) => (
                      <TouchableOpacity
                        key={tag}
                        activeOpacity={0.75}
                        onPress={() => handleToggleTag(tag)}
                        style={styles.tagChip}
                      >
                        <Text style={styles.tagChipText}>+ {tag}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <View style={styles.composerToolbar}>
                  <View style={styles.composerLeftActions}>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => setShowTags((prev) => !prev)}
                      style={[
                        styles.roundToolBtn,
                        showTags && styles.roundToolBtnActive,
                      ]}
                      accessibilityLabel="Add feeling topic"
                    >
                      <Plus size={16} color="#3B5B9D" strokeWidth={2.3} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={handleMicPress}
                      style={styles.roundToolBtn}
                      accessibilityLabel="Voice input"
                    >
                      <Mic size={16} color="#3B5B9D" strokeWidth={2.2} />
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    activeOpacity={0.82}
                    onPress={handleWriteWithAI}
                    style={styles.writeAiShell}
                  >
                    <LinearGradient
                      colors={["#F5F8FF", "#DCE8FF"]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.writeAiPill}
                    >
                      <Sparkles size={13} color="#2563EB" strokeWidth={2.3} />
                      <Text style={styles.writeAiText}>Write with AI</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Primary Glossy Obsidian Pill CTA */}
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={handleOpenMindfulness}
                style={styles.matchCtaShell}
              >
                <LinearGradient
                  colors={["#24324D", "#111827", "#070B14"]}
                  locations={[0, 0.45, 1]}
                  start={{ x: 0.2, y: 0 }}
                  end={{ x: 0.8, y: 1 }}
                  style={styles.matchCtaBtn}
                >
                  <LinearGradient
                    colors={[
                      "rgba(255, 255, 255, 0.24)",
                      "rgba(255, 255, 255, 0.0)",
                    ]}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 0.65 }}
                    style={styles.ctaTopSheen}
                    pointerEvents="none"
                  />
                  <Text style={styles.matchCtaText}>
                    Explore Mindfulness &amp; Wellness
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </LinearGradient>
          </MotiView>

          {/* =============================================================== */}
          {/* 5. EXPLORE SERVICES (2x2 Grid)                                  */}
          {/* =============================================================== */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Explore Services</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setShowAllServices(true)}
              style={styles.seeAllBtn}
            >
              <Text style={styles.seeAllText}>See All</Text>
              <ArrowRight color="#7C3AED" size={14} strokeWidth={2.4} />
            </TouchableOpacity>
          </View>

          <View style={styles.servicesGrid}>
            {gridServices.map((svc) => {
              const IconComp = svc.Icon;
              return (
                <TouchableOpacity
                  key={svc.title}
                  activeOpacity={0.88}
                  onPress={() => router.push(svc.route as any)}
                  style={[
                    styles.serviceCardShell,
                    {
                      borderColor: svc.border,
                      shadowColor: svc.shadow,
                    },
                  ]}
                >
                  <LinearGradient
                    colors={svc.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.serviceCardGradient}
                  >
                    {/* Glossy Diagonal Shine */}
                    <LinearGradient
                      colors={[
                        "rgba(255, 255, 255, 0.92)",
                        "rgba(255, 255, 255, 0.28)",
                        "rgba(255, 255, 255, 0)",
                      ]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0.85, y: 0.7 }}
                      style={styles.cardShineOverlay}
                      pointerEvents="none"
                    />

                    <View
                      style={[
                        styles.serviceIconCircle,
                        { backgroundColor: svc.iconBg },
                      ]}
                    >
                      <Icon3D name={svc.icon3dName} size={28} />
                    </View>
                    <Text style={styles.serviceTitle}>{svc.title}</Text>
                    <Text style={styles.serviceSubtitle}>{svc.subtitle}</Text>
                    <View style={styles.actionLinkRow}>
                      <Text
                        style={[styles.actionLinkText, { color: svc.accent }]}
                      >
                        {svc.cta}
                      </Text>
                      <ArrowRight
                        color={svc.accent}
                        size={12}
                        strokeWidth={2.5}
                      />
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              );
            })}
          </View>


        </ScrollView>
      </SafeAreaView>

      {/* ================================================================= */}
      {/* 6. "SEE ALL" SERVICES SHEET                                       */}
      {/* =============================================================== */}
      <Modal
        visible={showAllServices}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAllServices(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFillObject}
            activeOpacity={1}
            onPress={() => setShowAllServices(false)}
          />
          <View style={styles.sheetCard}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>All Relicus Services</Text>
              <TouchableOpacity
                onPress={() => setShowAllServices(false)}
                style={styles.sheetCloseBtn}
                accessibilityLabel="Close services list"
              >
                <X size={18} color="#475569" />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetList}
            >
              {allServices.map((svc) => {
                const IconComp = svc.Icon;
                return (
                  <TouchableOpacity
                    key={svc.title}
                    activeOpacity={0.85}
                    onPress={() => {
                      setShowAllServices(false);
                      if (svc.route.startsWith("http")) {
                        Linking.openURL(svc.route);
                      } else {
                        router.push(svc.route as any);
                      }
                    }}
                    style={[
                      styles.sheetServiceRow,
                      {
                        backgroundColor: svc.bg,
                        borderColor: svc.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.serviceIconCircle,
                        { backgroundColor: svc.iconBg, marginBottom: 0 },
                      ]}
                    >
                      <Icon3D name={svc.icon3dName} size={26} />
                    </View>
                    <View style={styles.sheetRowTextCol}>
                      <Text style={styles.sheetRowTitle}>{svc.title}</Text>
                      <Text style={styles.sheetRowSub}>{svc.subtitle}</Text>
                    </View>
                    <ArrowRight color={svc.accent} size={16} strokeWidth={2.3} />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: "#EBF2FF",
  },
  meshBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 540,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 120,
  },

  /* 1. Brand Header */
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  brandLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  brandLogoPill: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    borderWidth: 1,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1E3A8A",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  brandLogo: {
    width: 20,
    height: 20,
  },
  brandName: {
    fontSize: 21,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.4,
  },
  notifBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.88)",
    borderWidth: 1.2,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    shadowColor: "#1E3A8A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  notifBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: "#EF4444",
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  notifBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "700",
    lineHeight: 11,
  },



  /* 3. Greeting Block */
  greetingBlock: {
    marginBottom: 22,
  },
  greetingPreText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#475569",
    marginBottom: 2,
  },
  greetingNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 4,
  },
  greetingNameText: {
    fontSize: 30,
    fontWeight: "300",
    color: "#0F172A",
    letterSpacing: -0.6,
    flexShrink: 1,
  },
  avatarRing: {
    borderRadius: 19,
    padding: 1.5,
    backgroundColor: "#FFFFFF",
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 3,
  },
  avatarImage: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  avatarFallback: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1E3A8A",
  },
  greetingSubText: {
    fontSize: 13,
    fontWeight: "400",
    color: "#64748B",
  },

  /* Shared Glossy Sheen */
  cardShineOverlay: {
    ...StyleSheet.absoluteFillObject,
  },

  /* 4. "What's feeling heavy?" Hero Card */
  heavyCardShell: {
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    shadowColor: "#3B5BDB",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 26,
    elevation: 7,
    marginBottom: 26,
    overflow: "hidden",
  },
  heavyCardGradient: {
    padding: 20,
    borderRadius: 28,
    position: "relative",
  },
  topSpecularLine: {
    position: "absolute",
    top: 0,
    left: 22,
    right: 22,
    height: 1.5,
    backgroundColor: "rgba(255, 255, 255, 0.98)",
  },
  heavyTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0F172A",
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  heavySubtitle: {
    fontSize: 13,
    color: "#475569",
    lineHeight: 19,
    marginBottom: 16,
  },
  composerBox: {
    backgroundColor: "rgba(255, 255, 255, 0.98)",
    borderRadius: 22,
    padding: 14,
    borderWidth: 1.2,
    borderColor: "#DCE7FA",
    shadowColor: "#1E3A8A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 16,
  },
  composerInput: {
    minHeight: 62,
    maxHeight: 120,
    fontSize: 14,
    lineHeight: 20,
    color: "#0F172A",
    paddingTop: 2,
    paddingBottom: 10,
  },
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 10,
  },
  tagChip: {
    backgroundColor: "#EEF4FF",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  tagChipText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#2563EB",
  },
  composerToolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  composerLeftActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  roundToolBtn: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    backgroundColor: "#EEF4FF",
    borderWidth: 1,
    borderColor: "#DBEAFE",
    alignItems: "center",
    justifyContent: "center",
  },
  roundToolBtnActive: {
    backgroundColor: "#DBEAFE",
    borderColor: "#93C5FD",
  },
  writeAiShell: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    overflow: "hidden",
    shadowColor: "#2563EB",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  writeAiPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  writeAiText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#1E3A8A",
  },
  matchCtaShell: {
    borderRadius: 28,
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 5,
  },
  matchCtaBtn: {
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  ctaTopSheen: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 26,
  },
  matchCtaText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: 0.1,
  },

  /* 5. Explore Services Section */
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0F172A",
    letterSpacing: -0.3,
  },
  seeAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#7C3AED",
  },
  servicesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  serviceCardShell: {
    width: CARD_WIDTH,
    minHeight: 164,
    borderRadius: 22,
    borderWidth: 1.2,
    overflow: "hidden",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 4,
  },
  serviceCardGradient: {
    flex: 1,
    padding: 16,
    justifyContent: "space-between",
    position: "relative",
  },
  serviceIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.9)",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  serviceTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 4,
  },
  serviceSubtitle: {
    fontSize: 11.5,
    color: "#475569",
    lineHeight: 16,
    marginBottom: 14,
  },
  actionLinkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: "auto",
  },
  actionLinkText: {
    fontSize: 12,
    fontWeight: "700",
  },



  /* 6. See All Modal Sheet */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.4)",
    justifyContent: "flex-end",
  },
  sheetCard: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    maxHeight: "78%",
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#CBD5E1",
    alignSelf: "center",
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
  },
  sheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  sheetList: {
    gap: 10,
    paddingBottom: 8,
  },
  sheetServiceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  sheetRowTextCol: {
    flex: 1,
  },
  sheetRowTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 2,
  },
  sheetRowSub: {
    fontSize: 12,
    color: "#64748B",
    lineHeight: 16,
  },
});
