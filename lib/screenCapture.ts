import { useEffect } from "react";
import { Platform } from "react-native";
import * as ScreenCapture from "expo-screen-capture";

export async function preventScreenCaptureSafe(key: string = "default"): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const available = await ScreenCapture.isAvailableAsync();
    if (available) {
      await ScreenCapture.preventScreenCaptureAsync(key);
    }
  } catch {
    // Ignore on unsupported devices or environments
  }
}

export async function allowScreenCaptureSafe(key: string = "default"): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const available = await ScreenCapture.isAvailableAsync();
    if (available) {
      await ScreenCapture.allowScreenCaptureAsync(key);
    }
  } catch {
    // Ignore on unsupported devices or environments
  }
}

export function addScreenshotListenerSafe(
  listener: () => void
): { remove: () => void } | null {
  if (Platform.OS === "web") return null;
  try {
    return ScreenCapture.addScreenshotListener(listener);
  } catch {
    return null;
  }
}

export function useSafePreventScreenCapture(key: string = "default"): void {
  useEffect(() => {
    if (Platform.OS === "web") return;

    let active = true;
    let prevented = false;

    const enable = async () => {
      try {
        const available = await ScreenCapture.isAvailableAsync();
        if (!available || !active) return;
        await ScreenCapture.preventScreenCaptureAsync(key);
        prevented = true;
        if (!active) {
          await ScreenCapture.allowScreenCaptureAsync(key);
        }
      } catch {
        // Ignore on unsupported devices or environments
      }
    };

    void enable();

    return () => {
      active = false;
      if (prevented) {
        void allowScreenCaptureSafe(key);
      }
    };
  }, [key]);
}
