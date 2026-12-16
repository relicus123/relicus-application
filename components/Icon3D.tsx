import React from "react";
import { Image, ImageStyle, StyleProp, View, ViewStyle } from "react-native";
import { MotiView } from "moti";

export type Icon8StyleFamily =
  | "3d-fluency"
  | "fluency"
  | "color-glass"
  | "3d-plastilina"
  | "stickers"
  | "bubbles"
  | "clouds"
  | "isometric";

export type Icon3DName =
  | "home"
  | "graduation-cap"
  | "compass"
  | "user"
  | "profile"
  | "sparkles"
  | "star"
  | "bell"
  | "gear"
  | "settings"
  | "open-book"
  | "books"
  | "brain"
  | "trophy"
  | "chat"
  | "calendar"
  | "clock"
  | "shield"
  | "search"
  | "fire"
  | "lightning"
  | "diploma"
  | "medal"
  | "play"
  | "idea"
  | "money-bag"
  | "bookmark"
  | "lock"
  | "rocket"
  | "globe"
  | "plus"
  | "checkmark"
  | "microphone"
  | "laptop"
  | "physics"
  | "math"
  | "microscope"
  | "paint-palette";

const ALIAS_MAP: Record<string, string> = {
  coaching: "graduation-cap",
  explore: "compass",
  user: "user-male-circle",
  profile: "user-male-circle",
  skills: "sparkles",
  notification: "bell",
  settings: "gear",
  book: "open-book",
  mindfulness: "brain",
  award: "trophy",
  messages: "chat",
  privacy: "shield",
  lightning: "lightning-bolt",
  scholarship: "money-bag",
};

export function getIcons8Url(
  name: string,
  family: Icon8StyleFamily = "3d-fluency",
  size = 94
): string {
  const iconName = ALIAS_MAP[name] || name;
  return `https://img.icons8.com/${family}/${size}/${iconName}.png`;
}

export function get3DFluencyIconUrl(name: string): string {
  return getIcons8Url(name, "3d-fluency", 94);
}

interface Icon3DProps {
  name: Icon3DName | string;
  size?: number;
  family?: Icon8StyleFamily;
  style?: StyleProp<ImageStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  focused?: boolean;
  animated?: boolean;
  loop?: boolean;
}

export function Icon3D({
  name,
  size = 28,
  family = "3d-fluency",
  style,
  containerStyle,
  focused,
  animated = true,
  loop = true,
}: Icon3DProps) {
  const uri = getIcons8Url(name, family, 94);

  const imageElement = (
    <Image
      source={{ uri }}
      style={[
        {
          width: size,
          height: size,
          opacity: focused === false ? 0.7 : 1,
        },
        style,
      ]}
      resizeMode="contain"
    />
  );

  if (animated) {
    return (
      <View
        style={[
          { width: size, height: size, alignItems: "center", justifyContent: "center" },
          containerStyle,
        ]}
      >
        <MotiView
          from={{ translateY: -2.5, scale: focused ? 1.06 : 0.96 }}
          animate={{ translateY: 2.5, scale: focused ? 1.18 : 1.04 }}
          transition={{
            loop: loop,
            type: "timing",
            duration: 2200,
            repeatReverse: true,
          }}
        >
          {imageElement}
        </MotiView>
      </View>
    );
  }

  return (
    <View
      style={[
        { width: size, height: size, alignItems: "center", justifyContent: "center" },
        containerStyle,
      ]}
    >
      {imageElement}
    </View>
  );
}
