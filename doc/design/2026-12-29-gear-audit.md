# The gear, by use, limit and entry (29 December 2026)

The owner, 29 December: "It would also be nice to take a pass through the gear as well -- they should each have some use
in the game, and some rules or limitations that govern them (which should be spelled out and readable in the
encyclopedia)." Rows OR-13536 and OR-9862.

The tables below are written by `bun scripts/census/gear-audit.ts --write` from the catalog, the rules and the book as
it is set. Run it again after any change to the gear.

## As the pass found it

Of the 77 kinds in `gear.json`:

- **38 had a use** a player can act on, each with at least one limit in the rules. 39 had none.
- **18 had an entry that named a use,** and 14 of those named a limit too.
- **20 had a use their entry never told:** the rope, the crowbar, the pole, the chalk, the lamp, the lantern, the map,
  the spyglass, the waterskin, the ratsbane, the packs and the mule among them. A torch said only "You are torchlit for
  1 hour", and nothing of a flame or of its being spent.

All 41 consumables had a use, and their entries said it. No entry said that the thing is spent, or which ones serve only
in a fight.

The census of the pipeline (`scripts/census/item-pipeline.ts`) had counted 46 kinds of gear as usable. It reads a word
of code as a kind wherever it stands, so a thing of a story's own called a box, a chain, a lock, a hammer or a quill
counted as a use for the kind. The audit counts only a need, a holding or a spending of the kind.

<!-- written by scripts/census/gear-audit.ts --write; do not edit below -->

| | kinds | a use | a limit | kept for no use, with why | no use | the entry says both |
|---|---:|---:|---:|---:|---:|---:|
| gear | 77 | 38 | 38 | 0 | 39 | 0 |
| consumables | 41 | 41 | 41 | 0 | 0 | 0 |
| arms | 1 | 1 | 1 | 0 | 0 | 0 |
| armour | 0 | 0 | 0 | 0 | 0 | 0 |

## Gear

