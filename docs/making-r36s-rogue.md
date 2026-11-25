# R36S Rogue: what it needs from the font

Trimmed on 2026-11-25 from a Perplexity-prepared design document for a
game with the working title *R36S Rogue* (turn-based, permadeath,
procedurally generated roguelike; monospaced, monocolour glyphs used as
tiles). The game's own design (simulation, rules, architecture,
persistence, themes, colours, factions, render order) belongs in the
game's repository. This file keeps only what the **font** has to provide.

## Decisions

- **Plane 15 private use** (U+F0000 to U+FFFFD) holds the game glyphs, apart
  from R3i6nos Mono's Plane 16 registry (decided 2026-11-25). Every glyph
  keeps a stable ID as its name; the ID is permanent, the code point is
  assigned by the build.
- **Block layout approved 2026-11-25**, one 256-point block per class. Within
  a block, glyphs take code points in the order of the inventory below; once
  a release ships, a code point is never reassigned. A class that outgrows
  its block takes the next free one (from U+F0A00), recorded here.

| Block | Class | IDs now |
|---|---|---:|
| U+F0000..F00FF | terrain (floors and open terrain) | 32 |
| U+F0100..F01FF | walls and barriers | 30 |
| U+F0200..F02FF | exits and landmarks | 31 |
| U+F0300..F03FF | player and humanoids | 30 |
| U+F0400..F04FF | animals and monsters | 39 |
| U+F0500..F05FF | undead, constructs, elementals | 29 |
| U+F0600..F06FF | items and equipment | 47 |
| U+F0700..F07FF | effects and hazards | 51 |
| U+F0800..F08FF | status marks | 36 |
| U+F0900..F09FF | tile fragments and single-cell tile fallbacks | 40 fallbacks + 48 square-tile fragments + 128 large-tile fragments |

- The font stays one cell per character, no ligatures, no contextual
  substitution. A tile is drawn by the game placing fragment glyphs in
  adjacent cells; the font only supplies the fragments.

## Cell and tile model

Cell 8 x 16 px, advance exactly 8; the ink area and rows are the brief's
metrics (`DESIGN-BRIEF.md`), not the 6 x 12 the source document guessed.
Pixel only, no anti-aliasing, monocolour.

| Tile | Cells (w x h) | Pixels | Use |
|---|---|---|---|
| Cell | 1 x 1 | 8 x 16 | atomic glyph |
| Square | 2 x 1 | 16 x 16 | standard tile (the 24 small tiles) |
| Wide | 4 x 1 | 32 x 16 | |
| Tall | 2 x 2 | 16 x 32 | |
| Large square | 4 x 2 | 32 x 32 | bosses, landmarks (the 16 large tiles) |

The atomic cell is always 8 x 16. A square tile is 16 x 16 (two cells side
by side, left then right) and a large square tile is 32 x 32 (four cells
across, two rows). The source document's "2 x 2 glyph grid" for 16 x 16 and
"four-by-four" for 32 x 32 were wrong and are not used.

Rules for fragments:

- Each fragment is one cell glyph with its own ID; a tile names its
  fragments in reading order (L R for a square tile; TL..TR / BL..BR for a
  large square) and an anchor cell for position,
  collision and targeting.
- Fragments may touch the top and bottom rows to join vertically; they are
  exempt from the "rows 0 and 15 empty" rule only as joining glyphs, and the
  seam test tiles every fragment against its neighbours.
- The combined silhouette stays readable; no unrelated roles in one tile.
- Every tile has a single-cell fallback glyph.
- Never rely on colour alone: shape distinguishes classes.

## Glyph inventory (325 single-cell glyph IDs)

Names only; the shapes are drawn clean-room from the name and the brief.
Core UI and line glyphs in the source are not repeated here: they are met
by Phase 1 (ASCII, box drawing, blocks, arrows) and the UI and status glyph
item. The source's default ASCII characters are the game's fallback theme,
not the font's concern. Faction markers are deferred.

### Floors and open terrain (32)

