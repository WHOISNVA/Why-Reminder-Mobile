import { Image, type ImageStyle, type StyleProp, View, type ViewStyle } from "react-native";
import { useThemeMode } from "@/hooks/useThemeMode";

const onDark = require("../assets/brand/wordmark-on-dark.png");
const onLight = require("../assets/brand/wordmark-on-light.png");

type Props = {
  /** Width in dp. Pack guidance: keep at least ~300 for the one-line mark. */
  width?: number;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
};

export function Wordmark({ width = 300, style, imageStyle }: Props) {
  const { mode } = useThemeMode();
  // Aspect from 2400-wide transparent exports (~5.6:1).
  const height = Math.round(width * 0.18);

  return (
    <View style={[{ width, height }, style]} accessibilityRole="image" accessibilityLabel="WhyReminder.md">
      <Image
        source={mode === "dark" ? onDark : onLight}
        resizeMode="contain"
        style={[{ width, height }, imageStyle]}
      />
    </View>
  );
}
