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
    "tools": "chats", "about": "about", "github": "github",
    "theme": "theme", "language": "language",
    "universe": "Say hi",
    "headline": "Small tools for\nreal problems.",
    "hint": "{n} tools, and every one of them answers messages. Pick a chat.",
    "inbox": "Chats", "online": "online", "typing": "typing",
    "back": "Back", "prev": "Previous", "next": "Next", "all": "All chats", "today": "Today",
    "problem": "The problem", "why": "Why I made it", "try": "Try it", "source": "Source",
    "q_problem": "What problem does it solve?", "q_why": "Why did you make it?", "q_links": "Where can I get it?",
    "greeting": "Hi! I'm Bagaverse. These are my tools. Each one has its own chat, ask away.",
    "skip": "Show everything",
    "profile_status": "Small tools for real problems",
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

FONTS = "https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;700;800&family=Hind:wght@400;500;600&family=DM+Mono:wght@500&display=swap"

def page(title, desc, body, cls="", scripts=""):
    return f"""<!doctype html>
<html {html_attrs}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{e(desc)}">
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

def navlinks(active):
    items = [("index.html", UI["tools"], "i"), ("about.html", UI["about"], "a")]
    s = "".join(f'<a href="{h}"{" class=on aria-current=page" if active == k else ""}>{e(l)}</a>' for h, l, k in items)
    return s + f'<a href="{GH}">{e(UI["github"])} ↗</a>'

tools = data["tools"]
AV = 8
def avatar(i, t):
    return f'<span class="av a{i % AV}" aria-hidden="true">{e(t["glyph"])}</span>'

def inbox_item(i, t, pre=""):
    first = t["platform"].split("·")[0].strip()
    return f"""<li><a class="chat" href="{pre}#{t["slug"]}">{avatar(i, t)}<span class="ct"><b>{e(t["name"])}</b><small>{e(t["summary"].replace("<", "‹"))}</small></span><span class="pf">{e(first)}</span></a></li>"""

def thread(i, t):
    tags = "".join(f"<li>{e(x.strip())}</li>" for x in t["platform"].split("·"))
    prev_t = tools[i - 1] if i > 0 else None
    next_t = tools[i + 1] if i + 1 < len(tools) else None
    chips = ""
    if prev_t: chips += f'<a href="#{prev_t["slug"]}">← {e(prev_t["name"])}</a>'
    chips += f'<a href="#">{e(UI["all"])}</a>'
    if next_t: chips += f'<a href="#{next_t["slug"]}">{e(next_t["name"])} →</a>'
    live = f'<a class="lnk try" href="{t["live"]}"><span aria-hidden="true">▶</span> {e(UI["try"])}</a>' if t.get("live") else ""
    return f"""<section class="thread" id="{t["slug"]}" aria-label="{e(t["name"])}">
<header class="thead"><a class="back" href="#" aria-label="{e(UI["back"])}">←</a>{avatar(i, t)}
<div class="who"><h2>{e(t["name"])}</h2><p>{e(t["group"])} · <span class="on">{e(UI["online"])}</span></p></div></header>
<div class="msgs">
<p class="day">{e(UI["today"])}</p>
<div class="m in"><ul class="tags">{tags}</ul>{e(t["summary"])}</div>
<div class="m out">{e(UI["q_problem"])}</div>
<div class="m in"><b>{e(UI["problem"])}</b>{e(t["problem"])}</div>
<div class="m out">{e(UI["q_why"])}</div>
<div class="m in"><b>{e(UI["why"])}</b>{t["why"]}</div>
<div class="m out">{e(UI["q_links"])}</div>
<div class="m in links">{live}<a class="lnk" href="{t["repo"]}"><span aria-hidden="true">&lt;/&gt;</span> {e(UI["source"])} ↗</a></div>
</div>
<footer class="chips" aria-label="{e(UI["tools"])}">{chips}</footer>
</section>"""

groups = []
for t in tools:
    if t["group"] not in groups: groups.append(t["group"])
def make_inbox(pre=""):
    out = ""
    for g in groups:
        out += f'<li class="gh" role="presentation">{e(g)}</li>' + "".join(inbox_item(i, t, pre) for i, t in enumerate(tools) if t["group"] == g)
    return out
inbox = make_inbox()

index_body = f"""<div class="app">
<aside class="side">
<div class="sidehead"><a class="logo" href="index.html">baga<em>verse</em></a><nav>{navlinks("i")}</nav></div>
<p class="sidehero">{br(UI["headline"])}</p>
<p class="inbox-h">{e(UI["inbox"])} <span>{len(tools)}</span></p>
<ul class="inbox">{inbox}</ul>
</aside>
<main class="threads" id="threads" data-typing="{e(UI["typing"])}" data-skip="{e(UI["skip"])}">
<section class="thread intro" id="hello" aria-label="Bagaverse">
<header class="thead"><a class="back" href="#" aria-label="{e(UI["back"])}">←</a><span class="av a9" aria-hidden="true">bv</span>
<div class="who"><h2>Bagaverse</h2><p>{e(UI["profile_status"])}</p></div></header>
<div class="msgs">
<p class="day">{e(UI["today"])}</p>
<div class="m in big"><h1>{br(UI["headline"])}</h1></div>
<div class="m in">{e(UI["greeting"])}</div>
<div class="m in">{e(UI["hint"].format(n=len(tools)))}</div>
</div>
</section>
{''.join(thread(i, t) for i, t in enumerate(tools))}
</main>
</div>"""

about_body = f"""<div class="app aboutapp">
<aside class="side">
<div class="sidehead"><a class="logo" href="index.html">baga<em>verse</em></a><nav>{navlinks("a")}</nav></div>
<p class="inbox-h">{e(UI["inbox"])} <span>{len(tools)}</span></p>
<ul class="inbox">{make_inbox("index.html")}</ul>
</aside>
<main class="profile"><div class="card">
<span class="av big a9" aria-hidden="true">bv</span>
<p class="pstat">{e(UI["profile_status"])}</p>
<h1>{e(UI["about_h1"])}</h1>
<p class="lead">{e(UI["about_lead"])}</p>
<dl>
<dt>{e(UI["about_why_h"])}</dt><dd>{e(UI["about_why_p"])}</dd>
<dt>{e(UI["about_from_h"])}</dt><dd>{e(UI["about_from_p"])}</dd>
<dt>{e(UI["about_how_h"])}</dt><dd>{e(UI["about_how_p"])}</dd>
</dl>
<p><a class="lnk" href="index.html">{e(UI["about_btn"])} →</a></p>
</div></main>
</div>"""

(here / "index.html").write_text(page("Bagaverse", UI["desc_index"], index_body, "home", scripts='<script src="app.js"></script>'))
(here / "about.html").write_text(page(f'{e(UI["title_about"])} · Bagaverse', UI["desc_about"], about_body, "aboutpage"))
print("built", len(tools), "tools,", lang)
