# 🍔 Burger Bros

A tiny burger-shop simulator for the browser. Read each customer's ticket, build the burger bottom-to-top, and serve it before their patience runs out.

## Play

Open `index.html` in any modern browser — no build step or server needed.

If you prefer a local server:

```bash
cd burger-shop
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Controls

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Add ingredient | Click an ingredient | `1`–`9`, `0` |
| Serve burger | Serve button | `Enter` |
| Undo last layer | Undo button | `Backspace` |
| Clear the plate | Trash button | `Delete` |

## Rules

- The ticket lists the exact stack, **bottom bun first**.
- Perfect orders earn cash; serving quickly adds a tip.
- Consecutive correct orders build a multiplier (up to x2.0).
- A wrong serve costs 3 seconds and resets the multiplier.
- Running out of patience loses a life. Lose all 3 and the shift ends.
- Every 5 burgers unlocks a new day: bigger recipes, less patience, and a cash bonus.
- Best shift is saved in your browser.

## Files

- `index.html` — layout and overlays
- `styles.css` — diner styling, burger layer art, responsive layout
- `game.js` — game loop, recipes, scoring, sound effects
