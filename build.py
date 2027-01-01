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
    "tools": "stations", "about": "manual", "github": "github",
    "theme": "theme", "language": "language",
    "headline": "Small tools for\nreal problems.",
    "hint": "{n} stations on the dial. Drag, scroll or press \u2190 \u2192 to tune in.",
    "standby": "Standby",
    "unit": "MHz",
    "onair": "On air",
    "searching": "Searching\u2026",
    "tune_down": "Tune down", "tune_up": "Tune up",
    "dial": "Tuning dial",
    "problem": "The problem", "why": "Why I made it", "try": "Try it", "source": "Source",
    "greeting": "Welcome to the Bagaverse broadcast. Every tool is its own station: turn the knob and listen in.",
    "profile_status": "Small tools for real problems",
    "desc_index": "Open-source tools for real problems: documents, 3D, homelabs and more.",
    "desc_about": "What Bagaverse is and why these tools exist.",
    "title_about": "Manual",
    "manual_tag": "Service and user manual",
    "fig1": "Fig. 1. The receiver from the front: scale, knob and pointer.",
    "about_h1": "What is this place?",
    "about_lead": "Bagaverse is a shelf of small tools. Each one exists because I hit the same annoying problem too many times.",
    "about_why_h": "Why",
    "about_why_p": "I like tools that do one thing and respect you: nothing to sign up for, nothing sent away unless it has to be, and the code open for anyone to read.",
    "about_from_h": "Where they come from",
    "about_from_p": "A lot of them started at work or at home: handing documents to an AI without leaking data, getting 3D references into generative tools where desktop AI apps are off limits, watching a headless machine without reconnecting to it every time.",
    "about_how_h": "How to use them",
    "about_how_p": "Every tool has a short description, the problem it solves, and a link to its source. Those with a page you can open in the browser also have a Try it button. Found a bug or have an idea? Open an issue on the repo.",
    "about_btn": "See the stations",
    "parts": "Station list",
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

FONTS = "https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;800&family=Spectral:ital,wght@0,400;0,500;1,400&family=Space+Mono:wght@400;700&display=swap"

def page(title, desc, body, cls="", scripts=""):
    return f"""<!doctype html>
<html {html_attrs}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{e(desc)}">
<script>document.documentElement.className="js"</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="{FONTS}" rel="stylesheet">
<link rel="stylesheet" href="style.css">
</head>
<body class="{cls}">
{bar}
{body}
{scripts}
</body>
</html>
"""

def topnav(active):
    items = [("index.html", UI["tools"], "i"), ("about.html", UI["about"], "a")]
    s = "".join(f'<a href="{h}"{" class=on aria-current=page" if active == k else ""}>{e(l)}</a>' for h, l, k in items)
    return f'<header class="top"><a class="logo" href="index.html">baga<em>verse</em> <small>FM</small></a><nav>{s}<a href="{GH}">{e(UI["github"])} \u2197</a></nav></header>'

# Tools are ordered by band (group) so each group is one stretch of the dial.
groups = []
for t in data["tools"]:
    if t["group"] not in groups: groups.append(t["group"])
tools = [t for g in groups for t in data["tools"] if t["group"] == g]
F0, STEP = 88.0, 1.5
fq = lambda i: f"{F0 + i * STEP:.1f}"   # slot 0 is the standby slot (home), tools start at slot 1
slots = [dict(slug="hello", glyph="bv", name="Bagaverse", group=None)] + tools
for i, t in enumerate(slots): t["f"] = fq(i)

def marker(i, t):
    band = ""
    if i > 0 and (i == 1 or slots[i - 1]["group"] != t["group"]):
        band = f'<span class="band">{e(t["group"])}</span>'
    elif i == 0:
        band = f'<span class="band">{e(UI["standby"])}</span>'
    return f'''<li>{band}<a class="mk" href="#{t["slug"]}" data-i="{i}"><span class="gl" aria-hidden="true">{e(t["glyph"])}</span><span class="nm">{e(t["name"])}</span><span class="fq">{t["f"]}</span></a></li>'''

def station(i, t):
    tags = "".join(f"<li>{e(x.strip())}</li>" for x in t["platform"].split("\u00b7"))
    prev_t = slots[i - 1] if i > 0 else None
    next_t = slots[i + 1] if i + 1 < len(slots) else None
    hop = ""
    if prev_t: hop += f'<a href="#{prev_t["slug"]}">\u25c0 {e(UI["tune_down"])} <b>{e(prev_t["name"])}</b></a>'
    if next_t: hop += f'<a class="nx" href="#{next_t["slug"]}">{e(UI["tune_up"])} <b>{e(next_t["name"])}</b> \u25b6</a>'
    live = f'<a class="btn try" href="{t["live"]}"><i aria-hidden="true"></i>{e(UI["try"])}</a>' if t.get("live") else ""
    return f"""<section class="st" id="{t["slug"]}" data-i="{i}" aria-labelledby="h-{t["slug"]}">
<div class="st-in">
<div class="side"><p class="freq"><b>{t["f"]}</b> <i>{e(UI["unit"])}</i></p><p class="band2">{e(t["group"])}</p><ul class="tags">{tags}</ul></div>
<div class="main">
<h2 id="h-{t["slug"]}">{e(t["name"])}</h2>
<p class="lede">{e(t["summary"])}</p>
<div class="tx"><div><h3>{e(UI["problem"])}</h3><p>{e(t["problem"])}</p></div><div><h3>{e(UI["why"])}</h3><p>{t["why"]}</p></div></div>
<p class="acts">{live}<a class="btn" href="{t["repo"]}">{e(UI["source"])} \u2197</a></p>
<nav class="hop" aria-label="{e(UI["tools"])}">{hop}</nav>
</div></div></section>"""

