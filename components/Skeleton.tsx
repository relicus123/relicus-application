import React, { useEffect } from "react";
import { View, ViewProps, DimensionValue } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface SkeletonProps extends ViewProps {
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  className?: string;
}

export function Skeleton({
  width,
  height,
  borderRadius = 12,
  className,
  style,
  ...props
}: SkeletonProps) {
  const opacity = useSharedValue(0.35);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.85, { duration: 800, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const containerStyle = [
    {
      width: width ?? "100%",
      height: height ?? 20,
      borderRadius,
    },
    style,
  ];

  return (
    <Animated.View
      className={twMerge(
        clsx("bg-slate-200/80 border border-slate-200/50 overflow-hidden", className)
      )}
      style={[containerStyle, animatedStyle]}
      {...props}
    />
  );
}

export function CategoryCardSkeleton() {
  return (
    <View className="p-4 rounded-3xl bg-white/90 border border-white/80 shadow-xs mb-3.5 gap-3">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-3 flex-1">
          <Skeleton width={48} height={48} borderRadius={16} />
          <View className="flex-1 gap-1.5">
            <Skeleton width="70%" height={18} borderRadius={6} />
            <Skeleton width="40%" height={12} borderRadius={4} />
          </View>
        </View>
        <Skeleton width={32} height={32} borderRadius={16} />
      </View>
      <View className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 gap-2">
        <Skeleton width="85%" height={16} borderRadius={6} />
        <Skeleton width="50%" height={12} borderRadius={4} />
      </View>
    </View>
  );
}

export function ChapterCardSkeleton() {
  return (
    <View className="p-4 rounded-2xl bg-white border border-border-subtle shadow-xs mb-3 gap-3">
      <View className="flex-row justify-between items-center">
        <Skeleton width="60%" height={18} borderRadius={6} />
        <Skeleton width={60} height={20} borderRadius={10} />
      </View>
      <Skeleton width="100%" height={40} borderRadius={12} />
    </View>
  );
}

export function MockTestSkeleton() {
  return (
    <View className="p-4 bg-white rounded-2xl border border-border-subtle shadow-2xs mb-3 gap-2.5">
      <View className="flex-row items-center justify-between">
        <Skeleton width={100} height={20} borderRadius={6} />
        <Skeleton width={70} height={20} borderRadius={6} />
      </View>
      <Skeleton width="80%" height={20} borderRadius={6} />
      <View className="flex-row items-center gap-2">
        <Skeleton width={60} height={16} borderRadius={4} />
        <Skeleton width={80} height={16} borderRadius={4} />
      </View>
      <View className="flex-row justify-between items-center pt-2 border-t border-slate-100">
        <Skeleton width={120} height={14} borderRadius={4} />
        <Skeleton width={90} height={32} borderRadius={12} />
      </View>
    </View>
  );
}
