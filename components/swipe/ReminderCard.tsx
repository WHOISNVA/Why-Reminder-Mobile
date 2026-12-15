import { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import YoutubePlayer from "react-native-youtube-iframe";
import { AuthImage } from "@/components/ui/AuthImage";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { useThemeMode } from "@/hooks/useThemeMode";
import { mediaUrl } from "@/lib/api";
import { parseProgramContent, type ProgramCardCopy } from "@/lib/programCards";
import { extractYouTubeVideoId } from "@/lib/youtube";
import { CATEGORIES, EMOTIONS, cardContentColors, isDarkColor, resolveCardBackground } from "@/lib/theme";
import type { Reminder } from "@/shared/types";

type Props = {
  reminder: Reminder;
  active?: boolean;
  onEdit?: () => void;
};

type Ink = {
  foreground: string;
  mutedForeground: string;
  chipFill: string;
  chipBorder: string;
  border: string;
};

const PHOTO_INK: Ink = {
  foreground: "#FFFFFF",
  mutedForeground: "rgba(255,255,255,0.82)",
  chipFill: "rgba(0,0,0,0.28)",
  chipBorder: "rgba(255,255,255,0.22)",
  border: "rgba(255,255,255,0.08)",
};

function titleSize(title: string, large: number) {
  if (title.length > 60) return large - 14;
  if (title.length > 32) return large - 8;
  return large;
}

export function ReminderCard({ reminder, active = true, onEdit }: Props) {
  const { colors } = useThemeMode();
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const emotion = EMOTIONS[reminder.emotion || "motivated"] || EMOTIONS.motivated;
  const category = CATEGORIES.find((c) => c.id === reminder.category)?.label ?? reminder.category;
  const cardBackground = resolveCardBackground(reminder.backgroundColor, colors.card);
  const darkApp = isDarkColor(colors.background);

  const videoId =
    active && reminder.contentType === "video" && reminder.youtubeUrl
      ? extractYouTubeVideoId(reminder.youtubeUrl)
      : null;
  const imagePath = reminder.imageUrl || (reminder.fileType?.startsWith("image/") ? reminder.filePath : null);
  const showImage = Boolean(!videoId && imagePath);
  const fileUrl = reminder.filePath ? mediaUrl(`/api/uploads/${reminder.filePath}`) : null;
  const showFileLink = Boolean(reminder.fileName && !showImage && reminder.contentType === "file");
  const ink: Ink = showImage ? PHOTO_INK : cardContentColors(cardBackground, colors);
  const program = parseProgramContent(reminder.content);

  const header = (
    <View style={styles.header}>
      <View style={styles.eyebrow}>
        <View style={[styles.dot, { backgroundColor: emotion.color }]} />
        <Text numberOfLines={1} style={[styles.eyebrowText, { color: ink.mutedForeground }]}>
          {program ? (
            program.kicker
          ) : (
            <>
              {emotion.label}
              <Text style={{ opacity: 0.5 }}>{"   ·   "}</Text>
              {category}
            </>
          )}
        </Text>
      </View>
      {active && onEdit ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit reminder"
          hitSlop={10}
          onPress={onEdit}
          style={({ pressed }) => [
            styles.editBtn,
            { backgroundColor: ink.chipFill, borderColor: ink.chipBorder, opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <SymbolView
            name="pencil"
            size={14}
            weight="semibold"
            tintColor={ink.foreground}
            fallback={<Text style={{ color: ink.foreground, fontSize: 14 }}>✎</Text>}
          />
        </Pressable>
      ) : null}
    </View>
  );

  const rule = <View style={[styles.rule, { backgroundColor: emotion.color }]} />;

  const cardStyle = [
    styles.card,
    {
      backgroundColor: showImage ? "#0B0B0B" : cardBackground,
      borderColor: ink.border,
      shadowOpacity: darkApp ? 0.5 : 0.14,
    },
  ];

  if (showImage) {
    return (
      <View style={cardStyle}>
        <Pressable
          style={StyleSheet.absoluteFill}
          disabled={!active}
          onPress={() => setLightboxOpen(true)}
          accessibilityRole="imagebutton"
          accessibilityLabel="View photo"
        >
          <AuthImage path={imagePath} contentFit="cover" fill />
        </Pressable>
        <View pointerEvents="none" style={styles.topScrim} />
        <View pointerEvents="none" style={styles.bottomScrim} />

        {header}

        <View pointerEvents="none" style={styles.photoCaption}>
          <Text style={[styles.photoTitle, { fontSize: titleSize(reminder.title, 46) }]}>{reminder.title}</Text>
          {reminder.content ? (
            <>
              {rule}
              <Text numberOfLines={4} style={styles.photoBody}>
                {reminder.content}
              </Text>
            </>
          ) : null}
        </View>

        <ImageLightbox path={imagePath} open={lightboxOpen} onClose={() => setLightboxOpen(false)} />
      </View>
    );
  }

  if (videoId) {
    return (
      <View style={cardStyle}>
        <View pointerEvents="none" style={[styles.tint, { experimental_backgroundImage: tintGradient(emotion.color) }]} />
        {header}
        <ScrollView contentContainerStyle={styles.videoContent} showsVerticalScrollIndicator={false} nestedScrollEnabled>
          <Text style={[styles.leftTitle, { color: ink.foreground, fontSize: titleSize(reminder.title, 40) }]}>
            {reminder.title}
          </Text>
          <View style={styles.videoFrame}>
            <YoutubePlayer height={200} videoId={videoId} />
          </View>
          {reminder.content ? (
            <Text style={[styles.leftBody, { color: ink.mutedForeground }]}>{reminder.content}</Text>
          ) : null}
        </ScrollView>
      </View>
    );
  }

  if (program) {
    return (
      <View style={cardStyle}>
        <View pointerEvents="none" style={[styles.tint, { experimental_backgroundImage: tintGradient(emotion.color) }]} />
        {header}
        <ScrollView
          contentContainerStyle={program.pairs.length === 1 ? styles.stage : styles.programList}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          <ProgramBody program={program} title={reminder.title} ink={ink} emotionColor={emotion.color} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={cardStyle}>
      <View pointerEvents="none" style={[styles.tint, { experimental_backgroundImage: tintGradient(emotion.color) }]} />
      {header}
      <ScrollView
        contentContainerStyle={styles.stage}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        <Text style={[styles.title, { color: ink.foreground, fontSize: titleSize(reminder.title, 52) }]}>
          {reminder.title}
        </Text>
        {reminder.content || showFileLink ? rule : null}
        {reminder.content ? (
          <Text style={[styles.body, { color: ink.mutedForeground }]}>{reminder.content}</Text>
        ) : null}
        {showFileLink ? (
          <Pressable
            onPress={() => fileUrl && Linking.openURL(fileUrl)}
            style={[styles.filePill, { backgroundColor: ink.chipFill, borderColor: ink.chipBorder }]}
          >
            <SymbolView
              name="paperclip"
              size={13}
              tintColor={ink.foreground}
              fallback={<Text style={{ color: ink.foreground }}>📎</Text>}
            />
            <Text numberOfLines={1} style={[styles.fileText, { color: ink.foreground }]}>
              {reminder.fileName}
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

function ProgramBody({
  program,
  title,
  ink,
  emotionColor,
}: {
  program: ProgramCardCopy;
  title: string;
  ink: Ink;
  emotionColor: string;
}) {
  if (program.pairs.length === 1) {
    const { question, answer } = program.pairs[0];
    const longAnswer = answer.length > 160 || answer.includes("\n");
    return (
      <View style={styles.promptBlock}>
        <Text
          style={[
            styles.question,
            {
              color: ink.foreground,
              textAlign: question.length > 120 ? "left" : "center",
            },
          ]}
        >
          {question}
        </Text>
        <View style={[styles.rule, { backgroundColor: emotionColor, alignSelf: "center" }]} />
        <Text
          style={[
            styles.answer,
            {
              color: ink.foreground,
              textAlign: longAnswer ? "left" : "center",
              fontSize: longAnswer ? 18 : 22,
              lineHeight: longAnswer ? 28 : 32,
            },
          ]}
        >
          {answer}
        </Text>
      </View>
    );
  }

  const showTitle = title.trim().toLowerCase() !== program.kicker.trim().toLowerCase();
  return (
    <View style={styles.promptList}>
      {showTitle ? (
        <Text style={[styles.programTitle, { color: ink.foreground, fontSize: titleSize(title, 40) }]}>{title}</Text>
      ) : null}
      {program.pairs.map((pair, index) => (
        <View key={`${pair.question}-${index}`} style={index > 0 ? styles.pair : undefined}>
          {index > 0 ? <View style={[styles.pairRule, { backgroundColor: ink.border }]} /> : null}
          <Text style={[styles.pairQuestion, { color: ink.mutedForeground }]}>{pair.question}</Text>
          <Text style={[styles.pairAnswer, { color: ink.foreground }]}>{pair.answer}</Text>
        </View>
      ))}
    </View>
  );
}

function tintGradient(color: string) {
  return `linear-gradient(165deg, ${color}2E 0%, ${color}0F 38%, ${color}00 70%)`;
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    shadowColor: "#000",
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  tint: { ...StyleSheet.absoluteFill },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 8,
  },
  eyebrow: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  eyebrowText: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  editBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  rule: { width: 28, height: 2, borderRadius: 1, marginVertical: 18 },
  stage: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
    paddingBottom: 48,
  },
  title: {
    fontFamily: "BebasNeue",
    letterSpacing: 0.6,
    textAlign: "center",
    textTransform: "uppercase",
    lineHeight: undefined,
  },
  body: {
    fontSize: 17,
    lineHeight: 26,
    textAlign: "center",
    maxWidth: 340,
  },
  filePill: {
    marginTop: 20,
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  fileText: { flexShrink: 1, fontSize: 14, fontWeight: "600" },
  videoContent: { paddingHorizontal: 22, paddingBottom: 28, gap: 16 },
  leftTitle: { fontFamily: "BebasNeue", letterSpacing: 0.6, textTransform: "uppercase", marginTop: 6 },
  leftBody: { fontSize: 16, lineHeight: 24 },
  videoFrame: { borderRadius: 18, overflow: "hidden", backgroundColor: "#000" },
  topScrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 140,
    experimental_backgroundImage: "linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0) 100%)",
  },
  bottomScrim: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "62%",
    experimental_backgroundImage:
      "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,0.88) 100%)",
  },
  photoCaption: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 24,
    paddingBottom: 28,
  },
  photoTitle: {
    color: "#FFFFFF",
    fontFamily: "BebasNeue",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  photoBody: { color: "rgba(255,255,255,0.86)", fontSize: 16, lineHeight: 23 },
  promptBlock: { maxWidth: 340, alignSelf: "center" },
  question: { fontSize: 17, lineHeight: 24, fontWeight: "600" },
  answer: { fontWeight: "500" },
  programList: {
    paddingHorizontal: 26,
    paddingTop: 12,
    paddingBottom: 36,
  },
  promptList: { gap: 0 },
  programTitle: {
    fontFamily: "BebasNeue",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: 18,
  },
  pair: { marginTop: 16 },
  pairRule: { height: StyleSheet.hairlineWidth, marginBottom: 16 },
  pairQuestion: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
  pairAnswer: { fontSize: 17, lineHeight: 25, marginTop: 4 },
});
