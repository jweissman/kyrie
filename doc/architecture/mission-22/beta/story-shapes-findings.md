# Story shapes: what blocks lifting the adventures into repeatable shapes (findings, 28 December)

**The owner's question.** The 24 literal adventures (84% of a 1.58M-word corpus) are to be dissolved into the world
before gamma, by four moves ([decomposition-strategy.md](decomposition-strategy.md)):
- (a) scenes become rollable scenario tables;
- (b) big stories become frame stories with rollable components;
- (c) self-contained episodes become picayunes, attachable to any generated element;
- (d) more is grown at world assembly (a lake, a fishing hut, a fisherman with hooks and a history).

What changes to the architecture or the language would make this kind of variation easy, and what actually blocks
lifting existing stories into story shapes ([direction-2026-11-28-story-shapes.md](../../../design/direction-2026-11-28-story-shapes.md))?

This note answers by trying. Three prototypes were built as specs, in Tiny worlds, installed in no real world.

## The answer in short

- **The language already holds the unit (a) and (c) need.** `Stage … of <situation> at <place> { role bound to … }`
  (OR-2152) does most of it. It stages a library situation with typed roles, refuses a bad binding at its line, draws
  the situation's tables by the staging's identity and isolates each roll under its own namespace. Its phases, `after`
  and lineage work across the roles. A detachable episode lifted into a situation and staged on a fisherman played to
  its end with **no change to the engine**. A light scene rolled twice in one world with different bindings did too.
- **What is missing is around the unit, not in it:**
  - (c) and (d): **attachment**. Nothing in the engine says "an element of this kind draws a row of this table". Each
    of the generators among the 49 `src/world/region-*.ts` files is a bespoke TypeScript chooser for its own template: where, how
    many, keyed by what, with which values. The prototype's chooser is 90 test-only lines.
  - (a): **roles that bind conditions**, have defaults, and can be spoken of (a pronoun). A light scene's shared fact
    is usually a condition (the second day, at five), and a role can only be a name.
  - (b): **threads**. A story-bound adventure's state is a person's or a thing's status spread across files: Hern's
    custody is 20 relations in 10 files of Winter in Carth, kept exclusive by 53 hand-written guards. A role today
    binds one symbol. A thread must bind a whole vocabulary once and carry it into every beat.
- **The detachability measure flatters.** Counting a file detachable only when it neither reads its siblings' state
  nor is read by them, with Discoveries and scene flags counted as story state, leaves 1–3% of adventure words
  detachable as written, not 10%. The median file shares 10–20 facts with its siblings. So lifting is mostly
  **rebinding state as roles**, and the cost of each binding decides the cost of the whole programme. Threads are what
  make that cost one binding per story rather than one per fact.

## What was tried

### 1. Moves (c) and (d) together: the lake, the hut, the fisherman and a picayune

**Spec:** test/small/story-shapes-chain.test.ts.
**Support:** test/support/assembly-chain.ts.
**Fixtures:** test/fixtures/story-shapes/.

- **The chain** is a Kyr template (`chain.kyrt`, the ordinary `.kyrt` form, `KyrTemplates.parse`) whose groups are
  kinds of element: lake, hut, reeds and fisherman (widowed or feuding, each with a history topic of his own). A
  section says what its element may grow (`>> spawns hut 70`, `>> spawns fisherman 80`) and whether it draws a
  picayune (`>> picayunes`).
- **The picayune table** (`picayunes.kyrt`) has groups keyed by element kind. Its rows are stagings with roles filled
  from the element and its ancestors:

  ```
  --- fisherman lamp 3
    Stage {e}_lamp "the lamp lent and lost" of lent-lamp at {hut} {
      keeper bound to {e}.
      water bound to {lake}.
    }
  --- fisherman none 2
  ```

  The empty row makes the odds of having a story the table's own.
- **The picayune** (`situations/lent-lamp`) is lifted from the Grand Tour's Remainder ("What hangs on the mast": an
  empty ring polished for a lamp lent and never returned). Its people and places are roles: keeper, home and water.
  The ring is seen, its keeper is asked, the lamp is dived for in the lake and hung again. Its state is a situation
  (the lamp, then the ring after it, turned, done).
