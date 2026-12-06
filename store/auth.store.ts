import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform, Alert } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { supabase } from "../lib/supabase";
import { formatAuthError } from "../lib/errorHandler";
import {
  registerCurrentDevice,
  isCurrentDeviceActive,
  removeCurrentDevice,
  getOrCreateDeviceId,
} from "../lib/deviceService";
import {
  logCrashlyticsBreadcrumb,
  recordCrashlyticsError,
  setCrashlyticsAttribute,
  setCrashlyticsUser,
} from "../lib/crashlytics";
WebBrowser.maybeCompleteAuthSession();

export interface User {
  id: string;
  email: string;
  username: string;
  phone?: string;
  role?: string;
  avatar_url?: string;
  created_at?: string;
}

interface AuthState {
  currentUser: User | null;
  isLoading: boolean;
  isHydrated: boolean;
  
  // Actions
  signup: (email: string, password: string, username: string, phone?: string) => Promise<User>;
  login: (email: string, password: string) => Promise<User>;
  loginWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  getUserById: (id: string) => Promise<User | undefined>;
  hydrate: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  sendPasswordResetEmail: (email: string) => Promise<void>;
  verifyOtpAndResetPassword: (email: string, token: string, newPassword: string) => Promise<void>;
  updateUserPassword: (newPassword: string) => Promise<void>;
}

