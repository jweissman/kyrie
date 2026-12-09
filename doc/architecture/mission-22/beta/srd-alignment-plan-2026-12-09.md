# SRD alignment: a migration program

*9 December 2026. A longer-horizon execution plan for OR-8130, OR-8129, OR-1396, OR-8123 and OR-4010. It reconciles
the SRD adaptation briefing, the spell migration strategy, the proving cases, the generated fidelity census and
manifest, the perk direction, and the owner's request to pick the thread up again. It is an integration sequence,
not a calendar or a commission for a bulk catalog import.*

## Outcome

The aim is an installable fantasy-rules domain in which SRD spells, creatures and feats can be:

1. **entered** from a versioned source without hand-copying executable records;
2. **mapped** to Kyrie's names, conversions and existing Orsino or Kyr material;
3. **compiled** through shared semantics, with unsupported clauses refused rather than ignored;
4. **encountered** in the reference game through a character, creature, item, teacher or placed fight;
5. **proved** at the cheapest layer and then played through the ordinary interface; and
6. **reported honestly** as indexed, approximate, adapted or faithful.

The stopping rule for an individual row remains the proving-slice rule: the player can meet its defining behaviour,
the world can explain it, and its effect on generation or encounter balance is known. Breadth in the source and
manifest does not by itself put breadth into Westernesse.

## Current baseline

### Spells

The spell line has the mature instrument. `scripts/srd-manifest.ts` sees all **605** extracted 3.5 records:

| grade | count | meaning today |
|---|---:|---|
| E0 | 483 | indexed but unmapped |
| E1 | 92 | mapped and castable |
| E2 | 1 | resolution fields pass |
| E3 | 29 | resolution passes and play identity is proved |

Of the E0 records, **205 need no capability the manifest currently calls missing**. They are the first breadth pool,
but still need reviewed family assignments, generated records, truthful wording and adapter proofs. The largest named
capability demands are world effects (50 records), object targets (70), revelation (42), summoning (22),
manifestations (32), persistent areas (21), creation (16), contact (11), transformation (10), dispel (13) and
concentration (26). `effect.world` is a catch-all to split, not a proposed universal callback.

The fidelity census currently maps 122 of 289 catalog spells to the SRD; 47 pass structure, 30 resolution and 39 have
a play-identity proof. The manifest and fidelity census measure different things and both remain.

### Creatures

The source holds **440** SRD monster records. The concordance maps **80** creature identities. Of those, 9 pass the
sampled structure fields, 8 resolution and 3 play identity. Only **2 of 88** placed a1 encounters pass the sampled
creature fields. Sixty-one of those encounters are wholly mappable, so the immediate problem is fidelity of creatures
already met, not a shortage of source monsters.

Creature work has good primitives already: fixed Hit Dice and listed-average HP, fixed attack bonuses and damage,
natural armour, attack routines and riders, typed defenses, poison and disease, spell resistance, ability damage,
and first-class combat events. The generated 440-record creature manifest now makes mapping, grade, capability demand
and placement visible; every canonical buildable body is also selectable through Deem without changing encounter
availability. The absent product work is a reference-fight audit by source stat block and encounter budget.

### Feats and perks

The pinned source's **110** core SRD feats are extracted and generated into one manifest beside all **26** declared
Mercy perks and **10** Orsino traits categorized as feats. Source and local records are selectable through Deem for
authoring and migration; that does not make an E0 source feat available in play. The perk system remains the right
product abstraction: it has prerequisites, tiers, grants, modifiers, rule hooks, sources and a choice at a level.
SRD feats are therefore sources and mappings of perks, not a parallel feat executor or a second advancement track.

The SRD experience award and the sheltered-rest perk question have landed. The remaining product break is OR-8260:
the page's own first-hour walk does not yet take the perk it reaches. Until that route chooses one and later play
reads it, further feat rows are executable catalog work without a complete product proof.

## One ledger contract

All three corpora use four execution grades with the same claims:

