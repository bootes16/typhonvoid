# Editing archetypes

Open index.html directly in a browser. The three default archetypes are
embedded as JSON in index.html so the game can start offline.

1. Edit a JSON file here or copy one and change its name field.
2. On the Character tab, click Import and select one or more archetype files.
3. Select the new archetype in the dropdown. Import the file again after edits.

A matching name updates an existing archetype. Updating the active one
asks before resetting stats and gear. Export your game first to keep a copy.
The browser remembers imported definitions when local storage is available.
On another device, import any custom archetype before loading its saved game.

- Set priorities to two different stats from STR, CON, DEX and INT, highest first.
- List up to twelve items with a name and type. Omit equip for spare items.
- Use helm for head, body for body, and weapon for left or right. Equip each slot once.
- Saves reference the archetype name and validate stat priorities. Keep the original
  JSON if you want to load older saves after changing these fields.

For potions and scrolls use the matching name and type from trade.js. Leave equip out.

## Skills

The optional branches array has two branches, each with a name and four
nodes. Each node has a name, an effect from skillLabels in skills.js and
an integer bonus from 1 to 20. Each rank costs one point.
The starting skill boosts the primary stat. Its first rank opens both specialisations.
Choose one side for the first two nodes, then either side for the last two.
Rank II increases the listed bonus by one. Custom archetypes without branches
get general training. Saves use branch and node positions, so reordering nodes
changes the skills at those positions.
