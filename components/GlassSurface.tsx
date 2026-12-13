import React from "react";
import { View, StyleSheet } from "react-native";
import { BlurView, BlurViewProps } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface GlassSurfaceProps extends BlurViewProps {
  children: React.ReactNode;
  intensity?: number;
  tint?: "light" | "dark" | "default";
  className?: string;
  rounded?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "none" | "full";
  hasBorder?: boolean;
}

export function GlassSurface({
  children,
  intensity = 55,
  tint = "light",
  className,
  rounded = "2xl",
  hasBorder = true,
  style,
  ...props
}: GlassSurfaceProps) {
  const roundedClasses = {
    none: "rounded-none",
    sm: "rounded-sm",
    md: "rounded-md",
    lg: "rounded-lg",
    xl: "rounded-xl",
    "2xl": "rounded-2xl",
    "3xl": "rounded-3xl",
    full: "rounded-full",
  };

  const containerClasses = twMerge(
    clsx(
      "overflow-hidden",
      roundedClasses[rounded],
      hasBorder && "border border-white",
      className
    )
  );

  return (
    <View className={containerClasses} style={[styles.glassShadow, style]}>
      <BlurView
        intensity={intensity}
        tint={tint}
        style={StyleSheet.absoluteFill}
        {...props}
      />
      <LinearGradient
        colors={
          tint === "dark"
            ? ["rgba(15, 23, 42, 0.72)", "rgba(15, 23, 42, 0.56)"]
            : ["rgba(255, 255, 255, 0.92)", "rgba(239, 246, 255, 0.76)"]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />
      <View className="z-10">{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  glassShadow: {
    shadowColor: "#1E3A8A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
});
