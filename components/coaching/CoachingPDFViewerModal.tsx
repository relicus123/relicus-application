import React, { useState, useEffect, useRef } from "react";
import {
  Modal,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  StatusBar,
  Linking,
  StyleSheet,
  BackHandler,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { WebView } from "react-native-webview";
import {
  preventScreenCaptureSafe,
  allowScreenCaptureSafe,
  addScreenshotListenerSafe,
} from "../../lib/screenCapture";
import { ArrowLeft, ShieldCheck, AlertCircle, RefreshCw, ExternalLink } from "lucide-react-native";

import { Typography } from "../Typography";
import { useAuthStore } from "../../store/auth.store";

interface CoachingPDFViewerModalProps {
  visible: boolean;
  note: {
    id: string;
    title: string;
    size?: string;
    pdf_url: string;
    chapter?: any;
  } | null;
  chapterName?: string;
  onClose: () => void;
}

export const CoachingPDFViewerModal: React.FC<CoachingPDFViewerModalProps> = ({
  visible,
  note,
  chapterName,
  onClose,
}) => {
  const currentUser = useAuthStore((s) => s.currentUser);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [totalPages, setTotalPages] = useState<number | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [statusText, setStatusText] = useState<string>("Opening Protected Document...");
  const [webReloadKey, setWebReloadKey] = useState(0);
  const webViewRef = useRef<WebView>(null);
  const screenshotSubRef = useRef<any>(null);

  // 1. Strictly Disable Screenshots & Screen Recording (native only)
  useEffect(() => {
    if (!visible) return;

    let isSubscribed = true;

    const enableProtection = async () => {
      await preventScreenCaptureSafe("coaching_pdf_reader");
      if (!isSubscribed) {
        await allowScreenCaptureSafe("coaching_pdf_reader");
        return;
      }

      screenshotSubRef.current = addScreenshotListenerSafe(() => {
        if (isSubscribed) {
          Alert.alert(
            "Security Policy Notice 🔒",
            "Capturing or taking screenshots of study materials and revision notes is strictly disabled by institutional security policy.",
            [{ text: "I Understand" }]
          );
        }
      });
    };

    void enableProtection();

    return () => {
      isSubscribed = false;
      if (screenshotSubRef.current) {
        screenshotSubRef.current.remove();
        screenshotSubRef.current = null;
      }
      void allowScreenCaptureSafe("coaching_pdf_reader");
    };
  }, [visible]);

  // Hardware Back Handler for Android
  useEffect(() => {
    if (!visible) return;

    const onBackPress = () => {
      onClose();
      return true;
    };

    const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => sub.remove();
  }, [visible, onClose]);

  useEffect(() => {
    if (visible) {
      setLoading(true);
      setError(false);
      setTotalPages(null);
      setDownloadProgress(null);
      setStatusText("Opening Protected Document...");
    }
  }, [visible, note]);

  if (!note || !note.pdf_url) return null;

  const handleOpenExternal = async () => {
    try {
      const supported = await Linking.canOpenURL(note.pdf_url);
      if (supported) {
        await Linking.openURL(note.pdf_url);
      } else {
        Alert.alert("Error", "Unable to open document in system reader.");
      }
    } catch (e) {
      Alert.alert("Notice", "Opening document link in default reader...");
      Linking.openURL(note.pdf_url);
    }
  };

  const handleWebViewMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === "PROGRESS") {
        setDownloadProgress(data.percent);
        setStatusText(`Downloading ${data.percent}%...`);
      } else if (data.type === "RENDERING") {
        setStatusText(data.pages ? `Rendering pages (1 of ${data.pages})...` : "Rendering document...");
      } else if (data.type === "FIRST_PAGE_READY" || data.type === "COMPLETE") {
        setLoading(false);
        setError(false);
      } else if (data.type === "TOTAL_PAGES") {
        setTotalPages(data.pages);
      } else if (data.type === "ERROR") {
        console.warn("PDF.js error:", data.message);
        setLoading(false);
        setError(true);
      }
    } catch {
      // ignore
    }
  };

  // Self-contained client-side PDF.js rendering for Android & Web
  // Bypasses Google Docs Viewer (gview) which was causing "No preview is available".
  const pdfJsHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      background-color: #F8FAFC;
      color: #1E293B;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      width: 100%;
      min-height: 100%;
    }
    #viewer-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 12px 8px 36px;
      gap: 14px;
      width: 100%;
    }
    .pdf-page {
      background: white;
      box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1);
      border-radius: 6px;
      overflow: hidden;
      max-width: 100%;
      display: flex;
      justify-content: center;
    }
    canvas {
      display: block;
      max-width: 100%;
      height: auto !important;
    }
  </style>
