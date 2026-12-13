const fs = require("fs");
const path = require("path");
const {
  withAndroidManifest,
  withProjectBuildGradle,
  withAppBuildGradle,
  withMainApplication,
  withDangerousMod,
} = require("expo/config-plugins");

const CRASHLYTICS_MODULE_KT = `package com.relicus.com.crashlytics

import android.util.Log
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.google.firebase.FirebaseApp
import com.google.firebase.crashlytics.FirebaseCrashlytics

class CrashlyticsModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "RelicusCrashlytics"

  private fun getCrashlyticsOrNull(): FirebaseCrashlytics? {
    return try {
      if (FirebaseApp.getApps(reactContext).isEmpty()) {
        null
      } else {
        FirebaseCrashlytics.getInstance()
      }
    } catch (t: Throwable) {
      Log.w(TAG, "Crashlytics unavailable (FirebaseApp not initialized): \${t.message}")
      null
    }
  }

  @ReactMethod
  fun log(message: String) {
    try {
      if (message.isBlank()) return
      getCrashlyticsOrNull()?.log(message.take(250))
    } catch (t: Throwable) {
      Log.w(TAG, "Crashlytics log failed: \${t.message}")
    }
  }

  @ReactMethod
  fun setCustomKey(key: String, value: String) {
    try {
      if (key.isBlank()) return
      getCrashlyticsOrNull()?.setCustomKey(key.take(64), value.take(120))
    } catch (t: Throwable) {
      Log.w(TAG, "Crashlytics setCustomKey failed: \${t.message}")
    }
  }

  @ReactMethod
  fun setUserId(userId: String) {
    try {
      getCrashlyticsOrNull()?.setUserId(userId.take(64))
    } catch (t: Throwable) {
      Log.w(TAG, "Crashlytics setUserId failed: \${t.message}")
    }
  }

  @ReactMethod
  fun recordError(name: String, message: String, stack: String) {
    try {
      val crashlytics = getCrashlyticsOrNull() ?: return
      val safeName = name.ifBlank { "JsError" }.take(80)
      val safeMsg = message.ifBlank { "Unknown JS error" }.take(400)
      crashlytics.setCustomKey("js_error_name", safeName)
      if (stack.isNotBlank()) {
        crashlytics.log("JS Stack: \${stack.take(1000)}")
      }
      crashlytics.recordException(JsNonFatalException("$safeName: $safeMsg"))
    } catch (t: Throwable) {
      Log.w(TAG, "Crashlytics recordError failed: \${t.message}")
    }
  }

  @ReactMethod
  fun testCrash() {
    throw RuntimeException("Relicus controlled Crashlytics verification test crash")
  }

  private class JsNonFatalException(message: String) : Exception(message)

  companion object {
    private const val TAG = "RelicusCrashlytics"
  }
}
`;

const CRASHLYTICS_PACKAGE_KT = `package com.relicus.com.crashlytics

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class CrashlyticsPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> {
    return listOf(CrashlyticsModule(reactContext))
  }

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> {
    return emptyList()
  }
}
`;

/**
 * Ensures EAS Build (which ignores android/ via .easignore and runs expo prebuild)
 * receives the exact same Android security, R8 optimization, and Firebase Crashlytics setup
 * without duplicate Gradle dependencies or duplicate native registrations.
 */
