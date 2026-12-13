import React from "react";
import { Image, ImageStyle, StyleProp, View, ViewStyle } from "react-native";
import { MotiView } from "moti";

export type Illustration3DName =
  | "rocket"
  | "graduation-cap"
  | "open-book"
  | "brain"
  | "trophy"
  | "compass"
  | "laptop"
  | "diploma"
  | "books"
  | "idea"
  | "user"
  | "bell"
  | "shield"
  | "sparkles"
  | "medal"
  | "money-bag"
  | "chat"
  | "fire"
  | "calendar"
  | "clock"
  | "search"
  | "globe";

const ILLUSTRATION_URL_MAP: Record<string, string> = {
  rocket: "https://img.icons8.com/3d-fluency/512/rocket.png",
  "graduation-cap": "https://img.icons8.com/3d-fluency/512/graduation-cap.png",
  "open-book": "https://img.icons8.com/3d-fluency/512/open-book.png",
  brain: "https://img.icons8.com/3d-fluency/512/brain.png",
  trophy: "https://img.icons8.com/3d-fluency/512/trophy.png",
  compass: "https://img.icons8.com/3d-fluency/512/compass.png",
  laptop: "https://img.icons8.com/3d-fluency/512/laptop.png",
  diploma: "https://img.icons8.com/3d-fluency/512/diploma.png",
  books: "https://img.icons8.com/3d-fluency/512/books.png",
  idea: "https://img.icons8.com/3d-fluency/512/idea.png",
  user: "https://img.icons8.com/3d-fluency/512/user-male-circle.png",
  bell: "https://img.icons8.com/3d-fluency/512/bell.png",
  shield: "https://img.icons8.com/3d-fluency/512/shield.png",
  sparkles: "https://img.icons8.com/3d-fluency/512/sparkles.png",
  medal: "https://img.icons8.com/3d-fluency/512/medal.png",
  "money-bag": "https://img.icons8.com/3d-fluency/512/money-bag.png",
  chat: "https://img.icons8.com/3d-fluency/512/chat.png",
  fire: "https://img.icons8.com/3d-fluency/512/fire.png",
  calendar: "https://img.icons8.com/3d-fluency/512/calendar.png",
  clock: "https://img.icons8.com/3d-fluency/512/clock.png",
  search: "https://img.icons8.com/3d-fluency/512/search.png",
  globe: "https://img.icons8.com/3d-fluency/512/globe.png",
};

interface Illustration3DProps {
  name: Illustration3DName | string;
  size?: number;
  width?: number;
  height?: number;
  style?: StyleProp<ImageStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  animated?: boolean;
}

export function get3DFluencyIllustrationUrl(name: string): string {
  if (ILLUSTRATION_URL_MAP[name]) {
    return ILLUSTRATION_URL_MAP[name];
  }
  return `https://img.icons8.com/3d-fluency/512/${name}.png`;
}

export function Illustration3D({
  name,
  size = 100,
  width,
  height,
  style,
  containerStyle,
  animated = true,
}: Illustration3DProps) {
  const w = width ?? size;
  const h = height ?? size;
  const uri = get3DFluencyIllustrationUrl(name);

  const imageElement = (
    <Image
      source={{ uri }}
      style={[{ width: w, height: h }, style]}
      resizeMode="contain"
    />
  );

  if (animated) {
    return (
      <View style={[{ alignItems: "center", justifyContent: "center" }, containerStyle]}>
        <MotiView
          from={{ translateY: -4, scale: 0.98 }}
          animate={{ translateY: 4, scale: 1.02 }}
          transition={{
            loop: true,
            type: "timing",
            duration: 2600,
            repeatReverse: true,
          }}
        >
          {imageElement}
        </MotiView>
      </View>
    );
  }

  return (
    <View style={[{ alignItems: "center", justifyContent: "center" }, containerStyle]}>
      {imageElement}
    </View>
  );
}