| ID | Meaning |
|---|---|
| `terrain.void` | Unexplored space |
| `terrain.floor_stone` | Stone floor |
| `terrain.floor_rough` | Rough cave floor |
| `terrain.floor_grass` | Grass |
| `terrain.floor_sand` | Sand |
| `terrain.floor_snow` | Snow |
| `terrain.floor_mud` | Mud |
| `terrain.floor_ash` | Ash |
| `terrain.floor_blood` | Bloodstain |
| `terrain.floor_rune` | Inscribed floor |
| `terrain.floor_grate` | Grate |
| `terrain.floor_mosaic` | Decorative floor |
| `terrain.floor_altar` | Ritual floor |
| `terrain.road` | Road |
| `terrain.bridge` | Bridge |
| `terrain.rubble` | Rubble |
| `terrain.pebbles` | Pebbles |
| `terrain.moss` | Moss |
| `terrain.fungus` | Fungus |
| `terrain.crystal_floor` | Crystal floor |
| `terrain.ice_floor` | Ice |
| `terrain.lava_floor` | Cooled lava |
| `terrain.water_shallow` | Shallow water |
| `terrain.water_deep` | Deep water |
| `terrain.void_rift` | Void hazard |
| `terrain.chasm` | Chasm |
| `terrain.pit` | Pit |
| `terrain.trap_visible` | Visible trap |
| `terrain.trap_hidden` | Hidden trap |
| `terrain.web` | Web |
| `terrain.vine` | Vines |
| `terrain.rubble_wall` | Wall debris |

### Walls and barriers (30)

| ID | Meaning |
|---|---|
| `wall.stone` | Stone wall |
| `wall.brick` | Brick wall |
| `wall.rough` | Cave wall |
| `wall.metal` | Metal wall |
| `wall.wood` | Wooden wall |
| `wall.glass` | Glass wall |
| `wall.crystal` | Crystal wall |
| `wall.ice` | Ice wall |
| `wall.flesh` | Organic wall |
| `wall.bone` | Bone wall |
| `wall.vine` | Overgrown wall |
| `wall.rune` | Enchanted wall |
| `wall.damaged` | Damaged wall |
| `wall.door_closed` | Closed door |
| `wall.door_open` | Open door |
| `wall.door_broken` | Broken door |
| `wall.door_locked` | Locked door |
| `wall.door_secret` | Secret door |
| `wall.gate` | Gate |
| `wall.portcullis` | Portcullis |
| `wall.bars` | Cage bars |
| `wall.fence` | Fence |
| `wall.hedge` | Hedge |
| `wall.invisible` | Invisible barrier |
| `wall.force_field` | Energy barrier |
| `wall.window` | Window |
| `wall.pillar` | Pillar |
| `wall.statue` | Statue |
| `wall.banner` | Banner |
| `wall.torch` | Torch |

### Exits and landmarks (31)

| ID | Meaning |
|---|---|
| `terrain.stairs_down` | Stairs down |
| `terrain.stairs_up` | Stairs up |
| `terrain.ladder_down` | Ladder down |
| `terrain.ladder_up` | Ladder up |
| `terrain.hole` | Hole |
| `terrain.portal` | Portal |
| `terrain.exit` | Exit |
| `terrain.entrance` | Entrance |
| `terrain.shrine` | Shrine |
| `terrain.altar` | Altar |
| `terrain.fountain` | Fountain |
| `terrain.well` | Well |
| `terrain.statue` | Statue |
| `terrain.monolith` | Monolith |
| `terrain.obelisk` | Obelisk |
| `terrain.grave` | Grave |
| `terrain.campfire` | Campfire |
| `terrain.brazier` | Brazier |
| `terrain.sign` | Sign |
| `terrain.lever` | Lever |
| `terrain.button` | Button |
| `terrain.machine` | Machine |
| `terrain.anvil` | Anvil |
| `terrain.workbench` | Workbench |
| `terrain.chest` | Chest |
| `terrain.barrel` | Barrel |
| `terrain.crate` | Crate |
| `terrain.bed` | Bed |
| `terrain.table` | Table |
| `terrain.chair` | Chair |
| `terrain.bookshelf` | Bookshelf |

### Player and humanoids (30)

