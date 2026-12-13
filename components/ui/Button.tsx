import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps } from "react-native";
import { useThemeMode } from "@/hooks/useThemeMode";

type Variant = "primary" | "outline" | "ghost" | "destructive";

type Props = PressableProps & {
  title: string;
  variant?: Variant;
  loading?: boolean;
  size?: "md" | "lg";
};

export function Button({
  title,
  variant = "primary",
  loading,
  size = "md",
  disabled,
  style,
  ...rest
}: Props) {
  const { colors } = useThemeMode();
  const isPrimary = variant === "primary";
  const isDestructive = variant === "destructive";
  const isOutline = variant === "outline";
  const isGhost = variant === "ghost";

  const backgroundColor = isPrimary ? colors.primary : "transparent";
  const borderColor = isOutline || isDestructive ? colors.border : "transparent";
  const textColor = isPrimary
    ? colors.primaryForeground
    : isDestructive
      ? colors.destructive
      : isGhost
        ? colors.mutedForeground
        : colors.foreground;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        size === "lg" && styles.lg,
        {
          backgroundColor,
          borderColor,
          opacity: disabled || loading ? 0.5 : pressed ? 0.85 : 1,
          borderWidth: isOutline || isDestructive ? 1 : 0,
        },
        style as object,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.label, { color: textColor }]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  lg: {
    paddingVertical: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
  },
});
