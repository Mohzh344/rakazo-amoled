import type { PressableProps, StyleProp, ViewStyle } from "react-native";
import { Pressable } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * A pressable that breathes: it sinks to 92% with a soft spring while held and
 * settles back with a slight overshoot, so every tap feels physical.
 */
export function PressableScale({
  children,
  style,
  onPressIn,
  onPressOut,
  ...props
}: PressableProps & { style?: StyleProp<ViewStyle> }) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      {...props}
      style={[style, animatedStyle]}
      onPressIn={(event) => {
        scale.value = withSpring(0.92, { damping: 14, stiffness: 320, mass: 0.6 });
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.value = withSpring(1, { damping: 11, stiffness: 240, mass: 0.6 });
        onPressOut?.(event);
      }}
    >
      {children}
    </AnimatedPressable>
  );
}
