import { Image } from "expo-image";
import { useState } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { hairline, useThemeColors } from "@/lib/theme";

/** Box art is 160 x 224 on every Wii and GameCube case. */
export const BOX_RATIO = 160 / 224;

type Props = { uri: string; title: string; width: number; corner?: number };

export function BoxArt({ uri, title, width, corner = 6 }: Props) {
  const c = useThemeColors();
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const missing = failedUri === uri;
  return (
    <View
      style={{
        width,
        height: width / BOX_RATIO,
        borderRadius: corner,
        overflow: "hidden",
        backgroundColor: c.muted,
        borderWidth: hairline,
        borderColor: c.border,
      }}
    >
      {missing ? (
        <View className="flex-1 items-center justify-center p-stack">
          <Text className="text-center text-[13px] font-semibold text-muted-foreground" numberOfLines={5}>
            {title}
          </Text>
        </View>
      ) : (
        <Image
          source={{ uri }}
          recyclingKey={uri}
          style={{ flex: 1 }}
          contentFit="cover"
          transition={150}
          accessibilityLabel={`${title} box art`}
          onError={() => setFailedUri(uri)}
        />
      )}
    </View>
  );
}