| grade | contract |
|---|---|
| E0 — indexed | the source record, identity and demand are visible; it is unavailable |
| E1 — approximate | it runs through owned semantics; primary role, agency, eligibility, economy, counterplay and telling are true; conversions and omissions are explicit |
| E2 — adapted | its defining behaviour is implemented through shared Westernesse semantics and held by family contracts |
| E3 — faithful | measured fields pass and a focused play-identity scenario proves the source identity |

For creatures the compiled unit is a fixed body, attacks, defenses and special procedures. For feats it is a Mercy
perk plus prerequisites and effects. The grades do not imply the three use one runtime IR.

Every record carries source provenance, conversion id, omissions, required capabilities, availability and proof.
Generated baselines are never edited; hand entries override by source identity. Player wording is generated from or
reviewed against executable behaviour, never copied from a clause Kyrie omits.

## The program

### 0. Finish the instruments before widening availability

1. Keep the 605-record spell manifest and fidelity ledger current in `check:fast`.
2. Add a generated **creature manifest** over all 440 source records: mapping, family/body shape, required special
   procedures, grade, placement count and whether the reference hex meets it.
3. Extend the extractor to the SRD's feats and build a generated **feat manifest**: prerequisites, benefit family,
   stacking/repeatability, mapped Mercy perk, grade and route into play.
4. Generate a single summary page from the three manifests. It reports denominators separately and never adds their
   grades into one flattering percentage.

Gate: every source record is visible as mapped, excluded or blocked for named semantics; stale manifests fail. This
is the completion of Phase A, not a claim that the content works.

### 1. Make the reference rules and rewards trustworthy

This tranche comes before broad content because every later balance reading depends on it.

1. Finish OR-1396: SRD ability modifiers, first-level Constitution and fighter/ranger Hit Dice, with CI's quantity
   and reference-fight readings before and after.
2. Audit the reference encounters' existing creatures against source HP/Hit Dice, attacks, bonuses, damage, armour,
   saves, defenses and special attacks. Fix the stat block before changing group size.
3. Give each mapped creature a source CR or an explicit Westernesse encounter rank conversion. Do not infer CR from
   the generated challenge simulation.
4. Replace the Orsino fight reward with the declared SRD award policy (OR-8123), shared by the living members who
   stood. Prove a reference life reaches level two at a sheltered rest and chooses a perk through the engine's
   question.
5. Only then budget fights: road light, first dungeon medium to hard, level bosses deadly, against actual company
   level and size (OR-8129). The world gate holds density, fairness, deaths, economy and the five-expedition loop.

Gate: source arithmetic is one rule everywhere; the first level-up and perk are met in play; every reference fight
has a source audit and a declared budget. Difficulty is not repaired by falsifying a stat block.

### 2. Move the ready spell families in batches

Work the **205 E0-ready records** before inventing deep machinery. Order by product reach and semantic simplicity:

1. direct damage and ordinary healing;
2. numeric protections and ability adjustments;
3. save-negates and save-partial conditions;
4. ordinary movement whose destination is already legal;
5. removals already expressible as a typed condition removal.

Each batch adds or confirms one family adapter, generates records, validates every branch on minimal combatants, and
selects a few E3 proofs. Engine support and Westernesse availability remain separate: importing fifty executable
spells changes no creation draw, installed caster or item until a proof slice deliberately exposes one.

Gate per family:

- generated matrix: offered only when legal, paid once, target/save/resistance/magnitude/duration/replay correct;
- existing abilities equivalent unless an entry opts into a named conversion;
- one low-level spell a reference protagonist can learn or find and use;
- one encountered caster or creature uses it where appropriate;
- fidelity and manifest counts move automatically; kept draws and affected encounter odds are measured.

### 3. Convert creatures by encounters, not alphabetically

The order is where the player meets them:

1. reference opening, roads and first dungeon;
2. first and second dungeon bosses;
3. the six generated countries' common dens;
4. identity-critical rare creatures;
5. unplaced source breadth only when generation has a role for it.

