# Mini DnD FAQ

Mini DnD is a single-player, turn-based exploration game. Open [index.html](index.html) in a browser with JavaScript enabled. Keep the game files together. You can play directly from disk without a server, account, build step or Node.js.

**Looking for a specific rule?** [First game](#first-game) · [Tabs](#tabs) · [Saving](#saving-and-restoring) · [Characters](#character-generation) · [Stats](#computed-attributes) · [Skills](#levels-and-skills) · [Travel](#travel-and-locations) · [Combat](#combat) · [Dungeons](#caves-and-ruins) · [Chests](#treasure-chests) · [Inventory](#inventory-and-trade) · [Equipment](#equipment-catalogue) · [Magic](#magic-and-consumables) · [Tower scrolls](#tower-scrolls) · [Bestiary](#bestiary) · [Settings and Debug](#settings-and-debug) · [Customisation](#customisation-and-troubleshooting)

## First game

1. On **Party**, enter a name, choose a human archetype and press **Roll stats**. Change difficulty under **Wrench → Settings**. Normal is the default. Leave Hardcore off for a first game.
2. Spend your first skill point on the top skill. Your starter equipment is already fitted.
3. Open **City**. Buy a healing potion and, if you want to pick locks, Lockpicks.
4. On **Pack**, select a quick slot and choose the potion. Equip Lockpicks in Tools.
5. On **Map**, choose nearby land. Locations, monsters and treasure open the Action tab automatically. On a quiet hex you can open it yourself to read the travel description.
6. Fight, explore or trade. Rest for free in any village or at towns and cities in later chapters. Use **Party → Export** to keep the whole adventure.

### How do I build a party?

The first slot starts with one unrolled character. Tap **+ Add** on an empty slot and choose **New character**. Enter a name, choose an archetype and roll stats for each recruit. Tap a member’s button on Party, Inventory or Action to inspect that character. The highlighted button follows you across tabs. Inventory, shopping, chest checks and equipment use the inspected character. Combat uses the highlighted actor.

On Party, press **Change slot** to see available characters and assign a replacement. Choosing someone already in another slot swaps the occupants. Choose **Remove from party** to bench a member without deleting them. At least one slot must stay occupied. You may keep reserves beyond the three travelling members. The lineup cannot change during combat.

The party shares one position, world, purse, difficulty and Hardcore setting. There is no separate movement for reserves. Each character has individual HP, mana, XP, skills, gear, inventory and quick slots. New recruits bring starter equipment but no extra gold. Rest at the village or a Chapter 2 or 3 town or city restores all three active slots. A dungeon completion item goes to the member who lands the last blow. Chest items go to the inspected member.

### What is the goal?

Explore, earn XP, develop a character and clear caves and ruins. Each dungeon is a separate challenge. Clearing one leaves the others available. There is no compulsory order, final victory screen or time limit.

### What does the notation mean?

**HP** means hit points, **AC** armour class, **XP** experience points and **DC** the target number for a check. A **d20** is a twenty-sided die. **2d6+3** means roll two six-sided dice, add them together, then add three. Round down where a formula says `floor` and up where it says `ceil`.

## Tabs

| Tab | What you can do |
| --- | --- |
| Party | Select members, enter a name of up to 60 characters, select an archetype, roll stats, inspect HP, mana, AC and XP, spend skill points, import or export JSON. |
| Pack (Inventory) | Inspect item effects, equip gear, select consumables, learn scrolls, manage four quick slots and check gold or waiting loot. |
| Map | Choose a chapter, drag the map, find the party, move to reachable land or fast travel to visited land. |
| Action | Trade, rest, explore, open a chest or take a combat turn. Its tab label changes to the site or terrain, such as **City**, **Ruin** or **Forest**. The heading gives the individual place name where available. |
| Rules | Read the map key, in-game mechanics, XP thresholds and bestiary. |
| Wrench | **Settings** covers difficulty, Hardcore, world seed, fog, map window and movement. **Debug** covers party storage, encounters, fleeing, treasure and location generation. |

Switching tabs does not spend a combat turn. Import and Export are on Party only.

## Saving and restoring

### Which save method should I use?

**Export before closing the game if you want to return to the same position or fight.** Browser storage is a convenient way to bring a character into a fresh world.

| Data | Party → Export | Wrench → Debug → Keep party across reloads |
| --- | --- | --- |
| Entire roster, lineup, selected slot, names, archetypes, base stats, XP and skills | Yes | Yes |
| Inventory, equipped slots, quick slots and gold | Yes | Yes |
| Learned spells and unclaimed item rewards | Yes | Yes |
| Level and computed stats | Recalculated | Recalculated |
| Wounds, spent mana and temporary effects | Yes | No |
| Difficulty and Hardcore | Yes | No |
| Seed, chapter, position, visits, cleared hexes and chests | Yes | No |
| Dungeon discoveries, surviving groups and current encounter | Yes | No |
| Debug gameplay settings | Yes | No |
| Browser storage switch | Separate browser preference | Enabled flag saved |
| Custom archetype and place definitions | Separate files | Separate configuration |

### How do I transfer a complete game?

1. Choose **Party → Export**. The suggested filename is the inspected member’s name or `Mini DnD.json`. Depending on browser support, choose a destination or check Downloads.
2. Keep copies of edited archetype and place files. The save refers to definitions by name and location.
3. On the destination browser, load any required custom definitions first. Choose **Party → Import** and select the single game JSON file.
4. Check the party, seed, chapter and Action tab. Import replaces the running game. If browser saving is enabled, the imported party becomes the browser copy too.

Version 2 exports include all roster members, the active lineup, shared world, turns already taken and damage contributors for the current target. Older single-character saves open in slot one. Export again after making progress. A previously exported file does not update automatically. The game remembers the current visit, including an active fight, but does not record future random rolls or which tab was open.

### Exactly what goes into the cookie?

Enabling the switch immediately saves a snapshot. Character changes and inventory updates refresh it. The key is `miniDnDCharacter`. The JSON fields are:

```text
enabled, version, bronze, lineup, selectedSlot, roster
Each roster entry contains name, role, stats, xp, skills, items,
equipped, quick, learned and pendingLoot
```

Gold is stored as an integer number of bronze pieces. Level comes from XP. On reload the game checks the cookie first, then local storage if there is no cookie, and validates the roster. A restored party starts in the village on Map 1 with fresh HP and mana, Normal difficulty, Hardcore off and default gameplay settings.

- The cookie holds URL-encoded JSON, uses `SameSite=Strict` and requests a lifetime of 31,536,000 seconds (365 days) on each write.
- If the encoded value is 4,000 characters or longer, or the browser refuses the cookie, the game tries local storage under the same key. This is common when opening a local HTML file. Check the status beneath the switch.
- Turning the switch off deletes both party copies for this browser context. It leaves the running party, exported files and separately imported definitions intact.
- Treat this as one browser save slot. Private browsing, clearing site data, changing browser profiles or moving the game can make it unavailable. If storage fails, export a file.

## Character generation

### How are my rolls chosen?

Each of STR, CON, DEX and INT gets an independent 3d6 roll. The game discards the **entire set** and tries again until each score is 8–18, the total is 50–70 inclusive, and the first two priority stats equal the highest and second-highest rolls respectively. Ties count. These limits apply to base rolls only.

### What do I start with?

All three archetypes are human. A fresh run starts at level 1 with 0 XP, one skill point and **1.203 gold**. A spare occupies a pack slot but starts unequipped.

| Human | First / second | Head | Body | Left | Right | Spare |
| --- | --- | --- | --- | --- | --- | --- |
| Fighter | STR / CON | Iron helm | Chain mail | Hand axe | Longsword | War hammer |
| Mage | INT / CON | Silk hood | Arcane robes | — | Ash wand | Crystal dagger |
| Rogue | DEX / INT | Shadow hood | Leather armour | Dagger | Short sword | Throwing knife |

### Which changes reset progress?

| Action | Result |
| --- | --- |
| Reroll outside Hardcore | Replaces base stats. Progress stays, including accumulated wounds and spent mana. |
| Change difficulty outside Hardcore | Changes hit chances and keeps progress. |
| Change archetype outside Hardcore | Clears rolls, replaces inventory and equipment, clears skills, learned spells, quick slots, temporary effects, wounds and mana spent. Name, XP, gold and world progress remain. Roll again. |
| Switch Hardcore on **or** off | Starts a new run with the current archetype and base rolls. |
| Change difficulty in Hardcore | Starts a new run at the chosen difficulty, keeping base rolls. |
| Reroll existing stats in Hardcore | Starts a new run with the new rolls. The initial roll is free. |
| Change archetype in Hardcore | Starts a new run with the new class and requires new rolls. |
| Die in Hardcore | Immediately starts a new run with the existing archetype, rolls, difficulty and Hardcore setting. |
| Spend or refund skills, change gear or use a buff | Updates effective values without resetting the run. |

Hardcore applies party-wide. One death resets everyone, including reserves. A new run keeps the lineup and each member’s archetype and rolls, except for the member being rerolled or reclassed. For every member it clears the name, XP, skill choices, acquired items, learned spells, pending rewards, temporary effects and world progress. It restores the starter pack, starting money and default Debug gameplay settings. Export beforehand if you want a separate record.

## Computed attributes

### How are the numbers on Party and Action calculated?

An effective score is its base roll plus skills, equipped relics, imbues and the active temporary bonus for that stat. The bonus beside a score shows how much has been added. The primary stat is STR for Fighters, INT for Mages and DEX for Rogues.

| Value | Calculation |
| --- | --- |
| Stat modifier | `floor((effective score − 10) / 2)` |
| Level | Number of XP thresholds reached, including zero |
| Maximum HP | 10 + effective CON + 3 per level after first + skill HP + head and body HP + HP imbues |
| Current HP | Maximum HP minus wounds, minimum zero |
| Maximum mana | Effective INT + level − 1 + mana imbues |
| Current mana | Maximum mana minus spent mana, minimum zero |
| AC | 10 + DEX modifier + skill AC + head and body AC + AC imbues |
| Weapon attack bonus | 2 + primary modifier + hit skills + accuracy imbues |
| Weapon damage | Weapon die + primary modifier + relic, imbue and skill damage + applicable two-weapon and opening bonuses, minimum 1 on a hit |
| Enemy attack bonus | 2 + the smaller of 4 and `floor(enemy XP / 50)` |
| Learned spell cost | `ceil(base learn DC / 4)` mana |
| XP remaining | Next level threshold minus current XP |

### What does +3 CON actually do?

It adds three maximum HP and, with the same wounds, up to three current HP. It does not change AC. A level 1 Fighter with 14 CON, Iron helm and Chain mail has **29 HP** (10 + 14 + 2 + 3). Stone skin raises that to 32 until the effect expires. Wounds remain when maximum HP falls, so losing a bonus can leave you at zero.

DEX improves AC through its modifier. INT increases mana point for point. Increasing the primary stat can raise both weapon accuracy and damage. A score of 14 or 15 gives a +2 modifier, while 16 gives +3.

## Levels and skills

### When do I level up?

XP is cumulative. Each kill pays its contributors immediately, even if the party later flees. The combat gauge shows progress through the current level. Level 10 is the cap. Additional XP earns no further points.

| Level | Total XP | To next level | Skill points earned |
| --- | --- | --- | --- |
| 1 | 0 | 100 | 1 |
| 2 | 100 | 200 | 2 |
| 3 | 300 | 300 | 3 |
| 4 | 600 | 400 | 4 |
| 5 | 1000 | 500 | 5 |
| 6 | 1500 | 600 | 6 |
| 7 | 2100 | 700 | 7 |
| 8 | 2800 | 800 | 8 |
| 9 | 3600 | 900 | 9 |
| 10 | 4500 | Max | 10 |

### How do skill paths and refunds work?

Each rank costs one point. Select rank I of **Martial training** (Fighter, +1 STR), **Arcane study** (Mage, +1 INT) or **Agility** (Rogue, +1 DEX) to begin. Rank II is optional. A selected rank changes colour.

Choose one side for steps 1 and 2. At step 3 you may stay or cross once. Step 4 follows your step 3 side. You can take only one skill per step. For example, a Fighter can follow Heavy blows → Sword drill → Fortitude → Iron wall.

The tables give rank I bonuses. **Rank II adds one more unit** to that skill, even if rank I granted several. The displayed rank II value already includes rank I. Outside combat, tap a selected rank to refund it. Remove dependent ranks first. Bonuses from different skills add together.

#### Fighter

| Step | Vanguard | Guardian |
| --- | --- | --- |
| 1 | Heavy blows (+1 weapon damage) | Endurance (+4 max HP) |
| 2 | Sword drill (+1 to hit) | Guard stance (+1 AC) |
| 3 | Might (+2 STR) | Fortitude (+2 CON) |
| 4 | Twin blades (+3 damage with two weapons) | Iron wall (+2 AC) |

#### Mage

| Step | Evocation | Mysticism |
| --- | --- | --- |
| 1 | Kindle (+2 spell damage) | Runesight (+2 to learn scrolls) |
| 2 | Focus (+1 to hit) | Ward (+1 AC) |
| 3 | Clarity (+2 INT) | Vitality (+5 max HP) |
| 4 | Overchannel (+4 spell damage) | Arcane veil (+2 AC) |

#### Rogue

| Step | Ambush | Survival |
| --- | --- | --- |
| 1 | Cheap shot (+2 weapon damage vs full HP) | Sidestep (+1 AC) |
| 2 | Keen eye (+1 to hit) | Herbalism (+3 HP per healing potion) |
| 3 | Finesse (+2 DEX) | Hardy (+5 max HP) |
| 4 | Backstab (+4 weapon damage vs full HP) | Evasion (+2 AC) |

Rogues can also learn **Lockpicking** after Agility. It adds 20 percentage points at rank I or 40 total at rank II. It costs points from the same pool but does not force a branch choice. Herbalism also benefits healing scrolls. Opening damage applies whenever the current target is at full HP, including a fresh creature in the same group.


## Travel and locations

### What stays the same when I return to a map?

Choose a **Seed** from 1 to 32 under **Wrench → Settings → World map**. One seed determines all three chapters. Select any chapter freely outside combat. With the same seed and settings, geography, locations, names, tower offerings, dungeon layouts and dungeon groups repeat. Weather, wandering encounters, chest contents and rewards use fresh rolls when generated.

### How many locations should I expect per chapter?

These are the ranges across all 32 seeds for fresh maps with default settings. The window size in Settings does not affect world size.

| Map feature | Chapter 1 | Chapter 2 | Chapter 3 |
| --- | ---: | ---: | ---: |
| World dimensions | 12 × 16 | 21 × 24 | 21 × 24 |
| Total hexes | 192 | 504 | 504 |
| Regions | 1 | 6 | 6 |
| Starting site | Village | Town | Town |
| Villages | 1 | 6–8 | 6–8 |
| Cities | 0 | 6 | 6 |
| Mage towers | 1 | 6 | 6 |
| Towns | 2–3 | 6–9 | 7–8 |
| Farms | 1–3 | 7–14 | 8–15 |
| Caves | 4 | 14–20 | 14–19 |
| Ruins | 4 | 14–20 | 15–20 |
| **Caves and ruins combined** | **8** | **34** | **34** |
| **Total locations** | **13–15** | **68–74** | **69–76** |

Chapter 1 is a single beginner region. Wandering and dungeon encounters use only creatures worth up to 25 XP each, the value of a Wolf. The starting village offers free rest and basic supplies.

Chapter 3 uses Chapter 2’s size and location rules. Forests and plains have patchy snow, mountains are fully snow-covered and water is frozen. Ice follows normal water crossing rules. There are no swamps or deserts, so caves occur only in mountains.

Chapters 2 and 3 each have two rows of three 84-hex regions. Each region has one city and one mage tower. The first town remains the starting point. Every second town becomes a village, so the counts differ by at most one. Older saves retain any previously entered dungeons, even if this puts the map above the new total.

Changing seed or chapter starts the party in a village in Chapter 1 or a town in Chapters 2 and 3. Even if Debug disables towns, the later chapters retain a starting town. The current visit ends, but visited land, cleared encounters, chests and dungeon progress stay separate for each seed and chapter. Export saves your current position and progress. Saves from before the smaller Chapter 1 map retain party data and later chapters. The old Chapter 1 map progress resets because the hexes have changed.

### How do I move the view without moving the party?

Drag with a finger or mouse. The view stops at the world boundary. **Find party** brings your position back into view. The map follows the party near an edge whenever there is more terrain to show. Dragging alone never triggers encounters.

**Wrench → Settings → Map window** shows the current window and chapter dimensions. The desktop default is 7 columns and 12 rows, with the same page width as the other tabs. Portrait phones fit the space below the controls. The Columns and Rows fields show the fitted dimensions. Editing either switches to a fixed window and preserves the other dimension. Choose **Reset map size** to return to the default. This changes only the visible area. World size, encounters, site density and progress stay the same.

### How do I save an image of the whole map?

On Map, choose **Export PNG**. The image includes every hex of the current chapter, even outside the visible window, with the current markers, colours and movement outlines. The filename includes the seed and chapter. The image contains no controls and does not replace a game save.

### Which hexes can I reach?

- On **Map**, tap outlined land within range. Default range is one hex. Any previously visited land hex on this map is also available for fast travel. Grey hexes are unexplored. You see one hex beyond movement range, normally two hexes. Sight follows straight water crossings. Unlimited movement reveals the whole map.
- Revealed terrain stays visible even if movement range decreases. Only hexes you have visited unlock fast travel. Export saves visibility separately by seed and chapter.
- All world travel happens on **Map**. Water cannot be selected. If water borders you, select the first land hex straight across it.
- With an extended range, the main map allows land within that hex distance. Straight crossings over adjacent water count land steps and skip water. Unlimited range applies to the main map.
- Entering a location, wandering encounter or chest from Map opens Action. Tapping the current location again can reopen Action. Changing tabs alone does not move you or roll another encounter.

### What can I do at each site?

| Site | Eligible terrain | Activity |
| --- | --- | --- |
| Village | Plains in Chapter 1, any land later | Buy basic supplies, sell items and rest for free. |
| City | Plains | Read the arrival text, buy or sell, rest for free. |
| Town | Any land | Read local lore and trade. Free rest is available in Chapters 2 and 3. |
| Farm | Plains, Mountain | Buy local food for healing outside combat. |
| Mage tower | Forest, Swamp, Mountain | Buy a signature scroll and potions or imbue gear. |
| Cave | Mountain, Desert | Explore a single floor of winding passages, enemies and chests. |
| Ruin | Any land | Explore a ruined structure with the same dungeon rules. |
| Open land | Plains, Forest, Swamp, Desert, Mountain | Risk a wandering group, find a chest or get a quiet travel description. |

The same town name keeps its description wherever it appears. Farm produce, ruin and cave sayings are tied to the map and hex. Weather and quiet travel stories have no mechanical effect.

### How often will I meet a wandering monster?

An existing closed chest takes priority. Otherwise, eligible land gets a monster check, **30%** by default. The game picks a creature from the terrain’s bestiary entries and rolls its group size. On a quiet visit, a separate **10%** chest check applies if the hex has never had a chest. On fresh open land the default outcomes are therefore 30% fight, 7% chest and 63% quiet travel.

Victory marks the hex cleared. By default another visit can still generate a group. Enable **Skip checks on cleared hexes** to suppress those future monster rolls. It does not suppress treasure. Fleeing or finding the area quiet does not mark it cleared.

## Combat

### What happens in a turn?

Use the **Pack** tab to inspect any member’s inventory without spending a turn. Tap the current location tab to return.

The party always acts first. The Action panel shows all three slots and their HP. Level, XP, mana, combat stats and quick slots follow the acting member. Inspecting a different party sheet cannot change the turn order. **Target HP** is the current creature’s health, while the count includes all survivors.

| Action | Result |
| --- | --- |
| Attack | Roll against the first enemy’s AC. A hit deals weapon damage to that creature. Excess weapon damage is lost. |
| Quick slot | Spend a turn using a potion, scroll or learned spell. Damage magic hits automatically. Chain damage can spill into later enemies. |
| Pass | Spend this member’s turn without attacking or using an item. The party stays in combat. |
| Flee | Withdraw the entire party. By default the enemy gets one opportunity attack against a random member with positive HP. Debug can disable it. |

Every living, rolled member acts once in slot order. After the last member acts, the surviving enemy group makes one attack against a random living member. A new round then starts at the first eligible slot. Killing the last enemy prevents retaliation. Downed and unrolled members are skipped.

In a dungeon, stepping onto a live monster with a ready character locks movement immediately. Outdoors the lock begins after your first turn if combat continues. While locked, you cannot move, switch maps, reroll, change archetype or difficulty, respec, equip gear or change quick slots. You can inspect other tabs. Return to Action to finish or flee.

### How do hit rolls and difficulty work?

On Normal, a d20 plus the attack bonus must meet or exceed the defender’s AC. Natural 1 misses and natural 20 hits. A natural 20 does ordinary damage. Difficulty scales the probability of a hit, using a fractional roll at the boundary if necessary.

| Difficulty | Player weapon chance | Enemy chance | Example if both normally hit 60% |
| --- | --- | --- | --- |
| Easy | ×1.10 | ×0.90 | 66% / 54% |
| Normal | ×1.00 | ×1.00 | 60% / 60% |
| Hard | ×0.90 | ×1.05 | 54% / 63% |

Hit chances stay between 5% and 95%. Difficulty does not scale damage, spell accuracy, learning, chest checks or rewards.

### How much do I earn? What if I lose?

Each creature’s XP is shared equally by members who damaged that individual, including in earlier rounds. Leftover whole points go in first-hit order. For example, two contributors to a 25 XP wolf get 13 and 12 XP. A member who only passed, missed, healed or used a buff gets zero. Each new creature starts a fresh list. A chain spell can earn credit on several targets. **Victory** grants two bronze per point of XP represented by the group at the start of that fight. Three rats give 15 XP and 30 bronze (0.030 gold). No coins are paid for a retreat or defeat. A dungeon retry pays victory coins for the survivors in that retry.

Outside Hardcore, battle continues until every eligible member falls. Defeat preserves progress. Fast travel to the village or a visited town or city in Chapters 2 and 3 and choose **Rest** to clear wounds and mana expenditure. Rest costs nothing. In Hardcore a single death resets the party. Temporary bonuses end on victory, escape or defeat.

## Caves and ruins

### How do I explore a floor?

Each cave or ruin has one floor. Caves have irregular rock passages and crystal pockets. Ruins have stone chambers, columns and connecting halls. Chapter 3 uses a winter palette. The seed, chapter and hex fix the layout, entrance, monster groups and chest squares. Chest contents roll when the party first steps onto the chest square.

| Chapter | Floor size | Monsters in total | Chests |
| --- | --- | --- | --- |
| 1 | 6 × 4 or 7 × 5 | 2–3 | 1–2 |
| 2 and 3 | 6 × 4 to 10 × 7 | 2–6 | 1–3 |

Larger floors have more encounters. The smallest floors have one chest and the two largest sizes have two or three. Previously entered floors from older saves retain their original layouts and progress.

The floor shape is visible from the start. Ink outlines mark passage walls. Dotted lines divide the floor into squares. Distant squares conceal their contents until scouted. You need rolled stats and positive HP to move.

| Mark | Meaning |
| --- | --- |
| Fighter with drawn sword | Party position. A small badge shows any foe or chest on the same square. |
| Green outline | Reachable destination |
| Arch | Entrance |
| Footprints | Walked floor |
| Red creature drawing | Living monster group |
| Skull and crossbones | Defeated group |
| Closed, open or smashed chest | Unlooted, opened or forced chest |

Under **Wrench → Settings → Movement**, cave and ruin movement and vision share a range of 1–12 squares, default 2. Count steps along connected floor squares, never diagonally or through walls. Fast travel lets the party start from any previously walked safe square. A living monster blocks movement beyond its square but can be seen before combat.

Squares you scout stay revealed, even if you lower the range. Only walked squares extend travel. Crossing empty ground marks it explored. Land on a monster to fight or on a chest to interact with it. You can leave between encounters and return to your saved position.

### Which groups can appear?

Encounter sites are ranked by walking distance from the entrance. The nearest sites use group A, the furthest uses C and the remaining sites use B. A two-group floor skips B. You may fight them in any order. The nearest group can have two creatures if the chapter limit allows it. All others are single creatures.

Chapter 1 caves draw from bats or rats (A), goblins or bats (B) and wolves or goblins (C). Ruins use rats or crows (A), goblins or rats (B) and wolves or goblins (C).

Chapters 2 and 3 use these groups, with winter names in Chapter 3.

| Group | Cave | Ruin |
| --- | --- | --- |
| A | Cave bat or Rat pack | Rat pack or Goblin |
| B | Goblin or Giant spider | Skeleton or Giant spider |
| C | Cave troll or Orc raider | Stone golem or Orc raider |

If you flee or fall, you retreat to the square you came from. Killed creatures stay dead, but surviving creatures recover full HP. Step back onto the swords to retry.

### What counts as clearing a dungeon?

Defeat every group. The site turns grey and awards one extra item exactly once. There is a one-in-three chance of a relic. Otherwise the reward comes from ordinary city stock. You can return to collect any missed chests. After clearing and looting, leaving closes the site to further runs on that map.

## Treasure chests

### How do I open each chest?

In a cave with multiple chests, one randomly placed chest is always locked, even at 100% unlocked in Debug. For all other chests, 40% are unlocked by default. Of the locked chests, 65% are ironbound and 35% are runed. This gives the following overall odds.

| Chest | Default frequency | Lockpick modifier | Force DC |
| --- | --- | --- | --- |
| Oak chest | 40% | Opens freely | — |
| Ironbound chest | 39% | None | 17 |
| Runed coffer | 21% | −10 percentage points | 22 |

**Pick lock** requires equipped Lockpicks. Roll d100 at or below the base chance (25%) plus Rogue training minus the coffer penalty, capped at 1–100%. A rank II Rogue has a 65% chance on iron and 55% on runed with default settings. The tools are reusable.

**Force lid** requires positive HP. Roll a d20 plus one weapon damage roll, including ordinary damage bonuses, against the force DC. A natural 20 always works. The full-HP opening bonus does not apply. Success destroys one item.

Each method gets one attempt per visit. After a failed pick you can still force the lid. Leave the hex or dungeon square and return for another attempt. The same closed chest remains. A looted chest cannot refill.

### What is inside?

Each chest contains **41–160 bronze** and two items. Items come from ordinary city stock and may be identical. In dungeon chests, the first item has a 20% chance to be enchanted equipment instead. Forcing it keeps all coins and the first item. Outdoor chests never contain relics. Tower-exclusive scrolls never appear in chests. If an item will not fit, it waits until the pack has room.

## Inventory and trade

### How does money work?

The game accounts in bronze and displays three decimal places. **1 gold = 10 silver = 1,000 bronze**. One silver is 100 bronze. Thus 1.203 gold is one gold, two silver and three bronze. The price tables below use decimal gold.

### How do inventory and equipment interact?

- There are **12 pack slots**. Equipped items remain in the pack. A single item cannot fill two equipment slots.
- Equip one helm or hood, one body item, one weapon per hand and one tool. To move a weapon between hands, unequip it first.
- The right-hand weapon supplies your attack die. With only the left hand equipped, use its die. Empty hands deal 1d3 before modifiers.
- Two weapons grant +1 damage plus any dual-wield skill. You still roll one attack. Equipped relic bonuses from either hand apply.
- Identical foods, potions and physical scrolls stack to five. Purchases fill a partial stack before taking an empty slot. Equipment and tools take one slot each.
- The four quick slots point to items or learned spells. They do not create extra storage. When the last physical copy is spent or sold, its quick slots clear unless the spell is learned.

### How do I give an item to someone else?

On Inventory, tap the giver’s slot, select an item, then tap another active member under **Give to**. For a stack, choose **One** or **Entire stack** first. A full pack can still accept matching items up to five per stack. A transfer that cannot fit in full is disabled.

Equipped gear automatically comes off the giver and arrives unequipped with its imbue intact. Giving away the last consumable clears its quick slots unless the giver knows the spell. Learned spells stay with their owner. Transfers are unavailable during combat.

### How do I use farm food?

At a farm, select a party member and buy the local food. Each farm sells one product based on its description, such as goat cheese, applewood ham or rye bread. A serving restores 3–8 HP and costs 0.004 gold per HP. Farms offer no rest or resale.

Outside combat, select food in **Inventory** and tap a party member under **Use on**. With one member, tap **Eat**. At full HP you keep the food. Food stacks to five, can be transferred and cannot go in quick slots. Potion bonuses do not apply.

### How do I buy or sell?

Tap a member’s slot button directly at the village, a town market, a city or a mage tower. Empty slots are disabled. This also selects that character on Party and Inventory. Purchases use the shared purse and go into the selected pack.

Each settlement type has five layouts. The seed fixes the starting village name and layout. The chapter, seed and hex determine other settlement layouts. The 32 village names are listed in seed order in `villages` in places.json.

| Settlement | Shops | Stock |
| --- | --- | --- |
| Village | 2–3 | Dagger, Hand axe, Short sword, Ash wand, Iron helm, Leather armour, Minor healing and Healing potion |
| Town | 4–5 | Two weapons, headgear, body armour or clothing, Healing potion, one other potion and two scrolls |
| City | 6–8 | Full city catalogue split across the local shops |

Food shops add their own stock. The inn and gate are separate from the shop count. Villages are open and unwalled. Towns have a main gate and defensive walls. In one layout a mountain ridge protects the north, with a single gate at the southern bridge. Hover over an icon or press and hold it to see its name. Tap to visit. The general store opens first.

| Icon | Business | Goods or service |
| --- | --- | --- |
| Hammer | Blacksmith | Weapons, plus armour where there is no armourer |
| Shield | Armourer | Headgear and body armour |
| Sack | General store | Healing potion, tools where stocked and any potions without a separate apothecary |
| Flask | Apothecary | Other local potions |
| Loaf | Bakery | Two baked foods in villages, three in towns, all nine in cities |
| Apple | Greengrocer | Three local foods |
| Wand | Magic shop | The town’s two scrolls or the city’s damage scrolls |
| Book | Library | City stat-boosting scrolls |
| Bed | Inn | Free party rest except in Chapter 1 towns. Rest at the village there. |
| Gate | Gate | Return to the world map from towns and cities. |
| Double chevron | Village road | Tap the road north of the fountain to return to the world map. |

Shop food works like farm food. To change what bakers can sell, set `"bakery": true` on the relevant entries in `farmFood` in places.json. Greengrocers sell items without this flag.

At any settlement market, choose **Buy** or **Sell**. The market groups items by category. Each press trades one copy. Merchants pay half the base price rounded down to whole bronze. Unequip gear first. You can sell relics and signature scrolls to settlement merchants, but they never stock them. Learned spells cannot be sold.

At a mage tower, the resident sells one signature scroll and four potions. The shop shows your balance and carried quantity. Buying needs gold and either space in a matching stack or a free pack slot. Purchases cannot go into the waiting loot queue.

### Which potions are always at a tower?

Every mage sells a Healing potion (12 HP, 0.085 gold) and a Mana potion (8 mana, 0.090 gold), plus two choices from the other city potions. A Mana potion restores up to the missing amount. Use it from Inventory or a quick slot. Full mana blocks consumption. The city buys Mana potions for 0.045 gold but only towers stock them.

### How do I imbue an item?

At the tower, tap the intended member’s button, then select a weapon, helm or body item by pack slot, then press **Imbue** beside the desired effect. This spends shared gold immediately. Each item can take one permanent imbue, including a relic. There is no replacement or removal service. The bonus applies only while equipped, stacks across different items and adds nothing to the resale price.

Each mage offers two or three of these nine effects. The mage’s `potions` and `imbues` lists in [places.json](places.json) keep those choices consistent across visits.

| Bonus | Gold |
| --- | --- |
| +1 STR | 0.200 |
| +1 CON | 0.180 |
| +1 DEX | 0.220 |
| +1 INT | 0.200 |
| +3 maximum HP | 0.200 |
| +3 maximum mana | 0.180 |
| +1 AC | 0.290 |
| +1 weapon attack roll | 0.270 |
| +1 weapon damage | 0.250 |

## Equipment catalogue

### What does the City sell?

The following table covers ordinary equipment. [Potions and scrolls](#magic-and-consumables) are listed separately. Armour bonuses are totals for the item.

| Item | Type | Base effect | Buy | Sell |
| --- | --- | --- | --- | --- |
| Lockpicks | tool | Pick locks | 0.090 | 0.045 |
| Longsword | weapon | 1d8 damage | 0.440 | 0.220 |
| Hand axe | weapon | 1d6 damage | 0.230 | 0.115 |
| War hammer | weapon | 1d10 damage | 0.520 | 0.260 |
| Ash wand | weapon | 1d8 damage | 0.260 | 0.130 |
| Crystal dagger | weapon | 1d6 damage | 0.360 | 0.180 |
| Short sword | weapon | 1d6 damage | 0.300 | 0.150 |
| Dagger | weapon | 1d4 damage | 0.120 | 0.060 |
| Throwing knife | weapon | 1d4 damage | 0.090 | 0.045 |
| Iron helm | helm | +1 AC · +2 HP | 0.220 | 0.110 |
| Silk hood | helm | +0 AC · +3 HP | 0.110 | 0.055 |
| Shadow hood | helm | +1 AC · +0 HP | 0.170 | 0.085 |
| Chain mail | body | +4 AC · +3 HP | 0.650 | 0.325 |
| Arcane robes | body | +2 AC · +4 HP | 0.410 | 0.205 |
| Leather armour | body | +3 AC · +1 HP | 0.370 | 0.185 |

### Which items are exclusive to dungeon completion?

| Relic | Type | Equipped effect | Sell |
| --- | --- | --- | --- |
| Emberbrand | weapon | 1d8 · +2 damage | 0.450 |
| Moonfang | weapon | 1d6 · +1 damage · +2 DEX | 0.400 |
| Starfall wand | weapon | 1d8 · +1 damage · +2 INT | 0.430 |
| Titan hammer | weapon | 1d10 · +2 STR | 0.490 |
| Warden helm | helm | +2 AC · +2 HP · +2 CON | 0.350 |
| Oracle hood | helm | +1 AC · +3 HP · +2 INT | 0.325 |
| Dragon mail | body | +6 AC · +4 HP | 0.600 |
| Mistweave | body | +4 AC · +2 HP · +2 DEX | 0.525 |

## Magic and consumables

### How do I use an item or learn a spell?

Select food or a potion in Inventory and tap a member under **Use on** to apply one serving or dose directly. The owner keeps the rest of the stack. The recipient’s healing skills apply to potions. Full HP, full mana or an equal or stronger active bonus disables the corresponding choice. **Give to** transfers the item without using it.

Select a potion or scroll in Inventory for its details. Use healing and stat effects outside combat from Inventory or a quick slot. Assign damage spells before a fight. To change a quick slot, tap it, then select an available item, spell or Empty.

Any archetype can cast a physical scroll once for no mana. Only a Mage can select **Learn**. Roll d20 plus learning bonuses against the base DC. Success adds the spell to the permanent spellbook. Either outcome consumes one scroll. A known spell cannot be learned twice.

A learned spell in a quick slot takes priority over spare scrolls of the same name. It costs mana, even when you carry another copy. The displayed learning threshold reflects skill bonuses. The mana cost always uses the original DC. Rest at the village or a town or city in later chapters to refill mana.

### Can effects stack?

Different attributes can be boosted together. Only the strongest active temporary bonus for each stat counts. An equal or weaker dose is blocked. A stronger dose replaces the old bonus. Effects last through one encounter. Healing removes wounds up to maximum HP. Full health blocks healing. Damage spells add spell skill bonuses once per cast. A chain passes remaining damage down the group until spent.

### What are the city consumables?

All effects and learning DCs below are before skill bonuses. Mana applies only to learned spells. The first seven rows are potions. The others are scrolls.

| Potion or scroll | Base effect | Learn DC | Mana | Buy | Sell |
| --- | --- | --- | --- | --- | --- |
| Minor healing | Heal 5 HP | — | — | 0.040 | 0.020 |
| Healing potion | Heal 12 HP | — | — | 0.085 | 0.042 |
| Greater healing | Heal 24 HP | — | — | 0.150 | 0.075 |
| Might potion | +2 STR | — | — | 0.050 | 0.025 |
| Ironbark potion | +2 CON | — | — | 0.050 | 0.025 |
| Haste potion | +2 DEX | — | — | 0.060 | 0.030 |
| Insight potion | +2 INT | — | — | 0.060 | 0.030 |
| Arc spark | 1d4+3 damage | 6 | 2 | 0.070 | 0.035 |
| Frost lance | 2d6+2 damage | 9 | 3 | 0.130 | 0.065 |
| Chain lightning | 3d4+2 damage (chain) | 13 | 4 | 0.210 | 0.105 |
| Meteor | 4d6+3 damage | 16 | 4 | 0.300 | 0.150 |
| Stone skin | +3 CON | 7 | 2 | 0.120 | 0.060 |
| Wind step | +3 DEX | 9 | 3 | 0.150 | 0.075 |
| Clear mind | +4 INT | 12 | 3 | 0.180 | 0.090 |
| Titan grip | +4 STR | 14 | 4 | 0.220 | 0.110 |

## Tower scrolls

### Where can I buy each signature spell?

Each mage has one exclusive scroll. Each region has one tower. The seed column identifies the starting region in Chapter 1. Other regions have their own assigned mages. The table uses the shipped [places.json](places.json) assignments.

| Mage | Chapter 1 starting seed | Signature scroll | Base effect | DC | Mana | Buy | Sell |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ilyra Cinder | 17 | Ember Drake | 3d6+4 damage | 13 | 4 | 0.250 | 0.125 |
| Orren Glass | 14, 28 | Mirror Dance | +4 DEX | 11 | 3 | 0.200 | 0.100 |
| Vessa Rime | 8 | Winter Rose | 2d8+4 damage | 12 | 3 | 0.225 | 0.112 |
| Tobin Rook | 32 | Rook Swarm | 2d6+2 damage (chain) | 10 | 3 | 0.190 | 0.095 |
| Neris Vale | 23 | Rising Spring | Heal 16 HP | 9 | 3 | 0.165 | 0.082 |
| Aldus Venn | 7 | Inkwell Sight | +5 INT | 14 | 4 | 0.245 | 0.122 |
| Mira Bellweather | 5, 29 | Storm Peal | 4d6+1 damage (chain) | 17 | 5 | 0.330 | 0.165 |
| Corvin Dusk | 13 | Grave Chorus | 3d6+2 damage (chain) | 14 | 4 | 0.265 | 0.132 |
| Elowen Briar | 1 | Oakblood | +4 CON | 12 | 3 | 0.220 | 0.110 |
| Jasper Quill | 18 | Living Script | 1d8+5 damage | 8 | 2 | 0.140 | 0.070 |
| Sable Vey | 20 | Shadow Stitch | 2d4+7 damage | 11 | 3 | 0.210 | 0.105 |
| Fenrick Moss | 10, 30 | Knit Bone | Heal 28 HP | 14 | 4 | 0.260 | 0.130 |
| Thalia Wren | 11 | Call of the Pack | 3d4+4 damage (chain) | 12 | 3 | 0.235 | 0.117 |
| Bram Flint | 9 | Basalt Hide | +6 CON | 16 | 4 | 0.300 | 0.150 |
| Ysra Moonveil | 21 | Nightmare | 2d12+3 damage | 15 | 4 | 0.280 | 0.140 |
| Perrin Brass | 2, 25 | Golden Elixir | Heal 20 HP | 10 | 3 | 0.190 | 0.095 |
| Maelis Thorn | 4, 19 | Chalk Ward | +5 CON | 14 | 4 | 0.250 | 0.125 |
| Silas Greyhour | 3 | Borrowed Time | +6 DEX | 17 | 5 | 0.315 | 0.157 |
| Anwen Starling | 26, 31 | Starlight Thread | Heal 24 HP | 13 | 4 | 0.235 | 0.117 |
| Dorian Pike | 16 | Imp Ambush | 3d4+3 damage | 10 | 3 | 0.185 | 0.092 |
| Liora Finch | 15, 24 | Gale Stride | +5 DEX | 14 | 4 | 0.255 | 0.127 |
| Caspar Knot | 27 | Rift Blade | 4d8+2 damage | 17 | 5 | 0.325 | 0.162 |
| Runa Ashmark | 12, 22 | Singing Steel | +5 STR | 15 | 4 | 0.285 | 0.142 |
| Edrin Lark | 6 | Perfect Recall | +6 INT | 16 | 4 | 0.300 | 0.150 |

## Bestiary

### What can I encounter on open land?

Chapter 3 gives each creature a winter name in combat and the Bestiary. A Snow Wolf has the same stats and rewards as a Wolf.

Group size is the number encountered. All other numbers are per creature on Normal. Attack is the bonus on its d20 roll. Damage is what one successful hit deals. A creature can also appear in a dungeon outside its outdoor habitat.

| Creature | Group | AC | HP | Attack | Damage | XP | Outdoor terrain |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Rat pack | 1–5 | 10 | 2 | +2 | 1 | 5 | Plains, Forest, Swamp |
| Crows | 1–5 | 12 | 1 | +2 | 1 | 5 | Plains, Forest, Mountain |
| Cave bat | 1–3 | 13 | 3 | +2 | 1d2 | 10 | Mountain, Desert |
| Bog slime | 1 | 8 | 9 | +2 | 1d4 | 15 | Swamp |
| Goblin | 1–2 | 12 | 6 | +2 | 1d4 | 20 | Forest, Mountain, Swamp |
| Wolf | 1–2 | 13 | 8 | +2 | 1d4+1 | 25 | Forest, Plains, Mountain |
| Skeleton | 1–3 | 13 | 9 | +2 | 1d6 | 30 | Desert, Swamp |
| Giant spider | 1 | 14 | 12 | +2 | 1d6+1 | 45 | Forest, Swamp |
| Orc raider | 1–2 | 14 | 16 | +3 | 1d8+1 | 60 | Plains, Desert, Mountain |
| Stone golem | 1 | 17 | 25 | +4 | 2d4+1 | 110 | Mountain, Desert |
| Cave troll | 1 | 15 | 38 | +5 | 2d6+2 | 160 | Mountain |
| Fire drake | 1 | 18 | 52 | +6 | 2d8+3 | 250 | Desert, Mountain |

## Settings and Debug

### What do the wrench tab controls change?

| Setting | Default | Effect |
| --- | --- | --- |
| Difficulty | Normal | Easy, Normal or Hard. See [combat](#combat) for hit chances. |
| Hardcore | Off | Switching this on or off resets the party and world. |
| Seed | 1 | 1–32. Sets the world for all three chapters. |
| Remove fog of war | Off | Shows the whole world map without marking hexes visited or changing movement. Turn it off to see only terrain revealed by travel. |
| Map window | Device default | 4–14 columns and 5–18 rows. |
| Cave and ruin movement & vision | 2 | 1–12 squares along open paths. Independent of world movement. |
| Maximum hexes per move | 1 | 0 for unlimited main-map range, otherwise 1–12. Water stays inaccessible. |

### Debug

| Setting | Default | Effect |
| --- | --- | --- |
| Keep party across reloads | Off | Saves the roster snapshot described above. |
| Encounter chance | 30% | 0–100%. Applies to eligible open land on a new visit. |
| Skip checks on cleared hexes | Off | Prevents repeat wandering groups after outdoor victories. |
| Free monster attack when fleeing | On | Turn off for a safe retreat. |
| Chest on quiet land | 10% | 0–100%. Does not affect dungeon chests. |
| Unlocked chest | 40% | 0–100%. Applies to new chests except the guaranteed lock in multi-chest caves. |
| Base lockpick chance | 25% | 1–100% before training and penalties. |
| Town | 2–3, 100% | Minimum and maximum each 0–6, before converting half the towns to villages in Chapters 2 and 3. |
| Farm | 1–4, 100% | Minimum and maximum each 0–6, subject to available land and the combined site limit. |
| Mage tower | 1 | Guaranteed in every region. |

Location chances are rolled once per region using the seed and chapter. They apply to the entire category. Six slots are shared among towers, towns and farms. The tower and towns have priority. The generator tries to reach at least four combined sites with farms when allowed. Terrain and configured limits can reduce that number.

Select **Apply locations** outside combat to regenerate the extra sites and return to the starting settlement. Minimum counts cannot exceed maximums. Changing site settings can move locations relative to previously explored hexes. Export first if you wish to preserve the old configuration.

## Customisation and troubleshooting

### Which files should I edit?

| File | Contents |
| --- | --- |
| [places.json](places.json) | City and town names and descriptions, map assignments, farm produce and matching food (pair entries in `farmLore` and `farmFood` by position), tower residents and scrolls, cave and ruin naming lists and sayings. |
| [Archetype guide](archetypes/README.md) | Format and import instructions for [Fighter](archetypes/fighter.json), [Mage](archetypes/mage.json) and [Rogue](archetypes/rogue.json). |
| [index.html](index.html) | Page layout, Rules, embedded offline definitions, XP and monster data in the `balance` JSON block. |
| [party.js](party.js) | Roster, party slots, active member, turn order, snapshot fields and party save validation. |
| [game.js](game.js) | Stat generation limits, game state, validation, save files and browser storage. |
| [skills.js](skills.js) and [combat.js](combat.js) | Skill connections, derived attributes, weapon dice, armour, difficulty, combat and rewards. |
| [trade.js](trade.js) | Prices in bronze, ordinary goods, relics, spell use and inventory. |
| [map.js](map.js), [travel.js](travel.js) and [exploration.js](exploration.js) | World generation, movement, wandering checks, extra locations and treasure. |
| [dungeons.js](dungeons.js) and [places.js](places.js) | Floor layouts and groups, location configuration validation, names and flavour selection. |
| [monsters.js](monsters.js) and [style.css](style.css) | Monster artwork and presentation. |

### Why did my JSON edits not appear?

When opened directly from disk, the game starts with embedded defaults. Use **Party → Import** to load an edited `places.json` by itself, or select one or more archetype JSON files together. Import again after further edits. On a hosted page the game fetches `places.json` on load, with built-in data as a fallback.

Imported archetypes use the separate local storage key `mini-dnd.archetypes.v1`. A places file imported from disk can persist as `mini-dnd.places.v1`. On a hosted page an imported places file applies for that session. Keep the files themselves if local storage is blocked.

### What can I safely customise?

Use distinct stat priorities and no more than 12 starting items. Dungeon relics and signature scrolls are excluded from starter gear. New ordinary weapon names default to 1d6. Unrecognised armour defaults to +1 AC and 0 HP. A matching archetype name replaces its definition. Updating the active archetype can reset rolls and gear.

Keep one city and six distinct town slots per regional assignment in the places file. Town slots follow hex order. Assign each ruin type to one lore class, supply sayings for each cave descriptor, and keep signature scroll names unique. Renaming a spell referenced by a character can prevent loading. Back up saves and matching configuration files together.

### Why was a save rejected or moved to Map 1?

Check that you selected a game export, loaded the required archetype and kept compatible item names, spell definitions, skill paths and stat priorities. The importer recognises some older saves, including base totals of 42–47 and older skill layouts. It can return obsolete skill allocations as unspent points. Legacy maps outside 1–32 move the character to Map 1 and discard unsupported map records. Keep the original export before converting it.

### Why is a control unavailable?

Check for an active fight first. Then check HP, mana, a missing stat roll, remaining gold, stack space, equipped items and skill prerequisites. A physical healing item needs wounds, a damage spell needs a target and a locked chest allows only one attempt per method on a visit. At zero HP outside Hardcore, use the main map to return to the village or a town or city in later chapters and rest.
