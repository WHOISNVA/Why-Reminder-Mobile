import { Link, Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useThemeMode } from "@/hooks/useThemeMode";

export default function NotFoundScreen() {
  const { colors } = useThemeMode();
  return (
    <>
      <Stack.Screen options={{ title: "Oops!" }} />
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.foreground, fontSize: 20, fontWeight: "700" }}>Screen not found</Text>
        <Link href="/" style={{ marginTop: 16 }}>
          <Text style={{ color: colors.primary }}>Go to swipe</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
});