A creature slice keeps source Hit Dice/HP, scores, attacks, attack bonus, damage, armour, saves and defenses. It names
each conversion and omission, and treats a special attack as part of the stat block. Where a defining special is
missing, build a reusable procedure only if several creatures or player abilities need it; otherwise leave the body
E1 and say what is absent.

Every conversion ends in its actual placement, not only a laboratory fight. The before/after report includes expected
rounds, party harm, win/death/retreat rates, encounter budget and whether the company can go round it. Group size and
placement are then tuned by budget, never by silently weakening the creature.

Gate: the placed-encounter numerator rises, no reference fight becomes trivial or an untelegraphed wipe, and the
creature's lore can tell a weakness or special rule that play actually reads.

### 4. Bring SRD feats through Mercy perks

After OR-8123 makes a level choice reachable:

1. Extract and classify the SRD feats. Initial families: save/skill/initiative, weapon and armour, spellcasting,
   item creation, combat manoeuvre, metamagic, monster and special.
2. Map an existing Mercy perk where its executable meaning agrees. Preserve both provenances where an Orsino feat
   and SRD feat meet the same perk.
3. Compile prerequisites into the existing perk offer predicate and benefits into existing modifiers, grants,
   triggers or capabilities. Unknown prerequisite or benefit vocabulary leaves the feat E0.
4. Ship the cheap, common families first: Improved Initiative; the three save feats; Skill Focus; Toughness; Weapon
   Focus; Spell Focus. Treat them as minor/micro choices where they only move odds. Do not dress a numeric feat as a
   major Westernesse perk.
5. Next take feats that exercise shared new semantics already justified by creatures or spells: riders and combat
   manoeuvres, item costs/creation, metamagic stage changes, companions and familiars.

Westernesse keeps its house rule of a perk at every level. SRD cadence and prerequisites determine when an SRD feat
is eligible within that choice; they do not create a second feat award at levels 3, 6, 9 and so on. A player may take
a game-native major perk instead of a numeric SRD feat where the offer permits it.

Gate per feat family: offer/prerequisite/refusal tests; save and reload; a level-up page with at most four rows; one
later act, forecast or outcome visibly changed; feat manifest regraded. Pure numeric families may be proved by their
sheet and odds; major perks still require a new verb, perception or consequence under the perk doctrine.

### 5. Add high-leverage semantic capabilities

After ready families, choose capabilities by **records unlocked × product reach**, not raw count. The likely order is:

1. **object targets and typed dispel/suppression** — unlock wards, item magic and removal while serving ordinary
   authored objects;
2. **reveal and contact** — write typed character knowledge and conversations, serving investigation beyond spells;
3. **creation and costs** — create ordinary inventory/world entities transactionally, serving treasure and crafting;
4. **summoned participants** — a normal creature with source, controller, placement, behavior, expiry and dismissal;
5. **persistent areas and concentration** — one clock and source dependency, serving spells and creature auras;
6. **manifestations** — illusion with interaction and disbelief, not a cosmetic creature;
7. **form overlays** — reversible projection for transformation, never mutation of the underlying creature;
8. split and implement the remaining `effect.world` families as travel, bind/release, alter passage/place, schedule,
   restore/destroy, and similar owned operations. Never add `effect.world` as an arbitrary callback.

Each capability must serve at least two source records and one ordinary authored act or creature rule, unless an
iconic reference-game proof justifies the exception.

### 6. Curate availability and finish product integration

Executable content enters play through explicit routes:

- calling lists and level choices;
- teachers, books, scrolls and treasure tables;
- creature innate abilities and prepared spells;
- placed stat blocks and encounter templates;
- feats/perks offered by level, calling, deed or found charm.

Each availability change reports which stable ranked draws move. Handbooks and the Book read compiled semantics and
source notes. The page invents no spell, target picker, feat step or creature action; each is the engine's question
and rows. Save/replay, campaign isolation and deterministic semantic ids are gates throughout.

## Verification economy

The push lane contains primitive contracts, adapter representatives, manifest freshness and the selected proof
slices. Generated full-corpus matrices, encounter trials, world walks and balance gates run in CI/nightly. No family
receives hundreds of bespoke tests; no record receives E1 merely because its schema validates.

