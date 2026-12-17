#!/usr/bin/env python3
"""Builds index.html and about.html from tools.json, theme/themes.json and (optionally) i18n/<lang>.json.
Run: python3 build.py"""
import json, html, pathlib, re
here = pathlib.Path(__file__).parent
data = json.loads((here / "tools.json").read_text())
themes = json.loads((here / "theme" / "themes.json").read_text())["themes"]
cur = next((t for t in themes if t.get("current")), themes[0])
lang = cur.get("lang", "en")
GH = "https://github.com/Bagareal"
e = html.escape
slug = lambda n: re.sub(r"[^a-z0-9]+", "-", n.lower()).strip("-")

# English is the source language. A translation lives in i18n/<lang>.json:
# {"ui": {...same keys as UI...}, "groups": {"English group": "translated"}, "tools": {"<slug>": {"summary","problem","why","platform"}}}
UI = {
    "tools": "tools", "about": "about", "github": "github",
    "theme": "theme", "language": "language",
    "universe": "Universe of tools",
    "headline": "Small tools for\nreal problems.",
    "hint": "{n} worlds · drag to explore · scroll or pinch to zoom · fit shows all",
    "index": "index", "zoom_out": "Zoom out", "zoom_in": "Zoom in", "fit": "fit", "minimap": "Minimap", "close": "Close",
    "problem": "The problem", "why": "Why I made it", "try": "Try it", "source": "Source",
    "desc_index": "Open-source tools for real problems: documents, 3D, homelabs and more.",
    "desc_about": "What Bagaverse is and why these tools exist.",
    "title_about": "About",
    "about_h1": "What is this place?",
    "about_lead": "Bagaverse is a shelf of small tools. Each one exists because I hit the same annoying problem too many times.",
    "about_why_h": "Why",
    "about_why_p": "I like tools that do one thing and respect you: nothing to sign up for, nothing sent away unless it has to be, and the code open for anyone to read.",
    "about_from_h": "Where they come from",
    "about_from_p": "A lot of them started at work or at home: handing documents to an AI without leaking data, getting 3D references into generative tools where desktop AI apps are off limits, watching a headless machine without reconnecting to it every time.",
    "about_how_h": "How to use them",
    "about_how_p": "Every tool has a short description, the problem it solves, and a link to its source. Those with a page you can open in the browser also have a Try it button. Found a bug or have an idea? Open an issue on the repo.",
    "about_btn": "See the tools",
}
i18n = {}
if lang != "en" and (here / "i18n" / f"{lang}.json").exists():
    i18n = json.loads((here / "i18n" / f"{lang}.json").read_text())
UI.update(i18n.get("ui", {}))
grp = i18n.get("groups", {})
for t in data["tools"]:
    t["slug"] = slug(t["name"])
    t.update({k: v for k, v in i18n.get("tools", {}).get(t["slug"], {}).items() if k in ("summary", "problem", "why", "platform")})
    t["group"] = grp.get(t["group"], t["group"])

br = lambda s: e(s).replace("\n", "<br>")
flat = lambda s: e(s.replace("\n", " "))
lang_label = cur.get("language_label") or cur.get("language") or "English"
html_attrs = f'lang="{e(lang)}"' + (' dir="rtl"' if cur.get("dir") == "rtl" else "")
bar = f'<div class="tbar"><span><i>{e(UI["theme"])}</i> {e(cur["name"])}</span><span><i>{e(UI["language"])}</i> {e(lang_label)}</span></div>'

def page(title, desc, body, cls="", extra_head="", scripts=""):
    return f"""<!doctype html>
<html {html_attrs}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{e(desc)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500&family=JetBrains+Mono:wght@400;700&family=Press+Start+2P&family=VT323&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
{extra_head}
</head>
<body class="{cls}">
<header class="top">
<a class="logo" href="index.html">baga<span>verse</span></a>
{bar}
<nav>{{NAV}}</nav>
</header>
{body}
{scripts}
</body>
</html>
"""