| Kind | What a player does with it | What limits it | What does it | Come by | What its entry says |
|---|---|---|---|---|---|
| Alms bowl `alms_bowl` | **nothing** | nothing | nothing | loot (basic) | nothing |
| Backpack `backpack` | Its bearer carries 6 more before the weight slows them. | A second adds nothing. | the catalog's carries; Burden.capacity | scenes/orsino-world; scenes/general-stores; loot (negligible); 1 story file | nothing |
| Bag of Holding `bag_of_holding` | Its bearer carries 20 more before the weight slows them. | A second adds nothing. | the catalog's carries; Burden.capacity | loot (grand) | nothing |
| Barrel `barrel` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (negligible); 1 story file | nothing |
| Bedroll `bedroll` | **nothing** | nothing | nothing | the chandler, furrier; scenes/orsino-world; loot (basic) | nothing |
| Bell `bell` | Some tales want one. | Nothing else does. | adventures/tallow/creatures.kyr, adventures/tallow/quests.kyr, kits/raider-hold/hobs/folk.kyr | scenes/orsino-world; works/abbey; wild/chains; wild/picayunes; 9 more tables; loot (basic); 26 story files | nothing |
| Blanket `blanket` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (basic); 4 story files | nothing |
| Boots `boots` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; town/village; loot (basic); 3 story files | nothing |
| Box `box` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/wilds; town/troubles; 4 story files | nothing |
| Bracers `bracers` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; town/village; loot (negligible) | nothing |
| Caltrops `caltrops` | Used: One enemy gains slow for 3 turns (a Dexterity save against 13 avoids it). | Only in a fight. Spent in one use. | the catalog's use (Apply slow to enemy for 3 turns unless reflex save against (13)) | scenes/orsino-world; loot (basic) | Used: One enemy gains slow for 3 turns (a Dexterity save against 13 avoids it). |
| Candle `candle` | Lit, it gives light and a flame for 2 hours.<br>Some things want one: ‘Pack wax and rag round the bell-clappers’. | Then it is spent. Put out early, what is left is lost.<br>It is spent there. | the catalog's use (Apply candlelit to self for 2 hours.); belongings.kyr's light_item<br>situations/bound-howe/situation.kyr | the chandler; scenes/orsino-world; scenes/general-stores; scenes/occupations; scenes/wilds; 9 more tables; loot (basic); 13 story files | Used: You are candlelit for 2 hours. |
| Canvas `canvas` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (basic, minor) | nothing |
| Chain `chain` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; tables/spells.generated; deep/waterworks; 2 more tables; loot (negligible); 11 story files | nothing |
| Chalk `chalk` | Some things want one: ‘Write the company's names in the Roll, in chalk’. | It is kept. | generation/town/notice.kyrt, situations/arcology/halls.kyr | the chandler; scenes/orsino-world; scenes/general-stores; deep/barrow; deep/singing; 3 more tables; loot (basic); 4 story files | nothing |
| Climber's harness `climbing_harness` | Enough for climbing wherever that is asked, with +2 to the check.<br>Serves wherever a coil of rope is asked for.<br>Some things want one: ‘Sling the bailiff clear’. | It needs no training. It helps only while worn.<br>It is kept.<br>It is kept. | the catalog's aids; PartyCapabilities.aid, Checks.bonus<br>the catalog's serves; passages.kyr's meets<br>generation/deep/rooms.kyrt | deep/mint; deep/rooms; loot (basic); 4 story files | Used for climbing: whoever carries it can do what needs it, and does a little better at its checks (+2), trained or not.<br>Serves for rope, where a way or a change asks for it. |
| Cloak `cloak` | Worn, −1 cold per blow. | In the pack it does nothing. | the catalog's modifiers; Items.expose | scenes/orsino-world; scenes/general-stores; tables/spells.generated; town/village; loot (negligible); 5 story files | −1 cold per blow. |
| Cloak pin `cloak_pin` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; deep/barrow; loot (basic, negligible); 1 story file | nothing |
| Coil of rope `rope` | Some climbs and shafts ask for one.<br>Some things want one: ‘Make fast the robbers' line and haul through’. | It is kept.<br>It is kept. | generation/deep/deep.json, generation/deep/mechanisms.kyrt, generation/deep/singing.json<br>generation/town/below.kyrt, generation/wild/meetings.kyrt, situations/bound-howe/situation.kyr | the chandler, salter, furrier; scenes/traffic; scenes/orsino-world; scenes/outfit; scenes/wilds; 20 more tables; loot (basic, minor); 67 story files | nothing |
| Crowbar `crowbar` | With it you can pry at a thing.<br>One stair asks for one.<br>Some things want one: ‘Break the padlock with a crowbar’. | Once to each, never in the dark.<br>It is kept.<br>It is kept. | probing.kyr's needs(prying, crowbar)<br>generation/town/outskirts-deep.kyrt<br>generation/deep/history.kyrt, generation/deep/mechanisms.kyrt, generation/deep/rooms.kyrt | the chandler, smith; scenes/orsino-world; scenes/occupations; works/galleries; works/roadstation; 14 more tables; loot (basic, negligible); 34 story files | nothing |
| Dead man's map `dead_mans_map` | **nothing** | nothing | nothing | loot (basic); 1 story file | nothing |
| Dice `dice` | **nothing** | nothing | nothing | scenes/orsino-world; formulas.generated; tables/spells.generated; loot (basic, negligible) | nothing |
| Doublet `doublet` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (negligible) | nothing |
| Firewood `firewood` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (basic); 1 story file | nothing |
| Fish hook `fish_hook` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (basic) | nothing |
| Fishing net `fishing_net` | Used: One enemy is entangled for 3 turns (a Dexterity save against 13 avoids it). | Only in a fight. Spent in one use. | the catalog's use (Apply entangled to enemy for 3 turns unless reflex save against (13)) | scenes/orsino-world; scenes/general-stores; scenes/held; wild/chains; loot (negligible) | Used: One enemy is entangled for 3 turns (a Dexterity save against 13 avoids it). |
| Flask `flask` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (basic); 1 story file | nothing |
| Flask of lamp oil `lamp_oil` | Burns 6 hours in a lamp or a lantern.<br>Some things want one: ‘Pour lamp oil into the basin and light it’. | Then it is spent. By itself it lights nothing.<br>It is spent there. | the catalog's use (Apply lamplit to self for 6 hours.); belongings.kyr's light_lamp<br>generation/town/notice.kyrt, generation/town/undertown.kyrt, situations/bound-howe/situation.kyr | the chandler, smith; scenes/general-stores; scenes/outfit; wild/meetings; deep/mint; 9 more tables; loot (basic); 19 story files | Used: You are lamplit for 6 hours. |
| Flint and steel `flint_and_steel` | Strikes the flame that a thing to be lit wants. | It gives no light. | the catalog's serves; passages.kyr's meets | scenes/orsino-world; scenes/general-stores; deep/deep; loot (basic) | Serves for flame, where a way or a change asks for it. |
| Gloves `gloves` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (basic) | nothing |
| Gown `gown` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (negligible) | nothing |
| Hammer `hammer` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; scenes/held; tables/spells.generated; 2 more tables; loot (basic, minor); 3 story files | nothing |
| Holy symbol `holy_symbol` | Helps one trained in rites of the dead (+2 to the check). | The untrained gain nothing. | the catalog's tool; PartyCapabilities.tool, Checks.bonus | scenes/orsino-world; deep/singing; loot (negligible, minor) | A tool of rites of the dead: one trained in it does better at its checks (+2); it lends one who is not nothing. |
| Hose `hose` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (basic); 1 story file | nothing |
| Iron cell key `cell_key` | One door asks for one. | It is kept. | situations/unquiet-tower/situation.kyr | town/undertown; loot (basic); 5 story files | nothing |
| Iron spikes `iron_spikes` | Enough for climbing wherever that is asked, with +2 to the check.<br>Some things want one: ‘Spike the door shut’. | It needs no training. It is no rope.<br>It is kept. | the catalog's aids; PartyCapabilities.aid, Checks.bonus<br>generation/deep/rooms.kyrt, situations/bound-howe/crisis.kyr, situations/bound-howe/situation.kyr | the chandler, smith; scenes/orsino-world; scenes/general-stores; deep/mint; deep/deep; 1 more tables; loot (basic); 6 story files | Used for climbing: whoever carries it can do what needs it, and does a little better at its checks (+2), trained or not. |
| Ladder `ladder` | Enough for climbing wherever that is asked, with +2 to the check. | It needs no training. It is no rope. | the catalog's aids; PartyCapabilities.aid, Checks.bonus | scenes/orsino-world; scenes/general-stores; works/watchtower; works/great_watchtower; 2 more tables; loot (negligible, minor); 47 story files | Used for climbing: whoever carries it can do what needs it, and does a little better at its checks (+2), trained or not. |
| Lamp `lamp` | Filled and lit, it gives light and a flame for 6 hours. | Each filling spends a flask of lamp oil, and without one it is dark. | the catalog's fuel; belongings.kyr's light_lamp | scenes/orsino-world; scenes/general-stores; scenes/held; works/roadstation; 5 more tables; loot (negligible); 29 story files | nothing |
| Lantern `lantern` | Filled and lit, it gives light and a flame for 6 hours.<br>Some tales want one. | Each filling spends a flask of lamp oil, and without one it is dark.<br>Nothing else does. | the catalog's fuel; belongings.kyr's light_lamp<br>adventures/lowlight/aims.scene, adventures/lowlight/masks.kyr, adventures/stillhours/night.scene | the chandler, smith; scenes/orsino-world; scenes/held; tables/places; deep/mint; 8 more tables; loot (negligible); 37 story files | nothing |
| Lock `lock` | **nothing** | nothing | nothing | scenes/travellers; scenes/orsino-world; scenes/general-stores; wild/chains; 2 more tables; loot (negligible, minor); 2 story files | nothing |
| Manacles `manacles` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (basic, negligible) | nothing |
| Map of the district `map` | Carried, it shows the places and the ways of the land you are in. | It shows no other. | the catalog's charts; HexView | town/letters; loot (negligible); 12 story files | nothing |
| Mathematical rubbing `mathematical_rubbing` | Some tales want one. | Nothing else does. | goings-on/theemptyseat/expedition.kyr | scenes/mathematical-traces; loot (negligible); 4 story files | nothing |
| Mirror `mirror` | **nothing** | nothing | nothing | scenes/orsino-world; tables/spells.generated; loot (negligible); 4 story files | nothing |
| Musical instrument `musical_instrument` | Helps one trained in performance (+2 to the check). | The untrained gain nothing. | the catalog's tool; PartyCapabilities.tool, Checks.bonus | scenes/orsino-world; loot (negligible, minor) | A tool of performance: one trained in it does better at its checks (+2); it lends one who is not nothing. |
| Needle and thread `needle_and_thread` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (basic) | nothing |
| Pack mule `pack_mule` | Its bearer carries 30 more before the weight slows them. | A second adds nothing. | the catalog's carries; Burden.capacity | the chandler | nothing |
| Piton `piton` | Enough for climbing wherever that is asked, with +2 to the check.<br>Serves wherever an iron spike is asked for.<br>Some tales want one. | It needs no training. It is no rope.<br>It is kept.<br>Nothing else does. | the catalog's aids; PartyCapabilities.aid, Checks.bonus<br>the catalog's serves; passages.kyr's meets<br>adventures/muster/gauntlet.kyr | scenes/orsino-world; scenes/general-stores; deep/mint; deep/deep; loot (basic); 3 story files | Used for climbing: whoever carries it can do what needs it, and does a little better at its checks (+2), trained or not.<br>Serves for iron spikes, where a way or a change asks for it. |
| Pot `pot` | A ration cooked in it lasts the company 4 hours longer. | A second adds nothing. | needs.kyr's meal, care.kyr's rest_meal | scenes/common-names; scenes/orsino-world; scenes/general-stores; tables/places; loot (negligible); 9 story files | Serves for cooking, where a way or a change asks for it. |
| Pouch `pouch` | Its bearer carries 1 more before the weight slows them. | A second adds nothing. | the catalog's carries; Burden.capacity | scenes/orsino-world; scenes/general-stores; loot (basic, negligible); 1 story file | nothing |
| Quill `quill` | **nothing** | nothing | nothing | scenes/orsino-world; loot (basic, negligible); 17 story files | nothing |
| Quiver `quiver` | **nothing** | nothing | nothing | scenes/orsino-world; loot (negligible) | nothing |
| Robe `robe` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (negligible) | nothing |
| Rope of Climbing `rope_of_climbing` | Serves wherever a coil of rope is asked for. | It is kept. | the catalog's serves; passages.kyr's meets | scenes/held; loot (major) | Serves for rope, where a way or a change asks for it. |
| Sack `sack` | Its bearer carries 4 more before the weight slows them. | A second adds nothing. | the catalog's carries; Burden.capacity | the chandler; scenes/orsino-world; scenes/general-stores; town/undertown; loot (basic); 2 story files | nothing |
| Sack of sand `sandbag` | **nothing** | nothing | nothing | loot (basic) | nothing |
| Satchel `satchel` | Its bearer carries 2 more before the weight slows them. | A second adds nothing. | the catalog's carries; Burden.capacity | scenes/orsino-world; scenes/general-stores; loot (negligible); 3 story files | nothing |
| Scrollcase `scrollcase` | Some tales want one. | Nothing else does. | goings-on/iscoed-gate/situation.kyr, goings-on/rierdan-scales/situation.kyr | scenes/orsino-world; loot (basic); 2 story files | nothing |
| Shoes `shoes` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; town/village; loot (basic) | nothing |
| Shovel `shovel` | Enough for digging wherever that is asked, with +2 to the check.<br>Some things want one: ‘Dig through the fall’. | It needs no training.<br>It is kept. | the catalog's aids; PartyCapabilities.aid, Checks.bonus<br>generation/works/galleries.kyrt, situations/bound-howe/situation.kyr | the smith, woodwright; scenes/orsino-world; scenes/general-stores; scenes/held; works/galleries; 3 more tables; loot (negligible); 5 story files | Used for digging: whoever carries it can do what needs it, and does a little better at its checks (+2), trained or not. |
| Signal whistle `signal_whistle` | **nothing** | nothing | nothing | scenes/orsino-world; deep/rooms; loot (basic, negligible); 2 story files | nothing |
| Skillet `skillet` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (basic) | nothing |
| Soap `soap` | **nothing** | nothing | nothing | scenes/orsino-world; loot (basic) | nothing |
| Spellbook `spellbook` | Helps one trained in lore (+2 to the check). | The untrained gain nothing. | the catalog's tool; PartyCapabilities.tool, Checks.bonus | scenes/orsino-world; loot (minor) | A tool of lore: one trained in it does better at its checks (+2); it lends one who is not nothing. |
| Spyglass `spyglass` | From a height you have climbed, it shows what lies past the edge of sight. | Not in foggy, misty, stormy, snowy or rainy weather. | RegionSights.lines | the chandler; scenes/traffic; scenes/tracts; loot (minor); 3 story files | nothing |
| Ten-foot pole `pole` | With it you can prod a thing.<br>Some things want one: ‘Brace the leaning props with a pole and wedge them hard’. | Once to each, never in the dark.<br>It is kept. | probing.kyr's needs(prodding, pole)<br>situations/bound-howe/crisis.kyr, situations/bound-howe/situation.kyr | the chandler, smith, woodwright; scenes/orsino-world; scenes/occupations; scenes/snares; scenes/held; 2 more tables; loot (basic); 12 story files | nothing |
| Tent `tent` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (negligible); 2 story files | nothing |
| Thieves' tools `thieves_tools` | Helps one trained in lockwork and trapwork (+2 to the check). | The untrained gain nothing. | the catalog's tool; PartyCapabilities.tool, Checks.bonus | scenes/orsino-world; loot (minor) | A tool of lockwork and trapwork: one trained in it does better at its checks (+2); it lends one who is not nothing. |
| Torch `torch` | Lit, it gives light and a flame for 1 hour.<br>Some things want one: ‘Put a torch to the webs’. | Then it is spent. Put out early, what is left is lost.<br>It is kept. | the catalog's use (Apply torchlit to self for 1 hour.); belongings.kyr's light_item<br>generation/works/great_watchtower.kyrt, situations/brood-hollow/situation.kyr | the chandler, smith, salter, woodwright; scenes/traffic; scenes/orsino-world; scenes/wilds; scenes/held; 3 more tables; loot (basic); 9 story files | Used: You are torchlit for 1 hour. |
| Tunic `tunic` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (basic) | nothing |
| Twine `twine` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/general-stores; loot (basic) | nothing |
| Twist of ratsbane `ratsbane` | Some things want one: ‘Lay ratsbane at the rats' hole in the cellar’. | It is spent there. | generation/town/undertown.kyrt | the chandler, herbwife; town/undertown; loot (basic); 1 story file | nothing |
| Vellum `vellum` | **nothing** | nothing | nothing | scenes/orsino-world; loot (negligible) | nothing |
| Waterskin `waterskin` | Some things want one: ‘Tie wet cloth over your mouths and go through’. | It is kept. | situations/arcology/tiers.kyr | the chandler; scenes/orsino-world; loot (basic); 1 story file | nothing |
| Whetstone `whetstone` | **nothing** | nothing | nothing | scenes/orsino-world; scenes/occupations; deep/deep; loot (basic) | nothing |
| Wind chime `wind_chime` | **nothing** | nothing | nothing | scenes/orsino-world; loot (negligible) | nothing |
| Yoke `yoke` | **nothing** | nothing | nothing | the woodwright; scenes/general-stores; loot (negligible); 1 story file | nothing |

