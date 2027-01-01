import AsyncStorage from "@react-native-async-storage/async-storage";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BoxArt } from "@/components/BoxArt";
import { SegmentedControl } from "@/components/native";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { ZoomLink } from "@/components/ui/ZoomLink";
import { type Console, consoleNames, type Game, gamesFor, searchGames } from "@/lib/games";
import { useColumns } from "@/lib/layout";
import { space } from "@/lib/theme";

const STORAGE_KEY = "library.console";
const options: { label: string; value: Console }[] = [
  { label: consoleNames.wii, value: "wii" },
  { label: consoleNames.gamecube, value: "gamecube" },
];

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const [console, setConsole] = useState<Console>("wii");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const { columns, width } = useColumns(100);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved === "wii" || saved === "gamecube") setConsole(saved);
    });
  }, []);

  const choose = (next: Console) => {
    setConsole(next);
    AsyncStorage.setItem(STORAGE_KEY, next);
  };

  const all = useMemo(() => gamesFor(console), [console]);
  const games = useMemo(() => searchGames(all, deferredQuery), [all, deferredQuery]);
  const searching = deferredQuery.trim().length > 0;
  const count = games.length.toLocaleString("en-US");

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList<Game>
        // Column count is fixed per mount, and a new console starts at the top.
        key={`${console}-${columns}`}
        className="bg-background"
        data={games}
        keyExtractor={(g) => g.id}
        numColumns={columns}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={columns * 5}
        maxToRenderPerBatch={columns * 4}
        windowSize={7}
        columnWrapperStyle={columns > 1 ? { gap: space.item } : undefined}
        contentContainerStyle={{
          paddingHorizontal: space.margin,
          paddingTop: space.item,
          paddingBottom: insets.bottom + space.group,
          rowGap: space.inset,
        }}
        ListHeaderComponent={
          <View className="gap-item pb-inline">
            <SegmentedControl options={options} value={console} onChange={choose} />
            <Input
              value={query}
              onChangeText={setQuery}
              placeholder={`Search ${consoleNames[console]} games`}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              clearButtonMode="while-editing"
              accessibilityLabel={`Search ${consoleNames[console]} games`}
            />
            <Text className="text-[13px] text-muted-foreground">
              {searching ? `${count} ${games.length === 1 ? "match" : "matches"}` : `${count} games, A to Z`}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View className="items-center gap-stack py-pause">
            <Text className="text-[17px] font-semibold">No games found</Text>
            <Text className="text-center text-[15px] text-muted-foreground">
              Nothing on {consoleNames[console]} matches “{deferredQuery.trim()}”. Try fewer words or the other console.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <ZoomLink
            href={{ pathname: "/game/[id]", params: { id: item.id } }}
            accessibilityLabel={item.title}
            style={{ width }}
          >
            <View className="gap-stack active:opacity-70">
              <BoxArt uri={item.cover} title={item.title} width={width} />
              <View>
                <Text className="text-[13px] font-semibold leading-[17px]" numberOfLines={2}>
                  {item.title}
                </Text>
                {item.year ? <Text className="text-[13px] text-muted-foreground">{item.year}</Text> : null}
              </View>
            </View>
          </ZoomLink>
        )}
      />
    </KeyboardAvoidingView>
  );
}