- **The draws** are keyed by the element's id, which is its parent's id and its kind: `seed:lake_hut:spawns:fisherman`,
  `seed:lake_hut_fisherman:picayune`.

**Proved:**
- Over 40 seeds, some lakes have no hut and some huts no fisherman. Some fishermen carry the lamp, some no story.
- A new kind (a jetty, written before the hut), a new spawn, or a row for another kind moves no other element's draw.
  A row added to the fisherman's own group changes only fishermen's draws.
- In a Tiny world the picayune is found (the ring seen on reaching the hut), asked about by the fisherman's drawn
  name, and played to done: the lamp is dived for at this lake and hung at this hut. The relation is written to the
  world (`lampHung` of the fisherman).
- **The thread's history needs no new record.** The commands' lineage (OR-9742) already names each record an act
  moved. Filtered by the records the fisherman takes part in, it reads `lamp → turned → done`. A thread's history is
  a query over lineage by participant.

**What fought:**
1. **Attachment has no home.** The chain's expansion and the table's attachment had to be written in TypeScript
   (AssemblyChain). The engine's equivalent, `RegionMeetings`, is one of some forty bespoke generators (`src/world/region-*.ts`). `meetings.kyrt` is
   already a picayune table keyed by land kind (a charcoal-burner, a boar over a pack). But its chooser, its key and
   its holes (`{m}`, `{tract}`, `{he}`) are code, and no other kind of element can use it.
2. **Generated elements have no kind.** A lake is a land-cover cell (`Cover 'lake'`, atlas.lakes), not a place. A
   generated place's kind is otherwise read from its name: paintings, moods, and OR-9547's "a kind from a name"
   (SiteScale, EmblemCategories). Attachment by kind needs a typed kind on what assembly writes.
3. **Two parameterisations of one idea.** `.kyrt` holes are text. Only `[a-z]+` names are filled, so
   `{fishing_hut}` is left as it is. They are unchecked until the filled module compiles, and ids are made by prefix
   (`{m}_burner`). Stage roles are typed and namespaced. The prototype needed both: holes to write the Stage line,
   and roles inside the picayune.
