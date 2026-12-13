import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Alert,
  StyleSheet,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { MotiView } from "moti";
import {
  Wind,
  Heart,
  Activity,
  BookOpen,
  Smile,
  CheckSquare,
  Play,
  Pause,
  ArrowLeft,
  ShieldAlert,
} from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

import { Typography } from "../../components/Typography";
import { BentoCard } from "../../components/BentoCard";
import { Button } from "../../components/Button";
import { GlossyMeshBackdrop } from "../../components/GlossyMeshBackdrop";
import { CrisisDisclaimerModal } from "../../components/CrisisDisclaimerModal";
import { Illustration3D } from "../../components/Illustration3D";
import { useMindfulnessStore } from "../../store/mindfulness.store";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export default function Mindfulness() {
  const router = useRouter();
  const [isPlaying, setIsPlaying] = useState(false);
  const [moodText, setMoodText] = useState("");
  const [showCrisisModal, setShowCrisisModal] = useState(false);

  const [refreshing, setRefreshing] = useState(false);
  const store = useMindfulnessStore();

  useFocusEffect(
    useCallback(() => {
      store.fetchAllMindfulnessContent();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await store.fetchAllMindfulnessContent(true);
    setRefreshing(false);
  };

  const activities = useMemo(() => {
    return (store.activities || []).map((a: any) => {
      const iconMatch = a.icon_type;
      const icon =
        iconMatch === "Wind" ? Wind : iconMatch === "Heart" ? Heart : Activity;
      let colors = ["#a584ef", "#d3c3f7"];
      if (a.gradient) {
        const matched = a.gradient.match(/\[(.*?)\]/g);
        if (matched && matched.length >= 2) {
          colors = [
            matched[0].replace(/[\[\]]/g, ""),
            matched[1].replace(/[\[\]]/g, ""),
          ];
        }
      }
      return {
        title: a.title,
        icon: icon,
        description: a.description || "Guided session",
        duration: a.duration ? `${a.duration} min` : "5 min",
        colors: colors,
      };
    });
  }, [store.activities]);

  const affirmations = store.affirmations || [];
  const todoItems = (store.tasks || []).map((t: any) => ({
    id: t.id,
    text: t.title,
    completed: store.completedActivities.includes(String(t.id)),
  }));

  const toggleTodo = (id: string | number) => {
    store.toggleActivityComplete(String(id));
  };

  return (
    <View className="flex-1">
      <GlossyMeshBackdrop tone="violet" />

      <ScrollView
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#6D28D9"
          />
        }
      >
        <SafeAreaView edges={["top"]}>
          <View className="px-6 pt-3 pb-6">
            <View className="flex-row items-center justify-between mb-1.5">
              <View className="flex-row items-center gap-3.5">
                <TouchableOpacity
                  onPress={() => router.back()}
                  style={styles.frostedBackBtn}
                  activeOpacity={0.75}
                >
                  <ArrowLeft color="#5B21B6" size={20} />
                </TouchableOpacity>
                <View>
                  <Typography
                    variant="heading"
                    weight="bold"
                    color="primary"
                    className="text-xl"
                  >
                    Mindfulness
                  </Typography>
                  <Typography variant="caption" color="secondary">
                    Find your inner peace
                  </Typography>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => setShowCrisisModal(true)}
                style={styles.crisisPillShell}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={["#EF4444", "#DC2626", "#991B1B"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.crisisPillGradient}
                >
                  <ShieldAlert color="#FFFFFF" size={14} />
                  <Typography
                    variant="caption"
                    className="text-white font-bold text-[11px]"
                  >
                    Crisis Help
                  </Typography>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>

        <View className="px-6 gap-5">
          {/* Glossy Audio Player Card */}
          <MotiView
            from={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <BentoCard
              variant="glass"
              tone="violet"
              padding="lg"
              className="flex-row items-center justify-between"
            >
              <View className="flex-1">
                <Typography variant="caption" color="secondary" className="mb-1">
                  Currently Playing
                </Typography>
                <Typography
                  variant="title"
                  weight="bold"
                  color="primary"
                  className="mb-3"
                >
                  Ocean Waves &amp; Calm Focus
                </Typography>
                <View className="flex-row items-center gap-2 pr-4">
                  <Typography
                    variant="caption"
                    color="secondary"
                    className="text-[10px]"
                  >
                    12:34
                  </Typography>
                  <View className="flex-1 h-2 bg-purple-100 rounded-full overflow-hidden">
                    <LinearGradient
                      colors={["#8B5CF6", "#6D28D9"]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={{ width: "50%", height: "100%", borderRadius: 999 }}
                    />
                  </View>
                  <Typography
                    variant="caption"
                    color="secondary"
                    className="text-[10px]"
                  >
                    20:00
                  </Typography>
                </View>
              </View>

              <View className="flex-row items-center gap-2">
                <Illustration3D name="brain" size={64} />
                <TouchableOpacity
                  onPress={() => setIsPlaying(!isPlaying)}
                  style={styles.playOrbShell}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={["#8B5CF6", "#6D28D9", "#4C1D95"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
                  >
                    {isPlaying ? (
                      <Pause color="white" size={24} fill="white" />
                    ) : (
                      <Play color="white" size={24} fill="white" className="ml-1" />
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </BentoCard>
          </MotiView>

          {/* Daily Activities */}
          <View className="gap-3">
            <Typography
              variant="title"
              weight="bold"
              color="primary"
              className="px-1"
            >
              Daily Activities
            </Typography>
            <View className="gap-3">
              {activities.map((activity, index) => {
                const Icon = activity.icon;
                return (
                  <MotiView
                    key={activity.title}
                    from={{ opacity: 0, translateY: 15 }}
                    animate={{ opacity: 1, translateY: 0 }}
                    transition={{ delay: index * 100 }}
                    style={styles.activityCardShell}
                  >
                    <LinearGradient
                      colors={["#FFFFFF", "#F5F0FF", "#EADFFF"]}
                      className="p-4"
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <LinearGradient
                        colors={[
                          "rgba(255,255,255,0.9)",
                          "rgba(255,255,255,0)",
                        ]}
                        style={StyleSheet.absoluteFillObject}
                        pointerEvents="none"
                      />
                      <View className="flex-row items-center gap-3">
                        <View className="w-12 h-12 bg-white rounded-[16px] items-center justify-center border border-purple-100 shadow-2xs">
                          <Icon color="#6D28D9" size={22} />
                        </View>
                        <View className="flex-1">
                          <Typography variant="body" weight="bold" color="primary">
                            {activity.title}
                          </Typography>
                          <Typography
                            variant="caption"
                            color="secondary"
                            className="mt-0.5 opacity-80"
                          >
                            {activity.description}
                          </Typography>
                        </View>
                        <View className="bg-white px-3 py-1.5 rounded-full border border-purple-200/70">
                          <Typography
                            variant="caption"
                            weight="bold"
                            style={{ color: "#6D28D9" }}
                          >
                            {activity.duration}
                          </Typography>
                        </View>
                      </View>
                    </LinearGradient>
                  </MotiView>
                );
              })}
            </View>
          </View>

          {/* Daily Affirmations */}
          <MotiView
            from={{ opacity: 0, translateY: 15 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ delay: 350 }}
          >
            <BentoCard variant="glass" tone="violet" padding="lg">
              <View className="flex-row items-center gap-2 mb-4">
                <View className="w-8 h-8 rounded-full bg-purple-100 items-center justify-center">
                  <Smile color="#6D28D9" size={18} />
                </View>
                <Typography variant="body" weight="bold" color="primary">
                  Daily Affirmations
                </Typography>
              </View>
              <View className="gap-2.5">
                {affirmations.map((affirmation, index) => (
                  <View
                    key={index}
                    className="p-3.5 bg-white/85 rounded-2xl border border-purple-100"
                  >
                    <Typography
                      variant="caption"
                      weight="bold"
                      className="text-center text-[#5B21B6]"
                    >
                      "{affirmation}"
                    </Typography>
                  </View>
                ))}
              </View>
            </BentoCard>
          </MotiView>

          {/* Mood Journal */}
          <MotiView
            from={{ opacity: 0, translateY: 15 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ delay: 450 }}
          >
            <BentoCard variant="glass" tone="violet" padding="lg">
              <View className="flex-row items-center gap-2 mb-4">
                <View className="w-8 h-8 rounded-full bg-purple-100 items-center justify-center">
                  <BookOpen color="#6D28D9" size={18} />
                </View>
                <Typography variant="body" weight="bold" color="primary">
                  Mood Journal
                </Typography>
              </View>
              <TextInput
                value={moodText}
                onChangeText={setMoodText}
                placeholder="How are you feeling today?"
                placeholderTextColor="#79747e"
                multiline
                numberOfLines={4}
                className="bg-white/90 border border-purple-200/80 rounded-2xl p-4 min-h-[100px] text-[15px] text-[#1d1b20] mb-4 font-sans text-left align-top"
              />
              <Button
                onPress={async () => {
                  if (!moodText.trim()) return;
                  await store.addJournalEntry({
                    content: moodText,
                    mood: "neutral",
                  });
                  setMoodText("");
                  Alert.alert("Success", "Journal entry saved successfully!");
                }}
                variant="primary"
                tone="violet"
                size="lg"
                className="w-full"
              >
                Save Entry
              </Button>
            </BentoCard>
          </MotiView>

          {/* Today's Tasks */}
          <MotiView
            from={{ opacity: 0, translateY: 15 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ delay: 550 }}
          >
            <BentoCard
              variant="glass"
              tone="violet"
              padding="lg"
              className="mb-2"
            >
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-row items-center gap-2">
                  <View className="w-8 h-8 rounded-full bg-purple-100 items-center justify-center">
                    <CheckSquare color="#6D28D9" size={18} />
                  </View>
                  <Typography variant="body" weight="bold" color="primary">
                    Today's Tasks
                  </Typography>
                </View>
                <View className="bg-purple-100 px-2.5 py-1 rounded-full">
                  <Typography
                    variant="caption"
                    weight="bold"
                    style={{ color: "#6D28D9" }}
                  >
                    {todoItems.filter((i) => i.completed).length}/
                    {todoItems.length}
                  </Typography>
                </View>
              </View>

              <View className="gap-3">
                {todoItems.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    className="flex-row items-center p-3.5 bg-white/85 rounded-2xl border border-purple-100 gap-3"
                    activeOpacity={0.75}
                    onPress={() => toggleTodo(item.id)}
                  >
                    <View
                      className={twMerge(
                        clsx(
                          "w-5 h-5 rounded-[6px] border-2 flex items-center justify-center",
                          item.completed
                            ? "bg-[#6D28D9] border-[#6D28D9]"
                            : "border-[#6D28D9]"
                        )
                      )}
                    >
                      {item.completed && (
                        <CheckSquare color="white" size={12} />
                      )}
                    </View>
                    <Typography
                      variant="caption"
                      weight={item.completed ? "medium" : "bold"}
                      color={item.completed ? "secondary" : "primary"}
                      className={twMerge(
                        clsx(
                          "flex-1",
                          item.completed && "line-through opacity-70"
                        )
                      )}
                    >
                      {item.text}
                    </Typography>
                  </TouchableOpacity>
                ))}
              </View>
            </BentoCard>
          </MotiView>

          {/* Medical & Crisis Helpline Notice Banner */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setShowCrisisModal(true)}
          >
            <BentoCard
              variant="glass"
              tone="amber"
              padding="md"
              className="flex-row items-center gap-3"
            >
              <View className="w-10 h-10 rounded-xl bg-amber-100 items-center justify-center">
                <ShieldAlert color="#B45309" size={20} />
              </View>
              <View className="flex-1">
                <Typography
                  variant="caption"
                  weight="bold"
                  className="text-amber-900 text-xs"
                >
                  Need Immediate Help or In Crisis?
                </Typography>
                <Typography
                  variant="caption"
                  className="text-amber-800 text-[11px] leading-4 mt-0.5"
                >
                  Relicus is not an emergency medical service. Tap to view 24/7
                  confidential crisis helplines (Tele-MANAS 14416, 988, 112).
                </Typography>
              </View>
            </BentoCard>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <CrisisDisclaimerModal
        visible={showCrisisModal}
        onClose={() => setShowCrisisModal(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frostedBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderWidth: 1.2,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#6D28D9",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  crisisPillShell: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    overflow: "hidden",
    shadowColor: "#DC2626",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
  crisisPillGradient: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7.5,
  },
  playOrbShell: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.35)",
    shadowColor: "#6D28D9",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 6,
  },
  activityCardShell: {
    borderRadius: 24,
    borderWidth: 1.3,
    borderColor: "#FFFFFF",
    overflow: "hidden",
    shadowColor: "#6D28D9",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.09,
    shadowRadius: 14,
    elevation: 3,
  },
});
