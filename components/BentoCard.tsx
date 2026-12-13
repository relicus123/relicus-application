import React from "react";
import {
  View,
  ViewProps,
  TouchableOpacity,
  TouchableOpacityProps,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export type CardTone =
  | "neutral"
  | "cobalt"
  | "violet"
  | "emerald"
  | "amber"
  | "rose";

interface BentoCardBaseProps {
  children: React.ReactNode;
  variant?:
    | "primary"
    | "secondary"
    | "elevated"
    | "accent"
    | "flat"
    | "glass"
    | "glass-dark";
  tone?: CardTone;
  rounded?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";
  padding?: "none" | "sm" | "md" | "lg" | "xl";
  className?: string;
  hasShadow?: boolean;
}

export type BentoCardProps = BentoCardBaseProps & ViewProps;
export type BentoCardPressableProps = BentoCardBaseProps & TouchableOpacityProps;

const TONE_PALETTE: Record<
  CardTone,
  {
    gradient: readonly [string, string, string];
    border: string;
    shadow: string;
  }
> = {
  neutral: {
    gradient: ["#FFFFFF", "#F8FAFF", "#EEF4FF"],
    border: "#FFFFFF",
    shadow: "#3B5BDB",
  },
  cobalt: {
    gradient: ["#FFFFFF", "#F1F7FF", "#E2EEFF"],
    border: "#DCEBFF",
    shadow: "#1C4966",
  },
  violet: {
    gradient: ["#FFFFFF", "#F6F2FF", "#ECE2FF"],
    border: "#E9D5FF",
    shadow: "#6D28D9",
  },
  emerald: {
    gradient: ["#FFFFFF", "#F0FDF6", "#DCFCE7"],
    border: "#BBF7D0",
    shadow: "#059669",
  },
  amber: {
    gradient: ["#FFFFFF", "#FFFBEB", "#FEF3C7"],
    border: "#FDE68A",
    shadow: "#D97706",
  },
  rose: {
    gradient: ["#FFFFFF", "#FFF1F2", "#FFE4E6"],
    border: "#FECDD3",
    shadow: "#E11D48",
  },
};

function CardGlossLayers({
  variant,
  tone = "neutral",
}: {
  variant?: BentoCardBaseProps["variant"];
  tone?: CardTone;
}) {
  if (variant === "flat" || variant === "accent" || variant === "glass-dark") {
    return null;
  }
  const palette = TONE_PALETTE[tone] || TONE_PALETTE.neutral;

  return (
    <>
      <LinearGradient
        colors={palette.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />
      <LinearGradient
        colors={[
          "rgba(255, 255, 255, 0.92)",
          "rgba(255, 255, 255, 0.25)",
          "rgba(255, 255, 255, 0)",
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.8, y: 0.85 }}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />
      <View style={styles.topSpecularLine} pointerEvents="none" />
    </>
  );
}

export function BentoCard({
  children,
  variant = "primary",
  tone = "neutral",
  rounded = "3xl",
  padding = "lg",
  className,
  hasShadow = true,
  style,
  ...props
}: BentoCardProps) {
  const containerClasses = getBentoClasses({
    variant,
    rounded,
    padding,
    className,
  });
  const palette = TONE_PALETTE[tone] || TONE_PALETTE.neutral;

  return (
    <View
      className={containerClasses}
      style={[
        variant !== "accent" &&
          variant !== "glass-dark" && {
            borderColor: palette.border,
            borderWidth: 1.25,
          },
        hasShadow &&
          variant !== "flat" && {
            shadowColor: palette.shadow,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.08,
            shadowRadius: 18,
            elevation: 4,
          },
        style,
      ]}
      {...props}
    >
      <CardGlossLayers variant={variant} tone={tone} />
      {children}
    </View>
  );
}

export function BentoCardPressable({
  children,
  variant = "primary",
  tone = "neutral",
  rounded = "3xl",
  padding = "lg",
  className,
  hasShadow = true,
  style,
  activeOpacity = 0.84,
  onPressIn,
  onPressOut,
  ...props
}: BentoCardPressableProps) {
  const containerClasses = getBentoClasses({
    variant,
    rounded,
    padding,
    className,
  });
  const palette = TONE_PALETTE[tone] || TONE_PALETTE.neutral;
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  return (
    <TouchableOpacity
      activeOpacity={activeOpacity}
      onPressIn={(e) => {
        scale.value = withSpring(0.975, { damping: 16, stiffness: 300 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, { damping: 16, stiffness: 300 });
        onPressOut?.(e);
      }}
      {...props}
    >
      <Animated.View
        className={containerClasses}
        style={[
          variant !== "accent" &&
            variant !== "glass-dark" && {
              borderColor: palette.border,
              borderWidth: 1.25,
            },
          hasShadow &&
            variant !== "flat" && {
              shadowColor: palette.shadow,
              shadowOffset: { width: 0, height: 7 },
              shadowOpacity: 0.08,
              shadowRadius: 16,
              elevation: 3,
            },
          animatedStyle,
          style,
        ]}
      >
        <CardGlossLayers variant={variant} tone={tone} />
        {children}
      </Animated.View>
    </TouchableOpacity>
  );
}

function getBentoClasses({
  variant,
  rounded,
  padding,
  className,
}: {
  variant?: BentoCardBaseProps["variant"];
  rounded?: BentoCardBaseProps["rounded"];
  padding?: BentoCardBaseProps["padding"];
  className?: string;
}) {
  const variantClasses = {
    primary: "bg-white/95 border border-white",
    secondary: "bg-white/95 border border-white",
    elevated: "bg-white border border-white",
    accent: "bg-primary text-white border border-primary/20",
    flat: "bg-white border border-border-subtle",
    glass: "bg-white/90 border border-white",
    "glass-dark": "bg-slate-900/90 border border-white/10",
  };

  const roundedClasses = {
    sm: "rounded-sm",
    md: "rounded-md",
    lg: "rounded-lg",
    xl: "rounded-xl",
    "2xl": "rounded-2xl",
    "3xl": "rounded-3xl",
  };

  const paddingClasses = {
    none: "p-0",
    sm: "p-2",
    md: "p-4",
    lg: "p-6",
    xl: "p-8",
  };

  return twMerge(
    clsx(
      "overflow-hidden",
      variantClasses[variant as keyof typeof variantClasses],
      roundedClasses[rounded as keyof typeof roundedClasses],
      paddingClasses[padding as keyof typeof paddingClasses],
      className
    )
  );
}

const styles = StyleSheet.create({
  topSpecularLine: {
    position: "absolute",
    top: 0,
    left: 20,
    right: 20,
    height: 1.5,
    backgroundColor: "rgba(255, 255, 255, 0.96)",
  },
});
