import { useEffect, useState } from "react";
import { AccessibilityInfo, Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

const wordmark = require("../assets/brand/wordmark-on-dark.png");

export const INTRO_BACKGROUND = "#0A0A0A";
const TEAL = "#14C8B0";
const ORANGE = "#FF6A13";
const CREAM = "#FFE2AE";

// Measured from the 2400×454 wordmark export: where each character ends, then the cursor slot.
const SOURCE_WIDTH = 2400;
const SOURCE_HEIGHT = 454;
const LETTER_ENDS = [254, 385, 543, 683, 821, 973, 1109, 1259, 1407, 1547, 1701, 1806, 1991, 2130];
const CURSOR = { left: 2176, top: 114, width: 113, height: 180 };
const CARET_GAP = 22;

const TYPE_START = 350;
const TYPE_STEP = 72;
const TYPE_END = TYPE_START + LETTER_ENDS.length * TYPE_STEP;
const BLINKS_END = TYPE_END + 900;
const EXIT_DURATION = 450;

type Props = { onDone: () => void };

export function IntroSplash({ onDone }: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const width = Math.min(screenWidth - 56, 340);
  const scale = width / SOURCE_WIDTH;
  const height = SOURCE_HEIGHT * scale;
  const edges = LETTER_ENDS.map((end) => (end + CARET_GAP) * scale);
  const restingCursor = CURSOR.left * scale;

  const reveal = useSharedValue(0);
  const caretX = useSharedValue(0);
  const caretOpacity = useSharedValue(0);
  const glow = useSharedValue(0);
  const tagline = useSharedValue(0);
  const exit = useSharedValue(0);
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    let finished = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const finish = (delay: number) => {
      timers.push(setTimeout(() => {
        if (finished) return;
        finished = true;
        onDone();
      }, delay));
    };

    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || skipped) {
        reveal.value = edges[edges.length - 1];
        caretX.value = restingCursor;
        caretOpacity.value = 1;
        glow.value = 1;
        tagline.value = 1;
        exit.value = withDelay(skipped ? 0 : 700, withTiming(1, { duration: EXIT_DURATION }));
        finish((skipped ? 0 : 700) + EXIT_DURATION);
        return;
      }

      glow.value = withTiming(1, { duration: 1400, easing: Easing.out(Easing.cubic) });
      // One frame-sharp jump per character, like a terminal typing it out.
      reveal.value = withDelay(TYPE_START, withSequence(
        ...edges.map((edge) => withDelay(TYPE_STEP - 1, withTiming(edge, { duration: 1 }))),
      ));
      caretX.value = withDelay(TYPE_START, withSequence(
        ...edges.map((edge) => withDelay(TYPE_STEP - 1, withTiming(edge, { duration: 1 }))),
        withDelay(120, withTiming(restingCursor, { duration: 220, easing: Easing.out(Easing.back(2)) })),
      ));
      const caretShown = TYPE_START - 40;
      caretOpacity.value = withSequence(
        withDelay(TYPE_START - 200, withTiming(1, { duration: 160 })),
        withDelay(TYPE_END + 340 - caretShown, withRepeat(withSequence(
          withTiming(0, { duration: 1 }),
          withDelay(170, withTiming(1, { duration: 1 })),
          withDelay(170, withTiming(1, { duration: 1 })),
        ), 2)),
      );
      tagline.value = withDelay(TYPE_END + 200, withTiming(1, { duration: 500 }));
      exit.value = withDelay(BLINKS_END, withTiming(1, { duration: EXIT_DURATION, easing: Easing.in(Easing.cubic) }));
      finish(BLINKS_END + EXIT_DURATION);
    });

    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skipped]);

  const revealStyle = useAnimatedStyle(() => ({ width: reveal.value }));
  const caretStyle = useAnimatedStyle(() => ({
    opacity: caretOpacity.value,
    transform: [{ translateX: caretX.value }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value * (1 - exit.value),
    transform: [{ scale: 0.6 + glow.value * 0.4 + exit.value * 0.3 }],
  }));
  const taglineStyle = useAnimatedStyle(() => ({
    opacity: tagline.value,
    transform: [{ translateY: (1 - tagline.value) * 8 }],
  }));
  const stageStyle = useAnimatedStyle(() => ({
    opacity: 1 - exit.value,
    transform: [{ scale: 1 + exit.value * 0.06 }],
  }));
  const screenStyle = useAnimatedStyle(() => ({ opacity: 1 - exit.value * exit.value }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.screen, screenStyle]} accessibilityLabel="WhyReminder.md">
      <Pressable style={StyleSheet.absoluteFill} onPress={() => setSkipped(true)} accessibilityRole="button" accessibilityHint="Skips the intro" />

      <Animated.View pointerEvents="none" style={[styles.glowWrap, glowStyle]}>
        {[340, 250, 170].map((size, index) => (
          <View
            key={size}
            style={[styles.glow, { width: size, height: size, borderRadius: size / 2, opacity: 0.05 + index * 0.035 }]}
          />
        ))}
      </Animated.View>

      <Animated.View pointerEvents="none" style={stageStyle}>
        <View style={{ width, height }}>
          <Animated.View style={[styles.clip, { height }, revealStyle]}>
            <Image source={wordmark} style={{ width, height }} resizeMode="contain" />
          </Animated.View>
          <Animated.View
            style={[
              styles.caret,
              {
                top: CURSOR.top * scale,
                width: CURSOR.width * scale,
                height: CURSOR.height * scale,
                borderRadius: 14 * scale,
              },
              caretStyle,
            ]}
          >
            <View
              style={{
                width: CURSOR.width * scale * 0.52,
                height: CURSOR.height * scale * 0.42,
                borderRadius: 30 * scale,
                backgroundColor: CREAM,
              }}
            />
          </Animated.View>
        </View>

        <Animated.View style={taglineStyle}>
          <Text style={styles.tagline}>
            <Text style={{ color: TEAL }}>#</Text> a private board for your reasons
          </Text>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: INTRO_BACKGROUND,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
  },
  glowWrap: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  glow: {
    position: "absolute",
    backgroundColor: TEAL,
  },
  clip: {
    position: "absolute",
    left: 0,
    top: 0,
    overflow: "hidden",
  },
  caret: {
    position: "absolute",
    left: 0,
    backgroundColor: ORANGE,
    alignItems: "center",
    justifyContent: "center",
  },
  tagline: {
    marginTop: 22,
    color: "rgba(255,255,255,0.55)",
    fontFamily: "SpaceMono",
    fontSize: 13,
    letterSpacing: 0.4,
    textAlign: "center",
  },
});
