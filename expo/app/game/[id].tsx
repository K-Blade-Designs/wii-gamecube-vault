import { useLocalSearchParams } from "expo-router";
import { ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BoxArt } from "@/components/BoxArt";
import { Text } from "@/components/ui/Text";
import { ZoomTarget } from "@/components/ui/ZoomLink";
import { consoleNames, findGame } from "@/lib/games";
import { readable, space } from "@/lib/theme-layout";

function Fact({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View className="ml-inset">
      <View className="min-h-[44px] flex-row items-center gap-item py-item pr-inset">
        <Text className="text-[15px] text-muted-foreground">{label}</Text>
        <Text className="flex-1 text-right text-[15px]">{value}</Text>
      </View>
      {last ? null : <View className="h-hairline bg-border" />}
    </View>
  );
}

export default function GameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const game = findGame(String(id));
  const top = insets.top + 56;

  if (!game) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-margin" style={{ paddingTop: top }}>
        <ZoomTarget />
        <Text className="text-[17px] font-semibold">This game isn’t in the library</Text>
      </View>
    );
  }

  const facts: [string, string][] = [["Console", consoleNames[game.console]]];
  if (game.year) facts.push(["Released", game.year]);
  if (game.publisher) facts.push(["Publisher", game.publisher]);
  if (game.developer) facts.push(["Developer", game.developer]);
  if (game.genres.length) facts.push(["Genre", game.genres.map((g) => g[0].toUpperCase() + g.slice(1)).join(", ")]);
  if (game.players && game.players !== "0") facts.push(["Players", game.players === "1" ? "1" : `1–${game.players}`]);

  const coverWidth = Math.min(220, Math.round(width * 0.52));

  return (
    <ScrollView
      className="bg-background"
      contentContainerStyle={{
        ...readable,
        paddingTop: top,
        paddingHorizontal: space.margin,
        paddingBottom: insets.bottom + space.group,
      }}
    >
      <ZoomTarget style={{ alignItems: "center" }}>
        <View
          className="shadow-lg"
          style={{ borderRadius: 10, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.22, shadowRadius: 18, elevation: 8 }}
        >
          <BoxArt uri={game.cover} title={game.title} width={coverWidth} corner={10} />
        </View>
      </ZoomTarget>

      <Text className="mt-group text-center text-[28px] font-bold leading-[34px]" accessibilityRole="header">
        {game.title}
      </Text>

      <Text className="mt-group text-[13px] font-semibold text-muted-foreground">About this game</Text>
      <Text className="mt-stack text-[17px] leading-[24px]" selectable>
        {game.description || "No description has been written for this game yet."}
      </Text>

      {game.otherNames.length ? (
        <View className="mt-inset gap-stack">
          <Text className="text-[15px] font-semibold">Also released as</Text>
          {game.otherNames.map((other) => (
            <View key={other.name} className="flex-row gap-stack">
              <Text className="text-[17px] leading-[24px]">•</Text>
              <Text className="flex-1 text-[17px] leading-[24px]" selectable>
                {other.name} <Text className="text-[17px] leading-[24px] text-muted-foreground">({other.regions})</Text>
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <View className="mt-group rounded-card bg-card">
        {facts.map(([label, value], i) => (
          <Fact key={label} label={label} value={value} last={i === facts.length - 1} />
        ))}
      </View>
    </ScrollView>
  );
}