| ID | Meaning |
|---|---|
| `actor.player` | Player |
| `actor.human` | Human |
| `actor.elf` | Elf |
| `actor.dwarf` | Dwarf |
| `actor.gnome` | Gnome |
| `actor.orc` | Orc |
| `actor.goblin` | Goblin |
| `actor.kobold` | Kobold |
| `actor.troll` | Troll |
| `actor.giant` | Giant |
| `actor.ogre` | Ogre |
| `actor.bandit` | Bandit |
| `actor.knight` | Knight |
| `actor.priest` | Priest |
| `actor.wizard` | Wizard |
| `actor.rogue` | Rogue |
| `actor.cultist` | Cultist |
| `actor.merchant` | Merchant |
| `actor.guard` | Guard |
| `actor.slime_person` | Slime humanoid |
| `actor.insect_person` | Insect humanoid |
| `actor.reptile_person` | Reptilian humanoid |
| `actor.undead_human` | Undead humanoid |
| `actor.ghost` | Ghost |
| `actor.lich` | Lich |
| `actor.demon` | Demon |
| `actor.angel` | Celestial |
| `actor.aberration` | Aberration |
| `actor.shapeshifter` | Disguised humanoid |
| `actor.npc_generic` | Neutral NPC |

### Animals and monsters (39)

| ID | Meaning |
|---|---|
| `actor.rat` | Rat |
| `actor.bat` | Bat |
| `actor.spider` | Spider |
| `actor.centipede` | Centipede |
| `actor.wolf` | Wolf |
| `actor.dog` | Dog |
| `actor.bear` | Bear |
| `actor.boar` | Boar |
| `actor.deer` | Deer |
| `actor.ape` | Ape |
| `actor.lion` | Big cat |
| `actor.tiger` | Big cat |
| `actor.crocodile` | Crocodilian |
| `actor.snake` | Snake |
| `actor.lizard` | Lizard |
| `actor.frog` | Frog |
| `actor.fish` | Fish |
| `actor.crab` | Crab |
| `actor.octopus` | Cephalopod |
| `actor.jellyfish` | Jellyfish |
| `actor.eagle` | Bird of prey |
| `actor.raven` | Corvid |
| `actor.owl` | Owl |
| `actor.bat_swarm` | Swarm |
| `actor.rat_swarm` | Swarm |
| `actor.spider_swarm` | Swarm |
| `actor.horse` | Horse |
| `actor.ox` | Ox |
| `actor.camel` | Camel |
| `actor.mammoth` | Mammoth |
| `actor.wyvern` | Wyvern |
| `actor.dragon` | Dragon |
| `actor.drake` | Lesser dragon |
| `actor.basilisk` | Basilisk |
| `actor.griffin` | Griffin |
| `actor.unicorn` | Unicorn |
| `actor.mimic` | Mimic |
| `actor.beholder` | Eye horror |
| `actor.eldritch` | Cosmic horror |

### Undead, constructs, elementals (29)

| ID | Meaning |
|---|---|
| `actor.skeleton` | Skeleton |
| `actor.zombie` | Zombie |
| `actor.ghoul` | Ghoul |
| `actor.wraith` | Wraith |
| `actor.spectre` | Spectre |
| `actor.vampire` | Vampire |
| `actor.ghast` | Ghast |
| `actor.golem_stone` | Stone golem |
| `actor.golem_iron` | Iron golem |
| `actor.golem_clay` | Clay golem |
| `actor.golem_flesh` | Flesh golem |
| `actor.construct_clockwork` | Clockwork construct |
| `actor.turret` | Turret |
| `actor.elemental_fire` | Fire elemental |
| `actor.elemental_water` | Water elemental |
| `actor.elemental_air` | Air elemental |
| `actor.elemental_earth` | Earth elemental |
| `actor.elemental_lightning` | Lightning elemental |
| `actor.elemental_ice` | Ice elemental |
| `actor.elemental_shadow` | Shadow elemental |
| `actor.elemental_void` | Void elemental |
| `actor.ooze` | Ooze |
| `actor.slime` | Slime |
| `actor.fungus` | Fungus |
| `actor.plant` | Mobile plant |
| `actor.mushroom` | Mushroom creature |
| `actor.imp` | Imp |
| `actor.devil` | Devil |
| `actor.god_avatar` | Divine avatar |

### Items and equipment (47)

