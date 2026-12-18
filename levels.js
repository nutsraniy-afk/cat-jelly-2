/* =============================================================================
 * JELLY CATS — LEVEL DEFINITIONS (levels.js)
 * =============================================================================
 * Edit this file directly on GitHub (click the pencil icon -> edit -> Commit)
 * and GitHub Pages will automatically update your game with zero build step!
 *
 * Tip: Append `?dev=1` to your game URL to run the built-in level solver and
 * check every level for area mismatches, overlaps, or unsolvable layouts.
 *
 * -----------------------------------------------------------------------------
 * LEVEL SCHEMA REFERENCE
 * -----------------------------------------------------------------------------
 * {
 *   id: 1,                        // Unique level number (display order follows array order)
 *   name: 'Morning Nap',          // Cozy display title shown in the HUD
 *   tier: 'Tier 1 — Cozy Nap',    // Tier grouping shown in the Level Selector
 *   cols: 4,                      // Grid width in cells (recommended: 3 to 6)
 *   rows: 4,                      // Grid height in cells (recommended: 3 to 6)
 *   obstacles: [                  // Blocked grid cells: [x, y, type]
 *     [0, 0, 'bowl'],             //   types: 'bowl' | 'yarn' | 'plant'
 *   ],
 *   fixedCats: [                  // Pre-placed sleeping anchor cats (Zzz, immovable)
 *     { breed: 'calico', shape: 'L3', x: 0, y: 2, rot: 0 }
 *   ],                            //   x, y = top-left cell of the rotated piece bounding box
 *                                 //   rot  = 0 (0°), 1 (90° CW), 2 (180°), 3 (270° CW)
 *   cats: [                       // Movable cats placed around the wooden floor
 *     { breed: 'black', shape: 'I4', rot: 1 }
 *   ]                             //   rot  = initial resting rotation on the wooden floor
 * }
 *
 * Rule of thumb: obstacles.length + sum(fixedCats cells) + sum(cats cells) === cols * rows
 *
 * -----------------------------------------------------------------------------
 * AVAILABLE BREEDS
 * -----------------------------------------------------------------------------
 *   'black'    Sleek Long Black Cat (golden eyes, pink toe beans)
 *   'charcoal' Dark Charcoal Cat (slightly grumpy cute face, curled tail)
 *   'tabby'    Light Grey Tabby Cat (silver stripes, sleepy happy eyes)
 *   'calico'   Calico Cat (white/orange/black patches + sky-blue stitched bib)
 *   'kitten'   Tiny Orange Kitten (wide-eyed squishy orange tabby)
 *   'mochi'    Cream Mochi Cat (toasted Siamese points, sky-blue eyes)
 *   'ginger'   Marmalade Ginger Cat (warm golden stripes, emerald eyes)
 *   'tuxedo'   Dapper Tuxedo Cat (midnight coat, white bib/mittens, coral bow)
 *
 * -----------------------------------------------------------------------------
 * AVAILABLE SHAPES (rot = 0 orientation)
 * -----------------------------------------------------------------------------
 *   1-cell: K1  (#)
 *   2-cell: I2  (##)
 *   3-cell: I3  (###)        L3  (# / ##)
 *   4-cell: I4  (####)       O4  (## / ##)       T4  (### / .#.)
 *           L4  (# / # / ##) J4  (.# / .# / ##)
 *           Z4  (##. / .##)  S4  (.## / ##.)
 *   5-cell (Pentominoes — also accepts aliases 'U', 'Plus', '+'):
 *           U5  (#.# / ###)            X5  (.#. / ### / .#.)  [Plus '+']
 *           T5  (### / .#. / .#.)      V5  (#.. / #.. / ###)
 *           L5  (#. / #. / #. / ##)    J5  (.# / .# / .# / ##)
 *           Z5  (##. / .#. / .##)      S5  (.## / .#. / ##.)
 *           P5  (## / ## / #.)         Q5  (## / ## / .#)
 *           W5  (#.. / ##. / .##)      F5  (.## / ##. / .#.)
 *           Y5  (#. / ## / #. / #.)    N5  (.# / ## / #. / #.)
 * =============================================================================
 */

