import React, { useEffect, useRef } from "react";
import { Tabs, useRouter, usePathname } from "expo-router";
import { Home, Sparkles, GraduationCap, Compass, User } from "lucide-react-native";
import { Icon3D } from "../../components/Icon3D";
import { Platform, View, StyleSheet, BackHandler, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { useAuthStore } from "../../store/auth.store";

export default function TabLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const currentUser = useAuthStore((s) => s.currentUser);
  const isHydrated = useAuthStore((s) => s.isHydrated);

  const bottomInset = insets.bottom > 0 ? insets.bottom : (Platform.OS === 'ios' ? 20 : 12);
  const pathnameRef = useRef<string>(pathname);
  pathnameRef.current = pathname;
  const lastBackPressTime = useRef<number>(0);

  useEffect(() => {
    if (isHydrated && !currentUser) {
      router.replace("/landing" as any);
    }
  }, [isHydrated, currentUser]);

  useEffect(() => {
    if (Platform.OS !== "android") return;

    const onBackPress = () => {
      if (router.canGoBack()) {
        router.back();
        return true;
      }

      const currentPath = pathnameRef.current;
      const isHome = currentPath === "/(tabs)/home" || currentPath === "/" || currentPath === "/home";
      if (!isHome) {
        router.replace("/(tabs)/home" as any);
        return true;
      }

      const now = Date.now();
      if (now - lastBackPressTime.current < 2000) {
        return false;
      }

      lastBackPressTime.current = now;
      Alert.alert(
        "Exit Relicus 🎓",
        "Press back again to exit the application.",
        [{ text: "OK" }],
        { cancelable: true }
      );
      return true;
    };

    const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => sub.remove();
  }, [router]);

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        tabBarActiveTintColor: "#3B4981",
        tabBarInactiveTintColor: "#8E99A8",
        headerShown: false,
        tabBarBackground: () => (
          Platform.OS === "ios" ? (
            <BlurView
              intensity={85}
              tint="light"
              style={[StyleSheet.absoluteFill, { borderRadius: 34, overflow: "hidden" }]}
            />
          ) : (
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: "rgba(255, 255, 255, 0.96)",
                  borderRadius: 34,
                },
              ]}
            />
          )
        ),
        tabBarStyle: {
          position: "absolute",
          bottom: bottomInset,
          left: 24,
          right: 24,
          height: 64,
          borderRadius: 34,
          borderWidth: 1,
          borderColor: "rgba(226, 232, 240, 0.9)",
          backgroundColor: Platform.OS === "ios" ? "transparent" : "rgba(255, 255, 255, 0.96)",
          paddingBottom: 0,
          paddingTop: 0,
          elevation: 14,
          shadowColor: "#0F172A",
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.1,
          shadowRadius: 18,
        },
        tabBarItemStyle: {
          height: 64,
          justifyContent: "center",
          alignItems: "center",
          paddingVertical: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontWeight: "600",
          marginTop: 2,
          letterSpacing: -0.1,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <View style={{ alignItems: "center", justifyContent: "center" }}>
              <Icon3D name="home" size={26} focused={focused} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="skills"
        options={{
          title: "Skills",
          tabBarIcon: ({ color, focused }) => (
            <View style={{ alignItems: "center", justifyContent: "center" }}>
              <Icon3D name="sparkles" size={26} focused={focused} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="learning"
        options={{
          title: "Coaching",
          tabBarIcon: ({ color, focused }) => (
            <View style={{ alignItems: "center", justifyContent: "center" }}>
              <Icon3D name="graduation-cap" size={28} focused={focused} />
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
            <View style={{ alignItems: "center", justifyContent: "center" }}>
              <Icon3D name="compass" size={26} focused={focused} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <View style={{ alignItems: "center", justifyContent: "center" }}>
              <Icon3D name="user" size={26} focused={focused} />
            </View>
          ),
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
