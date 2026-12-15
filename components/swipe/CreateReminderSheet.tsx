import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Image,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as DocumentPicker from "expo-document-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { AuthImage } from "@/components/ui/AuthImage";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useReminders } from "@/hooks/useReminders";
import { useThemeMode } from "@/hooks/useThemeMode";
import { programContentForEditor, programContentForSave } from "@/lib/programCards";
import { CARD_BACKGROUNDS, CATEGORIES, EMOTIONS } from "@/lib/theme";
import type { ContentType, Reminder } from "@/shared/types";

type Props = {
  open: boolean;
  onClose: () => void;
  reminder?: Reminder | null;
};

type PickedFile = { uri: string; name: string; type: string };

const CONTENT_TYPES: { id: ContentType; label: string }[] = [
  { id: "text", label: "Text" },
  { id: "video", label: "Video" },
  { id: "image", label: "Image" },
  { id: "file", label: "File" },
];

async function normalizePickedImage(asset: ImagePicker.ImagePickerAsset): Promise<PickedFile> {
  // iPhone library photos are often HEIC; convert to JPEG so the API accepts them.
  const compressed = await ImageManipulator.manipulateAsync(
    asset.uri,
    [{ resize: { width: 1600 } }],
    { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG },
  );
  const base = (asset.fileName || "image").replace(/\.[^.]+$/, "");
  return {
    uri: compressed.uri,
    name: `${base || "image"}.jpg`,
    type: "image/jpeg",
  };
}

