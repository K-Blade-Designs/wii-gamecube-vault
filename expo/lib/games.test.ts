import { expect, test } from "bun:test";

import { gamesFor, searchGames } from "./games";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

test("a game released in several regions is listed once, under its English name", () => {
  const hits = gamesFor("gamecube").filter((g) => g.id.startsWith("GW7"));
  expect(hits.map((g) => g.title)).toEqual(["007: Agent Under Fire"]);
  expect(hits[0].otherNames).toEqual([
    { name: "007: Agent im Kreuzfeuer", regions: "Germany" },
    { name: "007: Espion pour Cible", regions: "France" },
  ]);
});

test("other names carry the region they were used in", () => {
  const game = gamesFor("wii").find((g) => g.title === "Mario Strikers Charged");
  expect(game?.otherNames).toEqual([
    { name: "Mario Strikers Charged Football", regions: "Europe" },
    { name: "Mario Power Soccer", regions: "Korea" },
  ]);
});

test("no two entries on a console share a name", () => {
  for (const console of ["wii", "gamecube"] as const) {
    const titles = gamesFor(console).map((g) => norm(g.title));
    expect(new Set(titles).size).toBe(titles.length);
  }
});

test("a sequel that took the first game's name abroad stays a separate game", () => {
  const titles = gamesFor("wii").map((g) => g.title);
  expect(titles).toContain("Super Swing Golf");
  expect(titles).toContain("Super Swing Golf Season 2");
});

test("searching a regional name finds the consolidated game", () => {
  const hits = searchGames(gamesFor("gamecube"), "mario smash football");
  expect(hits.map((g) => g.title)).toEqual(["Super Mario Strikers"]);
});
