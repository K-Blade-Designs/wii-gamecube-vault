"""Builds data/wii.json and data/gamecube.json from GameTDB's wiitdb.xml.

Usage: python3 scripts/build-games.py /path/to/wiitdb.xml   (run from expo/)
Get the file from https://www.gametdb.com/wiitdb.zip?LANG=EN&FALLBACK=TRUE&GAMECUBE=TRUE&WIIWARE=TRUE

Every regional release of a game becomes one entry under its English name;
names it carried elsewhere are kept as [name, "Region, Region"] pairs.
"""
import collections, json, re, sys, unicodedata
import xml.etree.ElementTree as ET

root = ET.parse(sys.argv[1]).getroot()

COUNTRY = {"D": "Germany", "F": "France", "S": "Spain", "I": "Italy", "H": "Netherlands", "U": "Australia"}
REGION = {"NTSC-U": "North America", "PAL": "Europe", "NTSC-J": "Japan", "NTSC-K": "Korea", "NTSC-T": "Taiwan", "PAL-R": "Russia"}
ORDER = ["North America", "Europe", "Australia", "Japan", "Korea", "Taiwan", "Germany", "France", "Spain", "Italy", "Netherlands", "Russia"]
LANG = {"DE": "Germany", "FR": "France", "ES": "Spain", "IT": "Italy", "NL": "Netherlands", "SV": "Sweden", "DA": "Denmark",
        "NO": "Norway", "FI": "Finland", "PT": "Portugal", "RU": "Russia"}
ORDER += ["Portugal", "Sweden", "Denmark", "Norway", "Finland"]
# Demo, preview and service discs are not games.
SKIP = re.compile(r"\bdemo\b|preview disc|bonus disc|service disc|taikenban|demo dis[ck]", re.I)
# IDs whose first three characters belong to a different game.
LONERS = {"GKPJ6E"}
COVER = {"NTSC-U": "US", "NTSC-J": "JA", "NTSC-K": "KO"}


def norm(s):
    s = re.sub(r"\([^)]*\)|\[[^\]]*\]", " ", s)
    s = unicodedata.normalize("NFKD", s.replace("&", " and ")).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\bthe\b", " ", s)
    return re.sub(r"[^a-z0-9]+", "", s)


def strict(s):
    """Merge key: keeps edition notes such as (Walmart) apart from the game itself."""
    return re.sub(r"[^a-z0-9]+", "", unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower())


def clean(s):
    return re.sub(r"\s+", " ", s or "").strip()


class Rel:
    def __init__(self, g):
        self.id = g.findtext("id")
        self.region = g.findtext("region") or ""
        en = next((l for l in g.findall("locale") if l.get("lang") == "EN"), None)
        self.title = clean(en.findtext("title") if en is not None else "") or clean(g.get("name"))
        self.synopsis = clean(en.findtext("synopsis") if en is not None else "")
        d = g.find("date")
        self.year = (d.get("year") if d is not None else "") or ""
        self.publisher = clean(g.findtext("publisher"))
        self.developer = clean(g.findtext("developer"))
        self.genres = clean(g.findtext("genre"))
        i = g.find("input")
        self.players = (i.get("players") if i is not None else "") or ""
        c = self.id[3]
        langs = [l for l in (g.findtext("languages") or "").split(",") if l]
        english = "EN" in langs or not langs
        if c in COUNTRY:
            self.places = [COUNTRY[c]]
        elif self.region == "PAL" and not english and all(l in LANG for l in langs):
            self.places = [LANG[l] for l in langs]
        else:
            self.places = [REGION.get(self.region, "Europe")]
        local = c in COUNTRY or (self.region == "PAL" and not english)
        # English-language releases first: North America, then Europe, then the rest.
        self.rank = (0 if self.region == "NTSC-U" and c == "E" else 1 if self.region == "NTSC-U" else 5 if local else 2 if c == "P"
                     else 3 if c in "XYZU" else 4 if self.region == "PAL"
                     else 6 + ["NTSC-J", "NTSC-K", "NTSC-T", "PAL-R"].index(self.region) if self.region in ("NTSC-J", "NTSC-K", "NTSC-T", "PAL-R") else 10)


def build(kind):
    rels = [Rel(g) for g in root.findall("game") if (g.findtext("type") or "Wii") == kind and not SKIP.search(g.get("name") or "")]
    parent = {r.id: r.id for r in rels}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    # The same game shares the first three characters of its disc ID in every
    # region. A re-issue under a new ID keeps its name in the same region.
    seen = {}
    for r in rels:
        keys = ["t:" + r.region + strict(r.title)]
        if r.id not in LONERS:
            keys.append("id:" + r.id[:3])
        for k in keys:
            if k in seen:
                parent[find(r.id)] = find(seen[k])
            else:
                seen[k] = r.id
    # Across regions an identical name joins two IDs only when they never
    # shared a region: a sequel can take the first game's name elsewhere.
    by_title = collections.defaultdict(list)
    for r in rels:
        by_title[strict(r.title)].append(r)
    for same in by_title.values():
        for r in same[1:]:
            a, b = find(same[0].id), find(r.id)
            if a == b:
                continue
            ra = {x.region for x in rels if find(x.id) == a}
            rb = {x.region for x in rels if find(x.id) == b}
            if not ra & rb:
                parent[b] = a
    groups = collections.defaultdict(list)
    for r in rels:
        groups[find(r.id)].append(r)

    out = []
    for g in groups.values():
        g.sort(key=lambda r: (r.rank, "(" in r.title, r.id))
        m = g[0]
        pick = lambda f: next((getattr(r, f) for r in g if getattr(r, f)), "")
        years = [r.year for r in g if r.year]
        names = collections.OrderedDict()
        used = {norm(m.title)}
        for r in g[1:]:
            n = norm(r.title)
            if n in used and n not in names:
                continue
            names.setdefault(n, [r.title, []])
            used.add(n)
            for place in r.places:
                if place not in names[n][1]:
                    names[n][1].append(place)
        aka = [[t, ", ".join(sorted(p, key=ORDER.index))] for t, p in names.values()]
        out.append([m.id, m.title, COVER.get(m.region, "EN"), m.year or (min(years) if years else ""),
                    pick("publisher"), pick("developer"), pick("genres"),
                    m.players if m.players not in ("", "0") else pick("players"), pick("synopsis"), aka])
    out.sort(key=lambda r: (norm(r[1]), r[1]))
    return out, len(rels)


for kind, name in (("Wii", "wii"), ("GameCube", "gamecube")):
    rows, n = build(kind)
    json.dump(rows, open(f"data/{name}.json", "w"), ensure_ascii=False, separators=(",", ":"))
    print(name, n, "releases ->", len(rows), "games;", sum(1 for r in rows if r[9]), "with other names;", sum(1 for r in rows if r[8]), "with description")