function withRelicusProductionAndroid(config) {
  // 1. Harden allowBackup and preserve React Native BackHandler on Android 16+ (targetSdk 36)
  config = withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest?.application?.[0];
    if (app?.$) {
      app.$["android:allowBackup"] = "false";
      app.$["android:enableOnBackInvokedCallback"] = "false";
    }
    return cfg;
  });

  // 2. Add Windows Kapt SQLite tmpdir fix + Google Services & Firebase Crashlytics Gradle classpaths independently
  config = withProjectBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;

    if (!contents.includes("KaptWithoutKotlincTask")) {
      const winTmpSnippet = `// On Windows, Gradle WorkerDaemonServer strips TEMP/TMP env vars, causing Room's sqlite-jdbc to fall back to C:\\\\WINDOWS.\n// Forward the user's writable temp dir to both the daemon and Kapt worker JVMs dynamically.\nif (System.getProperty("os.name")?.toLowerCase()?.contains("windows") == true) {\n    def winTmp = System.getenv("TEMP") ?: System.getenv("TMP") ?: System.getProperty("java.io.tmpdir")\n    if (winTmp) {\n        if (!System.getProperty("org.sqlite.tmpdir")) {\n            System.setProperty("org.sqlite.tmpdir", winTmp)\n        }\n        subprojects {\n            tasks.matching { it.class.name.contains("KaptWithoutKotlincTask") }.configureEach { task ->\n                if (task.hasProperty("kaptProcessJvmArgs")) {\n                    task.kaptProcessJvmArgs.add("-Dorg.sqlite.tmpdir=\${winTmp}".toString())\n                    task.kaptProcessJvmArgs.add("-Djava.io.tmpdir=\${winTmp}".toString())\n                }\n            }\n        }\n    }\n}\n\n`;
      if (/buildscript\s*\{/.test(contents)) {
        contents = contents.replace(/buildscript\s*\{/, `${winTmpSnippet}buildscript {`);
      } else {
        contents = `${winTmpSnippet}${contents}`;
      }
    }

    const missingGoogleServices = !contents.includes("com.google.gms:google-services");
    const missingCrashlytics = !contents.includes("com.google.firebase:firebase-crashlytics-gradle");

    if (missingGoogleServices || missingCrashlytics) {
      const additions = [];
      if (missingGoogleServices) {
        additions.push(`        classpath('com.google.gms:google-services:4.4.2')`);
      }
      if (missingCrashlytics) {
        additions.push(`        classpath('com.google.firebase:firebase-crashlytics-gradle:3.0.2')`);
      }
      const injection = additions.join("\n");

      if (/classpath\(['"]org\.jetbrains\.kotlin:kotlin-gradle-plugin['"]\)/.test(contents)) {
        contents = contents.replace(
          /classpath\(['"]org\.jetbrains\.kotlin:kotlin-gradle-plugin['"]\)/,
          `classpath('org.jetbrains.kotlin:kotlin-gradle-plugin')\n${injection}`
        );
      } else {
        contents = contents.replace(
          /dependencies\s*\{/,
          `dependencies {\n${injection}`
        );
      }
    }

    cfg.modResults.contents = contents;
    return cfg;
  });

  // 3. Configure proguard-android-optimize.txt, conditional Crashlytics plugins, mapping upload, and Crashlytics-only Firebase BOM
  config = withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;

    contents = contents.replace(
      /getDefaultProguardFile\(["']proguard-android\.txt["']\)/g,
      'getDefaultProguardFile("proguard-android-optimize.txt")'
    );

    if (!contents.includes("hasGoogleServicesJson")) {
      const hasGoogleServicesPlugin = /apply\s+plugin:\s+['"]com\.google\.gms\.google-services['"]/.test(contents);
      const hasCrashlyticsPlugin = /apply\s+plugin:\s+['"]com\.google\.firebase\.crashlytics['"]/.test(contents);

      const pluginBlockLines = [`def hasGoogleServicesJson = file("google-services.json").exists()`, `if (hasGoogleServicesJson) {`];
      if (!hasGoogleServicesPlugin) {
        pluginBlockLines.push(`    apply plugin: "com.google.gms.google-services"`);
      }
      if (!hasCrashlyticsPlugin) {
        pluginBlockLines.push(`    apply plugin: "com.google.firebase.crashlytics"`);
      }
      pluginBlockLines.push(`}`);

      contents = contents.replace(
        /apply plugin: ["']com\.facebook\.react["']/,
        `apply plugin: "com.facebook.react"\n\n${pluginBlockLines.join("\n")}`
      );
    }

    if (!contents.includes("mappingFileUploadEnabled")) {
      contents = contents.replace(
        /debug\s*\{\s*\n(\s*signingConfig signingConfigs\.debug)/,
        `debug {\n$1\n            if (hasGoogleServicesJson) {\n                firebaseCrashlytics {\n                    mappingFileUploadEnabled false\n                }\n            }`
      );
      contents = contents.replace(
        /(proguardFiles getDefaultProguardFile\("proguard-android-optimize\.txt"\), "proguard-rules\.pro")/,
        `$1\n            if (hasGoogleServicesJson) {\n                firebaseCrashlytics {\n                    mappingFileUploadEnabled true\n                }\n            }`
      );
    }

    if (!contents.includes("com.google.firebase:firebase-bom")) {
      contents = contents.replace(
        /implementation\(["']com\.facebook\.react:react-android["']\)/,
        `implementation("com.facebook.react:react-android")\n    implementation platform("com.google.firebase:firebase-bom:33.5.1")\n    implementation("com.google.firebase:firebase-crashlytics-ktx")`
      );
    } else if (!contents.includes("com.google.firebase:firebase-crashlytics-ktx")) {
      contents = contents.replace(
        /implementation platform\(["']com\.google\.firebase:firebase-bom:[^"']+["']\)/,
        `implementation platform("com.google.firebase:firebase-bom:33.5.1")\n    implementation("com.google.firebase:firebase-crashlytics-ktx")`
      );
    }

    // Ensure Analytics is never accidentally left behind in generated Gradle files
    contents = contents.replace(
      /\s*implementation\(["']com\.google\.firebase:firebase-analytics-ktx["']\)\r?\n?/g,
      "\n"
    );

    cfg.modResults.contents = contents;
    return cfg;
  });

  // 4. Register CrashlyticsPackage & enable Crashlytics collection safely in MainApplication.kt
  config = withMainApplication(config, (cfg) => {
    let contents = cfg.modResults.contents;

    const requiredImports = [
      "import com.google.firebase.FirebaseApp",
      "import com.google.firebase.crashlytics.FirebaseCrashlytics",
      "import com.relicus.com.crashlytics.CrashlyticsPackage",
    ];
    for (const imp of requiredImports) {
      if (!contents.includes(imp)) {
        contents = contents.replace(
          /import com\.facebook\.soloader\.SoLoader/,
          `import com.facebook.soloader.SoLoader\n${imp}`
        );
      }
    }

    if (!contents.includes("CrashlyticsPackage()")) {
      if (/PackageList\(this\)\.packages\.apply\s*\{/.test(contents)) {
        contents = contents.replace(
          /PackageList\(this\)\.packages\.apply\s*\{/,
          `PackageList(this).packages.apply {\n            add(CrashlyticsPackage())`
        );
      } else if (/val\s+packages\s*=\s*PackageList\(this\)\.packages/.test(contents)) {
        contents = contents.replace(
          /val\s+packages\s*=\s*PackageList\(this\)\.packages(?:\.toMutableList\(\))?/,
          `val packages = PackageList(this).packages.toMutableList()\n            packages.add(CrashlyticsPackage())`
        );
      } else if (/return PackageList\(this\)\.packages/.test(contents)) {
        contents = contents.replace(
          /return PackageList\(this\)\.packages/,
          `val packages = PackageList(this).packages.toMutableList()\n            packages.add(CrashlyticsPackage())\n            return packages`
        );
      }
    }

    if (!contents.includes("setCrashlyticsCollectionEnabled")) {
      contents = contents.replace(
        /super\.onCreate\(\)/,
        `super.onCreate()\n    try {\n      if (FirebaseApp.getApps(this).isNotEmpty()) {\n        FirebaseCrashlytics.getInstance().setCrashlyticsCollectionEnabled(true)\n      }\n    } catch (_: Throwable) {\n      // Safe fallback when google-services.json is not present\n    }`
      );
    }

    cfg.modResults.contents = contents;
    return cfg;
  });

  // 5. Write Kotlin Crashlytics bridge + ProGuard rules + copy google-services.json (from EAS File Secret, app.json config, or project root)
  config = withDangerousMod(config, [
    "android",
    async (cfg) => {
      const projectRoot = cfg.modRequest.projectRoot;
      const androidRoot = cfg.modRequest.platformProjectRoot;

      const crashlyticsDir = path.join(
        androidRoot,
        "app",
        "src",
        "main",
        "java",
        "com",
        "relicus",
        "com",
        "crashlytics"
      );
      fs.mkdirSync(crashlyticsDir, { recursive: true });
      fs.writeFileSync(path.join(crashlyticsDir, "CrashlyticsModule.kt"), CRASHLYTICS_MODULE_KT);
      fs.writeFileSync(path.join(crashlyticsDir, "CrashlyticsPackage.kt"), CRASHLYTICS_PACKAGE_KT);

      const proguardPath = path.join(androidRoot, "app", "proguard-rules.pro");
      if (fs.existsSync(proguardPath)) {
        let pro = fs.readFileSync(proguardPath, "utf8");
        if (!pro.includes("com.relicus.com.crashlytics.**")) {
          pro += `\n# Keep Crashlytics native React bridge\n-keep class com.relicus.com.crashlytics.** { *; }\n-keepattributes *Annotation*,SourceFile,LineNumberTable\n-renamesourcefileattribute SourceFile\n`;
        }
        if (!pro.includes("@android.webkit.JavascriptInterface")) {
          pro += `\n# Keep WebView / YouTube JS interfaces under R8\n-keepclassmembers class * {\n    @android.webkit.JavascriptInterface <methods>;\n}\n`;
        }
        fs.writeFileSync(proguardPath, pro);
      }

      const appGoogleServices = path.join(androidRoot, "app", "google-services.json");
      if (!fs.existsSync(appGoogleServices)) {
        const candidates = [
          process.env.GOOGLE_SERVICES_JSON,
          cfg.android?.googleServicesFile ? path.resolve(projectRoot, cfg.android.googleServicesFile) : null,
          path.join(projectRoot, "google-services.json"),
        ].filter(Boolean);

        for (const candidate of candidates) {
          if (fs.existsSync(candidate)) {
            fs.copyFileSync(candidate, appGoogleServices);
            break;
          }
        }
      }

      return cfg;
    },
  ]);

  return config;
}

module.exports = withRelicusProductionAndroid;
