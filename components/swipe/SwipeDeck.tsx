import { useCallback, useEffect, useMemo, useState } from "react";
import { Dimensions, Pressable, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { SymbolView } from "expo-symbols";
import { ReminderCard } from "@/components/swipe/ReminderCard";
import { useThemeMode } from "@/hooks/useThemeMode";
import type { Reminder } from "@/shared/types";

const { width: SCREEN_W } = Dimensions.get("window");
const SWIPE_THRESHOLD = SCREEN_W * 0.28;

type Props = {
  reminders: Reminder[];
  onEdit: (reminder: Reminder) => void;
};

export function SwipeDeck({ reminders, onEdit }: Props) {
  const { colors } = useThemeMode();
  const [index, setIndex] = useState(0);
  const translateX = useSharedValue(0);
  const rotate = useSharedValue(0);
  const reminderKey = useMemo(() => reminders.map((item) => item.id).join(","), [reminders]);

  useEffect(() => {
    setIndex(0);
    translateX.value = 0;
    rotate.value = 0;
  }, [reminderKey, rotate, translateX]);

  const current = reminders[index];
  const next = reminders.length > 1 ? reminders[(index + 1) % reminders.length] : null;
  const label = reminders.length ? `${Math.min(index + 1, reminders.length)} of ${reminders.length}` : "";

  const go = useCallback(
    (dir: 1 | -1) => {
      if (!reminders.length) return;
      setIndex((currentIndex) => (currentIndex + dir + reminders.length) % reminders.length);
      translateX.value = 0;
      rotate.value = 0;
    },
    [reminders.length, rotate, translateX],
  );

  const finishSwipe = useCallback(
    (dir: 1 | -1) => {
      translateX.value = withTiming(dir * SCREEN_W * 1.2, { duration: 180 }, (finished) => {
        if (finished) runOnJS(go)(dir);
      });
    },
    [go, translateX],
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-12, 12])
        .onUpdate((e) => {
          translateX.value = e.translationX;
          rotate.value = e.translationX / 28;
        })
        .onEnd((e) => {
          if (e.translationX > SWIPE_THRESHOLD) {
            runOnJS(finishSwipe)(1);
          } else if (e.translationX < -SWIPE_THRESHOLD) {
            runOnJS(finishSwipe)(-1);
          } else {
            translateX.value = withSpring(0);
            rotate.value = withSpring(0);
          }
        }),
    [finishSwipe, rotate, translateX],
  );

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { rotate: `${rotate.value}deg` }],
  }));

  if (!current) {
    return (
      <View style={styles.empty}>
        <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No reminders yet</Text>
        <Text style={{ color: colors.mutedForeground, textAlign: "center", lineHeight: 22 }}>
          Tap + to add a Why. It will show up here as a card you can swipe through.
        </Text>
      </View>
    );
  }

  const single = reminders.length < 2;

  return (
    <View style={styles.wrap}>
      <View style={styles.deck}>
        {next ? (
          <View style={[styles.backCard, { transform: [{ scale: 0.965 }, { translateY: 10 }] }]} pointerEvents="none">
            <ReminderCard reminder={next} active={false} />
          </View>
        ) : null}
        <GestureDetector gesture={pan}>
          <Animated.View style={[styles.frontCard, frontStyle]}>
            <ReminderCard reminder={current} active onEdit={() => onEdit(current)} />
          </Animated.View>
        </GestureDetector>
      </View>

      <View style={styles.pager}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous reminder"
          disabled={single}
          hitSlop={8}
          onPress={() => finishSwipe(-1)}
          style={({ pressed }) => [
            styles.navBtn,
            { backgroundColor: colors.card, borderColor: colors.border, opacity: single ? 0.35 : pressed ? 0.6 : 1 },
          ]}
        >
          <SymbolView
            name="chevron.left"
            size={16}
            weight="semibold"
            tintColor={colors.foreground}
            fallback={<Text style={[styles.navFallback, { color: colors.foreground }]}>‹</Text>}
          />
        </Pressable>

        <Text style={[styles.counter, { color: colors.mutedForeground }]}>{label}</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next reminder"
          disabled={single}
          hitSlop={8}
          onPress={() => finishSwipe(1)}
          style={({ pressed }) => [
            styles.navBtn,
            { backgroundColor: colors.card, borderColor: colors.border, opacity: single ? 0.35 : pressed ? 0.6 : 1 },
          ]}
        >
          <SymbolView
            name="chevron.right"
            size={16}
            weight="semibold"
            tintColor={colors.foreground}
            fallback={<Text style={[styles.navFallback, { color: colors.foreground }]}>›</Text>}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
  deck: { flex: 1, justifyContent: "center" },
  backCard: {
    position: "absolute",
    top: 8,
    right: 6,
    bottom: 8,
    left: 6,
    opacity: 0.72,
  },
  frontCard: { flex: 1 },
  pager: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
    paddingTop: 14,
    paddingBottom: 12,
  },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  navFallback: { fontSize: 22, fontWeight: "600", marginTop: -2 },
  counter: {
    minWidth: 64,
    textAlign: "center",
    fontSize: 13,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 8 },
  emptyTitle: { fontSize: 22, fontWeight: "700" },
});