For every tranche report:

- corpus: indexed / mapped / executable / available;
- grade movement E0 → E1 → E2 → E3;
- spells by family and missing capability;
- creatures by placed encounters and encounter frequency;
- feats by family, prerequisite support and in-play offers;
- reference reach: protagonists, installed casters, creature placements, treasure and level choices;
- risk: omitted primary clauses, inert effects, misleading wording and unowned hooks;
- experience: what a player can now decide or meet that they could not before.

## Generation companion stream

SRD alignment and deeper Deem templates share one boundary: Deem selects canonical inputs or a coherent authored
structure; the catalog and existing constructors make rules-bearing bodies; Deepworks lays out and populates a
dungeon; Kyr commits consequences. A template does not become a parallel creature, combat or world rules engine.

- **Creatures:** let Deem draw every canonical buildable body, including structural forms, and add only compatible
  specimen variations such as lesser, greater or frost. Lower through `createCreature`; habitat and encounter
  budgets still decide availability.
- **Spells and feats:** expose every source migration record and every local executable counterpart as Deem authoring
  records, grouped by semantic family and grade. A draw never teaches, prepares, offers or places one; calling lists,
  books, teachers, treasure and level choices still own availability.
- **Deep floors:** project each authored floor as one structured Deem entry, validate it at the boundary, and admit
  an explicit set through `DeepBelow`. Keep today's world keys unchanged until lazy first descent is proved and its
  baselines are deliberately re-pinned.
- **Town and region:** deepen the existing template tree rather than inventing a second geography. Settlement draws
  should compose people, stock, shrines and leads; region draws should compose ecology, dens and sites. Every combat
  result names a mapped creature body.
- **SRD tables:** inventory and classify the source tables as rules, authoring/generation or lookup. Only structured
  authoring/generation tables become rollable Deem data, with source provenance. The first candidates are treasure,
  encounter composition, dungeon dressing, settlement traits and weather or terrain.

The next dungeon gate is workbench sampling before product availability. Then lazy first descent may replace the
fixed floor pair only with replay immutability, stable semantic draw ids and honest baseline updates, joining OR-7431
and OR-7432 rather than silently moving existing worlds.

## First queue

Keep this within the active queue's cap; finish or split each before pulling another:

1. **OR-1396:** land the core arithmetic slice after CI quantity and reference-fight evidence.
2. **OR-8260:** the page's first-hour reference walk takes the perk reached at its sheltered rest.
3. **OR-8129:** audit and budget the reference opening/road/first-level fights, stat blocks before group sizes.
4. **First ready spell batch:** low-level direct damage and healing records, generated but unavailable by default;
   expose one through a reference teacher, scroll or caster and prove it.

Completed foundations: the 440-record creature manifest and canonical Deem creature surface; the 110-record core
feat source and manifest, with all 26 Mercy perks and 10 Orsino feats inventoried and source and local records
selectable through Deem; the whole-floor Deepworks template seam.

The next capability tranche is chosen from the regenerated manifests after these six, not promised in advance.

## Calls and trade-offs

- **Call: complete manifests before bulk imports.** This spends a small instrument increment to prevent invisible
  omissions and hand-maintained denominators.
- **Call: reference accuracy before harder encounters.** It may initially make some fights easier or deadlier; the
  encounter budget then changes composition honestly.
- **Call: feats are perks.** This gives up a literal second SRD advancement track and preserves the owner's every-level
  choice and the existing engine-owned question.
- **Call: breadth may be E1, wording may not pretend E3.** This admits conservative conversions while keeping trust.
- **Call: deep semantics must repay ordinary authorship.** A capability which serves only a rare ninth-level spell
  waits behind one that also gives creatures, situations or the reference dungeon a legible new rule.
- **Call: product availability is deliberately slower than executable coverage.** This protects stable generation,
  the reference game's sparse start, and the player's ability to understand what appears.

The doctrine remains the final test: an aligned record earns its place when it makes the world more intelligible and
interesting to inhabit, not when it makes a denominator look complete.
