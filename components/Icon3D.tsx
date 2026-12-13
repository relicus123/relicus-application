import React from "react";
import { Image, ImageStyle, StyleProp, View, ViewStyle } from "react-native";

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

const ICON_URL_MAP: Record<string, string> = {
  home: "https://img.icons8.com/3d-fluency/94/home.png",
  "graduation-cap": "https://img.icons8.com/3d-fluency/94/graduation-cap.png",
  coaching: "https://img.icons8.com/3d-fluency/94/graduation-cap.png",
  compass: "https://img.icons8.com/3d-fluency/94/compass.png",
  explore: "https://img.icons8.com/3d-fluency/94/compass.png",
  user: "https://img.icons8.com/3d-fluency/94/user-male-circle.png",
  profile: "https://img.icons8.com/3d-fluency/94/user-male-circle.png",
  sparkles: "https://img.icons8.com/3d-fluency/94/sparkles.png",
  skills: "https://img.icons8.com/3d-fluency/94/sparkles.png",
  star: "https://img.icons8.com/3d-fluency/94/star.png",
  bell: "https://img.icons8.com/3d-fluency/94/bell.png",
  notification: "https://img.icons8.com/3d-fluency/94/bell.png",
  gear: "https://img.icons8.com/3d-fluency/94/gear.png",
  settings: "https://img.icons8.com/3d-fluency/94/gear.png",
  "open-book": "https://img.icons8.com/3d-fluency/94/open-book.png",
  book: "https://img.icons8.com/3d-fluency/94/open-book.png",
  books: "https://img.icons8.com/3d-fluency/94/books.png",
  brain: "https://img.icons8.com/3d-fluency/94/brain.png",
  mindfulness: "https://img.icons8.com/3d-fluency/94/brain.png",
  trophy: "https://img.icons8.com/3d-fluency/94/trophy.png",
  award: "https://img.icons8.com/3d-fluency/94/trophy.png",
  chat: "https://img.icons8.com/3d-fluency/94/chat.png",
  messages: "https://img.icons8.com/3d-fluency/94/chat.png",
  calendar: "https://img.icons8.com/3d-fluency/94/calendar.png",
  clock: "https://img.icons8.com/3d-fluency/94/clock.png",
  shield: "https://img.icons8.com/3d-fluency/94/shield.png",
  privacy: "https://img.icons8.com/3d-fluency/94/shield.png",
  search: "https://img.icons8.com/3d-fluency/94/search.png",
  fire: "https://img.icons8.com/3d-fluency/94/fire.png",
  lightning: "https://img.icons8.com/3d-fluency/94/lightning-bolt.png",
  diploma: "https://img.icons8.com/3d-fluency/94/diploma.png",
  medal: "https://img.icons8.com/3d-fluency/94/medal.png",
  play: "https://img.icons8.com/3d-fluency/94/play.png",
  idea: "https://img.icons8.com/3d-fluency/94/idea.png",
  "money-bag": "https://img.icons8.com/3d-fluency/94/money-bag.png",
  scholarship: "https://img.icons8.com/3d-fluency/94/money-bag.png",
  bookmark: "https://img.icons8.com/3d-fluency/94/bookmark.png",
  lock: "https://img.icons8.com/3d-fluency/94/lock.png",
  rocket: "https://img.icons8.com/3d-fluency/94/rocket.png",
  globe: "https://img.icons8.com/3d-fluency/94/globe.png",
  plus: "https://img.icons8.com/3d-fluency/94/plus.png",
  checkmark: "https://img.icons8.com/3d-fluency/94/checkmark.png",
  microphone: "https://img.icons8.com/3d-fluency/94/microphone.png",
  laptop: "https://img.icons8.com/3d-fluency/94/laptop.png",
  physics: "https://img.icons8.com/3d-fluency/94/physics.png",
  math: "https://img.icons8.com/3d-fluency/94/math.png",
  microscope: "https://img.icons8.com/3d-fluency/94/microscope.png",
  "paint-palette": "https://img.icons8.com/3d-fluency/94/paint-palette.png",
};

interface Icon3DProps {
  name: Icon3DName | string;
  size?: number;
  style?: StyleProp<ImageStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  focused?: boolean;
}

export function get3DFluencyIconUrl(name: string): string {
  if (ICON_URL_MAP[name]) {
    return ICON_URL_MAP[name];
  }
  return `https://img.icons8.com/3d-fluency/94/${name}.png`;
}

export function Icon3D({ name, size = 28, style, containerStyle, focused }: Icon3DProps) {
  const uri = get3DFluencyIconUrl(name);

  return (
    <View style={[{ width: size, height: size, alignItems: "center", justifyContent: "center" }, containerStyle]}>
      <Image
        source={{ uri }}
        style={[
          {
            width: size,
            height: size,
            opacity: focused === false ? 0.65 : 1,
            transform: focused ? [{ scale: 1.1 }] : [{ scale: 1 }],
          },
          style,
        ]}
        resizeMode="contain"
      />
    </View>
  );
}