4. **The library has one root.** `StagedSituations.path` is `data/situations/<id>`. A picayune library elsewhere
   (data/picayunes, a scenario's folder, a fixture) must be overlaid at that path.
5. **Names need a Region.** `TongueNames` and `CommonNames` draw a people's names only from a region. No template can
   ask for "a name of this country's folk for a fisherman", so the prototype drew from a list.
6. **A sign is told on every page** while its condition holds: the ring is said again each time the company is at
   the hut. This is existing behaviour, but a picayune's hook wants telling once, then a feature.

### 2. Move (a): a light scene as a scenario table's row, rolled twice

**Spec:** test/small/story-shapes-table.test.ts.
**Fixture:** test/fixtures/story-shapes/situations/kin-come.

**The scene.** Fair Weather's Constance Ferrar comes for her drowned brother (data/adventures/skeel/constance.kyr).
It is light: it reads three facts of its siblings: the second day, the drowned given back on the third ebb, and the
letters found elsewhere. As a library situation:
- **Its roles:** kin, who comes; landing, where they come to; shore, where the water gives back its dead.
- **Its shared facts as relation roles:** `due` (the host says the kin has come), `returned` (the host says the water
  has given back its dead at a place) and `eased` (the situation says the kin has mourned, for the host to read).
- **Its words:** who was drowned, how the kin arrives and what they say are drawn by terrain from its tables, or given
  (`Given drowned "Wat Hobb, the carter's son"`).
- **Its state:** the situation's phases: arrive, errand after arrive, find after errand, turned, done.

**The two rolls** in one world:
- a merchant's daughter at a quay on the marsh;
- a carter at a ford in the hills.

The carter's beat opens on the end of hers: her `eased` is bound to the host's `buried`, and a host rule asserts the
carter's `due` on it. That is move (b)'s chaining as the language allows it today.

**Proved:**
- Each roll draws its own words by its own terrain or takes what is given.
- Each roll keeps its own phases, which move as play does. A situation is open only where it is staged (the ford's
  stays "before" while the company is at the quay).
- The second waits on the first by the host's relation. Both play to done.
- The world keeps the end: each kin stands at the shore with the dead.

**What fought:**
1. **A role is a name, never a condition.** Skeel's arrival is `secondDay() and hour(clock) >= 17`. A role can bind
   an entity, a relation or a measure, never a query or a predicate. So the host writes a glue rule that asserts a
   relation on the condition (`carter_comes`). Most light files' one to three shared facts are conditions of this
   kind: a day, a tide, "knows X".
2. **Every role is required.** Adding `eased` meant every staging had to bind it. There is no default ("the
   situation's own, unless bound") and no optional role.
3. **A role named like kernel vocabulary is misbound without warning.** A role first named `settled` met core.kyr's
   `settled(place)`. The install failed at the host with "t__buried is imported as (place) but declared (group)":
   another file and another name, with no word of the staging.
4. **A role cannot be spoken of.** "Ask {kin} who they have come for" has no pronoun. A role's name is readable in a
   string; its pronoun, calling and people are not. (The meetings draw `{he}`, `{his}` and `{him}` in TypeScript.)
5. **Drawn prose is an entity's name.** A table fills `labels` that rename fact entities (`Entity arrival: fact
   "…"`, then `"{arrival}"`). It works, but a table's prose is not a typed text slot. The owner's counting rule
   (table prose counted once, however often rolled) cannot find it except as a fact's name.
6. **Moving a role to a place:** `Bring kin to landing` brings them to where an actor stands, not to a place.
   `Assert at(kin, landing)` works only because `at` is exclusive, which the author has to know.

### 3. Move (b) on paper: Winter in Carth as a shape

Winter in Carth (59,753 words of source, 91% story-bound by the strategy's measure) has a clear spine. The company takes the accused heretic Ninian Hern
into custody on the road, for coin. In four days to Ash Day it carries him to judgment at Gaunt. Around the spine run
strands: the paid vigils (Carth), the proxy penances (the Stand, the Ladder of Merit) and the masks of Fastens' Eve.
The account at Ash Day's dusk tells each strand's morning after.

```kyr
Shape the_charge "the charge carried to judgment" {
  Thread accused is person { State free, held, gaoled, fled, freed, dead. Marks heard(person). }
  Thread clock is days 4.                         // Shrove Monday to Ash Day
  Thread sentence is debt borne by person.        // the proxy economy
  setup holds accused.                            // the road: the beadle's commission (authored frame)
  rising 2 to 3 tests accused.                    // rolled: the road's questions; a paid vigil (Carth)
  complication moves sentence.                    // rolled: proxy work at the Stand
  crisis endangers accused.                       // library: gaoled at the Fell Gate, or fled (caught-below, a rescue)
  climax settles accused.                         // library: data/situations/trial (already decomposed from Carth)
  resolution reads accused, sentence.             // authored frame: the account, by the threads' states
}
```

**What would be rolled:**
- the road's three questions (a table of companion questions; the same form as Muster's beats);
- the vigil (a "paid watch over the dead" situation: Carth's is one row);
- the proxy jobs (a table);
- the gaol (a library situation);
- the trial, which already exists as a situation decomposed from Carth.

**What would stay authored:** the frame (the commission, the account) and the named people's voices, as Given words.

**What the language lacks for it, exactly:**
1. **A thread: a role that carries a vocabulary.** Hern's custody is `custody`, `hernGaoled`, `hernFled`, `hernDead`,
   `hernFailing`, `hernOut`, `hernFreed` and 13 more, in 10 files. To stage a beat on Hern today, each staging would
   rebind every relation it touches as its own role. A thread binds the person once and brings their status and marks
   with them, as an interface brings its methods.
2. **An exclusive status for a person.** Things have `State` (one at a time). Persons and threads do not, so Carth
   guards exclusivity by hand 53 times (`not hernGaoled(hern) and not hernFled(hern) and not hernDead(hern)`).
3. **Beat order and lazy staging.** `after` orders incidents within one situation. Between stagings, the host binds
   one beat's end as a relation and writes a glue rule (as in prototype 2). A staging takes no `after` or `when`. It
   installs at load: PendingPlacements holds by distance, not by story. `ModuleDrafts` already installs a module into
   a world under way (the frontier's way in). That is the hook for a beat staged when it is reached and chosen by what
   the last one did (the saga's request).
4. **List roles.** "rising 2 to 3" is a beat repeated with a role per repeat. The library spells repeats by hand
   (fellowship and walk have `town_a` … `town_d`, `green_a` … `green_d`).
5. **A beat's function, checked.** "Rising raises a stake" must be read from what the beat's acts change. Semantic
   records already carry reads and writes, and the command result carries deltas. What is missing is a typed **stake**:
   which measures and relations are the story's danger, cost, clock and loss.
6. **Needs nothing new: the thread's history.** It is lineage read by participant, as prototype 1 proved.

### 4. The measure, read again

A scratch census (not committed) ran over every adventure's `.kyr` and `.scene` files. It counted a file's shared
story state in both directions: what it reads of its siblings' state, and what they read of its own. Story state
included Discoveries and the scenes' `flags:` and `facts:`.

| Shared facts (read, or read-or-read-by) | Share of words |
|---|---|
| none | 3% (read) / 1% (either way) |
| ≤ 3 | 10% / 5% |
| ≤ 10 | 31% / 17% |
| ≤ 20 | 63% / 41% |

Files the strategy lists as detachable declare a story's state rather than read it. Winter in Carth's road.kyr
declares Hern's custody; Weatherdrove's folk.kyr declares Dorcas's and Fidelis's willingness. Either is detachable
only if its people come with it. So:
- the first picayunes are better taken at the scene's grain (the Remainder's mast, not the Remainder);
- for (a) and (b), binding state as roles is the work. Its unit cost (a fact, or a thread) decides the programme.

## Ranked changes

Ranked by what they free for their size. Sizes: XS under a day, S one to two days, M about a week, L a mission's
track.

| # | Change | Moves | Frees, roughly | Size |
|---|---|---|---|---|
| 1 | **Keyed choice everywhere** (OR-10361): the library's scenario choice made a keyed ranking per candidate (`Draw.ranked`'s way, weighted), not one Deem select over the fitting set (`WorldAssembler.choose`); `RegionThreads`' `options[i % n]` keyed by settlement | all | nothing by itself; every later lift moves only itself, so pins stop moving | S |
| 2 | **Attachment by element kind in the assembler**: a typed kind on what assembly writes (a place's kind, a person's calling); one generic generator reading `>> spawns` and `>> attach <table>` from `.kyrt`, keyed by element id; picayune tables whose rows are stagings; a library root for picayunes | (c), (d) | the detachable scenes (at the scene's grain; the strategy's 108k–189k words is the ceiling); the bespoke choosers retired one by one | M |
| 3 | **Roles that bind conditions, with defaults and speech**: a `query` role (bind `due` to `secondDay() and hour(clock) >= 17` or a Query name); a default for a role left unbound; a role's pronoun and calling in strings (`{kin.they}`); a lint refusing a role named for shared vocabulary | (a), (c) | the light scenes: 24% by the strategy's measure (~260k words); 5–10% by the strict one | S–M |
| 4 | **Threads**: a role that brings a vocabulary (an exclusive status plus marks) bound once; `State` for persons and threads | (b), and (a) for files of 4–20 facts | the bulk: most of the 66% story-bound (~715k), where the shared facts are one or two threads' status | L |
| 5 | **Beats**: `Stage … after <staging>` and `when`; a staging installed when its beat is reached (ModuleDrafts' install under way), chosen by tags; list roles for repeated beats; a typed stake for the tension check | (b) | frame stories with rolled acts; the saga's request | L |
| 6 | **Text slots for drawn prose**: a table's words as typed text, not a fact's name, so the word count reads them once (the owner's counting rule) | (a), (c) | none directly; it makes the counting rule mechanical | S |
| 7 | **Names from any template**: a people's name for any generated person (`{name}` drawn by the country's tongue) | (c), (d) | quality, not words | S |

**How they fit the maturity work:**
- **The one command result (deltas, lineage).** A thread's history is lineage filtered by participant (proved). The
  tension check (5) reads the command's deltas on stakes, never the beat's words. Nothing needs a new record kind.
  Note that a save keeps no semantic records; they are rebuilt from source, which threads and stagings already are.
- **The presenter graph.** An attached picayune is an ordinary installed module. A beat staged at runtime (5) is the
  frontier's case: an install under way that the graph must see as a new installation, not a changed fact. Test that
  early-cutoff stamps survive it before building (5).
- **Word reads (OR-9547).** Change 2's typed kind retires the census's "kind from a name" family (SiteScale, Moods'
  inn and shrine, EmblemCategories), which OR-5201 already says waits on "a place's role in Kyr". Change 3's role
  pronouns retire a pronoun read out of a label.
- **The extraction gate.** Stage and its roles are kyr-lang. StagedSituations is runtime. The attachment engine
  belongs to the setting layer (src/world), beside the assembler, adding no runtime→setting edge. The `.kyrt` chain
  form should be parsed in kyr-lang, so that no player-side code learns it.
- **"Facets are inferred from what Kyr does, never declared."** The prototypes declare no indicator. The lamp's facets
  come from what its acts do: a topic that teaches, a dive that writes a found thing, a hang that gives coin. Beat tags
  (`rising`) must likewise be requests checked against deltas, not trusted labels. Better still, a beat's function
  should be inferred from what it does to the stakes, the tag only asking for it.

## Recommendation, and the smallest next step

**The order:**
1. Change 1 first (S): the strategy's Phase 0 already asks for it.
2. Change 2's minimum and change 3 together. They are enough to dissolve the detachable and light scenes into tables
   and picayunes, which is about a third of the adventures' words.
3. Threads and beats (4, 5) are gamma's language work. Prove them on one frame story (Winter in Carth's spine above,
   or Low Water), not designed ahead of a case.

**The smallest next step that makes the lake–hut–fisherman chain real in a generated world:** one generic generator,
`RegionElements`, beside `RegionMeetings` in `RegionWriter.lines` (src/world/region-writer.ts). It:
1. takes each lake of the region's atlas (`RegionGeography.atlas(region).lakes`) and the walkable tract on its shore
   as the lake element;
2. reads the chain and picayune tables moved from test/fixtures/story-shapes into data/generation (with
   `situations/lent-lamp` into data/situations), drawing by the keys the prototype uses, under `RegionKey`;
3. writes the hut as a room within the shore tract, the fisherman, and the `Stage` lines into the region module.

What it costs and touches:
- **Words.** It adds about 150 words. Lifting the mast section out of the Remainder removes about the same, so the
  corpus does not grow.
- **What it moves.** Its draws are keyed by element id, so it moves nothing else drawn. Worlds with a lake gain a hut
  and its people, so kept traces that walk past a lake are re-pinned once.
- **What to check first.** A room within a tract outside any site is new to the region writer, and whether the
  painting and the map draw it should be tried before anything else.

## What was not checked

- No browser and no generated world: the chain ran in Tiny worlds only. Placement within a real region (a hut in a
  tract, its painting, its place on the map) is untried.
- The census of §4 is a scratch script with crude word counting for scenes (every word of a `.scene` body). Its shares
  are comparative, not exact.
- The cost of a staged module per picayune (install time, heap) at the scale of hundreds of attachments was not
  measured. `Stage` installs a module per roll; at hundreds of rolls a world, the install path's cost (the start's
  `compile` stage) must be measured before attachment ships widely.
