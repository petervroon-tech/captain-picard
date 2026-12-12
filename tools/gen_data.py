#!/usr/bin/env python3
"""Genereert data.js uit de Wikipedia-filmografie (tools/wikipedia_source.txt).
Bron: https://en.wikipedia.org/wiki/Patrick_Stewart_on_stage_and_screen
Gebruik: python3 tools/gen_data.py
"""
import re, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
lines = open(os.path.join(HERE, "wikipedia_source.txt"), encoding="utf-8").read().split("\n")

def idx(prefix):
    return next(i for i, l in enumerate(lines) if l.startswith(prefix))

film_a, tv_a, vg_a = idx("=== Film"), idx("=== Television"), idx("==Video games")

def clean(c):
    c = re.sub(r"<ref[^>]*/>", "", c)
    c = re.sub(r"<ref.*?</ref>", "", c)
    c = re.sub(r"\{\{[^}]*\}\}", "", c)
    c = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", c)
    c = c.replace("''", "").replace("'''", "")
    c = re.sub(r'^[A-Za-z\-]+=("[^"]*"|\S+?)\s*\|\s*', "", c)
    return c.strip(" |")

def table_rows(a, b):
    rows, cur = [], None
    for l in lines[a:b]:
        if l.startswith("|-"):
            if cur: rows.append(cur)
            cur = []
        elif cur is not None and (l.startswith("|") or l.startswith("!")) and not l.startswith("|}") and not l.startswith("{|"):
            cur.append(l[1:].strip())
    if cur: rows.append(cur)
    return rows

def parse(a, b):
    out, year = [], ""
    for r in table_rows(a, b):
        raw = [x for x in r]
        if not raw or raw[0].startswith("Year") or "Denotes" in " ".join(raw): continue
        first = raw[0]
        # jaarcel? (begint met cijfers)
        if re.match(r"^\s*(\d{4})", clean(first)) and not raw[0].lstrip().startswith("''"):
            year = clean(first)
            raw = raw[1:]
        cells = [clean(x) for x in raw]
        if len(cells) < 2 or not cells[0]: continue
        title, role = cells[0], cells[1]
        notes = cells[2] if len(cells) > 2 else ""
        if "†" in year: pass
        m = re.search(r"\[\[([^\]|#]+)", raw[0])
        out.append({"year": year, "title": title, "role": role, "notes": notes, "wiki": m.group(1) if m else title})
    return out

films = parse(film_a, tv_a)
tv = parse(tv_a, vg_a)

def years(y):
    m = re.findall(r"\d{4}", y)
    if not m: return (None, None)
    y1 = int(m[0])
    if "–" in y or "-" in y:
        return (y1, None if len(m) == 1 else int(m[1]))
    return (y1, int(m[-1]))

def tv_cat(t):
    n, r = t["notes"].lower(), t["role"].lower()
    if "star trek" in t["title"].lower(): return "trek"
    if "television film" in n: return "tvfilm"
    if "miniseries" in n: return "mini"
    if "voice" in n: return "stem"
    if "main role" in n or re.match(r"^\d+ episodes", n): return "serie"
    return "gast"

DESC = {
    "Star Trek: The Next Generation": "Hoofdrol als kapitein van de USS Enterprise-D: 'Make it so' en 'Engage'.",
    "Star Trek: Picard": "Admiraal Picard in zijn latere jaren; Stewart was ook uitvoerend producent.",
    "Star Trek: Deep Space Nine": "Gastoptreden als Picard in de pilotaflevering 'Emissary'.",
    "I, Claudius": "Zijn doorbraak op tv: de sluwe Romeinse prefect Sejanus (BBC).",
    "Tinker Tailor Soldier Spy": "Korte maar legendarische rol als de Russische spionnenbaas Karla.",
    "Smiley's People": "Opnieuw als Karla in het vervolg op Tinker Tailor.",
    "Moby Dick": "Kapitein Ahab in de miniserie uit 1998.",
    "American Dad": "De gestoorde CIA-baas Avery Bullock, ruim 100 afleveringen.",
    "Blunt Talk": "Hoofdrol als Britse nieuwspresentator Walter Blunt in de VS.",
}

VID = {}
_vp = os.path.join(HERE, "videos_raw.json")
if os.path.exists(_vp):
    for b in json.load(open(_vp))["results"]["bindings"]:
        VID.setdefault(b["name"]["value"], [])
        if b["vid"]["value"] not in VID[b["name"]["value"]]:
            VID[b["name"]["value"]].append(b["vid"]["value"])

series, tvfilms = [], []
for t in tv:
    y1, y2 = years(t["year"])
    cat = tv_cat(t)
    item = {"t": t["title"], "w": t["wiki"], "y1": y1, "role": t["role"], "info": t["notes"] or "Gastrol"}
    if t["title"] in DESC: item["d"] = DESC[t["title"]]
    if t["wiki"] in VID: item["v"] = VID[t["wiki"]][:3]
    if cat == "tvfilm":
        tvfilms.append(item)
    else:
        item["y2"] = y2 if y2 else y1
        # Lopende serie (bv. 2005–2026 / geen eindjaar bij range)
        item["cat"] = cat
        series.append(item)

filmlist = []
for f in films:
    y1, _ = years(f["year"])
    fi = {"t": f["title"], "w": f["wiki"], "y1": y1, "role": f["role"], "info": f["notes"]}
    if f["wiki"] in VID: fi["v"] = VID[f["wiki"]][:3]
    filmlist.append(fi)

js = "// Automatisch gegenereerd door tools/gen_data.py uit Wikipedia: Patrick Stewart on stage and screen\n"
js += "// cat: trek | serie | stem | mini | gast\nwindow.PICARD_DATA = " + json.dumps(
    {"series": series, "tvfilms": tvfilms, "films": filmlist}, ensure_ascii=False, indent=1) + ";\n"
open(os.path.join(HERE, "..", "data.js"), "w", encoding="utf-8").write(js)
print("series", len(series), "tvfilms", len(tvfilms), "films", len(filmlist))