| ID | Meaning |
|---|---|
| `item.weapon_sword` | Sword |
| `item.weapon_axe` | Axe |
| `item.weapon_mace` | Mace |
| `item.weapon_spear` | Spear |
| `item.weapon_dagger` | Dagger |
| `item.weapon_staff` | Staff |
| `item.weapon_bow` | Bow |
| `item.weapon_crossbow` | Crossbow |
| `item.weapon_whip` | Whip |
| `item.weapon_hammer` | Hammer |
| `item.weapon_club` | Club |
| `item.weapon_scythe` | Scythe |
| `item.armor_body` | Body armor |
| `item.armor_helm` | Helmet |
| `item.armor_shield` | Shield |
| `item.armor_gloves` | Gloves |
| `item.armor_boots` | Boots |
| `item.armor_cloak` | Cloak |
| `item.armor_robe` | Robe |
| `item.armor_ring` | Ring |
| `item.armor_amulet` | Amulet |
| `item.potion` | Potion |
| `item.scroll` | Scroll |
| `item.wand` | Wand |
| `item.rod` | Rod |
| `item.book` | Book |
| `item.tome` | Tome |
| `item.food` | Food |
| `item.ration` | Ration |
| `item.mushroom` | Mushroom |
| `item.fruit` | Fruit |
| `item.meat` | Meat |
| `item.coin` | Currency |
| `item.gem` | Gem |
| `item.key` | Key |
| `item.lockpick` | Lockpick |
| `item.rope` | Rope |
| `item.torch` | Torch |
| `item.lantern` | Lantern |
| `item.bomb` | Explosive |
| `item.alchemy_vial` | Vial |
| `item.tool` | Tool |
| `item.map` | Map |
| `item.artifact` | Artifact |
| `item.corpse` | Corpse |
| `item.bones` | Bones |
| `item.remains` | Remains |

### Effects and hazards (51)

| ID | Meaning |
|---|---|
| `effect.fire` | Fire |
| `effect.flame_small` | Small flame |
| `effect.smoke` | Smoke |
| `effect.steam` | Steam |
| `effect.ice` | Ice |
| `effect.frost` | Frost |
| `effect.lightning` | Lightning |
| `effect.spark` | Spark |
| `effect.acid` | Acid |
| `effect.poison` | Poison |
| `effect.blood` | Blood |
| `effect.water` | Water |
| `effect.mud` | Mud |
| `effect.sand` | Sand |
| `effect.ash` | Ash |
| `effect.radiance` | Radiance |
| `effect.shadow` | Shadow |
| `effect.void` | Void |
| `effect.magic` | Magic |
| `effect.arcane` | Arcane energy |
| `effect.holy` | Holy energy |
| `effect.unholy` | Unholy energy |
| `effect.fear` | Fear |
| `effect.confusion` | Confusion |
| `effect.sleep` | Sleep |
| `effect.slow` | Slow |
| `effect.haste` | Haste |
| `effect.shield` | Shield |
| `effect.regeneration` | Regeneration |
| `effect.invisibility` | Invisibility |
| `effect.silence` | Silence |
| `effect.web` | Web |
| `effect.explosion` | Explosion |
| `effect.blast` | Blast |
| `effect.arrow` | Arrow |
| `effect.bolt` | Bolt |
| `effect.dart` | Dart |
| `effect.throwing_knife` | Thrown blade |
| `effect.boulder` | Boulder |
| `effect.bullet` | Bullet |
| `effect.laser` | Beam |
| `effect.beam_vertical` | Vertical beam |
| `effect.beam_horizontal` | Horizontal beam |
| `effect.beam_diagonal` | Diagonal beam |
| `effect.orb` | Orb |
| `effect.chain` | Chain |
| `effect.tentacle` | Tentacle |
| `effect.root` | Root |
| `effect.vine` | Vine |
| `effect.portal` | Portal |
| `effect.summon` | Summoning |

### Status effects (36)