## Consumables

| Kind | What a player does with it | What limits it | What does it | Come by | What its entry says |
|---|---|---|---|---|---|
| Alchemist's Fire `alchemist_fire` | Used: 1d6 (1–6) fire damage to one enemy (may leave whoever it hurts burning: a Constitution save against 15 avoids it). | Only in a fight. Spent in one use. | the catalog's use (Deal (1d6) fire damage to enemy) | scenes/orsino-world; loot (negligible, minor) | Used: 1d6 (1–6) fire damage to one enemy (may leave whoever it hurts burning: a Constitution save against 15 avoids it). |
| Ale `ale` | Used: Heal one ally for 3d4 (3–12). | Spent in one use. | the catalog's use (Heal (3d4) health to ally) | scenes/orsino-world; scenes/general-stores; loot (basic) | Used: Heal one ally for 3d4 (3–12). |
| Antidote `antidote` | Used: End poisoned on one ally; end poison on that ally. | Spent in one use. | the catalog's use (Remove poisoned from ally. Remove poison from ally) | the herbwife; town/undertown; loot (basic, minor) | Used: End poisoned on one ally; end poison on that ally. |
| Bandages `bandages` | Helps one trained in mending (+2 to the check).<br>Used: Heal one ally for 1d4 + 1 (2–5).<br>Some things want one: ‘Tie wet cloth over your mouths and go through’. | The untrained gain nothing.<br>Spent in one use.<br>It is kept. | the catalog's tool; PartyCapabilities.tool, Checks.bonus<br>the catalog's use (Heal (1d4 + 1) health to ally)<br>situations/arcology/tiers.kyr | the chandler, herbwife; scenes/traffic; wild/meetings; deep/mint; loot (basic); 7 story files | A tool of mending: one trained in it does better at its checks (+2); it lends one who is not nothing.<br>Used: Heal one ally for 1d4 + 1 (2–5). |
| Betony `betony` | Used: Heal one ally for 1d4 + 1 (2–5); end bleeding on that ally. | Spent in one use. | the catalog's use (Heal (1d4+1) health to ally. Remove bleed from ally) | wild/meetings; loot (negligible) | Used: Heal one ally for 1d4 + 1 (2–5); end bleeding on that ally. |
| Bread and cheese `bread_and_cheese` | Eaten, it is the company's meal for a day, and no ration is spent. | Spent in one use. | the catalog's food; belongings.kyr's eat_item | town/below; 1 story file | Used: Heal one ally for 1d4 (1–4). |
| Cloudberry `cloudberry` | Used: Heal one ally for 1d4 + 1 (2–5). | Spent in one use. | the catalog's use (Heal (1d4+1) health to ally) | scenes/orsino-world; loot (minor); 1 story file | Used: Heal one ally for 1d4 + 1 (2–5). |
| Comfrey `comfrey` | Used: Heal one ally for 2d4 (2–8); end bleeding on that ally. | Spent in one use. | the catalog's use (Heal (2d4) health to ally. Remove bleed from ally) | scenes/orsino-world; loot (minor); 1 story file | Used: Heal one ally for 2d4 (2–8); end bleeding on that ally. |
| Dandelion `dandelion` | Used: Heal one ally for 1d3 (1–3); end poison on that ally. | Spent in one use. | the catalog's use (Heal (1d3) health to ally. Remove poison from ally) | scenes/orsino-world; loot (negligible) | Used: Heal one ally for 1d3 (1–3); end poison on that ally. |
| Draught of Ironskin `draught_of_ironskin` | Used: Ironskin, at no cost. | Only in a fight. Spent in one use. | the catalog's use (Cast ironskin on ally) | loot (minor) | Used: Ironskin, at no cost. |
| Elixir of Agility `elixir_of_agility` | Used: One ally gains cat's grace for 6 turns. | Spent in one use. | the catalog's use (Apply grace to ally for 6 turns) | loot (minor) | Used: One ally gains cat's grace for 6 turns. |
| Elixir of Constitution `elixir_of_constitution` | Used: One ally gains bear's endurance for 6 turns. | Spent in one use. | the catalog's use (Apply endurance to ally for 6 turns) | loot (minor) | Used: One ally gains bear's endurance for 6 turns. |
| Elixir of Mind `elixir_of_mind` | Used: One ally gains fox's cunning for 6 turns. | Spent in one use. | the catalog's use (Apply cunning to ally for 6 turns) | loot (minor) | Used: One ally gains fox's cunning for 6 turns. |
| Elixir of Strength `elixir_of_strength` | Used: One ally gains bull's strength for 3 turns. | Spent in one use. | the catalog's use (Apply strength to ally for 3 turns) | scenes/orsino-world; loot (minor) | Used: One ally gains bull's strength for 3 turns. |
| Elixir of Wisdom `elixir_of_wisdom` | Used: One ally gains owl's wisdom for 6 turns. | Spent in one use. | the catalog's use (Apply wisdom to ally for 6 turns) | loot (minor) | Used: One ally gains owl's wisdom for 6 turns. |
| Feverwort `feverwort` | Used: Heal one ally for 1d6 (1–6).<br>Some tales want one. | Spent in one use.<br>Nothing else does. | the catalog's use (Heal (1d6) health to ally)<br>goings-on/circus/endings.kyr | loot (basic); 4 story files | Used: Heal one ally for 1d6 (1–6). |
| Fireproof salve `fireproof_salve` | Used: One ally is fireproof for 10 turns. | Spent in one use. | the catalog's use (Apply fireproof to ally for 10 turns) | town/undertown; loot (basic) | Used: One ally is fireproof for 10 turns. |
| First Aid Kit `first_aid_kit` | Helps one trained in mending (+2 to the check).<br>Used: Heal one ally for 1d4 + 1 (2–5); end bleeding on that ally. | The untrained gain nothing.<br>Spent in one use. | the catalog's tool; PartyCapabilities.tool, Checks.bonus<br>the catalog's use (Heal (1d4+1) health to ally. Remove bleed from ally) | scenes/orsino-world; loot (negligible, minor) | A tool of mending: one trained in it does better at its checks (+2); it lends one who is not nothing.<br>Used: Heal one ally for 1d4 + 1 (2–5); end bleeding on that ally. |
| Flask of Oil `oil_flask` | Used: One enemy is oiled for 3 turns (a Dexterity save against 25 avoids it). | Only in a fight. Spent in one use. | the catalog's use (Apply oiled to enemy for 3 turns unless reflex save against (25)) | deep/mint; deep/deep; loot (negligible, minor); 3 story files | Used: One enemy is oiled for 3 turns (a Dexterity save against 25 avoids it). |
| Foxglove `foxglove` | Used: Heal one ally for 1d4 + 2 (3–6); end poison on that ally; end fatigued on that ally; end weakened on that ally. | Spent in one use. | the catalog's use (Heal (1d4+2) health to ally. Remove poison from ally. Remove fatigue from ally. Remove weakened from ally) | scenes/orsino-world; loot (minor); 1 story file | Used: Heal one ally for 1d4 + 2 (3–6); end poison on that ally; end fatigued on that ally; end weakened on that ally. |
| Goodberry `goodberry_consumable` | Used: Heal one ally for 1d4 + 1 (2–5). | Spent in one use. | the catalog's use (Heal (1d4+1) health to ally) | scenes/orsino-world; loot (negligible) | Used: Heal one ally for 1d4 + 1 (2–5). |
| Healing herbs `herbs` | Used: Heal one ally for 1d6 (1–6).<br>Some things want one: ‘Have your herbs steeped for a draught’. | Spent in one use.<br>It is spent there. | the catalog's use (Heal (1d6) health to ally)<br>generation/town/below.kyrt, generation/town/woods.kyrt | the herbwife; scenes/traffic; scenes/shops; scenes/orsino-world; scenes/occupations; 6 more tables; loot (basic); 5 story files | Used: Heal one ally for 1d6 (1–6). |
| Heather `heather` | Used: Heal one ally for 1d3 + 1 (2–4); end fatigued on that ally. | Spent in one use. | the catalog's use (Heal (1d3+1) health to ally. Remove fatigue from ally) | scenes/orsino-world; loot (minor); 1 story file | Used: Heal one ally for 1d3 + 1 (2–4); end fatigued on that ally. |
| Herb poultice `herb_poultice` | Used: Heal one ally for 1d6 + 1 (2–7). | Spent in one use. | the catalog's use (Heal (1d6 + 1) health to ally) | loot (negligible) | Used: Heal one ally for 1d6 + 1 (2–7). |
| Holy water `holy_water` | Used: 1d6 (1–6) radiant damage to one enemy (may leave whoever it hurts blinded: a Dexterity save against 15 avoids it). | Only in a fight. Spent in one use. | the catalog's use (Deal (1d6) radiant damage to enemy) | scenes/orsino-world; scenes/occupations; loot (negligible); 3 story files | Used: 1d6 (1–6) radiant damage to one enemy (may leave whoever it hurts blinded: a Dexterity save against 15 avoids it). |
| Kingsfoil `kingsfoil` | Used: Heal one ally for 2d4 + 2 (4–10); end poison on that ally.<br>Some tales want one. | Spent in one use.<br>Nothing else does. | the catalog's use (Heal (2d4+2) health to ally. Remove poison from ally)<br>goings-on/circus/endings.kyr | scenes/orsino-world; loot (minor); 4 story files | Used: Heal one ally for 2d4 + 2 (4–10); end poison on that ally. |
| Major Potion of Healing `major_healing_potion` | Used: Heal one ally for 4d4 + 4 (8–20). | Spent in one use. | the catalog's use (Heal (4d4+4) health to ally) | scenes/orsino-world; deep/mint; town/chest; loot (minor, major) | Used: Heal one ally for 4d4 + 4 (8–20). |
| Minor Potion of Healing `minor_healing_potion` | Used: Heal one ally for 2d4 + 2 (4–10).<br>Some things want one: ‘Give the keeper a draught for the fever’. | Spent in one use.<br>It is spent there. | the catalog's use (Heal (2d4+2) health to ally)<br>situations/fellowship/situation.kyr | scenes/orsino-world; deep/deep; town/undertown; town/woods; loot (basic, minor); 3 story files | Used: Heal one ally for 2d4 + 2 (4–10). |
| Oil firebomb `oil_firebomb` | Used: 1d6 (1–6) fire damage to one enemy (a Dexterity save against 11 avoids it; may leave whoever it hurts burning: a Constitution save against 15 avoids it).<br>Some things want one: ‘Throw an oil firebomb into the nest’. | Only in a fight. Spent in one use.<br>It is spent there. | the catalog's use (Deal (1d6) fire damage to enemy unless dexterity save against (11))<br>generation/town/undertown.kyrt | the chandler; town/undertown; loot (basic) | Used: 1d6 (1–6) fire damage to one enemy (a Dexterity save against 11 avoids it; may leave whoever it hurts burning: a Constitution save against 15 avoids it). |
| Physic of Actaea `physic_of_actaea` | Used: Heal one ally for 3d4 + 3 (6–15). | Spent in one use. | the catalog's use (Heal (3d4+3) health to ally) | loot (minor) | Used: Heal one ally for 3d4 + 3 (6–15). |
| Potion of Barkskin `potion_of_barkskin` | Used: Barkskin, at no cost. | Only in a fight. Spent in one use. | the catalog's use (Cast barkskin on ally) | scenes/orsino-world; loot (major) | Used: Barkskin, at no cost. |
| Potion of Flying `potion_of_flying` | Used: You gain on the high ground for 10 turns. | Spent in one use. | the catalog's use (Apply high_ground to self for 10 turns) | deep/mint; deep/mint-hunts; deep/mint-bonds; loot (grand) | Used: You gain on the high ground for 10 turns. |
| Potion of Glibness `potion_of_glibness` | Used: One ally gains eagle's splendor for 6 turns. | Spent in one use. | the catalog's use (Apply splendor to ally for 6 turns) | loot (minor) | Used: One ally gains eagle's splendor for 6 turns. |
| Potion of Healing `healing_potion` | Used: Heal one ally for 3d4 + 3 (6–15). | Spent in one use. | the catalog's use (Heal (3d4+3) health to ally) | scenes/orsino-world; deep/mint; deep/deep; loot (negligible, minor); 2 story files | Used: Heal one ally for 3d4 + 3 (6–15). |
| Potion of Polymorph `potion_of_polymorph` | Used: Polymorph, at no cost. | Only in a fight. Spent in one use. | the catalog's use (Cast polymorph on enemy) | loot (major) | Used: Polymorph, at no cost. |
| Prepared yarrow poultice `yarrow_poultice` | Used: End bleeding on one ally; heal that ally for 1d3 (1–3). | Spent in one use. | the catalog's use (Remove bleeding from ally. Heal (1d3) health to ally) | the herbwife; town/woods; loot (basic) | Used: End bleeding on one ally; heal that ally for 1d3 (1–3). |
| Rashers of Bacon `rashers` | Used: Heal one ally for 1d3 (1–3). | Spent in one use. | the catalog's use (Heal (1d3) health to ally) | scenes/orsino-world; loot (negligible) | Used: Heal one ally for 1d3 (1–3). |
| Vial of Venom `poison_vial` | Used: One ally is poisoning blade for 3 turns. | Spent in one use. | the catalog's use (Apply poisoning_blade to ally for 3 turns) | nothing | Used: One ally is poisoning blade for 3 turns. |
| Vinegar `vinegar` | Used: Heal one ally for 1d4 (1–4). | Spent in one use. | the catalog's use (Heal (1d4) health to ally) | scenes/orsino-world; loot (basic, negligible) | Used: Heal one ally for 1d4 (1–4). |
| Willow bark `willow_bark` | Used: Heal one ally for 1d6 (1–6). | Spent in one use. | the catalog's use (Heal (1d6) health to ally) | loot (basic); 1 story file | Used: Heal one ally for 1d6 (1–6). |
| Wine `wine` | Used: Heal one ally for 2d4 (2–8). | Spent in one use. | the catalog's use (Heal (2d4) health to ally) | scenes/orsino-world; scenes/general-stores; history/arts; loot (negligible) | Used: Heal one ally for 2d4 (2–8). |

## Arms

| Kind | What a player does with it | What limits it | What does it | Come by | What its entry says |
|---|---|---|---|---|---|
| handaxe `handaxe` | Some tales want one. | Nothing else does. | adventures/haywad/folk.kyr, adventures/haywad/site.scene | the woodwright; scenes/orsino-world; scenes/held; loot (negligible); 2 story files | nothing |

## Armour

| Kind | What a player does with it | What limits it | What does it | Come by | What its entry says |
|---|---|---|---|---|---|
