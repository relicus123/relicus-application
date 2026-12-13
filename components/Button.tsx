import React from "react";
import {
  TouchableOpacity,
  TouchableOpacityProps,
  View,
  ViewStyle,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Typography } from "./Typography";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export type ButtonTone =
  | "cobalt"
  | "obsidian"
  | "violet"
  | "emerald"
  | "amber"
  | "danger"
  | "indigo";

interface ButtonProps extends TouchableOpacityProps {
  variant?:
    | "primary"
    | "secondary"
    | "outline"
    | "ghost"
    | "glass"
    | "inverse"
    | "flat";
  tone?: ButtonTone;
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  children: React.ReactNode;
  className?: string;
  style?: ViewStyle;
}

const TONE_GRADIENTS: Record<
  ButtonTone,
  {
    fill: readonly [string, string, string];
    shadow: string;
    border: string;
    lightText: string;
    tintBg: readonly [string, string];
    tintBorder: string;
  }
> = {
  cobalt: {
    fill: ["#2B6A94", "#1C4966", "#102E42"],
    shadow: "#1C4966",
    border: "rgba(255, 255, 255, 0.28)",
    lightText: "#1C4966",
    tintBg: ["#FFFFFF", "#EBF4FA"],
    tintBorder: "#BFDBFE",
  },
  obsidian: {
    fill: ["#24324D", "#111827", "#070B14"],
    shadow: "#0F172A",
    border: "rgba(255, 255, 255, 0.24)",
    lightText: "#0F172A",
    tintBg: ["#FFFFFF", "#F1F5F9"],
    tintBorder: "#CBD5E1",
  },
  violet: {
    fill: ["#8B5CF6", "#6D28D9", "#4C1D95"],
    shadow: "#6D28D9",
    border: "rgba(255, 255, 255, 0.3)",
    lightText: "#5B21B6",
    tintBg: ["#FFFFFF", "#F3E8FF"],
    tintBorder: "#DDD6FE",
  },
  emerald: {
    fill: ["#10B981", "#059669", "#065F46"],
    shadow: "#059669",
    border: "rgba(255, 255, 255, 0.3)",
    lightText: "#047857",
    tintBg: ["#FFFFFF", "#ECFDF5"],
    tintBorder: "#A7F3D0",
  },
  amber: {
    fill: ["#F59E0B", "#D97706", "#92400E"],
    shadow: "#D97706",
    border: "rgba(255, 255, 255, 0.32)",
    lightText: "#B45309",
    tintBg: ["#FFFFFF", "#FFFBEB"],
    tintBorder: "#FDE68A",
  },
  indigo: {
    fill: ["#4F46E5", "#3B4981", "#1E293B"],
    shadow: "#3B4981",
    border: "rgba(255, 255, 255, 0.28)",
    lightText: "#3B4981",
    tintBg: ["#FFFFFF", "#EEF2FF"],
    tintBorder: "#C7D2FE",
  },
  danger: {
    fill: ["#EF4444", "#DC2626", "#991B1B"],
    shadow: "#DC2626",
    border: "rgba(255, 255, 255, 0.28)",
    lightText: "#DC2626",
    tintBg: ["#FFF5F5", "#FEE2E2"],
    tintBorder: "#FECACA",
  },
};

export function Button({
  variant = "primary",
  tone = "cobalt",
  size = "md",
  disabled = false,
  loading = false,
  className,
  style,
  children,
  onPress,
  ...props
}: ButtonProps) {
  const palette = TONE_GRADIENTS[tone] || TONE_GRADIENTS.cobalt;

  const sizeClasses = {
    sm: "px-4 py-2.5",
    md: "px-6 py-3.5",
    lg: "px-7 py-4",
  };

  const isSolidGradient = variant === "primary";
  const isGlassOrSecondary =
    variant === "secondary" ||
    variant === "glass" ||
    variant === "inverse" ||
    variant === "flat";
  const isOutline = variant === "outline";
  const isGhost = variant === "ghost";

  const gradientColors = isSolidGradient
    ? palette.fill
    : isGlassOrSecondary
    ? palette.tintBg
    : null;

  const textColor = isSolidGradient
    ? "white"
    : variant === "glass"
    ? "primary"
    : "primary";

  const containerClasses = twMerge(
    clsx(
      "flex-row items-center justify-center rounded-full overflow-hidden",
      sizeClasses[size],
      isGhost && "bg-transparent",
      (disabled || loading) && "opacity-55",
      className
    )
  );

  const shellStyle: ViewStyle = {
    borderRadius: 999,
    borderWidth: isGhost ? 0 : 1.25,
    borderColor: isSolidGradient
      ? palette.border
      : isOutline
      ? palette.lightText
      : palette.tintBorder,
    backgroundColor: isOutline
      ? "rgba(255, 255, 255, 0.65)"
      : isGhost
      ? "transparent"
      : undefined,
    ...(isGhost
      ? {}
      : {
          shadowColor: palette.shadow,
          shadowOffset: { width: 0, height: isSolidGradient ? 6 : 4 },
          shadowOpacity: isSolidGradient ? 0.26 : 0.1,
          shadowRadius: isSolidGradient ? 14 : 10,
          elevation: isSolidGradient ? 6 : 2,
        }),
  };

  const renderedChildren = React.Children.map(children, (child) => {
    if (typeof child === "string" || typeof child === "number") {
      return (
        <Typography
          variant={size === "sm" ? "bodySecondary" : "button"}
          weight="bold"
          color={textColor}
          style={
            !isSolidGradient
              ? { color: palette.lightText }
              : { letterSpacing: 0.2 }
          }
        >
          {child}
        </Typography>
      );
    }
    return child;
  });

  return (
    <TouchableOpacity
      disabled={disabled || loading}
      activeOpacity={0.82}
      onPress={onPress}
      className={containerClasses}
      style={[shellStyle, style]}
      {...props}
    >
      {gradientColors && (
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />
      )}

      {/* Signature Top Specular Gloss Sheen */}
      {!isGhost && (
        <LinearGradient
          colors={
            isSolidGradient
              ? [
                  "rgba(255, 255, 255, 0.34)",
                  "rgba(255, 255, 255, 0.06)",
                  "rgba(255, 255, 255, 0)",
                ]
              : [
                  "rgba(255, 255, 255, 0.92)",
                  "rgba(255, 255, 255, 0.22)",
                  "rgba(255, 255, 255, 0)",
                ]
          }
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.topSheen}
          pointerEvents="none"
        />
      )}

      <View style={styles.contentRow}>
        {loading && (
          <ActivityIndicator
            size="small"
            color={isSolidGradient ? "#ffffff" : palette.lightText}
            style={{ marginRight: 6 }}
          />
        )}
        {renderedChildren}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  topSheen: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "52%",
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    zIndex: 2,
  },
});
