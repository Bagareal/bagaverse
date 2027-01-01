# Bagaverse

Small tools for real problems, in a look that changes every week.

**Live site:** https://bagareal.github.io/bagaverse/

Each tool is one of my public tools: you see what it does, the problem it solves, why I made it, and links to its repo and live page.

## How it works

A static site with no framework and no build dependencies beyond Python.

- `tools.json`: the data for every tool (name, summary, problem, why, links, group)
- `build.py`: generates `index.html` and `about.html` from that data, the current theme in `theme/themes.json` and, for languages other than English, `i18n/<code>.json`
- `style.css`: the styling of the current theme
- `i18n/<code>.json`: translations

## Editing

Change `tools.json`, then rebuild:

```
python3 build.py
```

Open `index.html` in a browser. No server needed.

## Weekly themes

The look of the site changes every Saturday at midnight, and so does its language. A scheduled task designs a new, original theme (its own genre of website, layout, colours and fonts), picks a new language, rebuilds the site and pushes it to `main`. A theme can be inspired by the mood or visual style of a film, an anime, a game or any other genre, but it never uses names, characters, logos, title lettering or recognisable scenes from existing works.

The top of every page shows the current theme and the current language.

- Every theme has a name and a screenshot in [`theme/`](theme/).
- [`theme/themes.json`](theme/themes.json) lists all of them, with date, language, fonts and a one-line description. The entry marked `"current": true` is the one the build uses.
- English is the source language (`tools.json` and the strings in `build.py`). Any other language lives in `i18n/<code>.json` and overrides the text of the tools and of the interface.
- `style.css` and the templates in `build.py` hold the theme (a theme may also bring its own script).

| Theme | Date | Language | Screenshot |
| --- | --- | --- | --- |
| Galaxy | 2026-12-17 | English | [theme/galaxy.png](theme/galaxy.png) |
| Overprint Zine | 2026-12-17 | Japanese | [theme/overprint-zine.png](theme/overprint-zine.png) |
| Cobalt Reel | 2026-12-19 | Greek | [theme/cobalt-reel.png](theme/cobalt-reel.png) |
| Typing Dots | 2026-12-26 | Hindi | [theme/typing-dots.png](theme/typing-dots.png) |
| Night Dial | 2027-01-02 | Finnish | [theme/night-dial.png](theme/night-dial.png) |
