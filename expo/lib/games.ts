export type Console = "wii" | "gamecube";

export type Game = {
  id: string;
  console: Console;
  title: string;
  /** Lower-cased title and other names, for search. */
  key: string;
  cover: string;
  year: string;
  publisher: string;
  developer: string;
  genres: string[];
  players: string;
  description: string;
  /** Names the game was released under elsewhere, each with where. */
  otherNames: { name: string; regions: string }[];
};

export const consoleNames: Record<Console, string> = { wii: "Wii", gamecube: "GameCube" };

type Row = [string, string, string, string, string, string, string, string, string, [string, string][]];

const cache: Partial<Record<Console, Game[]>> = {};

function toGame(console: Console, r: Row): Game {
  return {
    id: r[0],
    console,
    title: r[1],
    key: [r[1], ...r[9].map((n) => n[0])].join("\n").toLowerCase(),
    cover: `https://art.gametdb.com/wii/cover/${r[2]}/${r[0]}.png`,
    year: r[3],
    publisher: r[4],
    developer: r[5],
    genres: r[6] ? r[6].split(",").map((g) => g.trim()).filter(Boolean) : [],
    players: r[7],
    description: r[8],
    otherNames: r[9].map(([name, regions]) => ({ name, regions })),
  };
}

/** Every game for a console, A to Z. Parsed on first use and kept. */
export function gamesFor(console: Console): Game[] {
  const hit = cache[console];
  if (hit) return hit;
  const rows = (console === "wii" ? require("../data/wii.json") : require("../data/gamecube.json")) as Row[];
  const list = rows.map((r) => toGame(console, r));
  cache[console] = list;
  return list;
}

export function findGame(id: string): Game | undefined {
  return gamesFor("wii").find((g) => g.id === id) ?? gamesFor("gamecube").find((g) => g.id === id);
}

/** Games whose title, or a name used in another region, contains every word typed, in any order. */
export function searchGames(list: Game[], query: string): Game[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return list;
  return list.filter((g) => words.every((w) => g.key.includes(w)));
}
