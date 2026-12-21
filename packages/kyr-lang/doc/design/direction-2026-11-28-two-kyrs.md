# Three Kyrs: Effect, World and Mercy, in medallion layers

**28 November, the owner's direction,** with what the code holds today, how the levels should interoperate, and the
first steps. It sits under the platform separation (doc/architecture/mission-22/beta/platform-separation.md) and beside
the sagas (doc/design/direction-2026-11-28-sagas.md (archived: docs-prune-2026-12-28)). The file keeps its first name,
under which the register cites it.

## The owner's words

> I guess one thought I'm having is about "two Kyrs". So we have the ability language -- ideally we should be able to
> use just *that superset* to parse abilities, and be able to compile those abilities to closures -- we could look at
> how Deem just did something similar at your request yesterday. We also have the scenario language -- which needs to
> be deepened, to have more powerful semantic and organizational capabilities, to understand ambiently more of what's
> happening at runtime and be able to articulate rules around it; and maybe most important to be compiled to some
> intermediate form. We could think in terms of medallions here. Most things should not be reading or writing scenario
> Kyr code as a general matter; that's special-casing and building in a way only the engine permits. Part of the goal
> of separation is to provide a strong incentive to build things in a different way.

> The second part of the "Two Kyrs" is about why interoperation between the layers is seemingly so hard -- ie can a
> Kyr scenario define an item with an ability itself written as Kyr? But the bigger idea -- if we can isolate parsing
> of the subset of Kyr used for abilities, maybe it speeds up at least part of the ability loading. IR would help us
> even more, as would thinking more clearly about data flow and medallion structure for our pipeline. However, if we
> can identify the 'layer' of Kyr we're parsing and choose the faster, ability-only subset when we just need that (and
> maybe we do, but it seems worth checking carefully). More broadly, it is suggestive, again, of some superset of
> scenario Kyr that can help with whatever we need: internal command language, define macros and anything else that
> would help with module management; the clearest idea to me is that 'action Kyr' could function as an internal
> command language for the engine, so that not only could player actions in the recommended four be derived from Kyr
> expressions, but that the rules engine itself could be scripted in Kyr. In any case it would be nice to think about
> climbing the abstraction tower and I think the grain of language is part of how we get leverage there.

> Just to clarify, I admit it's confusing. I think there's three levels (two current, one future)
> 1. Ability ("Effect Kyr") for describing abilities and item effects
> 2. Scenario ("World Kyr") for scenes and conversations
>
> We need
>
> 3. Command ("Mercy" or "Ontology Kyr") for modelling actions in the world -- but by the same token, *issuing
>    commands to the game engine* so that we can finally lift, ie write the rules engine in Kyr as well, hopefully
>    adding reflective powers to the lower layers as well
>
> And yes we should be able to interoperate much more effectively than string literals -- let's think carefully about
> that

## The three levels

| Level | What it says | Today |
|---|---|---|
| **Effect Kyr** | What an ability or an item's use does: deal, heal, apply, grant, travel, summon; a save and its verdict | `KyrAbilities <: Kyr` (src/lang/Abilities.ohm, 39 lines). AbilityParser makes Effect records that the fight walks at each use (src/ability-use.ts); amounts are Deem expressions, which Deem compiles once (jweissman/deem#1). |
| **World Kyr** | What is, and what happens when: places, people, scenes, conversations, rules, occasions, promises | Kyr.ohm and its fast twin KyrQuick.ohm; modules compiled and kept by their texts' hashes. |
| **Mercy (Ontology Kyr)**, to come | What an act is, in the world and to the engine. It models acts as things with kinds, actors, targets and phases, and issues them as the engine's commands. The rules engine's own procedures are written in it, and through its ontology the lower levels gain reflection. | Commands are TypeScript strings (`field_spell(a,b,c)`, `use_item(x,y)`) that no Kyr grammar reads. |

## The parsing cost, measured (28 November, s0, a loaded machine)

- **A world's start** parses 190 abilities, 87 of them distinct texts, in 41 ms of a 10 s start (0.4%). A warm match is
  about 170 µs.
- **The grammar** is already its own entry (`Grammars.abilities`, rule Program). Ohm touches only the rules it reaches,
  so inheriting World Kyr costs little.
- **A faster ability-only parser** is therefore not a speed lever. Keeping each distinct text's parse would save about
  20 ms.

