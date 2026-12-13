import React from "react";
import {
  TouchableOpacity,
  TouchableOpacityProps,
  ViewStyle,
  StyleSheet,
} from "react-native";
import { MotiView } from "moti";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface IconButtonProps extends TouchableOpacityProps {
  variant?:
    | "primary"
    | "secondary"
    | "outline"
    | "ghost"
    | "glass"
    | "flat"
    | "inverse";
  size?: "sm" | "md" | "lg";
  icon: React.ReactNode;
  className?: string;
  style?: ViewStyle;
}

export function IconButton({
  variant = "primary",
  size = "md",
  disabled = false,
  className,
  style,
  icon,
  onPressIn,
  onPressOut,
  ...props
}: IconButtonProps & { onPressIn?: any; onPressOut?: any }) {
  const baseClasses = "items-center justify-center rounded-full overflow-hidden";

  const variantClasses = {
    primary: "bg-primary",
    secondary: "bg-white/90 border border-white",
    outline: "bg-white/75 border border-primary/30",
    ghost: "bg-transparent",
    glass: "bg-white/85 border border-white",
    flat: "bg-white/90 border border-border-subtle",
    inverse: "bg-white border border-white",
  };

  const sizeClasses = {
    sm: "w-9 h-9",
    md: "w-11 h-11",
    lg: "w-14 h-14",
  };

  const containerClasses = twMerge(
    clsx(
      baseClasses,
      variantClasses[variant],
      sizeClasses[size],
      disabled && "opacity-50",
      className
    )
  );

  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isPrimary = variant === "primary";

  return (
    <MotiView
      from={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "timing", duration: 280 }}
    >
      <TouchableOpacity
        disabled={disabled}
        activeOpacity={0.82}
        style={style}
        onPressIn={(e) => {
          scale.value = withSpring(0.92, { damping: 15, stiffness: 300 });
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          scale.value = withSpring(1, { damping: 15, stiffness: 300 });
          onPressOut?.(e);
        }}
        {...props}
      >
        <Animated.View
          className={containerClasses}
          style={[
            variant !== "ghost" && styles.glossShadow,
            animatedStyle,
          ]}
        >
          {isPrimary ? (
            <LinearGradient
              colors={["#2B6A94", "#1C4966", "#102E42"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFillObject}
              pointerEvents="none"
            />
          ) : variant !== "ghost" ? (
            <LinearGradient
              colors={["#FFFFFF", "#EEF4FF"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFillObject}
              pointerEvents="none"
            />
          ) : null}
          {icon}
        </Animated.View>
      </TouchableOpacity>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  glossShadow: {
    shadowColor: "#1E3A8A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
});
