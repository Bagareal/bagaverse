#!/usr/bin/env python3
"""Builds index.html and about.html from tools.json. Run: python3 build.py"""
import json, html, pathlib, re
here = pathlib.Path(__file__).parent
data = json.loads((here / "tools.json").read_text())
GH = "https://github.com/Bagareal"
e = html.escape
slug = lambda n: re.sub(r"[^a-z0-9]+", "-", n.lower()).strip("-")
for t in data["tools"]: t["slug"] = slug(t["name"])

def page(title, desc, body, cls="", extra_head="", scripts=""):
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500&family=JetBrains+Mono:wght@400;700&family=Press+Start+2P&family=VT323&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
{extra_head}
</head>
<body class="{cls}">
<header class="top">
<a class="logo" href="index.html">baga<span>verse</span></a>
<nav>{{NAV}}</nav>
</header>
{body}
{scripts}
</body>
</html>
"""

def nav(active):
    items = [("index.html", "tools", "i"), ("about.html", "about", "a")]
    s = "".join(f'<a href="{h}"{" class=on" if active == k else ""}>{l}</a>' for h, l, k in items)
    return s + f'<a href="{GH}">github ↗</a>'

def row(i, t):
    tags = "".join(f"<span>{e(x.strip())}</span>" for x in t["platform"].split("·"))
    live = f'<a class="btn live" href="{t["live"]}">Try it ↗</a>' if t.get("live") else ""
    return f"""<article class="row" id="{t["slug"]}">
<div class="id"><span class="n">{i:02d}</span><h3>{e(t["name"])}</h3><div class="tags">{tags}</div>
<div class="links">{live}<a class="btn" href="{t["repo"]}">Source ↗</a></div></div>
<div class="info"><p class="sum">{e(t["summary"])}</p>
<div class="cols"><div><h4>The problem</h4><p>{e(t["problem"])}</p></div><div><h4>Why I made it</h4><p>{t["why"]}</p></div></div></div>
</article>"""

tools = data["tools"]
groups = []
for t in tools:
    if t["group"] not in groups: groups.append(t["group"])
payload = json.dumps({"tools": tools, "groups": groups}, ensure_ascii=False).replace("</", "<\\/")

index_body = f"""<main>
<div id="stage" aria-label="Universe of tools">
<canvas id="cv" aria-hidden="true"></canvas>
<div id="labels" aria-hidden="true"></div>
<div class="intro"><p class="prompt">$ ls /universe</p><h1>Small tools for<br>real problems.</h1></div>
<div class="hud"><nav id="idx" hidden></nav><p class="hint2">{len(tools)} worlds · drag to explore · scroll or pinch to zoom · fit shows all</p><canvas id="mini" width="132" height="84" aria-label="Minimap"></canvas><div class="row2"><button id="idxbtn" type="button" aria-expanded="false">&#9636; index</button><button id="zout" type="button" aria-label="Zoom out">&minus;</button><button id="zin" type="button" aria-label="Zoom in">+</button><button id="zfit" type="button">fit</button></div></div>
</div>
<aside id="panel" aria-live="polite" aria-hidden="true"></aside>
<section id="list" class="list"><div class="wrap">
<div class="listhead"><p class="prompt">$ ls /tools</p><h1>Small tools for real problems.</h1></div>
{''.join(row(i+1, t) for i, t in enumerate(tools))}
</div></section>
</main>
<script type="application/json" id="data">{payload}</script>
<script src="app.js"></script>"""

about_body = """<main class="about"><div class="wrap narrow">
<p class="prompt">$ cat about.txt</p>
<h1>What is this place?</h1>
<p class="lead">Bagaverse is a shelf of small tools. Each one exists because I hit the same annoying problem too many times.</p>
<h2>Why</h2>
<p>I like tools that do one thing and respect you: nothing to sign up for, nothing sent away unless it has to be, and the code open for anyone to read.</p>
<h2>Where they come from</h2>
<p>A lot of them started at work or at home: handing documents to an AI without leaking data, getting 3D references into generative tools where desktop AI apps are off limits, watching a headless machine without reconnecting to it every time.</p>
<h2>How to use them</h2>
<p>Every tool has a short description, the problem it solves, and a link to its source. Those with a page you can open in the browser also have a Try it button. Found a bug or have an idea? Open an issue on the repo.</p>
<p><a class="btn" href="index.html">See the tools</a></p>
</div></main>"""

(here / "index.html").write_text(page("Bagaverse", "Open-source tools for real problems: documents, 3D, homelabs and more.", index_body, "home").replace("{NAV}", nav("i")))
(here / "about.html").write_text(page("About · Bagaverse", "What Bagaverse is and why these tools exist.", about_body, "aboutpage").replace("{NAV}", nav("a")))
print("built", len(tools), "tools")
