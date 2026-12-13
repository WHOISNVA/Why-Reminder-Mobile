import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";
import { absoluteUrl, loadSessionCookie, sessionAuthHeaders } from "@/lib/sessionCookie";

type Props = {
  path: string | null | undefined;
  /** cover fills the frame; contain shows the whole photo */
  contentFit?: "cover" | "contain";
  height?: number;
  maxHeight?: number;
  fill?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function AuthImage({
  path,
  contentFit = "cover",
  height = 280,
  maxHeight = 480,
  fill = false,
  onPress,
  style,
}: Props) {
  const [uri, setUri] = useState<string | null>(null);
  const [headers, setHeaders] = useState<Record<string, string>>({});
  const [aspect, setAspect] = useState(1.25);
  const [boxWidth, setBoxWidth] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!path) {
        setUri(null);
        return;
      }
      const cookie = await loadSessionCookie();
      if (cancelled) return;
      setHeaders(sessionAuthHeaders(cookie));
      setUri(path.startsWith("http") ? path : absoluteUrl(path.startsWith("/") ? path : `/api/uploads/${path}`));
    })();
    return () => {
      cancelled = true;
    };
  }, [path]);

  if (!uri) return null;

  let image;
  if (fill) {
    image = (
      <View style={[{ flex: 1, width: "100%" }, style]}>
        <Image source={{ uri, headers }} contentFit={contentFit} style={{ width: "100%", height: "100%" }} />
      </View>
    );
  } else if (contentFit === "contain") {
    const computedHeight = boxWidth > 0 ? Math.min(maxHeight, Math.round(boxWidth * aspect)) : 240;
    image = (
      <View
        style={[{ width: "100%" }, style]}
        onLayout={(event) => setBoxWidth(event.nativeEvent.layout.width)}
      >
        <Image
          source={{ uri, headers }}
          contentFit="contain"
          onLoad={(event) => {
            const width = event.source?.width;
            const heightPx = event.source?.height;
            if (width && heightPx) setAspect(heightPx / width);
          }}
          style={{ width: "100%", height: computedHeight, borderRadius: 16 }}
        />
      </View>
    );
  } else {
    image = (
      <Image
        source={{ uri, headers }}
        contentFit="cover"
        style={[{ width: "100%", height, borderRadius: 16 }, style as object]}
      />
    );
  }

  if (!onPress) return image;

  return (
    <Pressable onPress={onPress} accessibilityRole="imagebutton" accessibilityLabel="View photo">
      {image}
    </Pressable>
  );
}
