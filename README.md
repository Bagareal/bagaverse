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