def nav(active):
    items = [("index.html", UI["tools"], "i"), ("about.html", UI["about"], "a")]
    s = "".join(f'<a href="{h}"{" class=on" if active == k else ""}>{e(l)}</a>' for h, l, k in items)
    return s + f'<a href="{GH}">{e(UI["github"])} ↗</a>'

def row(i, t):
    tags = "".join(f"<span>{e(x.strip())}</span>" for x in t["platform"].split("·"))
    live = f'<a class="btn live" href="{t["live"]}">{e(UI["try"])} ↗</a>' if t.get("live") else ""
    return f"""<article class="row" id="{t["slug"]}">
<div class="id"><span class="n">{i:02d}</span><h3>{e(t["name"])}</h3><div class="tags">{tags}</div>
<div class="links">{live}<a class="btn" href="{t["repo"]}">{e(UI["source"])} ↗</a></div></div>
<div class="info"><p class="sum">{e(t["summary"])}</p>
<div class="cols"><div><h4>{e(UI["problem"])}</h4><p>{e(t["problem"])}</p></div><div><h4>{e(UI["why"])}</h4><p>{t["why"]}</p></div></div></div>
</article>"""

tools = data["tools"]
groups = []
for t in tools:
    if t["group"] not in groups: groups.append(t["group"])
ui_js = {k: UI[k] for k in ("problem", "why", "try", "source", "close")}
payload = json.dumps({"tools": tools, "groups": groups, "ui": ui_js}, ensure_ascii=False).replace("</", "<\\/")

index_body = f"""<main>
<div id="stage" aria-label="{e(UI["universe"])}">
<canvas id="cv" aria-hidden="true"></canvas>
<div id="labels" aria-hidden="true"></div>
<div class="intro"><p class="prompt">$ ls /universe</p><h1>{br(UI["headline"])}</h1></div>
<div class="hud"><nav id="idx" hidden></nav><p class="hint2">{e(UI["hint"].format(n=len(tools)))}</p><canvas id="mini" width="132" height="84" aria-label="{e(UI["minimap"])}"></canvas><div class="row2"><button id="idxbtn" type="button" aria-expanded="false">&#9636; {e(UI["index"])}</button><button id="zout" type="button" aria-label="{e(UI["zoom_out"])}">&minus;</button><button id="zin" type="button" aria-label="{e(UI["zoom_in"])}">+</button><button id="zfit" type="button">{e(UI["fit"])}</button></div></div>
</div>
<aside id="panel" aria-live="polite" aria-hidden="true"></aside>
<section id="list" class="list"><div class="wrap">
<div class="listhead"><p class="prompt">$ ls /tools</p><h1>{flat(UI["headline"])}</h1></div>
{''.join(row(i+1, t) for i, t in enumerate(tools))}
</div></section>
</main>
<script type="application/json" id="data">{payload}</script>
<script src="app.js"></script>"""

about_body = f"""<main class="about"><div class="wrap narrow">
<p class="prompt">$ cat about.txt</p>
<h1>{e(UI["about_h1"])}</h1>
<p class="lead">{e(UI["about_lead"])}</p>
<h2>{e(UI["about_why_h"])}</h2>
<p>{e(UI["about_why_p"])}</p>
<h2>{e(UI["about_from_h"])}</h2>
<p>{e(UI["about_from_p"])}</p>
<h2>{e(UI["about_how_h"])}</h2>
<p>{e(UI["about_how_p"])}</p>
<p><a class="btn" href="index.html">{e(UI["about_btn"])}</a></p>
</div></main>"""

(here / "index.html").write_text(page("Bagaverse", UI["desc_index"], index_body, "home").replace("{NAV}", nav("i")))
(here / "about.html").write_text(page(f'{e(UI["title_about"])} · Bagaverse', UI["desc_about"], about_body, "aboutpage").replace("{NAV}", nav("a")))
print("built", len(tools), "tools,", lang)
