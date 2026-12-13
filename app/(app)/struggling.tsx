import { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AuthImage } from "@/components/ui/AuthImage";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { useProgram } from "@/hooks/useProgram";
import { useReminders } from "@/hooks/useReminders";
import { useThemeMode } from "@/hooks/useThemeMode";
import { programMoment } from "@/lib/api";
import type { Reminder } from "@/shared/types";

const DEFAULT_STEP = "Pause. Put both feet on the floor. Read your why once, slowly.";

function contactHref(contact: string) {
  const value = contact.trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  if (value.includes("@") && !value.includes(" ")) return `mailto:${value}`;
  const digits = value.replace(/[^\d+]/g, "");
  if (digits.replace(/\D/g, "").length >= 7) return `tel:${digits}`;
  return null;
}

export default function StrugglingScreen() {
  const router = useRouter();
  const { colors } = useThemeMode();
  const { user } = useAuth();
  const { data: reminders = [] } = useReminders();
  const { program } = useProgram(user?.id);
  const reminder = reminders[0];
  const why = program.whys.find((entry) => entry.text.trim()) ?? null;
  const supportHref = contactHref(program.plan.supportContact);
  const supportName = program.plan.supportName.trim();
  const [reply, setReply] = useState("");
  const [replyError, setReplyError] = useState("");
  const [replying, setReplying] = useState(false);

  const ask = async () => {
    setReplying(true);
    setReplyError("");
    try {
      const body = await programMoment({
        program,
        why: why?.text ?? "",
        step: DEFAULT_STEP,
        reminderTitle: reminder?.title ?? "",
        reminderText: reminder?.content ?? "",
      });
      setReply(body.reply);
    } catch (error) {
      setReplyError(error instanceof Error ? error.message : "The assistant could not reply just now.");
    } finally {
      setReplying(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={{ color: colors.mutedForeground, fontWeight: "600" }}>Right now</Text>
        <Text style={[styles.title, { color: colors.foreground }]}>You can come back to this.</Text>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={{ color: colors.mutedForeground, fontWeight: "600" }}>Your why</Text>
          {why ? (
            <>
              <Text style={{ color: colors.mutedForeground, marginTop: 8 }}>{why.prompt}</Text>
              <Text style={{ color: colors.foreground, marginTop: 8, fontSize: 18, lineHeight: 28 }}>{why.text}</Text>
            </>
          ) : (
            <Text style={{ color: colors.foreground, marginTop: 8 }}>
              You have not written one yet. It can wait until you are steady.
            </Text>
          )}
        </View>

        <View style={{ marginTop: 24 }}>
          <Text style={{ color: colors.mutedForeground, fontWeight: "600" }}>One step</Text>
          <Text style={{ color: colors.foreground, marginTop: 8, fontSize: 20, lineHeight: 30 }}>{DEFAULT_STEP}</Text>
          {reply ? <Text style={{ color: colors.foreground, marginTop: 16, fontSize: 17, lineHeight: 26 }}>{reply}</Text> : null}
          {replyError ? <Text style={{ color: colors.destructive, marginTop: 12 }}>{replyError}</Text> : null}
          <View style={{ marginTop: 16 }}>
            <Button
              title={replying ? "One moment…" : "Help me through this"}
              variant="outline"
              loading={replying}
              onPress={() => void ask()}
            />
          </View>
        </View>

        {reminder ? <ReminderPreview reminder={reminder} /> : null}

        <View style={{ marginTop: 24, gap: 12 }}>
          {(supportName || program.plan.supportContact.trim()) &&
            (supportHref ? (
              <Button
                title={supportName ? `Contact ${supportName}` : "Contact your person"}
                size="lg"
                onPress={() => Linking.openURL(supportHref)}
              />
            ) : (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={{ color: colors.mutedForeground }}>Your person</Text>
                <Text style={{ color: colors.foreground, fontWeight: "600", marginTop: 4 }}>
                  {supportName || program.plan.supportContact}
                </Text>
              </View>
            ))}
          <Button title="Back to swipe" variant="outline" size="lg" onPress={() => router.replace("/")} />
        </View>

        <View style={{ marginTop: 40, gap: 10 }}>
          <Text style={{ color: colors.mutedForeground, lineHeight: 20 }}>
            If you might be in danger, call or text 988 in the US. For substance use support, SAMHSA is 1-800-662-4357.
          </Text>
          <Text style={{ color: colors.mutedForeground, lineHeight: 20 }}>
            Stopping some substances suddenly can be medically dangerous. A clinician is the right person for that. This app is support, not treatment.
          </Text>
          <Pressable onPress={() => Linking.openURL("tel:988")}>
            <Text style={{ color: colors.primary, fontWeight: "700" }}>Call 988</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ReminderPreview({ reminder }: { reminder: Reminder }) {
  const { colors } = useThemeMode();
  return (
    <View style={[styles.card, { marginTop: 20, padding: 0, overflow: "hidden", backgroundColor: colors.card, borderColor: colors.border }]}>
      {reminder.imageUrl ? <AuthImage path={reminder.imageUrl} style={{ width: "100%", height: 180 }} /> : null}
      <View style={{ padding: 18 }}>
        <Text style={{ color: colors.mutedForeground, fontWeight: "600" }}>From your reminders</Text>
        <Text style={{ color: colors.foreground, marginTop: 8, fontSize: 18, fontWeight: "600" }}>{reminder.title}</Text>
        {reminder.content ? (
          <Text style={{ color: colors.mutedForeground, marginTop: 8, lineHeight: 20 }}>{reminder.content}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, paddingBottom: 48 },
  title: { marginTop: 8, fontSize: 34, fontWeight: "700", letterSpacing: -0.8 },
  card: { marginTop: 24, borderWidth: 1, borderRadius: 20, padding: 18 },
});