</head>
<body>
  <div id="viewer-container"></div>

  <script>
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    
    const pdfUrl = ${JSON.stringify(note.pdf_url)};
    
    function notifyRN(data) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(data));
      }
    }

    async function loadPdf() {
      try {
        const loadingTask = pdfjsLib.getDocument({
          url: pdfUrl,
          cMapUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/cmaps/',
          cMapPacked: true,
        });

        loadingTask.onProgress = function(p) {
          if (p.total > 0) {
            const percent = Math.round((p.loaded / p.total) * 100);
            notifyRN({ type: 'PROGRESS', percent: percent });
          }
        };

        const pdf = await loadingTask.promise;
        const container = document.getElementById('viewer-container');

        notifyRN({ type: 'RENDERING', pages: pdf.numPages });
        notifyRN({ type: 'TOTAL_PAGES', pages: pdf.numPages });

        const dpr = Math.min(window.devicePixelRatio || 1.5, 2.5);

        for (let num = 1; num <= pdf.numPages; num++) {
          const page = await pdf.getPage(num);
          const baseViewport = page.getViewport({ scale: 1 });
          const clientWidth = window.innerWidth - 16;
          const scale = (clientWidth / baseViewport.width) * dpr;
          const viewport = page.getViewport({ scale: Math.max(scale, 1.2) });

          const pageWrapper = document.createElement('div');
          pageWrapper.className = 'pdf-page';

          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.style.width = Math.min(clientWidth, baseViewport.width) + 'px';

          pageWrapper.appendChild(canvas);
          container.appendChild(pageWrapper);

          await page.render({
            canvasContext: context,
            viewport: viewport
          }).promise;

          if (num === 1) {
            notifyRN({ type: 'FIRST_PAGE_READY' });
          }
        }

        notifyRN({ type: 'COMPLETE' });
      } catch (err) {
        notifyRN({ type: 'ERROR', message: err.message || 'Failed to render PDF' });
      }
    }

    loadPdf();
  </script>
