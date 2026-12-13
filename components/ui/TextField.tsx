import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { useThemeMode } from "@/hooks/useThemeMode";

type Props = TextInputProps & {
  label?: string;
  error?: string;
  multilineMin?: number;
};

export function TextField({ label, error, multilineMin = 96, style, multiline, ...rest }: Props) {
  const { colors } = useThemeMode();
  return (
    <View style={styles.wrap}>
      {label ? <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.mutedForeground}
        multiline={multiline}
        style={[
          styles.input,
          {
            color: colors.foreground,
            backgroundColor: colors.background,
            borderColor: colors.border,
            minHeight: multiline ? multilineMin : 48,
            textAlignVertical: multiline ? "top" : "center",
          },
          style,
        ]}
        {...rest}
      />
      {error ? <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  label: { fontSize: 14, fontWeight: "500" },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  error: { fontSize: 13 },
});
