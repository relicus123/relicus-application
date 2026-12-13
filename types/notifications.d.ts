declare module 'expo-notifications' {
  export enum AndroidImportance {
    UNKNOWN = 0,
    UNSPECIFIED = 1,
    NONE = 2,
    MIN = 3,
    LOW = 4,
    DEFAULT = 5,
    HIGH = 6,
    MAX = 7,
  }

  export interface NotificationBehavior {
    shouldShowAlert: boolean;
    shouldPlaySound: boolean;
    shouldSetBadge: boolean;
  }

  export function setNotificationHandler(handler: {
    handleNotification: () => Promise<NotificationBehavior>;
  }): void;

  export function setNotificationChannelAsync(
    channelId: string,
    channel: {
      name: string;
      description?: string;
      importance: AndroidImportance;
      sound?: string;
      vibrationPattern?: number[];
      lightColor?: string;
    }
  ): Promise<any>;

  export function getPermissionsAsync(): Promise<{ status: string }>;
  export function requestPermissionsAsync(): Promise<{ status: string }>;

  export function scheduleNotificationAsync(request: {
    content: {
      title: string;
      body: string;
      sound?: string;
      data?: Record<string, any>;
      channelId?: string;
    };
    trigger: null | any;
  }): Promise<string>;
}