</body>
</html>
`;

  // On iOS, native WKWebView renders raw PDF URLs with hardware acceleration.
  // On Android, self-contained PDF.js renders the PDF locally without Google Docs Viewer.
  const webViewSource =
    Platform.OS === "ios"
      ? { uri: note.pdf_url }
      : { html: pdfJsHtml, baseUrl: "https://res.cloudinary.com" };

  const studentWatermark = `${currentUser?.username || currentUser?.email || "STUDENT"} • RELICUS PROTECTED • ${(
    currentUser?.id || "USER"
  ).slice(0, 8)}`;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View className="flex-1 bg-surface-primary">
        {/* Signature Relicus Header with Soft Gradient */}
        <LinearGradient
          colors={["#FFFFFF", "#EDF5F8", "#E1EFF5"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="px-5 pb-3.5 pt-2 border-b border-border-subtle shadow-xs"
        >
          <SafeAreaView edges={["top"]}>
            <View className="flex-row items-center gap-3">
              <TouchableOpacity
                onPress={onClose}
                className="w-10 h-10 rounded-full bg-white/90 items-center justify-center border border-border-subtle shadow-xs"
                activeOpacity={0.8}
              >
                <ArrowLeft color="#1C4966" size={20} />
              </TouchableOpacity>

              <View className="flex-1">
                <View className="flex-row items-center gap-1.5 mb-1 flex-wrap">
                  <View className="bg-primary/10 px-2.5 py-0.5 rounded-md border border-primary/15 flex-row items-center gap-1">
                    <ShieldCheck color="#1C4966" size={12} />
                    <Typography variant="caption" weight="bold" color="primary" className="text-[11px]">
                      Protected Reader
                    </Typography>
                  </View>
                  {totalPages !== null && (
                    <View className="bg-surface-secondary px-2 py-0.5 rounded-md border border-border-subtle">
                      <Typography variant="caption" className="text-slate-600 text-[10px] font-bold">
                        {totalPages} {totalPages === 1 ? "page" : "pages"}
                      </Typography>
                    </View>
                  )}
                </View>
                <Typography
                  variant="heading"
                  weight="bold"
                  color="primary"
                  numberOfLines={1}
                  className="text-base leading-tight"
                >
                  {note.title}
                </Typography>
                <Typography variant="caption" color="secondary" className="text-xs mt-0.5">
                  {chapterName || note.chapter?.name || "Revision Notes"} • {note.size || "PDF Document"}
                </Typography>
              </View>

              {/* Action: Open in Native System PDF Reader */}
              <TouchableOpacity
                onPress={handleOpenExternal}
                className="w-9 h-9 rounded-full bg-white/90 items-center justify-center border border-border-subtle shadow-xs"
                activeOpacity={0.8}
                accessibilityLabel="Open in Device Viewer"
              >
                <ExternalLink color="#1C4966" size={16} />
              </TouchableOpacity>

              {/* Action: Reload Document */}
              <TouchableOpacity
                onPress={() => {
                  setLoading(true);
                  setError(false);
                  if (Platform.OS === "web") {
                    setWebReloadKey((k) => k + 1);
                  } else {
                    webViewRef.current?.reload();
                  }
                }}
                className="w-9 h-9 rounded-full bg-white/90 items-center justify-center border border-border-subtle shadow-xs"
                activeOpacity={0.8}
              >
                <RefreshCw color="#1C4966" size={16} />
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </LinearGradient>

        {/* PDF WebView Viewer Container */}
        <View className="flex-1 relative bg-surface-primary">
          {Platform.OS === "web" ? (
            <iframe
              key={webReloadKey}
              src={note.pdf_url}
              title={note.title}
              style={{ width: "100%", height: "100%", border: "none", backgroundColor: "#F7F9FB" }}
              onLoad={() => {
                setLoading(false);
                setError(false);
              }}
              onError={() => {
                setLoading(false);
                setError(true);
              }}
            />
          ) : (
            <WebView
              ref={webViewRef}
              source={webViewSource}
              originWhitelist={["*"]}
              javaScriptEnabled
              domStorageEnabled
              scalesPageToFit
              startInLoadingState={false}
              onMessage={handleWebViewMessage}
              onLoadStart={() => setLoading(true)}
              onLoadEnd={() => {
                if (Platform.OS === "ios") {
                  setLoading(false);
                }
              }}
              onError={() => {
                setLoading(false);
                setError(true);
              }}
              style={{ flex: 1, backgroundColor: "#F7F9FB" }}
            />
          )}

          {/* Unified Loading Experience in Relicus Styling */}
          {loading && (
            <View
              style={[
                StyleSheet.absoluteFillObject,
                {
                  justifyContent: "center",
                  alignItems: "center",
                  backgroundColor: "#F8FAFC",
                  zIndex: 20,
                  padding: 24,
                },
              ]}
            >
              <View className="w-14 h-14 rounded-2xl bg-white items-center justify-center border border-border-subtle shadow-sm mb-3">
                <ActivityIndicator size="small" color="#1C4966" />
              </View>
              <Typography weight="bold" color="primary" className="text-sm text-center">
                {statusText}
              </Typography>
              <Typography variant="caption" color="secondary" className="mt-1 text-xs text-center">
                Rendering material directly inside Relicus App
              </Typography>

              {downloadProgress !== null && downloadProgress > 0 && downloadProgress < 100 && (
                <View className="w-44 h-1.5 bg-slate-200 rounded-full mt-4 overflow-hidden">
                  <View
                    className="h-full bg-primary rounded-full"
                    style={{ width: `${downloadProgress}%` }}
                  />
                </View>
              )}
            </View>
          )}

          {/* Error View in Relicus Styling */}
          {error && !loading && (
            <View
              style={[
                StyleSheet.absoluteFillObject,
                {
                  justifyContent: "center",
                  alignItems: "center",
                  backgroundColor: "#FFFFFF",
                  zIndex: 20,
                  padding: 24,
                },
              ]}
            >
              <AlertCircle size={44} color="#C45151" />
              <Typography weight="bold" color="primary" className="mt-3 text-base">
                Failed to Load Document
              </Typography>
              <Typography variant="caption" color="secondary" className="mt-1 text-xs text-center mb-4">
                We could not render the preview in-app. You can reload or open it in your device reader.
              </Typography>
              <View className="flex-row items-center gap-3">
                <TouchableOpacity
                  onPress={() => {
                    setLoading(true);
                    setError(false);
                    if (Platform.OS === "web") {
                      setWebReloadKey((k) => k + 1);
                    } else {
                      webViewRef.current?.reload();
                    }
                  }}
                  className="flex-row items-center gap-2 bg-primary px-4 py-2.5 rounded-xl shadow-xs"
                >
                  <RefreshCw size={14} color="white" />
                  <Typography variant="caption" weight="bold" color="inverse">
                    Reload Document
                  </Typography>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleOpenExternal}
                  className="flex-row items-center gap-2 bg-slate-100 px-4 py-2.5 rounded-xl border border-slate-200"
                >
                  <ExternalLink size={14} color="#1C4966" />
                  <Typography variant="caption" weight="bold" color="primary">
                    Open in Device Reader
                  </Typography>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Persistent Floating Security Watermark */}
          <View
            pointerEvents="none"
            className="absolute bottom-4 right-4 bg-primary/20 px-2.5 py-1 rounded-md border border-primary/30"
          >
            <Typography variant="caption" className="text-primary text-[9px] tracking-wider font-bold">
              {studentWatermark}
            </Typography>
          </View>
        </View>

        {/* Security Footer Notice in Relicus Styling */}
        <SafeAreaView edges={["bottom"]} className="bg-white border-t border-border-subtle">
          <View className="px-4 py-2.5 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2 flex-1 mr-2">
              <ShieldCheck color="#1C4966" size={14} />
              <Typography variant="caption" color="secondary" className="text-[11px]">
                Strictly confidential • Anti-capture protection enabled
              </Typography>
            </View>
            <View className="bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
              <Typography variant="caption" weight="bold" color="primary" className="text-[9px]">
                SECURE DRM
              </Typography>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};
