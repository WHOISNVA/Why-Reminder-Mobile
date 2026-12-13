import { Stack } from "expo-router";
import { View } from "react-native";
import { ModeSwitch } from "@/components/chrome/ModeSwitch";
import { useThemeMode } from "@/hooks/useThemeMode";

export default function AppLayout() {
  const { colors } = useThemeMode();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
      </View>
      <ModeSwitch />
    </View>
  );
}
