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
    "universe": "Field guide",
    "headline": "Small tools for\nreal problems.",
    "hint": "{n} specimens, catalogued by hand",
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
<link href="https://fonts.googleapis.com/css2?family=Alegreya:ital,wght@0,400;0,500;0,700;0,800;1,400;1,700&family=Alegreya+Sans:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
{extra_head}
</head>
<body class="{cls}">
<header class="top">
{bar}
<div class="bar2"><a class="logo" href="index.html">baga<em>verse</em></a>
<nav>{{NAV}}</nav></div>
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

def sprig(i):
    """Original botanical sprig, generated from the index (own drawing)."""
    n = 3 + i % 4
    out = ['<path d="M60 150 C58 110 66 70 60 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>']
    for k in range(n):
        y = 132 - k * (100 / n)
        side = 1 if (k + i) % 2 else -1
        x0 = 60 + (-(y - 18) * 0.02) * side
        L = 30 - k * 2 + (i % 3) * 3
        x1 = x0 + side * L; ym = y - 20 - (i % 2) * 6
        out.append(f'<path d="M{x0:.1f} {y:.1f} Q{(x0+x1)/2:.1f} {ym-14:.1f} {x1:.1f} {ym:.1f} Q{(x0+x1)/2:.1f} {y+2:.1f} {x0:.1f} {y:.1f}Z" class="leaf" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>')
    out.append(f'<circle cx="60" cy="14" r="{5 + i % 3}" class="bud" stroke="currentColor" stroke-width="1.6"/>')
    return '<svg viewBox="0 0 120 160" aria-hidden="true" focusable="false">' + "".join(out) + '</svg>'

def row(i, t):
    tags = "".join(f"<li>{e(x.strip())}</li>" for x in t["platform"].split("·"))
    live = f'<a class="btn live" href="{t["live"]}">{e(UI["try"])} ↗</a>' if t.get("live") else ""
    return f"""<article class="plate p{i % 4}" id="{t["slug"]}">
<figure class="fig"><span class="n">{i:02d}</span>{sprig(i)}</figure>
<div class="txt">
<p class="grp">{e(t["group"])}</p>
<h2>{e(t["name"])}</h2>
<ul class="tags">{tags}</ul>
<p class="sum">{e(t["summary"])}</p>
<div class="cols"><section><h3>{e(UI["problem"])}</h3><p>{e(t["problem"])}</p></section>
<section><h3>{e(UI["why"])}</h3><p>{t["why"]}</p></section></div>
<p class="links">{live}<a class="btn" href="{t["repo"]}">{e(UI["source"])} ↗</a></p>
</div>
</article>"""

tools = data["tools"]
groups = []
for t in tools:
    if t["group"] not in groups: groups.append(t["group"])
index_body = f"""<main>
<section class="hero"><div class="wrap">
<p class="stamp">{e(UI["universe"])}</p>
<h1>{br(UI["headline"])}</h1>
<p class="count">{e(UI["hint"].format(n=len(tools)))}</p>
</div></section>
<div class="layout wrap">
<nav class="toc" aria-label="{e(UI["tools"])}"><ol>{''.join(f'<li><a href="#{t["slug"]}">{e(t["name"])}</a></li>' for t in tools)}</ol></nav>
<section class="plates">
{''.join(row(i+1, t) for i, t in enumerate(tools))}
</section>
</div>
</main>"""

about_body = f"""<main class="about"><div class="wrap narrow sheet">
<p class="stamp">{e(UI["about"])}</p>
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
