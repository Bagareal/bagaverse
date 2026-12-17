# Bagaverse

Small tools for real problems, laid out as a pixel-art galaxy you can drag and zoom.

**Live site:** https://bagareal.github.io/bagaverse/

Each world in the galaxy is one of my public tools. Open one to see what it does, the problem it solves, why I made it, and links to its repo and live page.

## How it works

A static site with no framework and no build dependencies beyond Python.

- `tools.json`: the data for every tool (name, summary, problem, why, links, group)
- `build.py`: generates `index.html` and `about.html` from that data
- `app.js`: the galaxy, drawn on a low-resolution canvas with procedural pixel-art planets
- `style.css`: the styling

## Editing

Change `tools.json`, then rebuild:

```
python3 build.py
```

Open `index.html` in a browser. No server needed.

## Weekly themes

The look of the site changes every Saturday at midnight. A scheduled task designs a new, original theme (its own layout, colours and fonts, no copied designs, only fonts with open licences), rebuilds the site and pushes it to `main`.

- Every theme has a name and a screenshot in [`theme/`](theme/).
- [`theme/themes.json`](theme/themes.json) lists all of them, with date, fonts and a one-line description.
- The tools and their text never change: only `style.css`, `build.py` and `app.js` do.

| Theme | Date | Screenshot |
| --- | --- | --- |
| Galaxy | 2026-12-17 | [theme/galaxy.png](theme/galaxy.png) |
