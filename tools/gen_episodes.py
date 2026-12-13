#!/usr/bin/env python3
"""Haalt alle afleveringen van Star Trek: TNG (S1-7) en Star Trek: Picard (S1-3)
plus DS9 Emissary op van Wikipedia en schrijft episodes.js.
"""
import re, json, os, urllib.request, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))

SEASONS = (
    [("TNG", s, f"Star Trek: The Next Generation season {s}") for s in range(1, 8)] +
    [("Picard", s, f"Star Trek: Picard season {s}") for s in range(1, 4)]
)

def fetch_raw(title):
    url = "https://en.wikipedia.org/w/index.php?title=" + urllib.parse.quote(title.replace(" ", "_")) + "&action=raw"
    req = urllib.request.Request(url, headers={"User-Agent": "captain-picard-app/1.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode("utf-8")

def clean(s):
    s = re.sub(r"<ref[^>]*/>", "", s)
    s = re.sub(r"<ref.*?</ref>", "", s, flags=re.S)
    s = re.sub(r"\{\{efn\|[^}]*\}\}", "", s)
    s = re.sub(r"\{\{nowrap\|([^}]*)\}\}", r"\1", s)
    s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    s = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", s)
    s = s.replace("''", "").replace("'''", "")
    s = re.sub(r"\s+", " ", s).strip()
    return s

def split_templates(txt):
    blocks = []
    for m in re.finditer(r"\{\{Episode list(?:/sublist)?", txt):
        i = m.start()
        depth = 0
        end = i
        while end < len(txt):
            if txt[end:end+2] == "{{":
                depth += 1
                end += 2
            elif txt[end:end+2] == "}}":
                depth -= 1
                end += 2
                if depth == 0:
                    blocks.append(txt[i:end])
                    break
            else:
                end += 1
    return blocks

def parse_block(b):
    fields = {}
    # Split top-level |key=val inside the template
    depth = 0
    parts = []
    cur = []
    i = 0
    while i < len(b):
        if b[i:i+2] == "{{":
            depth += 1; cur.append("{{"); i += 2
        elif b[i:i+2] == "}}":
            depth -= 1; cur.append("}}"); i += 2
        elif b[i:i+2] == "[[":
            depth += 1; cur.append("[["); i += 2
        elif b[i:i+2] == "]]":
            depth -= 1; cur.append("]]"); i += 2
        elif b[i] == "|" and depth == 1:
            parts.append("".join(cur)); cur = []; i += 1
        else:
            cur.append(b[i]); i += 1
    if cur:
        parts.append("".join(cur))
    for p in parts[1:]:
        if "=" in p:
            k, v = p.split("=", 1)
            fields[k.strip()] = v.strip()
    return fields

episodes = []
for show, season, page in SEASONS:
    txt = fetch_raw(page)
    for b in split_templates(txt):
        f = parse_block(b)
        raw_t = f.get("Title", "")
        if not raw_t:
            continue
        m_w = re.search(r"\[\[([^\]|#]+)", raw_t)
        wiki = m_w.group(1).strip() if m_w else clean(raw_t)
        title = clean(raw_t)
        ep_num = f.get("EpisodeNumber2") or f.get("EpisodeNumber2_1") or f.get("EpisodeNumber") or ""
        if f.get("EpisodeNumber2_2"):
            ep_num = f"{f.get('EpisodeNumber2_1','?')}-{f['EpisodeNumber2_2']}"
        air = f.get("OriginalAirDate", "")
        m_d = re.search(r"(\d{4})\|(\d{1,2})\|(\d{1,2})", air)
        date = f"{m_d.group(1)}-{int(m_d.group(2)):02d}-{int(m_d.group(3)):02d}" if m_d else clean(air)
        summary = clean(f.get("ShortSummary", ""))
        episodes.append({
            "sh": show,
            "s": season,
            "e": ep_num,
            "t": title,
            "w": wiki,
            "dt": date,
            "d": summary
        })

# Plus Picard's gastoptreden in Star Trek: Deep Space Nine
episodes.append({
    "sh": "DS9",
    "s": 1,
    "e": "1-2",
    "t": "Emissary",
    "w": "Emissary (Star Trek: Deep Space Nine)",
    "dt": "1993-01-03",
    "d": "Captain Jean-Luc Picard draagt het commando over Deep Space Nine over aan Commander Benjamin Sisko."
})

out_path = os.path.join(HERE, "..", "episodes.js")
with open(out_path, "w", encoding="utf-8") as fp:
    fp.write("// Automatisch gegenereerd door tools/gen_episodes.py uit Wikipedia\n")
    fp.write("window.PICARD_EPISODES = " + json.dumps(episodes, ensure_ascii=False) + ";\n")

counts = {}
for ep in episodes:
    counts[ep["sh"]] = counts.get(ep["sh"], 0) + 1
print("Totaal afleveringen:", len(episodes), counts)
