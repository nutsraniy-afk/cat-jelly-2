# Jelly Cats — Cozy Grid Puzzle

A cozy, zero-dependency 2D HTML5 Canvas polyomino packing puzzle game where you tuck squishy, wobbly jelly cats onto a sunlit pastel woven rug — featuring **30 handcrafted, mathematically verified levels** across **5 tiers** (including **Tier 5 — Grandmaster Purr** pentomino puzzles!).

Built with pure HTML, CSS, and vanilla JavaScript — no frameworks, no external images, no external audio files, and no build step required.

## Features

- **Cozy Sunlit Room & Blocked Obstacles:** Procedural warm wood-plank floor, diagonal golden sunbeams with gently drifting dust motes, a pastel coral woven chevron rug, and hand-drawn room obstacles (`bowl`, `yarn`, `plant`) that bounce when nudged.
- **8 Procedural Cat Breeds & 25 Polyomino Shapes:** Drawn directly on Canvas 2D with thick white sticker outlines, soft drop shadows, glossy jelly highlights, wagging tails, and cursor/neighbor-tracking eyes — from the `1×1` Tiny Orange Kitten and `1×4` Long Black Cat up to 5-cell Grandmaster pentominoes (`U5`, `T5`, `L5`, `J5`, `Z5`, `X5` Plus Starfish, `P5`, `V5`, `W5`).
- **Squishy Jelly Physics:** Spring-damper squash-and-stretch on pickup and drop, velocity-driven drag jiggle/shear, smooth rotation bounce, and neighbor squish propagation when cats plop beside each other.
- **30 Handcrafted Levels Across 5 Tiers:**
  - **Tier 1 — Cozy Nap (Levels 1–5):** Friendly `3×3` and `4×4` intros.
  - **Tier 2 — Sunbeam Stretch (Levels 6–10):** `5×4` rugs introducing bowls, plants, and twin sleeping anchors.
  - **Tier 3 — Yarn & Nooks (Levels 11–15):** `5×5` rugs introducing pentomino cats (`U5`, `X5` `+`, `T5`, `L5`, `Z5`, `P5`).
  - **Tier 4 — Pentomino Paws (Levels 16–20):** `5×5` and `6×5` all-pentomino challenges with zero `1×1` fillers.
  - **Tier 5 — Grandmaster Purr (Levels 21–30):** `6×5` and `6×6` asymmetric cutouts (3–5 obstacles), 2–3 sleeping anchor cats dividing tight pockets, heavy pentominoes, and zero `1×1` filler kittens.
- **Progressive Stuck-Hint System:** Click **Hint** once to spotlight a cat and its target cells, click again to see its exact rotated silhouette ghost, and click a third time to gently tuck it in (plus automatic dead-end pocket detection and a subtle shimmer if you hit repeated invalid drops).
- **Easy GitHub-Editable Levels (`levels.js`) + `?dev=1` Checker:** Edit [`levels.js`](./levels.js) directly in GitHub's web editor and verify every level instantly by visiting your site with `?dev=1` (includes a **Copy Level JSON** button). See **[`HOW_TO_ADD_LEVELS.md`](./HOW_TO_ADD_LEVELS.md)** for the full guide.
- **Procedural Web Audio:** Synthesized squishy pops, muted invalid thumps, obstacle taps, anchor purrs, and an ascending music-box win chord with a `Mute/Unmute` toggle.

## Controls

| Action | Desktop | Mobile / Touch |
| --- | --- | --- |
| Pick up & place cat | Click and drag | Touch and drag |
| Rotate 90° clockwise | Right-click, `R`, or `Space` | Double-tap a cat (or tap with a second finger while dragging) |
| Progressive Hint | Click **Hint** or press `H` (click again for stronger clue) | Tap **Hint** |
| Choose Level / Tier | Click the **Level** pill in the top bar | Tap the **Level** pill |
| Reset / Mute | Top-right HUD buttons | Top-right HUD buttons |

## Running Locally

Because there are zero dependencies and no build step, you can run the game in either of two ways:

1. **Direct open:** Double-click `index.html` to open it straight in any modern browser (`levels.js` loads cleanly without CORS errors).
2. **Local static server (optional):**
   ```bash
   python -m http.server 8000
   ```
   Then visit `http://localhost:8000` (or `http://localhost:8000/?dev=1` to open the Dev Level Checker).

## Deploying to GitHub Pages

All paths are relative (`levels.js`, `style.css`, `script.js`):

1. Push `index.html`, `style.css`, `levels.js`, `script.js`, `README.md`, and `HOW_TO_ADD_LEVELS.md` to your repository's `main` branch.
2. Open **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**, select **`main`** and **`/ (root)`**, and click **Save**.
4. Whenever you edit `levels.js` directly on GitHub and commit, GitHub Pages automatically updates your live game — no build required!