The start's cost is the World Kyr the engine writes and parses again (about 970 KB, 0.57 s; OR-2155) and the world's
composing (about 3 s). The silver form below removes the first. Closures (OR-2154) are for the fight's run time and
for meaning.

## Interoperation, carefully

### The seams today

1. **Effect inside World is a string.** A scenario's item carries its ability as a literal (src/lang/catalog-parser.ts:
   `Kind day_tonic "a day tonic" is consumable worth 3 using "Heal (2d4) health to ally."`), matched later by the other
   grammar. World's compiler cannot check the ability's verbs, targets or amounts. A mistake is found at use or by
   lint.
2. **The smaller language depends on the larger.** Effect Kyr inherits World Kyr (`KyrAbilities <: Kyr`), the wrong
   way round for layering.
3. **The catalogs' effects are strings in data** (data/catalog/abilities.json, items' `use`). That is fine as bronze,
   but they are compiled apart from the modules that name them.
4. **Generation goes through text.** 60 files of src write World Kyr as text for the compiler to parse again (OR-2155).
5. **The engine's commands are strings no grammar reads.** Every client sends them. The four's rows are made from them
   by hand-written TypeScript.

### The principles

1. **Base first.** One family of grammars, each extending the one below, never naming one above:
   - **KyrCore:** names, literals, Deem slots, types.
   - **Effect:** on KyrCore.
   - **World:** on Effect.
   - **Mercy:** on World.

   Ohm's single inheritance fits this. KyrQuick follows World as it does now.
