import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Wordmark } from "@/components/Wordmark";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useAuth } from "@/hooks/useAuth";
import { useThemeMode } from "@/hooks/useThemeMode";
import { API_URL } from "@/lib/config";

type Mode = "login" | "register";

export default function LoginScreen() {
  const { colors, toggle, mode } = useThemeMode();
  const { login, register } = useAuth();
  const [authMode, setAuthMode] = useState<Mode>("login");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isRegister = authMode === "register";
  const pending = login.isPending || register.isPending;

  const submit = async () => {
    setError(null);
    if (username.trim().length < 3) {
      setError("Username must be at least 3 characters");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (isRegister) {
      if (!firstName.trim() || !lastName.trim()) {
        setError("First and last name are required");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match");
        return;
      }
      try {
        await register.mutateAsync({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          username: username.trim(),
          password,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not create account");
      }
      return;
    }

    try {
      await login.mutateAsync({ username: username.trim(), password });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not sign in";
      setError(
        /fetch failed|network|timed out|connect/i.test(message)
          ? `${message}\nAPI: ${API_URL}`
          : message,
      );
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Pressable onPress={toggle} style={styles.theme}>
          <Text style={{ color: colors.mutedForeground }}>{mode === "dark" ? "Light" : "Dark"}</Text>
        </Pressable>

        <Wordmark width={320} />
        <Text style={{ color: colors.mutedForeground, marginTop: 12 }}>A private board for your reasons</Text>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.heading, { color: colors.foreground }]}>
            {isRegister ? "Create your account" : "Sign in"}
          </Text>
          <Text style={{ color: colors.mutedForeground, marginBottom: 16 }}>
            {isRegister
              ? "Your reminders stay with you. Other people can make their own."
              : "Sign in to open the reminders that belong to you."}
          </Text>

          {isRegister ? (
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <TextField label="First name" value={firstName} onChangeText={setFirstName} />
              </View>
              <View style={{ flex: 1 }}>
                <TextField label="Last name" value={lastName} onChangeText={setLastName} />
              </View>
            </View>
          ) : null}

          <TextField
            label="Username"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextField
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
          />
          {isRegister ? (
            <TextField
              label="Confirm password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoCapitalize="none"
            />
          ) : null}

          {error ? <Text style={{ color: colors.destructive }}>{error}</Text> : null}

          <Button
            title={isRegister ? "Create account" : "Sign in"}
            loading={pending}
            onPress={() => void submit()}
          />

          <Pressable onPress={() => setAuthMode(isRegister ? "login" : "register")}>
            <Text style={{ color: colors.primary, textAlign: "center", marginTop: 8 }}>
              {isRegister ? "Already have an account? Sign in" : "Need an account? Create one"}
            </Text>
          </Pressable>
        </View>

        <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 18, textAlign: "center" }}>
          API: {API_URL}
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: "center", padding: 24 },
  theme: { alignSelf: "flex-end", marginBottom: 24 },
  card: { marginTop: 24, borderWidth: 1, borderRadius: 24, padding: 20, gap: 12 },
  heading: { fontSize: 20, fontWeight: "700" },
  row: { flexDirection: "row", gap: 10 },
});
