# How to Add or Edit Levels Directly on GitHub

All puzzle levels live in a single human-readable file: **[`levels.js`](./levels.js)**.
You never need to touch `index.html`, `style.css`, or `script.js` — and there is no build step!

---

## Step-by-Step: Edit on GitHub (No Tools Required)

1. Open your repository on GitHub and click **`levels.js`**.
2. Click the **pencil icon (Edit this file)** in the top-right corner of the code viewer.
3. Scroll to the bottom of `window.JELLY_CATS_LEVELS = [ ... ];` (just before the final `];`).
4. Add a comma after the last `}` and paste a new level block (see the template below).
5. Click **Commit changes...**, write a short message (e.g., `Add Level 31`), and commit to your GitHub Pages branch (`main`).
6. Wait ~30–60 seconds for GitHub Pages to publish automatically.
7. **Verify your new level immediately:** Open your live site with **`?dev=1`** at the end of the URL:
   ```
   https://<your-username>.github.io/<your-repo-name>/?dev=1
   ```
   The built-in **Dev Level Checker** runs the solver across every level in `levels.js` and prints `Level 31: OK` (or tells you the exact reason if a piece overlaps, is out of bounds, has a cell-count mismatch, or is `UNSOLVABLE`).
   You can also click **Copy Level JSON** in the dev panel to grab any existing level as a starting template!

---

## Level Template

```js
  {
    id: 31,
    name: 'Moonlight Loaf',
    tier: 'Tier 5 — Grandmaster Purr',
    cols: 6,
    rows: 5,
    obstacles: [
      [0, 0, 'plant'],
      [5, 4, 'bowl'],
      [2, 2, 'yarn']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 1, y: 1, rot: 0 },
      { breed: 'mochi',  shape: 'I2', x: 4, y: 1, rot: 1 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'U5', rot: 0 },
      { breed: 'tuxedo',   shape: 'T5', rot: 1 },
      { breed: 'charcoal', shape: 'L5', rot: 2 },
      { breed: 'tabby',    shape: 'Z5', rot: 0 }
    ]
  }
```

### Field Reference

| Field | Description |
| --- | --- |
| `id` | Unique level number (`1`, `2`, `3`, ...). |
| `name` | Cozy title shown in the top HUD and Level Selector. |
| `tier` | Tier group heading in the Level Selector (reuse an existing tier or invent a new one!). |
| `cols`, `rows` | Grid width & height in cells (`3` to `6` works best on desktop and mobile). |
| `obstacles` | Array of blocked cells `[x, y, type]` where `0 <= x < cols`, `0 <= y < rows`, and `type` is `'bowl'`, `'yarn'`, or `'plant'`. |
| `fixedCats` | Array of pre-placed sleeping anchor cats (`Zzz`): `{ breed, shape, x, y, rot }`. `(x, y)` is the top-left cell of the rotated piece's bounding box. |
| `cats` | Array of movable cats placed around the wooden floor: `{ breed, shape, rot }` (`rot` is starting rotation: `0` = 0°, `1` = 90° CW, `2` = 180°, `3` = 270° CW). |

> **Area Check Rule:** `obstacles.length + total cells in fixedCats + total cells in cats` **must equal** `cols * rows`.

---

## Available Breeds

| Breed | Look |
| --- | --- |
| `'black'` | Sleek midnight-black cat, golden eyes, pink toe beans |
| `'charcoal'` | Velvety dark charcoal cat, grumpy-cute eyebrows, curled tail |
| `'tabby'` | Light silver-grey striped tabby, sleepy happy eyes |
| `'calico'` | Cream-white calico with orange/black patches + sky-blue stitched bib & gold bell |
| `'kitten'` | Round wide-eyed squishy orange kitten (best for `K1`) |
| `'mochi'` | Cream Siamese cat with toasted cocoa points & sky-blue eyes |
| `'ginger'` | Warm marmalade striped ginger cat with emerald eyes |
| `'tuxedo'` | Dapper navy-black tuxedo cat with white bib/mittens & coral bow-tie |

---

## Available Shapes (`rot: 0` orientation)

### Small & Classic (1–4 cells)
```
K1 (1)    I2 (2)    I3 (3)     L3 (3)
#         ##        ###        #
                               ##

I4 (4)    O4 (4)    T4 (4)     L4 (4)    J4 (4)    Z4 (4)    S4 (4)
####      ##        ###        #          #        ##         ##
          ##         #         #          #         ##       ##
                               ##        ##
```

### Pentominoes (5 cells — Grandmaster Favorites)
*(Aliases `'U'` → `'U5'`, `'Plus'` or `'+'` → `'X5'` also work!)*
```
U5        X5 (Plus)  T5        V5        W5        F5
# #        #         ###       #         #          ##
###       ###         #        #         ##        ##
           #          #        ###        ##        #

L5        J5         Z5        S5        P5        Q5        Y5        N5
#          #         ##         ##       ##        ##        #          #
#          #          #         #        ##        ##        ##        ##
#          #          ##       ##        #          #        #         #
##        ##                                                 #         #
```

---

## Quick Troubleshooting with `?dev=1`

- **`Area mismatch (34 cells vs 36 grid)`** — Add 2 more cells (e.g., 2 obstacles or swap a 3-cell cat for a 5-cell cat).
- **`Fixed cat #1 overlaps at [x,y]`** — Move the fixed cat's `x`/`y` or obstacle coordinate so they don't share a cell.
- **`UNSOLVABLE`** — Every cell count matches, but the piece shapes cannot tile around the fixed cats/obstacles. Try moving an obstacle by 1 cell or swapping a pentomino shape and refresh `?dev=1` to verify!
