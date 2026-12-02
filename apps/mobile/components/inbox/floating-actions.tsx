import { useLingui } from "@lingui/react/macro";
import type Ionicons from "@react-native-vector-icons/ionicons";
import type { ComponentProps } from "react";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { hapticImpact, hapticSelection } from "../../lib/native/haptics";
import { useMobileTokens } from "../../lib/native/native";
import { NativeSymbol } from "../native/native-symbol";
import { PressableScale } from "../ui/pressable-scale";

type FloatingAction = {
  key: string;
  label: string;
  ios: string;
  android: ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
};

const SPRING_OPEN = { damping: 16, stiffness: 260, mass: 0.7 } as const;
const SPRING_CLOSE = { damping: 20, stiffness: 320, mass: 0.7 } as const;

function FloatingActionItem({
  action,
  index,
  progress,
  onInvoke,
}: {
  action: FloatingAction;
  index: number;
  progress: { value: number };
  onInvoke: (action: FloatingAction) => void;
}) {
  const tokens = useMobileTokens();
  // Each chip rides the same spring with its own offset, so the stack blooms upward.
  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p,
      transform: [
        { translateY: interpolate(p, [0, 1], [24 * (index + 1), 0]) },
        { scale: interpolate(p, [0, 1], [0.4, 1]) },
      ],
    };
  });
  return (
    <Animated.View style={[styles.itemRow, animatedStyle]}>
      <View
        style={[styles.labelChip, { backgroundColor: tokens.card, borderColor: tokens.border }]}
      >
        <Text style={[styles.label, { color: tokens.foreground }]}>{action.label}</Text>
      </View>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={action.label}
        onPress={() => onInvoke(action)}
        style={[styles.itemButton, { backgroundColor: tokens.card, borderColor: tokens.border }]}
      >
        <NativeSymbol
          ios={action.ios}
          android={action.android}
          size={22}
          color={tokens.foreground}
        />
      </PressableScale>
    </Animated.View>
  );
}

/**
 * The inbox's floating action button: a white orb on the AMOLED canvas that springs
 * open into quick actions (new bot, new group, search) with haptic feedback.
 */
export function FloatingActions({
  onNewBot,
  onNewGroup,
  onSearch,
}: {
  onNewBot: () => void;
  onNewGroup: () => void;
  onSearch: () => void;
}) {
  const { t } = useLingui();
  const tokens = useMobileTokens();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const progress = useSharedValue(0);

  const actions: FloatingAction[] = [
    {
      key: "search",
      label: t`Search`,
      ios: "magnifyingglass",
      android: "search",
      onPress: onSearch,
    },
    { key: "group", label: t`New group`, ios: "person.2", android: "people", onPress: onNewGroup },
    { key: "bot", label: t`New bot`, ios: "plus.bubble", android: "sparkles", onPress: onNewBot },
  ];

  const toggle = () => {
    const next = !open;
    setOpen(next);
    hapticImpact();
    progress.value = next ? withSpring(1, SPRING_OPEN) : withSpring(0, SPRING_CLOSE);
  };

  const invoke = (action: FloatingAction) => {
    hapticSelection();
    setOpen(false);
    progress.value = withTiming(0, { duration: 160 });
    action.onPress();
  };

  const fabStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${interpolate(progress.value, [0, 1], [0, 135])}deg` },
      { scale: interpolate(progress.value, [0, 1], [1, 0.92]) },
    ],
  }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Animated.View
        pointerEvents={open ? "auto" : "none"}
        style={[StyleSheet.absoluteFill, { backgroundColor: tokens.overlay }, backdropStyle]}
      >
        <Pressable
          accessibilityLabel={t`Close actions`}
          style={StyleSheet.absoluteFill}
          onPress={toggle}
        />
      </Animated.View>
      <View
        pointerEvents="box-none"
        style={[styles.dock, { bottom: insets.bottom + (Platform.OS === "ios" ? 12 : 20) }]}
      >
        {actions.map((action, index) => (
          <FloatingActionItem
            key={action.key}
            action={action}
            index={index}
            progress={progress}
            onInvoke={invoke}
          />
        ))}
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={open ? t`Close actions` : t`Open quick actions`}
          accessibilityState={{ expanded: open }}
          onPress={toggle}
          style={[styles.fab, { backgroundColor: tokens.primary, shadowColor: tokens.primary }]}
        >
          <Animated.View style={fabStyle}>
            <NativeSymbol ios="plus" android="add" size={26} color={tokens.primaryForeground} />
          </Animated.View>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: "absolute",
    right: 20,
    alignItems: "flex-end",
    gap: 14,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  labelChip: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
  },
  itemButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  fab: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
});
