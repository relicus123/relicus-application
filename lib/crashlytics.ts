import { NativeModules, Platform } from "react-native";

interface NativeCrashlyticsBridge {
  log?: (message: string) => void;
  setCustomKey?: (key: string, value: string) => void;
  setUserId?: (userId: string) => void;
  recordError?: (name: string, message: string, stack: string) => void;
  testCrash?: () => void;
}

const nativeCrashlytics: NativeCrashlyticsBridge | undefined =
  Platform.OS !== "web" ? (NativeModules.RelicusCrashlytics as NativeCrashlyticsBridge | undefined) : undefined;

let handlersInstalled = false;

/**
 * Strips emails, phone numbers, JWTs, API keys, and query secrets from text
 * before sending any diagnostic logs or non-fatal errors to Crashlytics.
 */
export function sanitizeTelemetryText(input: unknown, maxLen = 500): string {
  if (input === null || input === undefined) return "";
  let text = String(input);

  // Redact email addresses
  text = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[EMAIL]");
  // Redact Bearer/JWT tokens
  text = text.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED]");
  text = text.replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[JWT]");
  // Redact Supabase publishable/secret keys or Upstash tokens
  text = text.replace(/\bsb_[A-Za-z0-9_-]+\b/g, "[SB_KEY]");
  // Redact sensitive URL query/hash params
  text = text.replace(
    /([?&#](?:access_token|refresh_token|code|token|key|password|apikey|secret)=)[^&#\s]+/gi,
    "$1[REDACTED]"
  );
  // Redact long phone-like digit sequences (10-15 digits)
  text = text.replace(/\b\+?\d[\d\s-]{8,14}\d\b/g, "[PHONE]");

  if (text.length > maxLen) {
    return `${text.slice(0, maxLen)}...[truncated]`;
  }
  return text;
}

function hashOpaqueUserId(userId: string): string {
  // Simple non-reversible FNV-1a digest of UUID so raw PII/account IDs are avoided if desired
  let hash = 2166136261;
  for (let i = 0; i < userId.length; i++) {
    hash ^= userId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `usr_${(hash >>> 0).toString(16)}`;
}

export function logCrashlyticsBreadcrumb(message: string): void {
  try {
    const clean = sanitizeTelemetryText(message, 250);
    if (!clean) return;
    nativeCrashlytics?.log?.(clean);
  } catch {
    // Never allow telemetry failure to disrupt app flow
  }
}

export function setCrashlyticsAttribute(key: string, value: string | number | boolean): void {
  try {
    const cleanKey = sanitizeTelemetryText(key, 64);
    const cleanVal = sanitizeTelemetryText(String(value), 120);
    if (!cleanKey) return;
    nativeCrashlytics?.setCustomKey?.(cleanKey, cleanVal);
  } catch {
    // No-op
  }
}

export function setCrashlyticsUser(userId: string | null): void {
  try {
    nativeCrashlytics?.setUserId?.(userId ? hashOpaqueUserId(userId) : "anonymous");
  } catch {
    // No-op
  }
}

export function recordCrashlyticsError(error: unknown, context?: string): void {
  try {
    const errObj = error instanceof Error ? error : new Error(String(error || "Unknown error"));
    const name = sanitizeTelemetryText(errObj.name || "Error", 80);
    const message = sanitizeTelemetryText(errObj.message || "Unknown error", 400);
    const stack = sanitizeTelemetryText(errObj.stack || "", 1500);

    if (context) {
      logCrashlyticsBreadcrumb(`error_context=${context}`);
    }
    nativeCrashlytics?.recordError?.(name, message, stack);
  } catch {
    // No-op
  }
}

/**
 * Installs global React Native JS exception and unhandled rejection reporting
 * while preserving the default React Native crash handler.
 */
export function installGlobalCrashlyticsHandlers(): void {
  if (handlersInstalled || Platform.OS === "web") return;
  handlersInstalled = true;

  try {
    const globalAny = globalThis as any;
    const errorUtils = globalAny?.ErrorUtils;

    if (errorUtils && typeof errorUtils.getGlobalHandler === "function" && typeof errorUtils.setGlobalHandler === "function") {
      const defaultHandler = errorUtils.getGlobalHandler();
      errorUtils.setGlobalHandler((error: any, isFatal?: boolean) => {
        try {
          setCrashlyticsAttribute("js_is_fatal", Boolean(isFatal));
          recordCrashlyticsError(error, isFatal ? "js_fatal_exception" : "js_non_fatal_exception");
        } catch {
          // Ignore telemetry failure
        }
        if (typeof defaultHandler === "function") {
          defaultHandler(error, isFatal);
        }
      });
    }

    // Track unhandled promise rejections on Hermes/JSC if supported
    const existingRejectionHandler = globalAny?.onunhandledrejection;
    globalAny.onunhandledrejection = (event: any) => {
      try {
        const reason = event?.reason ?? event;
        recordCrashlyticsError(reason, "unhandled_promise_rejection");
      } catch {
        // Ignore telemetry failure
      }
      if (typeof existingRejectionHandler === "function") {
        existingRejectionHandler(event);
      }
    };

    logCrashlyticsBreadcrumb("crashlytics_js_handlers_installed");
  } catch {
    // Never fail startup due to telemetry setup
  }
}

/**
 * Controlled Crashlytics verification helper.
 * Guarded so it can NEVER trigger automatically in production builds.
 */
export function triggerCrashlyticsTestCrash(confirmManualTest = false): void {
  if (!__DEV__ && !confirmManualTest) {
    return;
  }
  logCrashlyticsBreadcrumb("manual_crashlytics_test_triggered");
  nativeCrashlytics?.testCrash?.();
}