let inFlightHydratePromise: Promise<void> | null = null;

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function isInvalidSessionAuthError(error: any): boolean {
  const status = error?.status;
  const code = String(error?.code || "").toLowerCase();
  const msg = String(error?.message || "").toLowerCase();
  if (status === 401 || status === 403) return true;
  return (
    code === "user_not_found" ||
    code === "invalid_jwt" ||
    msg.includes("user from sub claim in jwt does not exist") ||
    msg.includes("invalid refresh token") ||
    msg.includes("refresh token not found") ||
    msg.includes("jwt expired")
  );
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      isLoading: false,
      isHydrated: false,

      signup: async (email, password, username, phone) => {
        set({ isLoading: true });
        logCrashlyticsBreadcrumb("auth_signup_started");
        try {
          const cleanEmail = email.trim().toLowerCase();
          const cleanUsername = username.trim();

          const { data: authData, error: authError } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              data: {
                username: cleanUsername,
                phone: phone?.trim() || "",
              },
            },
          });

          if (authError) {
            throw new Error(formatAuthError(authError));
          }

          const userId = authData.user?.id;
          if (!userId) {
            throw new Error("Unable to complete signup. Please verify your details.");
          }

          const profileData = {
            id: userId,
            email: cleanEmail,
            username: cleanUsername || cleanEmail.split("@")[0],
            phone: phone?.trim() || "",
            role: "student",
          };

          // Upsert into profiles table
          await withTimeout(
            Promise.resolve(supabase.from("profiles").upsert([profileData], { onConflict: "id" })),
            8000,
            "profiles_upsert"
          ).catch((e) => console.warn("[Auth] profiles upsert notice:", e?.message || e));

          // Also mirror into legacy users table for backwards-compatibility
          try {
            await withTimeout(
              Promise.resolve(
                supabase.from("users").upsert([
                  {
                    id: userId,
                    email: cleanEmail,
                    username: cleanUsername || cleanEmail.split("@")[0],
                    phone: phone?.trim() || "+91 98765 43210",
                  },
                ], { onConflict: "id" })
              ),
              6000,
              "users_upsert"
            );
          } catch {}

          const user: User = {
            id: userId,
            email: cleanEmail,
            username: cleanUsername || cleanEmail.split("@")[0],
            phone: phone?.trim() || "",
            role: "student",
            created_at: authData.user.created_at,
          };

          // Register device session with bounded timeout before completing loading state
          try {
            await withTimeout(registerCurrentDevice(), 5000, "register_device_signup");
          } catch (devErr) {
            console.warn("[Auth] Device registration error during signup:", devErr);
          }

          setCrashlyticsUser(user.id);
          setCrashlyticsAttribute("auth_method", "signup");
          logCrashlyticsBreadcrumb("auth_signup_succeeded");
          set({ currentUser: user, isLoading: false, isHydrated: true });

          return user;
        } catch (error: any) {
          recordCrashlyticsError(error, "auth_signup_failed");
          set({ isLoading: false });
          throw new Error(formatAuthError(error));
        }
      },

      login: async (email, password) => {
        set({ isLoading: true });
        logCrashlyticsBreadcrumb("auth_login_started");
        try {
          const cleanEmail = email.trim().toLowerCase();

          const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });

          if (authError) {
            throw authError;
          }

          const userId = authData.user?.id;
          if (!userId) {
            throw new Error("Invalid login credentials.");
          }

          // Fetch profile row (bounded so slow profile query cannot stall login indefinitely)
          let profile: any = null;
          try {
            const profileRes = await withTimeout(
              Promise.resolve(
                supabase
                  .from("profiles")
                  .select("*")
                  .eq("id", userId)
                  .maybeSingle()
              ),
              8000,
              "login_profile_fetch"
            );
            profile = profileRes.data;
          } catch (profErr) {
            console.warn("[Auth] Profile fetch during login fell back to auth metadata:", profErr);
          }

          const username =
            profile?.username ||
            authData.user.user_metadata?.username ||
            cleanEmail.split("@")[0];

          const user: User = {
            id: userId,
            email: authData.user.email || cleanEmail,
            username,
            phone: profile?.phone || authData.user.user_metadata?.phone || "",
            role: profile?.role || "student",
            avatar_url: profile?.avatar_url,
            created_at: authData.user.created_at,
          };

          // Register device session with bounded timeout before completing navigation
          try {
            await withTimeout(registerCurrentDevice(), 5000, "register_device_login");
          } catch (devErr) {
            console.warn("[Auth] Device registration error during login:", devErr);
          }

          setCrashlyticsUser(user.id);
          setCrashlyticsAttribute("auth_method", "password");
          logCrashlyticsBreadcrumb("auth_login_succeeded");
          set({ currentUser: user, isLoading: false, isHydrated: true });

          return user;
        } catch (error: any) {
          recordCrashlyticsError(error, "auth_login_failed");
          set({ isLoading: false });
          throw error;
        }
      },

      loginWithGoogle: async () => {
        set({ isLoading: true });
        logCrashlyticsBreadcrumb("auth_google_login_started");
        try {
          if (Platform.OS === "web") {
            const { error } = await supabase.auth.signInWithOAuth({
              provider: "google",
              options: {
                redirectTo: window.location.origin,
              },
            });
            if (error) throw error;
            return null;
          }

          // Native Expo flow
          const redirectUrl = Linking.createURL("home");
          const { data, error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
              redirectTo: redirectUrl,
              skipBrowserRedirect: true,
            },
          });

          if (error) {
            if (
              error.message?.includes("provider is not enabled") ||
              error.message?.includes("Unsupported provider") ||
              (error as any)?.msg?.includes("provider is not enabled")
            ) {
              throw new Error(
                "Google provider is not enabled in your Supabase project yet.\n\nPlease go to Supabase Dashboard -> Authentication -> Providers -> Google, turn it ON, and paste your Google Client ID & Secret."
              );
            }
            throw error;
          }

          if (data?.url) {
            const res = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);

            if (res.type === "cancel" || res.type === "dismiss") {
              // On Android, Custom Tabs can dismiss when the deep link switches back to the app.
              // Poll briefly for deep-link exchange or session establishment (up to 2.5s).
              let foundSessionUser = null;
              for (let attempt = 0; attempt < 10; attempt++) {
                await new Promise((resolve) => setTimeout(resolve, 250));
                const { data: checkSession } = await supabase.auth.getSession();
                if (checkSession?.session?.user) {
                  foundSessionUser = checkSession.session.user;
                  break;
                }
              }
              if (!foundSessionUser) {
                logCrashlyticsBreadcrumb("auth_google_login_cancelled");
                set({ isLoading: false });
                return null;
              }
            }

            if (res.type === "success" && res.url) {
              const urlStr = res.url;

              // Check if Supabase or Google returned an error param
              if (urlStr.includes("error_description=")) {
                const match = urlStr.match(/error_description=([^&]+)/);
                const desc = match ? decodeURIComponent(match[1].replace(/\+/g, " ")) : "Authentication failed";
                throw new Error(desc);
              }

              // Extract PKCE authorization code if present (?code=...)
              let code: string | null = null;
              if (urlStr.includes("?")) {
                const searchStr = urlStr.split("?")[1].split("#")[0];
                const searchParams = new URLSearchParams(searchStr);
                code = searchParams.get("code");
              }

              // Extract access & refresh tokens if returned directly (#access_token=...)
              let accessToken: string | null = null;
              let refreshToken: string | null = null;

              if (urlStr.includes("#")) {
                const hashParams = new URLSearchParams(urlStr.split("#")[1] || "");
                accessToken = hashParams.get("access_token");
                refreshToken = hashParams.get("refresh_token");
              }

              if (!accessToken && urlStr.includes("?")) {
                const searchParams = new URLSearchParams(urlStr.split("?")[1].split("#")[0] || "");
                accessToken = searchParams.get("access_token");
                refreshToken = searchParams.get("refresh_token");
              }

              // Exchange PKCE code or set explicit tokens
              if (code) {
                const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
                if (exchangeError) {
                  throw new Error("Failed to exchange login token: " + exchangeError.message);
                }
              } else if (accessToken && refreshToken) {
                const { error: sessionError } = await supabase.auth.setSession({
                  access_token: accessToken,
                  refresh_token: refreshToken,
                });
                if (sessionError) {
                  throw new Error("Failed to set session: " + sessionError.message);
                }
              }
            }
          }

          // Fetch current session from Supabase
          const { data: sessionData } = await supabase.auth.getSession();
          const authUser = sessionData.session?.user;

          if (authUser) {
            let profile: any = null;
            try {
              const profileRes = await withTimeout(
                Promise.resolve(
                  supabase
                    .from("profiles")
                    .select("*")
                    .eq("id", authUser.id)
                    .maybeSingle()
                ),
                8000,
                "google_profile_fetch"
              );
              profile = profileRes.data;
            } catch {}

            const username =
              profile?.username ||
              authUser.user_metadata?.full_name ||
              authUser.user_metadata?.name ||
              authUser.email?.split("@")[0] ||
              "Learner";

            const user: User = {
              id: authUser.id,
              email: authUser.email || "",
              username,
              phone: profile?.phone || authUser.phone || "",
              role: profile?.role || "student",
              avatar_url: profile?.avatar_url || authUser.user_metadata?.avatar_url,
              created_at: authUser.created_at,
            };

            // Ensure profile exists in profiles table
            try {
              await withTimeout(
                Promise.resolve(
                  supabase.from("profiles").upsert([
                    {
                      id: authUser.id,
                      email: user.email,
                      username: user.username,
                      role: "student",
                    },
                  ], { onConflict: "id" })
                ),
                6000,
                "google_profile_upsert"
              );
            } catch {}

            // Register device session with bounded timeout
            try {
              await withTimeout(registerCurrentDevice(), 5000, "register_device_google");
            } catch (devErr) {
              console.warn("[Auth] Device registration error during google login:", devErr);
            }

            setCrashlyticsUser(user.id);
            setCrashlyticsAttribute("auth_method", "google");
            logCrashlyticsBreadcrumb("auth_google_login_succeeded");
            set({ currentUser: user, isLoading: false, isHydrated: true });

            return user;
          }

          set({ isLoading: false });
          throw new Error("Unable to establish session. Please check your network and try again.");
        } catch (error: any) {
          recordCrashlyticsError(error, "auth_google_login_failed");
          set({ isLoading: false });
          throw new Error(formatAuthError(error));
        }
      },

      logout: async () => {
        logCrashlyticsBreadcrumb("auth_logout_started");
        // 0. Remove device registration from server so another device slot is freed
        try {
          await withTimeout(removeCurrentDevice(), 3000, "remove_device_logout");
        } catch {}

        // 1. Immediately reset currentUser in memory so no rebound can ever happen
        // This also invalidates all in-flight request guards across all stores
        set({ currentUser: null, isLoading: false });
        setCrashlyticsUser(null);

        // 2. Clear user-private Zustand state across all stores
        try {
          const { useCoachingStore } = require("./coaching.store");
          useCoachingStore.getState().resetUserSpecificData?.();
        } catch (e) {
          console.warn("[Auth Logout] Error resetting coaching store:", e);
        }
        try {
          const { useSkillsStore } = require("./skills.store");
          useSkillsStore.getState().resetAll?.();
        } catch (e) {
          console.warn("[Auth Logout] Error resetting skills store:", e);
        }
        try {
          const { useTuitionStore } = require("./tuition.store");
          useTuitionStore.getState().resetUserSpecificData?.();
        } catch (e) {
          console.warn("[Auth Logout] Error resetting tuition store:", e);
        }
        try {
          const { useMindfulnessStore } = require("./mindfulness.store");
          useMindfulnessStore.getState().resetUserSpecificData?.();
        } catch (e) {
          console.warn("[Auth Logout] Error resetting mindfulness store:", e);
        }
        try {
          const { useKnowNextStore } = require("./knownext.store");
          useKnowNextStore.getState().resetUserSpecificData?.();
        } catch (e) {
          console.warn("[Auth Logout] Error resetting knownext store:", e);
        }
        try {
          const { useNotificationsStore } = require("./notifications.store");
          useNotificationsStore.getState().clearAll?.();
        } catch (e) {
          console.warn("[Auth Logout] Error resetting notifications store:", e);
        }

        // 3. Purge persisted private storage keys
        try {
          await Promise.all([
            AsyncStorage.removeItem("relicus-auth-storage"),
            AsyncStorage.removeItem("relicus-tuition-storage"),
            AsyncStorage.removeItem("knownext-store"),
            AsyncStorage.removeItem("relicus-notifications-storage"),
            AsyncStorage.removeItem("relicus-skills-storage"),
          ]);
        } catch (storageErr) {
          console.warn("[Auth Logout] Error removing private storage keys:", storageErr);
        }

        // 4. Purge Supabase local session so getSession returns null immediately
        try {
          await supabase.auth.signOut({ scope: "local" });
        } catch {}

        // 5. Invalidate server-side session in background
        try {
          await withTimeout(supabase.auth.signOut(), 3000, "remote_signout");
        } catch (err) {
          console.warn("Sign out remote note:", err);
        }
        logCrashlyticsBreadcrumb("auth_logout_completed");
      },

      deleteAccount: async () => {
        const { currentUser } = get();
        if (!currentUser) return;

        try {
          // Attempt server-side account purge via security definer RPC (Apple App Store Guideline 5.1.1(v))
          const { error: rpcError } = await supabase.rpc("delete_own_user");

          if (rpcError) {
            console.warn("RPC delete_own_user error, performing client table wipe fallback:", rpcError);
            const userId = currentUser.id;
            // Delete all associated user content
            await supabase.from("mindfulness_journals").delete().eq("user_id", userId);
            await supabase.from("mindfulness_user_activities").delete().eq("user_id", userId);
            await supabase.from("mood_entries").delete().eq("user_id", userId);
            await supabase.from("coaching_test_attempts").delete().eq("user_id", userId);
            await supabase.from("coaching_doubts").delete().eq("user_id", userId);
            await supabase.from("coaching_profiles").delete().eq("user_id", userId);
            await supabase.from("knownext_saved_items").delete().eq("user_id", userId);
            await supabase.from("knownext_profiles").delete().eq("user_id", userId);
            await supabase.from("knownext_roadmap_progress").delete().eq("user_id", userId);
            await supabase.from("skills_certificate_requests").delete().eq("user_id", userId);
            await supabase.from("tuition_completed_assignments").delete().eq("user_id", userId);
            await supabase.from("tuition_students").delete().eq("user_id", userId);
            await supabase.from("tuition_parents").delete().eq("user_id", userId);
            await supabase.from("profiles").delete().eq("id", userId);
            try {
              await supabase.from("users").delete().eq("id", userId);
            } catch {}
          }
        } catch (err) {
          console.error("Account wipe error:", err);
        } finally {
          await get().logout();
        }
      },

      getUserById: async (id) => {
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", id)
          .maybeSingle();

        return data as User | undefined;
      },

      hydrate: async () => {
        if (inFlightHydratePromise) {
          return inFlightHydratePromise;
        }

        inFlightHydratePromise = (async () => {
          logCrashlyticsBreadcrumb("auth_hydrate_started");
          try {
            const { data } = await withTimeout(
              supabase.auth.getSession(),
              6000,
              "hydrate_get_session"
            );
            const authUser = data.session?.user;

            if (authUser) {
              // Verify session is still valid with Supabase Auth backend (only sign out on real auth rejection, not transient network timeout)
              try {
                const { error: userError } = await withTimeout(
                  supabase.auth.getUser(),
                  8000,
                  "hydrate_get_user"
                );
                if (userError && isInvalidSessionAuthError(userError)) {
                  console.warn("Session user no longer valid in Supabase Auth:", userError.message);
                  await get().logout();
                  return;
                }
              } catch (netErr) {
                console.warn("[Auth] hydrate getUser skipped due to transient network error:", netErr);
              }

              // Verify device is still authorized (max 2 devices constraint) with bounded timeouts
              try {
                const deviceActive = await withTimeout(
                  isCurrentDeviceActive(),
                  6000,
                  "hydrate_device_active"
                );
                const deviceId = await getOrCreateDeviceId();
                const wasRegistered = await AsyncStorage.getItem(`device_registered_${authUser.id}`);

                if (!deviceActive) {
                  const { count } = await withTimeout(
                    Promise.resolve(
                      supabase
                        .from("user_devices")
                        .select("id", { count: "exact", head: true })
                        .eq("user_id", authUser.id)
                    ),
                    6000,
                    "hydrate_device_count"
                  );

                  const deviceCount = count || 0;

                  if (wasRegistered === deviceId && deviceCount >= 2) {
                    console.warn("[Auth] Device has been evicted due to 2-device limit.");
                    await AsyncStorage.removeItem(`device_registered_${authUser.id}`);
                    await get().logout();
                    Alert.alert(
                      "Logged Out on This Device",
                      "Your account is active on 2 other devices. You have been signed out from this device."
                    );
                    return;
                  }

                  await withTimeout(registerCurrentDevice(), 5000, "hydrate_register_device").catch(() => {});
                } else {
                  await AsyncStorage.setItem(`device_registered_${authUser.id}`, deviceId);
                  registerCurrentDevice().catch(() => {});
                }
              } catch (devErr) {
                console.warn("[Auth] hydrate device check notice:", devErr);
              }

              let profile: any = null;
              try {
                const profileRes = await withTimeout(
                  Promise.resolve(
                    supabase
                      .from("profiles")
                      .select("*")
                      .eq("id", authUser.id)
                      .maybeSingle()
                  ),
                  8000,
                  "hydrate_profile_fetch"
                );
                profile = profileRes.data;
              } catch {}

              const existingUser = get().currentUser;
              const username =
                profile?.username ||
                authUser.user_metadata?.username ||
                authUser.user_metadata?.full_name ||
                (existingUser?.id === authUser.id ? existingUser.username : undefined) ||
                authUser.email?.split("@")[0] ||
                "Learner";

              const userObj: User = {
                id: authUser.id,
                email: authUser.email || "",
                username,
                phone: profile?.phone || authUser.phone || existingUser?.phone || "",
                role: profile?.role || existingUser?.role || "student",
                avatar_url: profile?.avatar_url || authUser.user_metadata?.avatar_url || existingUser?.avatar_url,
                created_at: authUser.created_at,
              };

              // Mirror into legacy users table asynchronously in background
              Promise.resolve(
                supabase.from("users").upsert([
                  {
                    id: authUser.id,
                    email: userObj.email,
                    username: userObj.username,
                    phone: userObj.phone || "",
                  },
                ], { onConflict: "id" })
              ).catch(() => {});

              setCrashlyticsUser(userObj.id);
              set({ currentUser: userObj });
              logCrashlyticsBreadcrumb("auth_hydrate_authenticated");
            } else {
              // No active Supabase session; ensure stale persisted currentUser is cleared cleanly
              if (get().currentUser) {
                set({ currentUser: null });
              }
              setCrashlyticsUser(null);
              logCrashlyticsBreadcrumb("auth_hydrate_unauthenticated");
            }
          } catch (e) {
            console.warn("Hydrate session error:", e);
            recordCrashlyticsError(e, "auth_hydrate_error");
          } finally {
            set({ isHydrated: true });
            inFlightHydratePromise = null;
          }
        })();

        return inFlightHydratePromise;
      },

      updateProfile: async (updates) => {
        const { currentUser } = get();
        if (!currentUser) return;

        // Strip protected fields
        const { role, id, created_at, ...safeUpdates } = updates;

        const { error } = await supabase
          .from("profiles")
          .update(safeUpdates)
          .eq("id", currentUser.id)
          .select()
          .single();

        if (error) {
          throw new Error("Failed to update profile: " + error.message);
        }

        set({ currentUser: { ...currentUser, ...safeUpdates } });
      },

      sendPasswordResetEmail: async (email: string) => {
        const cleanEmail = email.trim().toLowerCase();
        const redirectUrl =
          Platform.OS === "web" && typeof window !== "undefined"
            ? `${window.location.origin}/landing?mode=reset_password`
            : Linking.createURL("landing", { queryParams: { mode: "reset_password" } });

        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: redirectUrl,
        });
        if (error) {
          throw new Error(error.message);
        }
      },

      updateUserPassword: async (newPassword: string) => {
        const { error } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (error) {
          throw new Error("Failed to update password: " + error.message);
        }
      },

      verifyOtpAndResetPassword: async (email: string, token: string, newPassword: string) => {
        const cleanEmail = email.trim().toLowerCase();
        const cleanToken = token.trim();

        // 1. Verify the recovery token/OTP
        const { error: verifyError } = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: cleanToken,
          type: "recovery",
        });

        if (verifyError) {
          throw new Error("Invalid or expired OTP: " + verifyError.message);
        }

        // 2. Update to the new password
        const { error: updateError } = await supabase.auth.updateUser({
          password: newPassword,
        });

        if (updateError) {
          throw new Error("Failed to update password: " + updateError.message);
        }
      },
    }),
    {
      name: "relicus-auth-storage",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

