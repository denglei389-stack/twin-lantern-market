# Twin Lantern Market

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/denglei389-stack/twin-lantern-market/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/denglei389-stack/twin-lantern-market/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

A spot-the-difference game in a lantern-lit night market. Two pictures of
the same stall hang side by side — almost the same. A moon changes phase,
a jar appears on the counter, the cat's scarf turns teal. Find every
difference before the lanterns dim.

Three scenes raise the difficulty: **Lantern Row** (7 differences),
**Harbor Dawn** (10) and **Glass Garden** (12), each repainting the stall
in a new palette and hiding a different set from a pool of twenty
paintable differences, so no two hunts are the same list.

Plain JavaScript ES modules and canvas, no libraries, no image or audio
files: every scene is drawn procedurally and every sound is synthesised
with WebAudio. It plays offline from static files.

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Then open <http://localhost:8080> in a desktop browser.

Useful URL parameters:

- `?shot=cover|row|garden|finale` — frozen showcase scenes (these are
  what `screenshots/` was rendered from; see `shots.json`).

## How to play

- Click a difference in **either** picture, or move the brass ring with
  the arrow keys (Shift for bigger steps, Tab to hop pictures) and press
  Enter to mark it.
- Found differences are ringed in teal on both pictures; the counter and
  the centre pips show how many remain.
- Consecutive finds build a combo multiplier (up to ×8) and raise the
  pitch of the chime. A wrong click costs one of three hearts and breaks
  the combo.
- `H` spends a hint: a gold ring circles one hiding difference, for
  150 points and 10 seconds. `P` pauses, `R` restarts the scene,
  `M` mutes, `1`–`3` jump between scenes.
- Clearing a scene pays a time bonus and 100 points per heart kept;
  the best score is kept in `localStorage`.

## Layout

- `game/index.html`, `game/style.css` — page, HUD and overlay.
- `game/src/levels.js` — the three scenes and the difference pool.
- `game/src/scene.js` — the painter: one stall layout, three palettes,
  twenty toggleable differences.
- `game/src/main.js` — game state, input, timer, markers and effects.
- `game/src/audio.js` — WebAudio chimes, no audio files.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes the dossier.
