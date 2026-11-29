import React, { useEffect } from "react";
import { Tabs, useRouter } from "expo-router";
import { Home, Sparkles, GraduationCap, Compass, User } from "lucide-react-native";
import { Platform, View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { useAuthStore } from "../../store/auth.store";

export default function TabLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const currentUser = useAuthStore((s) => s.currentUser);
  const isHydrated = useAuthStore((s) => s.isHydrated);

  const bottomInset = insets.bottom > 0 ? insets.bottom : (Platform.OS === 'ios' ? 20 : 12);

  useEffect(() => {
    if (isHydrated && !currentUser) {
      router.replace("/landing" as any);
    }
  }, [isHydrated, currentUser]);

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        tabBarActiveTintColor: "#1C4966",
        tabBarInactiveTintColor: "#87959D",
        headerShown: false,
        tabBarBackground: () => (
          Platform.OS === "ios" ? (
            <BlurView
              intensity={80}
              tint="light"
              style={[StyleSheet.absoluteFill, { borderRadius: 32, overflow: "hidden" }]}
            />
          ) : (
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: "rgba(255, 255, 255, 0.92)",
                  borderRadius: 32,
                },
              ]}
            />
          )
        ),
        tabBarStyle: {
          position: "absolute",
          bottom: bottomInset,
          left: 16,
          right: 16,
          height: 64,
          borderRadius: 32,
          borderWidth: 1.5,
          borderColor: "rgba(255, 255, 255, 0.8)",
          backgroundColor: Platform.OS === "ios" ? "transparent" : "rgba(255, 255, 255, 0.92)",
          paddingBottom: 0,
          paddingTop: 0,
          elevation: 12,
          shadowColor: "#0F283C",
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.12,
          shadowRadius: 16,
        },
        tabBarItemStyle: {
          height: 64,
          justifyContent: "center",
          alignItems: "center",
          paddingVertical: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "700",
          marginTop: 2,
          letterSpacing: -0.2,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <View className={focused ? "bg-primary/10 px-3.5 py-1 rounded-2xl items-center justify-center border border-primary/20 shadow-2xs" : "items-center justify-center py-1"}>
              <Home color={focused ? "#1C4966" : color} size={21} fill={focused ? "#1C4966" : "none"} strokeWidth={focused ? 2 : 1.8} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="skills"
        options={{
          href: null,
          title: "Skill Academy",
          tabBarIcon: ({ color, focused }) => (
            <View className={focused ? "bg-primary/10 px-3.5 py-1 rounded-2xl items-center justify-center border border-primary/20 shadow-2xs" : "items-center justify-center py-1"}>
              <Sparkles color={focused ? "#1C4966" : color} size={21} fill={focused ? "#1C4966" : "none"} strokeWidth={focused ? 2 : 1.8} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="learning"
        options={{
          title: "Coaching",
          tabBarIcon: ({ color, focused }) => (
            <View className={focused ? "bg-primary/10 px-3.5 py-1 rounded-2xl items-center justify-center border border-primary/20 shadow-2xs" : "items-center justify-center py-1"}>
              <GraduationCap color={focused ? "#1C4966" : color} size={22} fill={focused ? "#1C4966" : "none"} strokeWidth={focused ? 2 : 1.8} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="knownext"
        options={{
          href: null,
          title: "Know Next",
          tabBarIcon: ({ color, focused }) => (
            <View className={focused ? "bg-primary/10 px-3.5 py-1 rounded-2xl items-center justify-center border border-primary/20 shadow-2xs" : "items-center justify-center py-1"}>
              <Compass color={focused ? "#1C4966" : color} size={21} fill={focused ? "#1C4966" : "none"} strokeWidth={focused ? 2 : 1.8} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <View className={focused ? "bg-primary/10 px-3.5 py-1 rounded-2xl items-center justify-center border border-primary/20 shadow-2xs" : "items-center justify-center py-1"}>
              <User color={focused ? "#1C4966" : color} size={21} fill={focused ? "#1C4966" : "none"} strokeWidth={focused ? 2 : 1.8} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="sessions"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
