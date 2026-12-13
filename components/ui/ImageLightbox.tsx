import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AuthImage } from "@/components/ui/AuthImage";

type Props = {
  path: string | null | undefined;
  open: boolean;
  onClose: () => void;
};

export function ImageLightbox({ path, open, onClose }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close photo">
        <View style={[styles.hintWrap, { top: insets.top + 12 }]} pointerEvents="none">
          <Text style={styles.hint}>Tap to close</Text>
        </View>
        <View style={[styles.stage, { paddingTop: insets.top + 36, paddingBottom: insets.bottom + 24 }]}>
          <AuthImage path={path} contentFit="contain" fill style={styles.image} />
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.94)",
  },
  hintWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 2,
  },
  hint: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  stage: {
    flex: 1,
    paddingHorizontal: 8,
  },
  image: {
    flex: 1,
    width: "100%",
  },
});