window.JELLY_CATS_LEVELS = [
  // ===========================================================================
  // TIER 1 — COZY NAP (Levels 1–5)
  // Friendly 3x3 & 4x4 intros teaching dragging, rotating, anchors & obstacles
  // ===========================================================================
  {
    id: 1,
    name: 'Morning Nap',
    tier: 'Tier 1 — Cozy Nap',
    cols: 3,
    rows: 3,
    obstacles: [],
    fixedCats: [],
    cats: [
      { breed: 'calico',   shape: 'O4', rot: 0 },
      { breed: 'charcoal', shape: 'J4', rot: 1 },
      { breed: 'kitten',   shape: 'K1', rot: 0 }
    ]
  },
  {
    id: 2,
    name: 'Sunbeam Rug',
    tier: 'Tier 1 — Cozy Nap',
    cols: 4,
    rows: 4,
    obstacles: [],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 0, y: 2, rot: 0 }
    ],
    cats: [
      { breed: 'black',    shape: 'I4', rot: 1 },
      { breed: 'charcoal', shape: 'J4', rot: 2 },
      { breed: 'tabby',    shape: 'T4', rot: 1 },
      { breed: 'kitten',   shape: 'K1', rot: 0 }
    ]
  },
  {
    id: 3,
    name: 'Cozy Twist',
    tier: 'Tier 1 — Cozy Nap',
    cols: 4,
    rows: 4,
    obstacles: [],
    fixedCats: [],
    cats: [
      { breed: 'calico',   shape: 'L3', rot: 2 },
      { breed: 'black',    shape: 'I4', rot: 0 },
      { breed: 'charcoal', shape: 'J4', rot: 0 },
      { breed: 'tabby',    shape: 'S4', rot: 1 },
      { breed: 'kitten',   shape: 'K1', rot: 0 }
    ]
  },
  {
    id: 4,
    name: 'Center Nap',
    tier: 'Tier 1 — Cozy Nap',
    cols: 4,
    rows: 4,
    obstacles: [],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 1, y: 1, rot: 1 }
    ],
    cats: [
      { breed: 'black',    shape: 'I4', rot: 1 },
      { breed: 'charcoal', shape: 'L4', rot: 2 },
      { breed: 'tabby',    shape: 'Z4', rot: 0 },
      { breed: 'kitten',   shape: 'K1', rot: 0 }
    ]
  },
  {
    id: 5,
    name: 'Yarn Ball Nook',
    tier: 'Tier 1 — Cozy Nap',
    cols: 4,
    rows: 4,
    obstacles: [
      [3, 3, 'yarn']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 1, y: 2, rot: 3 }
    ],
    cats: [
      { breed: 'black',    shape: 'I4', rot: 1 },
      { breed: 'tabby',    shape: 'T4', rot: 0 },
      { breed: 'charcoal', shape: 'L4', rot: 2 }
    ]
  },

  // ===========================================================================
  // TIER 2 — SUNBEAM STRETCH (Levels 6–10)
  // Classic 5x4 rugs introducing bowls, potted plants & twin sleeping anchors
  // ===========================================================================
  {
    id: 6,
    name: 'Afternoon Stretch',
    tier: 'Tier 2 — Sunbeam Stretch',
    cols: 5,
    rows: 4,
    obstacles: [],
    fixedCats: [
      { breed: 'calico', shape: 'O4', x: 0, y: 1, rot: 0 }
    ],
    cats: [
      { breed: 'black',    shape: 'I4', rot: 1 },
      { breed: 'charcoal', shape: 'L4', rot: 0 },
      { breed: 'tabby',    shape: 'T4', rot: 0 },
      { breed: 'mochi',    shape: 'L3', rot: 3 },
      { breed: 'kitten',   shape: 'K1', rot: 0 }
    ]
  },
  {
    id: 7,
    name: 'Purr-fect Full House',
    tier: 'Tier 2 — Sunbeam Stretch',
    cols: 5,
    rows: 4,
    obstacles: [],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 3, y: 1, rot: 0 }
    ],
    cats: [
      { breed: 'black',    shape: 'I4', rot: 1 },
      { breed: 'charcoal', shape: 'J4', rot: 0 },
      { breed: 'tabby',    shape: 'T4', rot: 2 },
      { breed: 'mochi',    shape: 'Z4', rot: 1 },
      { breed: 'kitten',   shape: 'K1', rot: 0 }
    ]
  },
  {
    id: 8,
    name: 'Breakfast Bowl',
    tier: 'Tier 2 — Sunbeam Stretch',
    cols: 5,
    rows: 4,
    obstacles: [
      [2, 0, 'bowl'],
      [0, 2, 'plant']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 0, y: 0, rot: 1 }
    ],
    cats: [
      { breed: 'black',    shape: 'I4', rot: 0 },
      { breed: 'charcoal', shape: 'L4', rot: 1 },
      { breed: 'tabby',    shape: 'T4', rot: 2 },
      { breed: 'mochi',    shape: 'L3', rot: 0 }
    ]
  },
  {
    id: 9,
    name: 'Window Sill',
    tier: 'Tier 2 — Sunbeam Stretch',
    cols: 5,
    rows: 4,
    obstacles: [
      [4, 0, 'plant'],
      [1, 3, 'yarn']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'O4', x: 2, y: 0, rot: 0 }
    ],
    cats: [
      { breed: 'black',    shape: 'I4', rot: 1 },
      { breed: 'tabby',    shape: 'T4', rot: 0 },
      { breed: 'ginger',   shape: 'Z4', rot: 1 },
      { breed: 'mochi',    shape: 'I2', rot: 0 }
    ]
  },
  {
    id: 10,
    name: 'Twin Snoozers',
    tier: 'Tier 2 — Sunbeam Stretch',
    cols: 5,
    rows: 4,
    obstacles: [
      [3, 1, 'bowl']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 1, y: 2, rot: 3 },
      { breed: 'mochi',  shape: 'I2', x: 1, y: 1, rot: 0 }
    ],
    cats: [
      { breed: 'black',    shape: 'I4', rot: 1 },
      { breed: 'charcoal', shape: 'J4', rot: 0 },
      { breed: 'tabby',    shape: 'T4', rot: 2 },
      { breed: 'ginger',   shape: 'I2', rot: 1 }
    ]
  },

  // ===========================================================================
  // TIER 3 — YARN & NOOKS (Levels 11–15)
  // 5x5 rugs introducing pentomino cats (U5, X5 '+', T5, L5, Z5, P5) & obstacles
  // ===========================================================================
  {
    id: 11,
    name: 'Cuddle Cradle',
    tier: 'Tier 3 — Yarn & Nooks',
    cols: 5,
    rows: 5,
    obstacles: [
      [1, 3, 'yarn'],
      [3, 0, 'bowl']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'O4', x: 2, y: 2, rot: 0 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'U5', rot: 1 },
      { breed: 'black',    shape: 'I4', rot: 0 },
      { breed: 'charcoal', shape: 'J4', rot: 2 },
      { breed: 'tabby',    shape: 'T4', rot: 0 },
      { breed: 'mochi',    shape: 'I2', rot: 1 }
    ]
  },
  {
    id: 12,
    name: 'Starfish Nap',
    tier: 'Tier 3 — Yarn & Nooks',
    cols: 5,
    rows: 5,
    obstacles: [
      [1, 0, 'plant'],
      [3, 4, 'bowl']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 0, y: 2, rot: 1 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'X5', rot: 0 },
      { breed: 'tuxedo',   shape: 'U5', rot: 2 },
      { breed: 'black',    shape: 'I4', rot: 1 },
      { breed: 'charcoal', shape: 'J4', rot: 0 },
      { breed: 'mochi',    shape: 'I2', rot: 0 }
    ]
  },
  {
    id: 13,
    name: 'Potted Corners',
    tier: 'Tier 3 — Yarn & Nooks',
    cols: 5,
    rows: 5,
    obstacles: [
      [3, 3, 'plant'],
      [1, 1, 'yarn'],
      [3, 2, 'bowl']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 0, y: 1, rot: 0 }
    ],
    cats: [
      { breed: 'tabby',    shape: 'T5', rot: 1 },
      { breed: 'charcoal', shape: 'L5', rot: 2 },
      { breed: 'mochi',    shape: 'Z5', rot: 0 },
      { breed: 'black',    shape: 'I4', rot: 1 }
    ]
  },
  {
    id: 14,
    name: 'Split Cushion',
    tier: 'Tier 3 — Yarn & Nooks',
    cols: 5,
    rows: 5,
    obstacles: [
      [3, 0, 'yarn'],
      [1, 4, 'bowl']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 3, y: 2, rot: 1 },
      { breed: 'mochi',  shape: 'I2', x: 1, y: 1, rot: 1 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'U5', rot: 0 },
      { breed: 'tuxedo',   shape: 'Z5', rot: 1 },
      { breed: 'charcoal', shape: 'L4', rot: 2 },
      { breed: 'tabby',    shape: 'T4', rot: 3 }
    ]
  },
  {
    id: 15,
    name: 'Sunroom Lounge',
    tier: 'Tier 3 — Yarn & Nooks',
    cols: 5,
    rows: 5,
    obstacles: [
      [0, 0, 'plant'],
      [0, 2, 'bowl'],
      [0, 4, 'yarn']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 3, y: 2, rot: 1 },
      { breed: 'mochi',  shape: 'I2', x: 0, y: 3, rot: 0 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'X5', rot: 0 },
      { breed: 'tabby',    shape: 'T5', rot: 1 },
      { breed: 'charcoal', shape: 'P5', rot: 2 },
      { breed: 'tuxedo',   shape: 'I2', rot: 1 }
    ]
  },

  // ===========================================================================
  // TIER 4 — PENTOMINO PAWS (Levels 16–20)
  // All-pentomino movable sets on 5x5 & 6x5 rugs with zero 1x1 filler kittens
  // ===========================================================================
  {
    id: 16,
    name: 'Five-Star Loaf',
    tier: 'Tier 4 — Pentomino Paws',
    cols: 5,
    rows: 5,
    obstacles: [
      [3, 1, 'plant'],
      [1, 4, 'yarn']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 1, y: 0, rot: 3 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'U5', rot: 2 },
      { breed: 'tabby',    shape: 'T5', rot: 1 },
      { breed: 'charcoal', shape: 'L5', rot: 0 },
      { breed: 'mochi',    shape: 'Z5', rot: 1 }
    ]
  },
  {
    id: 17,
    name: 'Long Rug Lounge',
    tier: 'Tier 4 — Pentomino Paws',
    cols: 6,
    rows: 5,
    obstacles: [
      [0, 1, 'bowl'],
      [5, 1, 'plant'],
      [4, 4, 'yarn']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'O4', x: 3, y: 1, rot: 0 },
      { breed: 'black',  shape: 'I3', x: 1, y: 4, rot: 0 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'U5', rot: 1 },
      { breed: 'tabby',    shape: 'T5', rot: 2 },
      { breed: 'charcoal', shape: 'L5', rot: 0 },
      { breed: 'mochi',    shape: 'Z5', rot: 1 }
    ]
  },
  {
    id: 18,
    name: 'Starfish Garden',
    tier: 'Tier 4 — Pentomino Paws',
    cols: 6,
    rows: 5,
    obstacles: [
      [5, 0, 'plant'],
      [0, 3, 'bowl'],
      [0, 4, 'yarn']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 2, y: 3, rot: 2 },
      { breed: 'mochi',  shape: 'O4', x: 0, y: 0, rot: 0 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'X5', rot: 0 },
      { breed: 'tuxedo',   shape: 'U5', rot: 1 },
      { breed: 'charcoal', shape: 'P5', rot: 2 },
      { breed: 'tabby',    shape: 'Z5', rot: 0 }
    ]
  },
  {
    id: 19,
    name: 'Curled Labyrinth',
    tier: 'Tier 4 — Pentomino Paws',
    cols: 6,
    rows: 5,
    obstacles: [
      [5, 0, 'plant'],
      [4, 0, 'yarn'],
      [4, 2, 'bowl']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 3, y: 0, rot: 0 },
      { breed: 'black',  shape: 'I4', x: 0, y: 4, rot: 0 }
    ],
    cats: [
      { breed: 'tabby',    shape: 'T5', rot: 1 },
      { breed: 'charcoal', shape: 'J5', rot: 0 },
      { breed: 'ginger',   shape: 'W5', rot: 2 },
      { breed: 'mochi',    shape: 'V5', rot: 1 }
    ]
  },
  {
    id: 20,
    name: 'Pentomino Parade',
    tier: 'Tier 4 — Pentomino Paws',
    cols: 6,
    rows: 5,
    obstacles: [
      [1, 4, 'yarn']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'I2', x: 3, y: 3, rot: 0 },
      { breed: 'mochi',  shape: 'I2', x: 0, y: 1, rot: 1 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'U5', rot: 2 },
      { breed: 'tabby',    shape: 'T5', rot: 0 },
      { breed: 'charcoal', shape: 'L5', rot: 1 },
      { breed: 'tuxedo',   shape: 'Z5', rot: 0 },
      { breed: 'black',    shape: 'X5', rot: 0 }
    ]
  },

  // ===========================================================================
  // TIER 5 — GRANDMASTER PURR (Levels 21–30)
  // Tricky 6x5 & 6x6 asymmetric cutouts (3–5 obstacles), 2–3 sleeping anchor
  // cats dividing the rug into tight pockets, heavy pentominoes, ZERO 1x1s!
  // ===========================================================================
  {
    id: 21,
    name: 'Grandmaster Gate',
    tier: 'Tier 5 — Grandmaster Purr',
    cols: 6,
    rows: 5,
    obstacles: [
      [4, 0, 'plant'],
      [1, 4, 'bowl'],
      [2, 4, 'yarn']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'O4', x: 1, y: 1, rot: 0 },
      { breed: 'mochi',  shape: 'L3', x: 4, y: 2, rot: 1 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'U5', rot: 1 },
      { breed: 'tabby',    shape: 'T5', rot: 3 },
      { breed: 'charcoal', shape: 'L5', rot: 2 },
      { breed: 'tuxedo',   shape: 'Z5', rot: 0 }
    ]
  },
  {
    id: 22,
    name: 'Plus Pocket',
    tier: 'Tier 5 — Grandmaster Purr',
    cols: 6,
    rows: 5,
    obstacles: [
      [2, 4, 'bowl'],
      [3, 4, 'yarn'],
      [4, 4, 'plant'],
      [5, 4, 'bowl']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 1, y: 2, rot: 3 },
      { breed: 'black',  shape: 'I3', x: 3, y: 3, rot: 0 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'X5', rot: 0 },
      { breed: 'tuxedo',   shape: 'U5', rot: 2 },
      { breed: 'tabby',    shape: 'T5', rot: 1 },
      { breed: 'charcoal', shape: 'L5', rot: 0 }
    ]
  },
  {
    id: 23,
    name: 'Twin Pillars',
    tier: 'Tier 5 — Grandmaster Purr',
    cols: 6,
    rows: 5,
    obstacles: [
      [0, 0, 'plant'],
      [4, 4, 'yarn'],
      [5, 4, 'bowl']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'O4', x: 1, y: 2, rot: 0 },
      { breed: 'mochi',  shape: 'I3', x: 3, y: 3, rot: 0 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'X5', rot: 0 },
      { breed: 'tuxedo',   shape: 'U5', rot: 1 },
      { breed: 'tabby',    shape: 'W5', rot: 2 },
      { breed: 'charcoal', shape: 'J5', rot: 0 }
    ]
  },
  {
    id: 24,
    name: 'Sunlit Courtyard',
    tier: 'Tier 5 — Grandmaster Purr',
    cols: 6,
    rows: 6,
    obstacles: [
      [3, 0, 'plant'],
      [5, 3, 'yarn'],
      [0, 4, 'bowl'],
      [5, 4, 'plant']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'O4', x: 1, y: 3, rot: 0 },
      { breed: 'mochi',  shape: 'L3', x: 3, y: 1, rot: 1 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'U5', rot: 2 },
      { breed: 'tabby',    shape: 'T5', rot: 1 },
      { breed: 'charcoal', shape: 'L5', rot: 0 },
      { breed: 'tuxedo',   shape: 'Z5', rot: 1 },
      { breed: 'black',    shape: 'P5', rot: 2 }
    ]
  },
  {
    id: 25,
    name: 'Botanical Maze',
    tier: 'Tier 5 — Grandmaster Purr',
    cols: 6,
    rows: 6,
    obstacles: [
      [5, 0, 'plant'],
      [1, 1, 'yarn'],
      [5, 1, 'bowl'],
      [5, 3, 'plant'],
      [5, 4, 'yarn']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 1, y: 2, rot: 1 },
      { breed: 'mochi',  shape: 'I3', x: 3, y: 1, rot: 1 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'X5', rot: 0 },
      { breed: 'tuxedo',   shape: 'U5', rot: 1 },
      { breed: 'tabby',    shape: 'T5', rot: 2 },
      { breed: 'black',    shape: 'Z5', rot: 0 },
      { breed: 'charcoal', shape: 'L5', rot: 3 }
    ]
  },
  {
    id: 26,
    name: 'Three Naps',
    tier: 'Tier 5 — Grandmaster Purr',
    cols: 6,
    rows: 6,
    obstacles: [
      [3, 3, 'yarn'],
      [0, 5, 'plant'],
      [1, 5, 'bowl'],
      [4, 5, 'plant']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 3, y: 1, rot: 3 },
      { breed: 'mochi',  shape: 'L3', x: 3, y: 3, rot: 3 },
      { breed: 'ginger', shape: 'I2', x: 0, y: 4, rot: 0 }
    ],
    cats: [
      { breed: 'tuxedo',   shape: 'U5', rot: 0 },
      { breed: 'tabby',    shape: 'T5', rot: 1 },
      { breed: 'charcoal', shape: 'Z5', rot: 1 },
      { breed: 'ginger',   shape: 'P5', rot: 2 },
      { breed: 'black',    shape: 'I4', rot: 1 }
    ]
  },
  {
    id: 27,
    name: 'Starfish Sanctum',
    tier: 'Tier 5 — Grandmaster Purr',
    cols: 6,
    rows: 6,
    obstacles: [
      [3, 0, 'plant'],
      [4, 0, 'bowl'],
      [4, 2, 'yarn'],
      [4, 4, 'bowl'],
      [3, 5, 'plant']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 1, y: 1, rot: 2 },
      { breed: 'mochi',  shape: 'L3', x: 3, y: 3, rot: 1 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'X5', rot: 0 },
      { breed: 'tuxedo',   shape: 'U5', rot: 3 },
      { breed: 'tabby',    shape: 'V5', rot: 1 },
      { breed: 'black',    shape: 'Z5', rot: 0 },
      { breed: 'charcoal', shape: 'J5', rot: 2 }
    ]
  },
  {
    id: 28,
    name: 'Zigzag Sanctuary',
    tier: 'Tier 5 — Grandmaster Purr',
    cols: 6,
    rows: 6,
    obstacles: [
      [0, 1, 'yarn'],
      [5, 2, 'plant'],
      [0, 5, 'bowl'],
      [1, 5, 'plant']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'O4', x: 3, y: 1, rot: 0 },
      { breed: 'black',  shape: 'I3', x: 1, y: 3, rot: 0 }
    ],
    cats: [
      { breed: 'tabby',    shape: 'V5', rot: 2 },
      { breed: 'ginger',   shape: 'W5', rot: 1 },
      { breed: 'tuxedo',   shape: 'U5', rot: 0 },
      { breed: 'mochi',    shape: 'Z5', rot: 1 },
      { breed: 'charcoal', shape: 'J5', rot: 3 }
    ]
  },
  {
    id: 29,
    name: 'Cathedral Rug',
    tier: 'Tier 5 — Grandmaster Purr',
    cols: 6,
    rows: 6,
    obstacles: [
      [3, 0, 'plant'],
      [1, 1, 'bowl'],
      [0, 2, 'yarn'],
      [1, 5, 'yarn'],
      [5, 5, 'plant']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'I2', x: 4, y: 1, rot: 1 },
      { breed: 'mochi',  shape: 'I2', x: 2, y: 3, rot: 0 },
      { breed: 'black',  shape: 'I2', x: 2, y: 5, rot: 0 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'X5', rot: 0 },
      { breed: 'tuxedo',   shape: 'U5', rot: 2 },
      { breed: 'tabby',    shape: 'T5', rot: 1 },
      { breed: 'charcoal', shape: 'L5', rot: 0 },
      { breed: 'mochi',    shape: 'Z5', rot: 1 }
    ]
  },
  {
    id: 30,
    name: 'Grandmaster Purr',
    tier: 'Tier 5 — Grandmaster Purr',
    cols: 6,
    rows: 6,
    obstacles: [
      [0, 0, 'plant'],
      [1, 0, 'bowl'],
      [3, 0, 'yarn'],
      [1, 5, 'plant']
    ],
    fixedCats: [
      { breed: 'calico', shape: 'L3', x: 1, y: 2, rot: 0 },
      { breed: 'mochi',  shape: 'I2', x: 3, y: 4, rot: 0 },
      { breed: 'black',  shape: 'I2', x: 4, y: 0, rot: 0 }
    ],
    cats: [
      { breed: 'ginger',   shape: 'X5', rot: 0 },
      { breed: 'tuxedo',   shape: 'U5', rot: 1 },
      { breed: 'tabby',    shape: 'T5', rot: 2 },
      { breed: 'charcoal', shape: 'L5', rot: 3 },
      { breed: 'mochi',    shape: 'Z5', rot: 0 }
    ]
  }
];