export function CreateReminderSheet({ open, onClose, reminder }: Props) {
  const { colors } = useThemeMode();
  const { save, remove } = useReminders();
  const insets = useSafeAreaInsets();
  const editing = Boolean(reminder);
  const hydratedKey = useRef<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("personal");
  const [emotion, setEmotion] = useState("motivated");
  const [backgroundColor, setBackgroundColor] = useState("default");
  const [contentType, setContentType] = useState<ContentType>("text");
  const [content, setContent] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [file, setFile] = useState<PickedFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  // iOS can't present the photo picker over an RN Modal — hide sheet first.
  const [picking, setPicking] = useState<"image" | "file" | null>(null);

  useEffect(() => {
    if (!open) {
      hydratedKey.current = null;
      setPicking(null);
      return;
    }
    const key = `${reminder?.id ?? "new"}`;
    if (hydratedKey.current === key) return;
    hydratedKey.current = key;
    setTitle(reminder?.title ?? "");
    setCategory(reminder?.category ?? "personal");
    setEmotion(reminder?.emotion ?? "motivated");
    setBackgroundColor(reminder?.backgroundColor || "default");
    setContentType((reminder?.contentType as ContentType) || "text");
    setContent(programContentForEditor(reminder?.content));
    setYoutubeUrl(reminder?.youtubeUrl ?? "");
    setFile(null);
    setError(null);
  }, [open, reminder]);

  useEffect(() => {
    if (!picking) return;
    let cancelled = false;
    const pickToken = picking;

    const run = async () => {
      // Let the edit sheet finish dismissing before presenting the system picker.
      await new Promise((resolve) => setTimeout(resolve, 450));
      if (cancelled) return;

      try {
        if (pickToken === "image") {
          if (Platform.OS === "ios") {
            const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!permission.granted) {
              setError("Photo access is required to attach an image.");
              return;
            }
          }
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 1,
            allowsMultipleSelection: false,
            preferredAssetRepresentationMode:
              ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
          });
          if (cancelled || result.canceled || !result.assets[0]) return;
          const normalized = await normalizePickedImage(result.assets[0]);
          if (cancelled) return;
          setFile(normalized);
          setContentType("image");
          setError(null);
          return;
        }

        const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
        if (cancelled || result.canceled || !result.assets?.[0]) return;
        const asset = result.assets[0];
        setFile({
          uri: asset.uri,
          name: asset.name,
          type: asset.mimeType || "application/octet-stream",
        });
        setContentType("file");
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not open the file picker");
      } finally {
        if (!cancelled) setPicking(null);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [picking]);

  const startPickImage = () => {
    Keyboard.dismiss();
    setError(null);
    setPicking("image");
  };

  const startPickFile = () => {
    Keyboard.dismiss();
    setError(null);
    setPicking("file");
  };

  const submit = async () => {
    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    if (!category) {
      setError("Category is required");
      return;
    }
    if (contentType === "image" && !file && !reminder?.imageUrl && !reminder?.filePath) {
      setError("Choose an image before saving");
      return;
    }
    if (contentType === "file" && !file && !reminder?.filePath) {
      setError("Choose a file before saving");
      return;
    }
    try {
      await save.mutateAsync({
        id: reminder?.id,
        input: {
          title: title.trim(),
          category,
          contentType,
          content: programContentForSave(reminder?.content, content),
          youtubeUrl,
          emotion,
          backgroundColor,
          file,
        },
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save reminder");
    }
  };

  const sheetVisible = open && !picking;
  const existingImage =
    !file && (reminder?.imageUrl || (reminder?.fileType?.startsWith("image/") ? reminder.filePath : null));

  return (
    <Modal
      visible={sheetVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.foreground }]}>
            {editing ? "Edit Why Reminder" : "Create New Why Reminder"}
          </Text>
          <Pressable onPress={onClose}>
            <Text style={{ color: colors.mutedForeground, fontSize: 16 }}>Close</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.form,
            { paddingBottom: 48 + Math.max(insets.bottom, 12) },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
        >
          <TextField
            label="Title"
            value={title}
            onChangeText={setTitle}
            placeholder="What's this reminder about?"
          />

          <Text style={[styles.section, { color: colors.foreground }]}>Category</Text>
          <View style={styles.row}>
            {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setCategory(c.id)}
                style={[
                  styles.chip,
                  {
                    borderColor: colors.border,
                    backgroundColor: category === c.id ? colors.primary : colors.card,
                  },
                ]}
              >
                <Text style={{ color: category === c.id ? colors.primaryForeground : colors.foreground, fontSize: 13 }}>
                  {c.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.section, { color: colors.foreground }]}>How does this make you feel?</Text>
          <View style={styles.row}>
            {Object.entries(EMOTIONS).map(([id, meta]) => {
              const selected = emotion === id;
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  hitSlop={6}
                  onPress={() => setEmotion(id)}
                  style={({ pressed }) => [
                    styles.chip,
                    {
                      borderColor: selected ? meta.color : colors.border,
                      backgroundColor: selected ? meta.bg : colors.card,
                      borderWidth: selected ? 2 : 1,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: selected ? meta.color : colors.foreground,
                      fontSize: 13,
                      fontWeight: selected ? "700" : "500",
                    }}
                  >
                    {meta.emoji} {meta.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.section, { color: colors.foreground }]}>Card background</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 13, marginTop: -8 }}>
            {CARD_BACKGROUNDS.find((entry) => entry.id === backgroundColor)?.label ?? "Default"}
          </Text>
          <View style={styles.swatchRow}>
            {CARD_BACKGROUNDS.map((swatch) => {
              const selected = backgroundColor === swatch.id;
              const fill = swatch.color ?? colors.card;
              return (
                <Pressable
                  key={swatch.id}
                  accessibilityRole="button"
                  accessibilityLabel={swatch.label}
                  accessibilityState={{ selected }}
                  onPress={() => setBackgroundColor(swatch.id)}
                  style={[
                    styles.swatch,
                    {
                      backgroundColor: fill,
                      borderColor: selected ? colors.primary : colors.border,
                      borderWidth: selected ? 3 : 1,
                    },
                  ]}
                />
              );
            })}
          </View>

          <Text style={[styles.section, { color: colors.foreground }]}>Content Type</Text>
          <View style={styles.row}>
            {CONTENT_TYPES.map((type) => (
              <Pressable
                key={type.id}
                onPress={() => setContentType(type.id)}
                style={[
                  styles.chip,
                  {
                    borderColor: colors.border,
                    backgroundColor: contentType === type.id ? colors.primary : colors.card,
                  },
                ]}
              >
                <Text style={{ color: contentType === type.id ? colors.primaryForeground : colors.foreground }}>
                  {type.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {contentType === "text" || contentType === "mixed" ? (
            <TextField
              label="Your Why Statement"
              value={content}
              onChangeText={setContent}
              multiline
              placeholder="Write your why statement here..."
            />
          ) : null}

          {contentType === "video" ? (
            <TextField
              label="YouTube Video URL"
              value={youtubeUrl}
              onChangeText={setYoutubeUrl}
              autoCapitalize="none"
              placeholder="https://www.youtube.com/watch?v=..."
            />
          ) : null}

          {contentType === "image" ? (
            <View style={styles.mediaBlock}>
              {file ? (
                <Image source={{ uri: file.uri }} style={styles.preview} resizeMode="contain" />
              ) : existingImage ? (
                <AuthImage path={reminder?.imageUrl || reminder?.filePath} contentFit="cover" height={220} />
              ) : null}
              <Button
                title={file ? "Change image" : existingImage ? "Replace image" : "Choose image"}
                variant="outline"
                onPress={startPickImage}
              />
              {file ? (
                <Text style={{ color: colors.mutedForeground, fontSize: 13 }} numberOfLines={1}>
                  {file.name}
                </Text>
              ) : null}
            </View>
          ) : null}

          {contentType === "file" ? (
            <View style={styles.mediaBlock}>
              <Button
                title={file ? "Change file" : reminder?.fileName ? "Replace file" : "Choose file"}
                variant="outline"
                onPress={startPickFile}
              />
              <Text style={{ color: colors.mutedForeground, fontSize: 13 }} numberOfLines={2}>
                {file?.name || reminder?.fileName || "No file selected"}
              </Text>
            </View>
          ) : null}

          {contentType !== "text" ? (
            <TextField
              label="Description (Optional)"
              value={content}
              onChangeText={setContent}
              multiline
              placeholder="Add context for this reminder..."
            />
          ) : null}

          {error ? <Text style={{ color: colors.destructive }}>{error}</Text> : null}

          <View style={styles.footer}>
            <Button title="Cancel" variant="outline" onPress={onClose} />
            <Button
              title={editing ? "Save changes" : "Create Reminder"}
              loading={save.isPending}
              onPress={() => void submit()}
            />
          </View>

          {reminder ? (
            <View style={[styles.dangerZone, { borderTopColor: colors.border }]}>
              <Pressable
                accessibilityRole="button"
                disabled={remove.isPending}
                onPress={() =>
                  confirmDelete(reminder, () => {
                    remove
                      .mutateAsync(reminder.id)
                      .then(onClose)
                      .catch((err) => setError(err instanceof Error ? err.message : "Could not delete reminder"));
                  })
                }
                style={({ pressed }) => [
                  styles.deleteBtn,
                  { borderColor: colors.destructive, opacity: pressed || remove.isPending ? 0.6 : 1 },
                ]}
              >
                <Text style={{ color: colors.destructive, fontSize: 15, fontWeight: "600" }}>
                  {remove.isPending ? "Deleting…" : "Delete reminder"}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

export function confirmDelete(reminder: Reminder, onConfirm: () => void) {
  Alert.alert("Delete reminder?", `Remove “${reminder.title}”?`, [
    { text: "Cancel", style: "cancel" },
    { text: "Delete", style: "destructive", onPress: onConfirm },
  ]);
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 16 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { fontSize: 20, fontWeight: "700", flex: 1, paddingRight: 12 },
  form: { padding: 20, gap: 16, paddingBottom: 48 },
  section: { fontSize: 14, fontWeight: "600" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  swatchRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  mediaBlock: { gap: 10 },
  preview: {
    width: "100%",
    height: 220,
    borderRadius: 16,
    backgroundColor: "#111",
  },
  footer: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 8 },
  dangerZone: { marginTop: 16, paddingTop: 20, borderTopWidth: StyleSheet.hairlineWidth },
  deleteBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
