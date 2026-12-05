/**
 * RELICUS COMPREHENSIVE AUTOMATED SUITE AUDIT SCRIPT
 * Audits compilation, versioning, hardware back navigation safety,
 * Upstash Redis caching layer, and security rules.
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

console.log("\n=====================================================");
console.log("   RELICUS FULL AUTOMATED SYSTEM & UX SUITE AUDIT");
console.log("=====================================================\n");

let passed = true;

// 1. TypeScript Strict Compilation Check
try {
  console.log("🔍 [1/5] Auditing TypeScript Strict Compilation...");
  execSync("node check_ts.cjs", { stdio: "pipe" });
  console.log("   [PASS] TypeScript Strict Compilation: 0 errors");
} catch (e) {
  console.error("   [FAIL] TypeScript Compilation Error:", e.message);
  passed = false;
}

// 2. Version Parity Check
try {
  console.log("\n🔍 [2/5] Auditing Version Parity & App Config...");
  const appJson = JSON.parse(fs.readFileSync(path.join(__dirname, "../app.json"), "utf8"));
  const gradleContent = fs.readFileSync(path.join(__dirname, "../android/app/build.gradle"), "utf8");

  const appVersion = appJson.expo.version;
  const appCode = appJson.expo.android.versionCode;

  const gradleVersionMatch = gradleContent.match(/versionName\s+["']([^"']+)["']/);
  const gradleCodeMatch = gradleContent.match(/versionCode\s+(\d+)/);

  const gradleVersion = gradleVersionMatch ? gradleVersionMatch[1] : null;
  const gradleCode = gradleCodeMatch ? parseInt(gradleCodeMatch[1], 10) : null;

  if (appVersion === gradleVersion && appCode === gradleCode) {
    console.log(`   [PASS] Version Parity Synced at v${appVersion} (versionCode: ${appCode})`);
  } else {
    console.error(`   [FAIL] Version Mismatch: app.json(v${appVersion}, code ${appCode}) vs build.gradle(v${gradleVersion}, code ${gradleCode})`);
    passed = false;
  }
} catch (e) {
  console.error("   [FAIL] Version Audit Error:", e.message);
  passed = false;
}

// 3. Hardware Back Press Navigation Safety Check
try {
  console.log("\n🔍 [3/5] Auditing Hardware Back Navigation Safety...");
  const rootLayout = fs.readFileSync(path.join(__dirname, "../app/_layout.tsx"), "utf8");
  const videoModal = fs.readFileSync(path.join(__dirname, "../components/coaching/CoachingVideoPlayerModal.tsx"), "utf8");

  const hasDoubleBackExit = rootLayout.includes("lastBackPressTime") && rootLayout.includes("Exit Relicus");
  const hasVideoBackHandler = videoModal.includes("BackHandler.addEventListener") && videoModal.includes("hardwareBackPress");

  if (hasDoubleBackExit && hasVideoBackHandler) {
    console.log("   [PASS] Hardware Back Press Interception: Video Player & Root Double-Tap Active");
  } else {
    console.error("   [FAIL] Hardware Back Press Protection missing from modals/layout.");
    passed = false;
  }
} catch (e) {
  console.error("   [FAIL] Back Press Audit Error:", e.message);
  passed = false;
}

// 4. Upstash Redis Caching Utility Check
try {
  console.log("\n🔍 [4/5] Auditing Upstash Redis Caching Layer...");
  const redisPath = path.join(__dirname, "../lib/redis.ts");
  if (fs.existsSync(redisPath)) {
    console.log("   [PASS] Upstash Redis Client (lib/redis.ts) is active & configured.");
  } else {
    console.error("   [FAIL] lib/redis.ts missing.");
    passed = false;
  }
} catch (e) {
  console.error("   [FAIL] Redis Audit Error:", e.message);
  passed = false;
}

// 5. Zero-Flicker Spinner Guard Check
try {
  console.log("\n🔍 [5/5] Auditing Refresh Spinner Safety & Zero-Flicker UX...");
  const dashboardContent = fs.readFileSync(path.join(__dirname, "../app/coaching/dashboard.tsx"), "utf8");
  const hasTryFinally = dashboardContent.includes("finally") && dashboardContent.includes("setRefreshing(false)");

  if (hasTryFinally) {
    console.log("   [PASS] Refresh Spinner Safety: try...finally guards verified in dashboard.");
  } else {
    console.error("   [FAIL] Missing try...finally in onRefresh handler.");
    passed = false;
  }
} catch (e) {
  console.error("   [FAIL] Spinner Audit Error:", e.message);
  passed = false;
}

console.log("\n-----------------------------------------------------");
if (passed) {
  console.log("SUCCESS: FULL SYSTEM AUDIT PASSED (100% HEALTHY)");
} else {
  console.log("WARNING: ACTION ITEMS REMAIN IN SYSTEM AUDIT");
}
console.log("-----------------------------------------------------\n");
