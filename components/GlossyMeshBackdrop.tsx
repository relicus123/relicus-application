import React from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Stop, Circle } from "react-native-svg";

const { width } = Dimensions.get("window");

export type GlossyTone =
  | "home"
  | "cobalt"
  | "violet"
  | "emerald"
  | "amber"
  | "indigo"
  | "rose";

const BACKDROP_THEMES: Record<
  GlossyTone,
  {
    bg: readonly [string, string, string, string];
    orb1: string;
    orb2: string;
    orb3: string;
  }
> = {
  home: {
    bg: ["#E7F0FF", "#EFF4FF", "#F8FAFF", "#FFFDF8"],
    orb1: "#93C5FD",
    orb2: "#C4B5FD",
    orb3: "#E0F2FE",
  },
  cobalt: {
    bg: ["#E2F1FC", "#EDF6FD", "#F7FBFF", "#FFFFFF"],
    orb1: "#7DD3FC",
    orb2: "#93C5FD",
    orb3: "#E0F2FE",
  },
  violet: {
    bg: ["#EDE5FF", "#F3EEFF", "#FAF8FF", "#FFFFFF"],
    orb1: "#C4B5FD",
    orb2: "#A5B4FC",
    orb3: "#E9D5FF",
  },
  emerald: {
    bg: ["#E2F8EE", "#ECFDF5", "#F6FEFA", "#FFFFFF"],
    orb1: "#6EE7B7",
    orb2: "#93C5FD",
    orb3: "#D1FAE5",
  },
  amber: {
    bg: ["#FFF3D6", "#FFF8E7", "#FFFDF7", "#FFFFFF"],
    orb1: "#FCD34D",
    orb2: "#FDBA74",
    orb3: "#FEF3C7",
  },
  indigo: {
    bg: ["#E6ECFF", "#EFF3FF", "#F8FAFF", "#FFFFFF"],
    orb1: "#A5B4FC",
    orb2: "#93C5FD",
    orb3: "#E0E7FF",
  },
  rose: {
    bg: ["#FFEAF0", "#FFF2F5", "#FFF9FA", "#FFFFFF"],
    orb1: "#FDA4AF",
    orb2: "#FBCFE8",
    orb3: "#FFE4E6",
  },
};

export function GlossyMeshBackdrop({
  tone = "cobalt",
  height = 520,
}: {
  tone?: GlossyTone;
  height?: number;
}) {
  const palette = BACKDROP_THEMES[tone] || BACKDROP_THEMES.cobalt;

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      <LinearGradient
        colors={palette.bg}
        locations={[0, 0.34, 0.72, 1]}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={[styles.meshWrap, { height }]}>
        <Svg width={width} height={height} viewBox="0 0 400 520">
          <Defs>
            <RadialGradient id={`orb1-${tone}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={palette.orb1} stopOpacity="0.46" />
              <Stop offset="60%" stopColor={palette.orb1} stopOpacity="0.16" />
              <Stop offset="100%" stopColor={palette.orb1} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id={`orb2-${tone}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={palette.orb2} stopOpacity="0.40" />
              <Stop offset="60%" stopColor={palette.orb2} stopOpacity="0.14" />
              <Stop offset="100%" stopColor={palette.orb2} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id={`orb3-${tone}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <Stop offset="60%" stopColor={palette.orb3} stopOpacity="0.32" />
              <Stop offset="100%" stopColor={palette.orb3} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="340" cy="65" r="185" fill={`url(#orb1-${tone})`} />
          <Circle cx="50" cy="220" r="175" fill={`url(#orb2-${tone})`} />
          <Circle cx="235" cy="310" r="200" fill={`url(#orb3-${tone})`} />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  meshWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
});