2. **Embed by production, never by string.** Wherever World says an act (an item's `using`, an `On` body, a rule's
   consequence, a topic's outcome), the Effect production is parsed in place, in one pass. A string effect remains
   only in bronze data files, compiled at ingest by the same production.
3. **One symbol table across the levels.** An Effect's verb, its targets' kinds and its amount's names resolve against
   the same table a World declaration uses (the compiler context and the typed vocabulary, already landed). Module
   verbs (OR-1332) are its entries. An error is found at compile, at the World span that holds it.
4. **One silver form.** Each level compiles to nodes of one intermediate form: an Effect within an item is a child
   node of the item, and a Mercy procedure refers to World and Effect nodes by identity. Interoperation is a reference
   between silver nodes, never text handed on.
5. **The ontology at the base, the procedures at the top.** The kinds of act and their signatures (Deal takes an
   amount, a damage type and a target) are declarations every level is typed against. Mercy's procedures and
   commands, which use them, sit on top. This keeps the layers' rule (each imports only from below) while letting a
   lower level speak of acts.
6. **Reflection through the ontology and quotation.**
   - Acts are reified as typed events: verb, actor, targets, instrument, phase. A World rule may match on one ("When
     anyone deals fire damage in the hall"), and an Effect condition may test one ("If the target is casting").
   - Mercy may quote a lower unit as a value (the rule `wolves_hunt`, the verb `Heal`, the act being taken) and read
     its silver: what it reads, writes and targets. That is how the engine scripted in Mercy inspects the world's
     rules without parsing them.

## Mercy, the third level

- **The act ontology.** What kinds of act there are, what each takes, and what phases each passes through.
- **The command language.** Every command any client sends is a Mercy expression. The four's rows are grounded Mercy
  expressions: the legal actions come from grounding them against the world, not from hand-written TypeScript per
  row.
- **The engine scripted in it.** A rest, a journey's leg and a fight's round become Mercy procedures, sequences of
  named acts, each step traced. Each is compiled to closures, with the TypeScript it replaces kept as the oracle
  until retired.
- **Macros and module management.** A definition that expands to acts; a module that declares its verbs and what it
  reads (the dependency vocabulary, OR-1436); a situation staged by its roles (OR-2152).

## Mercy's proving cases: wish, polymorph, and who chooses an act

**The owner, 28 November, evening:**

> might be interesting to think about 'wish' and maybe it's just more of an omniscient state, where lots of actions
> now exist but with 'perform with miracle/wish' and cast any spell but also just lots of quasimundane things in the
> world could now be miracled/wished into different shapes. it sort of gets into the kyr layers question and how well
> we can model effects like polymorph in the world maybe.
>
> it would also be fun to think about necromancy and to get very precise about how we handle similar actions that
> change alignment and 'ownership' of actions (persuasion but also confusion should randomize actions etc)

These are the cases that show whether Mercy is complete. If the language can say them plainly, it can say the rest.

**Wish is a mode, not a spell.** Under a wish the four's rows gain a variant of every act the ontology knows, "… by
wish". Each variant is performed without its usual preconditions and costs, paying the wish's own cost instead (the
SRD's stress, and its chance of never wishing again). A "Wish that …" composer adds changes drawn from what the world
could hold: a thing made whole, a way opened, a river turned, a person's form changed. Both come from Mercy's own
vocabulary:
- **a wished act** is a Mercy act expression with its guards lifted;
- **a wished change** is a Mercy change expression grounded against the world (the facts it may set, the forms it
  may give), bounded by what the language can say.

The proof: a wish's rows are derived, not authored, and every one is an act or change the rest of the game also knows.

**Polymorph keeps identity and changes form**
(doc/design/direction-2026-11-26-transformations.md (archived: docs-prune-2026-12-28) §2). Mercy needs form
as a value. `Set form(target) to wolf` changes what the target looks like, can do and is made as. Its id, relations and
memory are untouched, so its debts, its friends and its quest still find it. A disguise changes only what others
believe of its form.

**Who chooses an act.** Every act records two parties: its **author** (who chose it) and its **actor** (whose body
performs it). Most acts have one party in both roles. The effects that change agency are changes to exactly two
relations, `chooses(author, body)` and `allegiance(body, side)`, each with its duration:

| Effect | What changes |
|---|---|
| Persuasion | what they want (a goal or an attitude); they choose freely after |
| Charm | their allegiance, for its duration; their choices are their own, aimed at different friends |
| Dominate, compel | the controller authors the body's acts |
| Confusion | chance authors them: the act drawn from the body's legal acts, keyed by identity so a replay draws the same |
| Fear | the legal acts narrowed, toward flight |
| Raise dead | a body without its person: its form animated, the raiser its author, the person's identity gone from it |
| Speak with dead | the person's memory read without the body |
| Possession | an author from outside, in a body that keeps its own identity |

Because every act carries its author, the rest can read it. Narration says who did it, consequences blame the author,
the Atlas does not colour an act the character does not choose, and alignment moves with what an author chose, not
with what a dominated body did.

**Rows:**
- OR-2158 (wish as a mode);
- OR-2159 (author and actor, with one vocabulary of agency).

Both are directions, taken up after the command census (OR-2157).

## The medallion layers

| Layer | What | Who writes it |
|---|---|---|
| **Bronze** | Sources: authored `.kyr` at every level, the catalogs' effect sentences, Deem tables and templates | authors only |
| **Silver** | One conformed, typed, versioned intermediate form: declarations, effects and procedures as nodes, each with its source span and semantic record | the compiler from bronze; generators directly |
| **Gold** | What runs and what is read: rules, abilities and procedures compiled to closures; facts; the views the projection reads | the runtime from silver |

**The rule:** nothing but an author and the compiler reads or writes Kyr text. A generator emits silver; a tool
reads silver or gold. Writing Kyr text from TypeScript is building in a way only the engine permits, and separation
takes the permission away.

## The abstraction tower

1. **Deem:** amounts and draws.
2. **Effect Kyr:** one act's consequences.
3. **World Kyr:** what is, and what happens when.
4. **Situations and kits:** World modules staged by their roles (OR-2151, OR-2152).
5. **Sagas:** arcs that ask for situations by need.

Mercy runs beside the tower as its spine. Each grain is read by the one above through silver, and every grain's acts
are Mercy's. Climbing the tower means making each grain's unit a value the next can name, bind and inspect.

## First steps, in order, each proved with no change in play

1. **Invert the grammars (OR-2156).** Build KyrCore, then Effect on it, then World on Effect, with their recipes and
   KyrQuick's parity. Every module and catalog must compile to the same result as before.
2. **Effect productions in World's act slots (OR-2156).** An item's `using` and the other slots parse Effect in place.
   Lint fails an effect string in a `.kyr`. The catalogs stay strings, compiled at ingest.
3. **The command census, Mercy's first spike (OR-2157).** Every command any client sends parses as a Mercy expression
   and prints back unchanged; the four's rows read the same.
4. **Abilities to closures (OR-2154),** after the module verbs (OR-1332) land.
5. **The writers' census (OR-2155):** the deep's 14 files first, to silver values.
6. **The silver form's note:** what a node holds, its version, spans and semantic records, and the contracts between
   the layers (OR-408's boundaries, made the language's).
7. **One engine procedure in Mercy:** a rest, with its TypeScript as the oracle.
