#!/usr/bin/env python3
"""Valideert bestanden en werkt version.json bij."""
import argparse, json, os, subprocess, datetime, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
REQUIRED = ["index.html", "app.js", "style.css", "data.js", "extra.js", "episodes.js", "README.md", "version.json"]

p = argparse.ArgumentParser()
p.add_argument("--ci", action="store_true")
p.add_argument("--sha", default="")
p.add_argument("--build", default="")
a = p.parse_args()

bad = [f for f in REQUIRED if not os.path.isfile(os.path.join(ROOT, f)) or os.path.getsize(os.path.join(ROOT, f)) == 0]
if bad:
    sys.exit("Ontbrekend of leeg: " + ", ".join(bad))

path = os.path.join(ROOT, "version.json")
v = json.load(open(path))
sha = a.sha
if not sha:
    try:
        sha = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    except Exception:
        sha = v.get("git_hash", "")
v["git_hash"] = sha
if a.build:
    v["build"] = int(a.build)
elif not a.ci:
    v["build"] = int(v.get("build", 0)) + 1
v["timestamp"] = datetime.datetime.utcnow().isoformat(timespec="seconds") + "Z"
json.dump(v, open(path, "w"), indent=2, ensure_ascii=False)
print("Build OK:", v["version"], v["build"])