| ID | Meaning |
|---|---|
| `status.healthy` | Healthy |
| `status.wounded` | Wounded |
| `status.critical` | Critical |
| `status.dead` | Dead |
| `status.poisoned` | Poisoned |
| `status.burning` | Burning |
| `status.frozen` | Frozen |
| `status.wet` | Wet |
| `status.bleeding` | Bleeding |
| `status.stunned` | Stunned |
| `status.confused` | Confused |
| `status.feared` | Feared |
| `status.charmed` | Charmed |
| `status.asleep` | Asleep |
| `status.blinded` | Blinded |
| `status.deafened` | Deafened |
| `status.silenced` | Silenced |
| `status.invisible` | Invisible |
| `status.shielded` | Shielded |
| `status.hasted` | Hasted |
| `status.slowed` | Slowed |
| `status.levitating` | Levitating |
| `status.entangled` | Entangled |
| `status.cursed` | Cursed |
| `status.blessed` | Blessed |
| `status.radiant` | Radiant |
| `status.corrupted` | Corrupted |
| `status.mutated` | Mutated |
| `status.exhausted` | Exhausted |
| `status.raging` | Raging |
| `status.focused` | Focused |
| `status.hidden` | Hidden |
| `status.detected` | Detected |
| `status.elite` | Elite |
| `status.boss` | Boss |
| `status.unique` | Unique |

### Square tiles, 24 (16 x 16, 2 x 1 cells)

The source gave each a two-row layout; as 2 x 1 tiles each is redrawn as one
left and one right fragment, so the second row of its example is dropped.

| ID | Concept |
|---|---|
| `tile.tree_small` | Small tree |
| `tile.tree_large` | Large tree |
| `tile.bush` | Bush |
| `tile.boulder` | Boulder |
| `tile.statue` | Statue |
| `tile.altar` | Altar |
| `tile.fountain` | Fountain |
| `tile.campfire` | Campfire |
| `tile.chest` | Chest |
| `tile.barrel` | Barrel |
| `tile.bookshelf` | Bookshelf |
| `tile.throne` | Throne |
| `tile.gate_large` | Large gate |
| `tile.portcullis` | Portcullis |
| `tile.waterfall` | Waterfall |
| `tile.lava_pool` | Lava pool |
| `tile.ice_sheet` | Ice sheet |
| `tile.rubble_pile` | Rubble |
| `tile.web_cluster` | Web cluster |
| `tile.mushroom_patch` | Mushrooms |
| `tile.crystal_cluster` | Crystals |
| `tile.bone_pile` | Bones |
| `tile.corpse_human` | Human corpse |
| `tile.corpse_beast` | Beast corpse |

### Large square tiles, 16 (32 x 32, 4 x 2 cells)

| ID | Concept |
|---|---|
| `tile.dragon` | Dragon, drake, or wyrm |
| `tile.titan` | Giant humanoid |
| `tile.lich_throne` | Lich or major boss |
| `tile.eldritch_mass` | Cosmic horror |
| `tile.ancient_machine` | Large construct |
| `tile.great_tree` | World-tree or dungeon tree |
| `tile.portal_major` | Major portal |
| `tile.city_gate` | Settlement entrance |
| `tile.altar_major` | Major ritual site |
| `tile.ship_wreck` | Wrecked vessel |
| `tile.mountain_peak` | Mountain landmark |
| `tile.volcano` | Volcanic landmark |
| `tile.abyss_rift` | Major void hazard |
| `tile.cathedral` | Major structure |
| `tile.camp_large` | Enemy camp |
| `tile.merchant_caravan` | Caravan |

## Launch scope

Must have: basic terrain, walls, doors, stairs and portals; the player,
humanoids, animals, undead and constructs; weapons, armour, potions,
scrolls, coins and food; fire, water, poison, lightning and projectiles;
the core status marks; basic square (16 x 16) terrain and creature tiles.

Deferred: faction symbols, extensive biome flora, complex machinery, 32 x 32
creature sets beyond the 16 large tiles, animated spell effects, weather, settlement furniture,
mod glyph packs.

## Licensing and clean room

All glyphs are original, drawn under `CLAUDE.md` rule one: from these names
and the brief only, never from Brogue, Caves of Qud, Dwarf Fortress, any
tileset or any font. Each batch gets a `provenance/LOG.md` entry and the
maintainer's approval. Do not borrow code, art or data from those games
(Brogue CE is AGPL-3.0). The game's themes, atlas and libraries are its own
repository's licensing.
