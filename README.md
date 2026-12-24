# Random Event Dice

A configurable dice roller for group games, with 3D rolling dice, event triggers, player turns and session analytics.

**Play:** https://joeywilkes12.github.io/Random-Event-Dice/

- 3D tumbling dice, or a flat 2D mode with instant results
- 1–10 dice with 2–100 sides
- Event rules: every condition in a definition must match, and any matching definition ends the turn
- Player names, leaderboard, recent turns and a 2d6 distribution heatmap
- Made for a phone on the table: a sound and vibration for each event, and the screen stays on during a game where the browser allows it
- A short tour on the first visit, and any time from How to play
- JSON import and export of the full configuration

It is a static site with no build step. Open `index.html`, or serve the folder. Pushes to `main` are published by GitHub Pages.

After changing a `.js` or `.css` file, run `python3 scripts/stamp-assets.py`. It versions those files in `index.html`, so browsers never pair a new page with a cached old script.

Extracted from [Games-01-public](https://github.com/JoeyWilkes12/Games-01-public) (branch `codex/library-after-dice`, commit `209f189`).