intro = f"""<section class="st intro" id="hello" data-i="0" aria-labelledby="h-hello">
<div class="st-in">
<div class="side"><p class="freq"><b>{slots[0]["f"]}</b> <i>{e(UI["unit"])}</i></p><p class="band2">{e(UI["standby"])}</p></div>
<div class="main">
<h1 id="h-hello">{br(UI["headline"])}</h1>
<p class="lede">{e(UI["greeting"])}</p>
<p class="hint">{e(UI["hint"].format(n=len(tools)))}</p>
<p class="acts"><a class="btn try" href="#{tools[0]["slug"]}"><i aria-hidden="true"></i>{e(UI["tune_up"])} \u25b6</a></p>
</div></div></section>"""

index_body = f"""<div class="set">
{topnav("i")}
<main class="stage" id="stage" data-unit="{e(UI["unit"])}" data-on="{e(UI["onair"])}" data-search="{e(UI["searching"])}" data-f0="{F0}" data-step="{STEP}">
{intro}
{''.join(station(i, t) for i, t in enumerate(slots) if i > 0)}
</main>
<div class="scope" aria-hidden="true"><output class="ro"><b id="ro">{fq(0)}</b> {e(UI["unit"])}</output><canvas id="cv" height="56"></canvas><span class="led" id="led">{e(UI["standby"])}</span></div>
<div class="console">
<div class="knob" id="knob" aria-hidden="true"><i></i></div>
<div class="track" id="track" aria-label="{e(UI["dial"])}"><ol class="scale">{''.join(marker(i, t) for i, t in enumerate(slots))}</ol></div>
<div class="needle" aria-hidden="true"></div>
</div>
</div>"""

def sch():
    # The front of the receiver, drawn in code.
    ticks = "".join(f'<path d="M{70+i*12} 150v{12 if i%5==0 else 6}"/>' for i in range(0, 41))
    return f"""<svg class="fig" viewBox="0 0 620 330" role="img" aria-label="{e(UI["fig1"])}">
<rect x="10" y="10" width="600" height="310" rx="26" class="cab"/>
<rect x="40" y="40" width="540" height="150" rx="10" class="glass"/>
<g class="tk">{ticks}</g>
<path d="M310 46v138" class="ndl"/>
<g class="mks"><circle cx="130" cy="120" r="14"/><circle cx="250" cy="120" r="14"/><circle cx="370" cy="120" r="14"/><circle cx="490" cy="120" r="14"/></g>
<circle cx="150" cy="255" r="42" class="kb"/><path d="M150 222v22" class="kl"/>
<circle cx="470" cy="255" r="30" class="kb"/><path d="M470 232v16" class="kl"/>
<g class="grl"><path d="M250 225h140M250 240h140M250 255h140M250 270h140"/></g>
</svg>"""

parts = "".join(f'<tr><td class="pf">{t["f"]}</td><td><a href="index.html#{t["slug"]}">{e(t["name"])}</a></td><td>{e(t["group"])}</td></tr>' for t in tools)
about_body = f"""<div class="set">
{topnav("a")}
<main class="manual">
<aside class="figure">{sch()}<p class="cap">{e(UI["fig1"])}</p></aside>
<article>
<p class="kicker">{e(UI["manual_tag"])} \u00b7 {e(UI["profile_status"])}</p>
<h1>{e(UI["about_h1"])}</h1>
<p class="lead">{e(UI["about_lead"])}</p>
<ol class="steps">
<li><h2>{e(UI["about_why_h"])}</h2><p>{e(UI["about_why_p"])}</p></li>
<li><h2>{e(UI["about_from_h"])}</h2><p>{e(UI["about_from_p"])}</p></li>
<li><h2>{e(UI["about_how_h"])}</h2><p>{e(UI["about_how_p"])}</p></li>
</ol>
<p class="acts"><a class="btn try" href="index.html"><i aria-hidden="true"></i>{e(UI["about_btn"])} \u2192</a></p>
<h2 class="ph">{e(UI["parts"])}</h2>
<table class="parts"><tbody>{parts}</tbody></table>
</article>
</main>
</div>"""

(here / "index.html").write_text(page("Bagaverse", UI["desc_index"], index_body, "home", scripts='<script src="app.js"></script>'))
(here / "about.html").write_text(page(f'{e(UI["title_about"])} \u00b7 Bagaverse', UI["desc_about"], about_body, "aboutpage"))
print("built", len(tools), "tools,", lang)
