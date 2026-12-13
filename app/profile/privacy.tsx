import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import {
  ArrowLeft,
  Shield,
  FileText,
  ExternalLink,
  Trash2,
} from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuthStore } from "../../store/auth.store";
import { GlossyMeshBackdrop } from "../../components/GlossyMeshBackdrop";
import { BentoCard } from "../../components/BentoCard";
import { Button } from "../../components/Button";

export default function PrivacySecurityScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [activeTab, setActiveTab] = useState<"privacy" | "terms">(
    params?.tab === "terms" ? "terms" : "privacy"
  );

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "Are you absolutely sure you want to delete your Relicus account? All your personal records, mock test progress, and coaching data will be permanently erased. This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Permanently",
          style: "destructive",
          onPress: async () => {
            try {
              await useAuthStore.getState().deleteAccount();
              Alert.alert(
                "Account Deleted",
                "Your account and data have been permanently removed."
              );
              router.replace("/landing" as any);
            } catch (err: any) {
              Alert.alert(
                "Error",
                err?.message || "Failed to delete account. Please try again."
              );
            }
          },
        },
      ]
    );
  };

  return (
    <View className="flex-1">
      <GlossyMeshBackdrop tone="indigo" />

      {/* Frosted Header */}
      <View className="px-6 pb-5 pt-3 border-b border-white/80">
        <SafeAreaView edges={["top"]}>
          <View className="flex-row items-center gap-4 mb-4 mt-1">
            <TouchableOpacity
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace("/landing");
                }
              }}
              className="w-10 h-10 rounded-full bg-white/90 items-center justify-center border border-white shadow-sm"
              activeOpacity={0.75}
            >
              <ArrowLeft color="#1C4966" size={20} />
            </TouchableOpacity>
            <View className="flex-1">
              <Text className="text-xl font-bold text-[#1C4966]">
                Legal & Policies
              </Text>
              <Text className="text-xs text-[#64748B]">
                Last updated: March 2026
              </Text>
            </View>
            <View className="w-10 h-10 rounded-full bg-white/90 items-center justify-center border border-white shadow-sm">
              <Shield color="#1C4966" size={20} />
            </View>
          </View>

          {/* Glossy Tab Selector */}
          <View className="flex-row bg-white/75 p-1.5 rounded-full border border-white shadow-sm">
            <TouchableOpacity
              onPress={() => setActiveTab("privacy")}
              className="flex-1 rounded-full overflow-hidden"
              activeOpacity={0.85}
            >
              {activeTab === "privacy" ? (
                <LinearGradient
                  colors={["#2B6A94", "#1C4966", "#102E42"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  className="py-2.5 items-center flex-row justify-center gap-2"
                >
                  <Shield size={15} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    Privacy Policy
                  </Text>
                </LinearGradient>
              ) : (
                <View className="py-2.5 items-center flex-row justify-center gap-2">
                  <Shield size={15} color="#64748B" />
                  <Text className="text-xs font-bold text-[#64748B]">
                    Privacy Policy
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab("terms")}
              className="flex-1 rounded-full overflow-hidden"
              activeOpacity={0.85}
            >
              {activeTab === "terms" ? (
                <LinearGradient
                  colors={["#2B6A94", "#1C4966", "#102E42"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  className="py-2.5 items-center flex-row justify-center gap-2"
                >
                  <FileText size={15} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    Terms of Service
                  </Text>
                </LinearGradient>
              ) : (
                <View className="py-2.5 items-center flex-row justify-center gap-2">
                  <FileText size={15} color="#64748B" />
                  <Text className="text-xs font-bold text-[#64748B]">
                    Terms of Service
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>

      {/* Content Scroll */}
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === "privacy" ? (
          <View className="gap-4">
            {/* Security Banner */}
            <View style={{ borderRadius: 20, overflow: "hidden" }}>
              <LinearGradient
                colors={["#2B6A94", "#1C4966", "#102E42"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ padding: 20 }}
              >
              <View className="flex-row items-center gap-3 mb-2">
                <View className="w-10 h-10 rounded-xl bg-white/15 items-center justify-center">
                  <Shield color="#FFFFFF" size={22} />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-bold text-white">
                    Your Privacy is Protected
                  </Text>
                  <Text className="text-xs text-white/80">
                    End-to-end encryption & strict access control
                  </Text>
                </View>
              </View>
              <Text className="text-xs text-white/90 leading-5">
                Relicus adheres to strict student confidentiality guidelines. We never sell, rent, or monetize personal student learning records or test data.
              </Text>
              </LinearGradient>
            </View>

            {/* Section 1 */}
            <View className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm gap-2">
              <Text className="text-sm font-bold text-[#1C4966]">
                1. Information We Collect
              </Text>
              <Text className="text-xs text-[#475569] leading-5">
                • <Text className="font-semibold text-[#0F172A]">Student Profile:</Text> Name, email address, contact phone, and target entrance exam preferences (e.g. JEE, NEET, CUET).{"\n"}
                • <Text className="font-semibold text-[#0F172A]">Academic & Performance Data:</Text> Completed mock tests, accuracy, time per question, doubt queries, and study streaks.{"\n"}
                • <Text className="font-semibold text-[#0F172A]">Counseling Logs:</Text> Confidential mentorship requests and faculty session feedback.
              </Text>
            </View>

            {/* Section 2 */}
            <View className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm gap-2">
              <Text className="text-sm font-bold text-[#1C4966]">
                2. How We Use Your Data
              </Text>
              <Text className="text-xs text-[#475569] leading-5">
                • Delivering tailored syllabus roadmaps, video modules, and adaptive practice tests.{"\n"}
                • Computing instant percentiles, rankings, and learning streaks.{"\n"}
                • Communicating faculty announcements, live sessions, and syllabus updates.
              </Text>
            </View>

            {/* Section 3 */}
            <View className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm gap-2">
              <Text className="text-sm font-bold text-[#1C4966]">
                3. Encryption & Row-Level Security
              </Text>
              <Text className="text-xs text-[#475569] leading-5">
                All network communication is secured over TLS 1.3 encryption. In our database, Row-Level Security (RLS) guarantees that only you can view or modify your personal mock test attempts and study history.
              </Text>
            </View>

            {/* Section 4 */}
            <View className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm gap-2">
              <Text className="text-sm font-bold text-[#1C4966]">
                4. Data Rights & Account Deletion
              </Text>
              <Text className="text-xs text-[#475569] leading-5">
                You maintain complete ownership of your personal data. In compliance with Google Play Store policies, you may permanently delete your account and all associated test, journal, and coaching records directly using the Danger Zone below, or request external deletion without installing the app by visiting our web portal.
              </Text>
            </View>

            {/* External Links */}
            <TouchableOpacity
              onPress={() => Linking.openURL("https://www.relicus.in/privacy-policy#rights")}
              className="bg-white border border-[#1C4966]/20 p-4 rounded-2xl flex-row items-center justify-between shadow-sm mb-1"
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-[#1C4966]/5 items-center justify-center">
                  <ExternalLink color="#1C4966" size={18} />
                </View>
                <View>
                  <Text className="text-xs font-bold text-[#1C4966]">
                    Online Account & Data Deletion Request
                  </Text>
                  <Text className="text-[11px] text-[#64748B]">
                    relicus.in/privacy-policy#rights
                  </Text>
                </View>
              </View>
              <ArrowLeft
                color="#71818B"
                size={16}
                style={{ transform: [{ rotate: "180deg" }] }}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => Linking.openURL("https://www.relicus.in/privacy-policy")}
              className="bg-white border border-[#1C4966]/20 p-4 rounded-2xl flex-row items-center justify-between shadow-sm"
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-[#1C4966]/5 items-center justify-center">
                  <ExternalLink color="#1C4966" size={18} />
                </View>
                <View>
                  <Text className="text-xs font-bold text-[#1C4966]">
                    View Official Privacy Policy Webpage
                  </Text>
                  <Text className="text-[11px] text-[#64748B]">
                    relicus.in/privacy-policy
                  </Text>
                </View>
              </View>
              <ArrowLeft
                color="#71818B"
                size={16}
                style={{ transform: [{ rotate: "180deg" }] }}
              />
            </TouchableOpacity>
          </View>
        ) : (
          <View className="gap-4">
            {/* Terms Content */}
            <View className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm gap-2">
              <Text className="text-sm font-bold text-[#1C4966]">
                1. Acceptance of Terms
              </Text>
              <Text className="text-xs text-[#475569] leading-5">
                By creating an account on Relicus, you agree to these student terms of service. Our platform provides structured entrance coaching, educational resources, and career guidance tools.
              </Text>
            </View>

            <View className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm gap-2">
              <Text className="text-sm font-bold text-[#1C4966]">
                2. Academic Code of Conduct
              </Text>
              <Text className="text-xs text-[#475569] leading-5">
                • Students are expected to maintain respectful, constructive conduct on Doubt Desks and mentorship channels.{"\n"}
                • Relicus learning materials, practice questions, and notes are protected by intellectual property laws and may not be copied or distributed.
              </Text>
            </View>

            <View className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm gap-2">
              <Text className="text-sm font-bold text-[#1C4966]">
                3. Mock Tests & Evaluations
              </Text>
              <Text className="text-xs text-[#475569] leading-5">
                Mock tests and estimated percentiles are designed to aid competitive preparation according to official syllabus blueprints. Faculty regularly review and calibrate question banks.
              </Text>
            </View>

            {/* External Link */}
            <TouchableOpacity
              onPress={() => Linking.openURL("https://www.relicus.in/terms-conditions")}
              className="bg-white border border-[#1C4966]/20 p-4 rounded-2xl flex-row items-center justify-between shadow-sm"
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-[#1C4966]/5 items-center justify-center">
                  <ExternalLink color="#1C4966" size={18} />
                </View>
                <View>
                  <Text className="text-xs font-bold text-[#1C4966]">
                    View Official Terms & Conditions Webpage
                  </Text>
                  <Text className="text-[11px] text-[#64748B]">
                    relicus.in/terms-conditions
                  </Text>
                </View>
              </View>
              <ArrowLeft
                color="#71818B"
                size={16}
                style={{ transform: [{ rotate: "180deg" }] }}
              />
            </TouchableOpacity>
          </View>
        )}

        {/* Danger Zone */}
        <View className="mt-6 pt-4 border-t border-white/80">
          <Text className="text-xs font-bold text-red-600 uppercase tracking-wider mb-3">
            Danger Zone
          </Text>
          <Button
            variant="glass"
            tone="danger"
            size="lg"
            onPress={handleDeleteAccount}
            className="w-full"
          >
            <Trash2 color="#DC2626" size={18} />
            <Text className="text-sm font-bold text-red-600">
              Delete Account Permanently
            </Text>
          </Button>
          <Text className="text-[11px] text-[#64748B] text-center mt-2">
            Permanently erase your account and test history
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
