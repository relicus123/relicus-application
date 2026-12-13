import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  ActivityIndicator,
  Linking,
  StyleSheet,
} from "react-native";
import { MotiView } from "moti";
import {
  User,
  Bell,
  Shield,
  ChevronRight,
  LogOut,
  Edit,
  X,
  GraduationCap,
  Smartphone,
} from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Icon3D } from "../../components/Icon3D";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { GlossyMeshBackdrop } from "../../components/GlossyMeshBackdrop";
import { useAuthStore } from "../../store/auth.store";
import { useSkillsStore } from "../../store/skills.store";
import { useCoachingStore } from "../../store/coaching.store";
import {
  fetchUserDevices,
  revokeDevice,
  getOrCreateDeviceId,
  type UserDevice,
} from "../../lib/deviceService";
import { Typography } from "../../components/Typography";
import { GlassSurface } from "../../components/GlassSurface";
import { BentoCard, BentoCardPressable } from "../../components/BentoCard";

export default function ProfileScreen() {
  const router = useRouter();

  const authStore = useAuthStore();
  const skillsStore = useSkillsStore();
  const coachingStore = useCoachingStore();
  const user = authStore.currentUser;
  const userId = user?.id;

  const name = user?.username || "Guest";
  const email = user?.email || "No Email";
  const phone = user?.phone || "No Phone";

  const [isEditing, setIsEditing] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [tempName, setTempName] = useState(name);
  const [tempEmail, setTempEmail] = useState(email);
  const [tempPhone, setTempPhone] = useState(phone);

  const [showDevicesModal, setShowDevicesModal] = useState(false);
  const [devices, setDevices] = useState<UserDevice[]>([]);
  const [currentDeviceId, setCurrentDeviceId] = useState<string>("");
  const [loadingDevices, setLoadingDevices] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const loadDevices = async () => {
    setLoadingDevices(true);
    try {
      const [devs, curId] = await Promise.all([
        fetchUserDevices(),
        getOrCreateDeviceId(),
      ]);
      setDevices(devs);
      setCurrentDeviceId(curId);
    } catch (e) {
      console.warn("Failed to load devices:", e);
    } finally {
      setLoadingDevices(false);
    }
  };

  useEffect(() => {
    if (!userId) return;
    coachingStore.fetchCoachingData().then(() => {
      coachingStore.recordDailyActivity();
    });
  }, [userId]);

  const testAttempts = coachingStore.testAttempts || [];
  const learningStreak = coachingStore.learningStreak ?? 0;

  const avgScore =
    testAttempts.length > 0
      ? Math.round(
          testAttempts.reduce(
            (acc, t) =>
              acc + (Number(t.score) / (Number(t.maxScore) || 100)) * 100,
            0
          ) / testAttempts.length
        )
      : 0;

  const stats = [
    { label: "Mocks Taken", value: String(testAttempts.length) },
    { label: "Avg Score", value: testAttempts.length > 0 ? `${avgScore}%` : "-" },
    { label: "Day Streak", value: `${learningStreak}🔥` },
  ];

  const menuItems = [
    {
      icon: User,
      icon3dName: "user",
      label: "Edit Profile",
      description: "Update your information",
      colors: ["#FFFFFF", "#EBF3FF"] as const,
      iconColor: "#3B4981",
      tone: "cobalt" as const,
      onPress: () => {
        setTempName(name);
        setTempEmail(email);
        setTempPhone(phone);
        setIsEditing(true);
      },
    },
    {
      icon: Smartphone,
      icon3dName: "shield",
      label: "Devices & Security",
      description: "Manage your 2 active logged-in devices",
      colors: ["#FFFFFF", "#DCFCE7"] as const,
      iconColor: "#15803D",
      tone: "emerald" as const,
      onPress: () => {
        setShowDevicesModal(true);
        loadDevices();
      },
    },
    {
      icon: Bell,
      icon3dName: "bell",
      label: "Notifications",
      description: "Faculty announcements & alerts",
      colors: ["#FFFFFF", "#EDE9FE"] as const,
      iconColor: "#6D28D9",
      tone: "violet" as const,
      onPress: () => router.push("/(tabs)/notifications" as any),
    },
    {
      icon: Shield,
      icon3dName: "shield",
      label: "Privacy Policy",
      description: "Terms, privacy & student data protection",
      colors: ["#FFFFFF", "#DBEAFE"] as const,
      iconColor: "#1C4966",
      tone: "cobalt" as const,
      onPress: () => router.push("/profile/privacy" as any),
    },
  ];

  return (
    <View className="flex-1">
      <GlossyMeshBackdrop tone="indigo" />

      <ScrollView
        contentContainerStyle={{ paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
      >
        <SafeAreaView edges={["top"]}>
          <View className="px-6 pt-3 pb-7">
            <View className="flex-row justify-between items-center mb-6">
              <Typography variant="title" weight="bold" color="primary">
                Profile
              </Typography>
              <TouchableOpacity
                style={styles.frostedEditBtn}
                activeOpacity={0.8}
                onPress={() => {
                  setTempName(name);
                  setTempEmail(email);
                  setTempPhone(phone);
                  setIsEditing(true);
                }}
              >
                <Edit color="#3B4981" size={19} />
              </TouchableOpacity>
            </View>

            <View className="items-center">
              <View style={styles.avatarRingShell}>
                <View style={styles.avatarInnerClip}>
                  <LinearGradient
                    colors={["#FFFFFF", "#E0E7FF", "#C7D2FE"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.avatarGradient}
                  >
                    <Typography
                      variant="heading"
                      weight="bold"
                      style={{ color: "#3B4981" }}
                      className="text-4xl"
                    >
                      {name[0]?.toUpperCase() || "U"}
                    </Typography>
                  </LinearGradient>
                </View>
              </View>

              <Typography
                variant="title"
                weight="bold"
                color="primary"
                className="mb-1"
              >
                {name}
              </Typography>
              <Typography
                variant="bodySecondary"
                color="secondary"
                className="mb-6"
              >
                {email}
              </Typography>

              <View className="flex-row gap-3 w-full">
                {stats.map((stat, index) => (
                  <MotiView
                    key={stat.label}
                    from={{ opacity: 0, translateY: 16 }}
                    animate={{ opacity: 1, translateY: 0 }}
                    transition={{ delay: index * 90 }}
                    className="flex-1"
                  >
                    <GlassSurface
                      rounded="2xl"
                      intensity={65}
                      className="p-3.5 items-center"
                    >
                      <Typography
                        variant="title"
                        weight="bold"
                        color="primary"
                      >
                        {stat.value}
                      </Typography>
                      <Typography
                        variant="caption"
                        color="secondary"
                        className="mt-1"
                      >
                        {stat.label}
                      </Typography>
                    </GlassSurface>
                  </MotiView>
                ))}
              </View>
            </View>
          </View>
        </SafeAreaView>

        <View className="px-5 gap-3.5">
          {menuItems.map((item, index) => (
            <MotiView
              key={item.label}
              from={{ opacity: 0, translateY: 14 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ delay: index * 80 }}
            >
              <BentoCardPressable
                variant="glass"
                tone={item.tone}
                padding="md"
                onPress={item.onPress}
                className="flex-row items-center"
              >
                <LinearGradient
                  colors={item.colors}
                  style={styles.menuIconPill}
                >
                  <Icon3D name={item.icon3dName} size={24} />
                </LinearGradient>
                <View className="flex-1">
                  <Typography weight="bold" color="primary" className="mb-0.5">
                    {item.label}
                  </Typography>
                  <Typography variant="caption" color="secondary">
                    {item.description}
                  </Typography>
                </View>
                <View style={styles.arrowCircle}>
                  <ChevronRight color="#475569" size={18} />
                </View>
              </BentoCardPressable>
            </MotiView>
          ))}

          {/* Entrance Coaching Mock Test History */}
          <MotiView
            from={{ opacity: 0, translateY: 16 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ delay: 320 }}
          >
            <BentoCard variant="glass" tone="cobalt" padding="lg" className="mt-1">
              <View className="flex-row justify-between items-center mb-3">
                <View className="flex-row items-center gap-2">
                  <Icon3D name="graduation-cap" size={24} />
                  <Typography variant="heading" weight="bold" color="primary">
                    Mock Test History
                  </Typography>
                </View>
                <TouchableOpacity
                  onPress={() => router.push("/(tabs)/learning" as any)}
                >
                  <Typography variant="caption" weight="bold" color="primary">
                    Prep Hub →
                  </Typography>
                </TouchableOpacity>
              </View>

              {testAttempts.length === 0 ? (
                <View className="py-4 items-center">
                  <Typography
                    variant="caption"
                    color="secondary"
                    className="text-center mb-4"
                  >
                    No mock tests completed yet. Test your preparation with
                    instant grading!
                  </Typography>
                  <Button
                    size="sm"
                    variant="primary"
                    tone="cobalt"
                    onPress={() => router.push("/(tabs)/learning" as any)}
                  >
                    Take a Mock Test
                  </Button>
                </View>
              ) : (
                <View className="gap-2.5">
                  {testAttempts.slice(0, 5).map((attempt: any, i: number) => (
                    <View
                      key={attempt.id || i}
                      className="p-3 bg-white/85 border border-blue-100 rounded-2xl flex-row justify-between items-center"
                    >
                      <View className="flex-1 mr-2">
                        <Typography
                          weight="bold"
                          color="primary"
                          numberOfLines={1}
                        >
                          {attempt.testName || "Mock Test"}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="secondary"
                          className="text-[10px]"
                        >
                          {attempt.date
                            ? new Date(attempt.date).toLocaleDateString()
                            : "Recent"}{" "}
                          • {attempt.examType || "Entrance"}
                        </Typography>
                      </View>
                      <View className="items-end">
                        <View className="bg-emerald-100 px-2.5 py-0.5 rounded-full mb-0.5">
                          <Typography
                            variant="caption"
                            weight="bold"
                            className="text-emerald-700 text-xs"
                          >
                            {attempt.score}/{attempt.maxScore || 100} (
                            {Math.round(attempt.accuracy || 0)}%)
                          </Typography>
                        </View>
                        <Typography
                          variant="caption"
                          color="secondary"
                          className="text-[9px]"
                        >
                          Score
                        </Typography>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </BentoCard>
          </MotiView>

          <Button
            variant="glass"
            tone="danger"
            size="lg"
            onPress={() => setShowLogoutModal(true)}
            className="mt-2 w-full"
          >
            <LogOut color="#DC2626" size={18} />
            <Typography weight="bold" style={{ color: "#DC2626" }}>
              Logout
            </Typography>
          </Button>

          <View className="items-center mt-5 mb-2">
            <Typography variant="caption" color="secondary" className="mb-1">
              Version 1.3.0
            </Typography>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => Linking.openURL("https://mahajanashok.in/")}
              className="py-1 px-3 rounded-full bg-white/80 border border-white mb-1"
            >
              <Text className="text-[11px] text-[#71818B] font-medium">
                Developed by{" "}
                <Text className="font-bold text-[#1C4966] underline">
                  mahajanashok.in
                </Text>
              </Text>
            </TouchableOpacity>
            <Typography
              variant="caption"
              color="secondary"
              className="opacity-60 text-[10px]"
            >
              © 2026 Relicus. All rights reserved.
            </Typography>
          </View>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={isEditing}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsEditing(false)}
      >
        <View className="flex-1 bg-black/50 justify-center items-center px-6">
          <MotiView
            from={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={styles.modalCardShell}
          >
            <LinearGradient
              colors={["#FFFFFF", "#F6F9FF", "#ECF3FF"]}
              style={StyleSheet.absoluteFillObject}
              pointerEvents="none"
            />
            <View className="flex-row justify-between items-center mb-6">
              <Typography variant="title" weight="bold" color="primary">
                Edit Profile
              </Typography>
              <TouchableOpacity
                onPress={() => setIsEditing(false)}
                className="p-2 bg-white rounded-full border border-slate-200"
              >
                <X color="#1C4966" size={20} />
              </TouchableOpacity>
            </View>

            <View className="gap-4">
              <Input
                label="Full Name"
                value={tempName}
                onChangeText={setTempName}
                placeholder="Enter your name"
              />

              <Input
                label="Email Address"
                keyboardType="email-address"
                value={tempEmail}
                onChangeText={setTempEmail}
                placeholder="Enter your email"
              />

              <Input
                label="Phone Number"
                keyboardType="phone-pad"
                value={tempPhone}
                onChangeText={setTempPhone}
                placeholder="Enter your phone number"
              />
            </View>

            <View className="flex-row gap-3 mt-6">
              <View className="flex-1">
                <Button
                  variant="glass"
                  tone="indigo"
                  onPress={() => setIsEditing(false)}
                >
                  Cancel
                </Button>
              </View>
              <View className="flex-1">
                <Button
                  variant="primary"
                  tone="indigo"
                  onPress={async () => {
                    try {
                      await authStore.updateProfile({
                        username: tempName,
                        email: tempEmail,
                        phone: tempPhone,
                      });
                      setIsEditing(false);
                    } catch (error: any) {
                      Alert.alert("Update Failed", error.message);
                    }
                  }}
                >
                  Save
                </Button>
              </View>
            </View>
          </MotiView>
        </View>
      </Modal>

      {/* Custom Universal Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => !isLoggingOut && setShowLogoutModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(15, 23, 42, 0.7)",
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: 24,
          }}
        >
          <MotiView
            from={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={styles.logoutCardShell}
          >
            <LinearGradient
              colors={["#FFFFFF", "#FFF8F8", "#FEF2F2"]}
              style={StyleSheet.absoluteFillObject}
              pointerEvents="none"
            />
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 20,
                backgroundColor: "#FEE2E2",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 14,
                borderWidth: 1,
                borderColor: "#FECACA",
              }}
            >
              <LogOut color="#DC2626" size={26} strokeWidth={2.4} />
            </View>

            <Text
              style={{
                fontSize: 19,
                fontWeight: "800",
                color: "#0F172A",
                marginBottom: 8,
                textAlign: "center",
              }}
            >
              Log Out of Relicus?
            </Text>

            <Text
              style={{
                fontSize: 13,
                color: "#475569",
                textAlign: "center",
                lineHeight: 18,
                marginBottom: 22,
                paddingHorizontal: 4,
              }}
            >
              Are you sure you want to log out? You will need to sign in again
              to access your courses, mock tests, and roadmaps.
            </Text>

            <View style={{ flexDirection: "row", gap: 12, width: "100%" }}>
              <View style={{ flex: 1 }}>
                <Button
                  variant="glass"
                  tone="indigo"
                  size="md"
                  disabled={isLoggingOut}
                  onPress={() => setShowLogoutModal(false)}
                >
                  Cancel
                </Button>
              </View>

              <View style={{ flex: 1 }}>
                <Button
                  variant="primary"
                  tone="danger"
                  size="md"
                  loading={isLoggingOut}
                  disabled={isLoggingOut}
                  onPress={async () => {
                    if (isLoggingOut) return;
                    setIsLoggingOut(true);
                    try {
                      skillsStore.resetAll();
                      await authStore.logout();
                    } catch (err) {
                      console.warn("Logout error:", err);
                    } finally {
                      setIsLoggingOut(false);
                      setShowLogoutModal(false);
                      router.replace({
                        pathname: "/landing",
                        params: { logout: "true" },
                      } as any);
                    }
                  }}
                >
                  Log Out
                </Button>
              </View>
            </View>
          </MotiView>
        </View>
      </Modal>

      {/* Devices & Active Sessions Management Modal */}
      <Modal
        visible={showDevicesModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowDevicesModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(15, 23, 42, 0.7)",
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: 20,
          }}
        >
          <MotiView
            from={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={styles.devicesCardShell}
          >
            <LinearGradient
              colors={["#FFFFFF", "#F4FBF7", "#ECFDF5"]}
              style={StyleSheet.absoluteFillObject}
              pointerEvents="none"
            />

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: "#DCFCE7",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Smartphone color="#15803D" size={22} />
                </View>
                <View>
                  <Text
                    style={{ fontSize: 17, fontWeight: "800", color: "#0F172A" }}
                  >
                    Logged In Devices
                  </Text>
                  <Text style={{ fontSize: 12, color: "#64748B" }}>
                    {devices.length}/2 Active Devices
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setShowDevicesModal(false)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: "#FFFFFF",
                  borderWidth: 1,
                  borderColor: "#E2E8F0",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X color="#64748B" size={18} />
              </TouchableOpacity>
            </View>

            <View
              style={{
                backgroundColor: "rgba(255,255,255,0.85)",
                borderRadius: 14,
                padding: 12,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: "#E2E8F0",
              }}
            >
              <Text style={{ fontSize: 12, color: "#475569", lineHeight: 17 }}>
                Relicus limits each student account to{" "}
                <Text style={{ fontWeight: "700" }}>2 active devices</Text>.
                Logging in from a 3rd device automatically signs out your
                oldest session.
              </Text>
            </View>

            {loadingDevices ? (
              <View style={{ paddingVertical: 32, alignItems: "center" }}>
                <ActivityIndicator size="small" color="#059669" />
                <Text
                  style={{ marginTop: 8, fontSize: 12, color: "#64748B" }}
                >
                  Checking active devices...
                </Text>
              </View>
            ) : devices.length === 0 ? (
              <View style={{ paddingVertical: 24, alignItems: "center" }}>
                <Text style={{ fontSize: 13, color: "#64748B" }}>
                  No active devices recorded yet.
                </Text>
              </View>
            ) : (
              <View style={{ gap: 10, marginBottom: 16 }}>
                {devices.map((device) => {
                  const isCurrent = device.device_id === currentDeviceId;
                  const isRevoking = revokingId === device.device_id;
                  const formattedDate = new Date(
                    device.last_active_at
                  ).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <View
                      key={device.id}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: 14,
                        borderRadius: 16,
                        backgroundColor: isCurrent ? "#F0FDF4" : "#FFFFFF",
                        borderWidth: 1,
                        borderColor: isCurrent ? "#BBF7D0" : "#E2E8F0",
                      }}
                    >
                      <View style={{ flex: 1, marginRight: 10 }}>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 6,
                            marginBottom: 2,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 14,
                              fontWeight: "700",
                              color: "#0F172A",
                            }}
                            numberOfLines={1}
                          >
                            {device.device_name || "Unknown Device"}
                          </Text>
                          {isCurrent && (
                            <View
                              style={{
                                backgroundColor: "#22C55E",
                                paddingHorizontal: 6,
                                paddingVertical: 2,
                                borderRadius: 6,
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 10,
                                  fontWeight: "800",
                                  color: "#FFFFFF",
                                }}
                              >
                                THIS DEVICE
                              </Text>
                            </View>
                          )}
                        </View>
                        <Text style={{ fontSize: 11, color: "#64748B" }}>
                          Active: {formattedDate}
                        </Text>
                      </View>

                      {!isCurrent && (
                        <Button
                          size="sm"
                          variant="glass"
                          tone="danger"
                          loading={isRevoking}
                          onPress={() => {
                            Alert.alert(
                              "Log Out Device?",
                              `Disconnect ${
                                device.device_name || "this device"
                              } from your account?`,
                              [
                                { text: "Cancel", style: "cancel" },
                                {
                                  text: "Log Out",
                                  style: "destructive",
                                  onPress: async () => {
                                    setRevokingId(device.device_id);
                                    await revokeDevice(device.device_id);
                                    setRevokingId(null);
                                    loadDevices();
                                  },
                                },
                              ]
                            );
                          }}
                        >
                          Log Out
                        </Button>
                      )}
                    </View>
                  );
                })}
              </View>
            )}

            <Button
              variant="primary"
              tone="emerald"
              size="md"
              onPress={() => setShowDevicesModal(false)}
              className="w-full mt-2"
            >
              Done
            </Button>
          </MotiView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  frostedEditBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderWidth: 1.2,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#3B4981",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  avatarRingShell: {
    width: 96,
    height: 96,
    borderRadius: 48,
    padding: 3.5,
    backgroundColor: "#FFFFFF",
    marginBottom: 14,
    shadowColor: "#4F46E5",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
  },
  avatarInnerClip: {
    flex: 1,
    borderRadius: 45,
    overflow: "hidden",
  },
  avatarGradient: {
    flex: 1,
    borderRadius: 45,
    alignItems: "center",
    justifyContent: "center",
  },
  menuIconPill: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
    borderWidth: 1.2,
    borderColor: "#FFFFFF",
    shadowColor: "#1E3A8A",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  arrowCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  modalCardShell: {
    width: "100%",
    borderRadius: 28,
    padding: 24,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 14,
  },
  logoutCardShell: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 28,
    padding: 24,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    alignItems: "center",
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 24,
    elevation: 14,
  },
  devicesCardShell: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 28,
    padding: 24,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 24,
    elevation: 14,
  },
});
