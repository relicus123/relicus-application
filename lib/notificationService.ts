import { Platform } from 'react-native';

// Track already notified IDs to prevent duplicate status bar alerts during polling
const notifiedIdsSet = new Set<string>();

let NotificationsModule: any = null;
let isModuleLoaded = false;

/**
 * Safely load expo-notifications module at runtime.
 * Checks if ExpoPushTokenManager native module is compiled into the running APK.
 * If running on a client build (e.g. standard Expo Go) without native notifications linked,
 * bypasses initialization gracefully to prevent Hermes runtime crashes.
 */
function getNotificationsModule(): any | null {
  if (isModuleLoaded) return NotificationsModule;
  isModuleLoaded = true;

  try {
    const { requireOptionalNativeModule } = require('expo-modules-core');
    const hasNativePushManager = requireOptionalNativeModule
      ? Boolean(requireOptionalNativeModule('ExpoPushTokenManager'))
      : false;

    if (hasNativePushManager) {
      NotificationsModule = require('expo-notifications');
      if (NotificationsModule?.setNotificationHandler) {
        NotificationsModule.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: true,
          }),
        });
      }
    } else {
      console.warn('[NotificationService] ExpoPushTokenManager native module not linked in current client binary.');
      NotificationsModule = null;
    }
  } catch (err) {
    console.warn('[NotificationService] Native expo-notifications module check notice:', err);
    NotificationsModule = null;
  }

  return NotificationsModule;
}

let isChannelConfigured = false;

/**
 * Initialize Android High-Importance Notification Channel
 */
export async function setupNotificationChannel(): Promise<void> {
  if (isChannelConfigured || Platform.OS !== 'android') return;
  const notifications = getNotificationsModule();
  if (!notifications) return;

  try {
    await notifications.setNotificationChannelAsync('relicus-default', {
      name: 'Relicus System Notifications',
      description: 'Alerts for Live Classes, Exam Notices, Doubts, and Certificates',
      importance: notifications.AndroidImportance?.HIGH ?? 5,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#3B82F6',
    });
    isChannelConfigured = true;
  } catch (err) {
    console.warn('[NotificationService] Error setting notification channel:', err);
  }
}

/**
 * Request notification permissions from system (Android 13+ & iOS)
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  const notifications = getNotificationsModule();
  if (!notifications) return false;

  try {
    const { status: existingStatus } = await notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.warn('[NotificationService] Notification permission not granted.');
      return false;
    }

    await setupNotificationChannel();
    return true;
  } catch (err) {
    console.warn('[NotificationService] Error requesting notification permissions:', err);
    return false;
  }
}

export interface SystemNotificationPayload {
  id?: string;
  title: string;
  body: string;
  data?: Record<string, any>;
}

/**
 * Trigger a native system notification on the status bar / notification tray
 */
export async function sendSystemNotification(payload: SystemNotificationPayload): Promise<void> {
  const notifications = getNotificationsModule();
  if (!notifications) return;

  const { id, title, body, data } = payload;

  // Deduplicate if notification ID has already been triggered in this session
  if (id) {
    if (notifiedIdsSet.has(id)) return;
    notifiedIdsSet.add(id);
  }

  try {
    await setupNotificationChannel();

    await notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        data: data || {},
        ...(Platform.OS === 'android' ? { channelId: 'relicus-default' } : {}),
      },
      trigger: null, // Displays immediately in system status bar
    });
  } catch (err) {
    console.warn('[NotificationService] Failed to schedule system notification:', err);
  }
}
