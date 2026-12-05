# Mercy: commands, an ontology and macros

**29 November, the owner's direction,** with the lead's design for it: what Mercy is for beyond the command language,
how a declaration made in it reaches the compiler and the engine, and the two cases that prove it. It extends the three
Kyrs (direction-2026-11-28-two-kyrs.md), Kyr as a product (direction-2026-11-28-kyr-product.md) and the platform
separation (doc/architecture/mission-22/beta/platform-separation.md).

## The owner's words

> Maybe Mercy, in addition to being a command language, can also help structure Kyr code in the large as an ontology
> language (define new measures and kinds) but also macros to write Kyr in the large more effectively. We should try to
> design it [to] meet the dual needs of internal action representation within Kyrie _and_ whatever we need to land the
> architecture/maturity goals of product-platform separation (ie ideally it helps language independence).

## Where Mercy stands

- **The grammar:** `Mercy <: Kyr` (kyr-lang's Mercy.ohm). Its names and arguments are World's own.
- **The command census (OR-2157):** every command a client sends is read into its parts and printed back unchanged
  (MercyCommands). That covers the 789 acts sent and the 831 offered along the golden walk.
- **Its recipe** is made only at the first command read. The page's engine does not carry it.
- **Nothing else yet.** A kind, a measure or an aspect is declared in World Kyr (Relation, Measure, Kind, Species), or
  in TypeScript, or not at all.

## Three roles, one language

| Role | What it says | Who reads it |
|---|---|---|
| **Commands** | an act and its arguments, a lens, a facet, a row within what opens (landed) | the engine, from every client |
| **Ontology** | what forms of thing a setting has, what each holds and how each is typed: a kind of item and what it is worth, an Atlas aspect and its tone, a resource and its bounds | the compiler (the symbol table, the typed vocabulary), then the engine, by form name |
| **Macros** | a repeated shape of World Kyr, written once with its parameters and used by name, expanded before the module is compiled, each piece traced to its use | the compiler, which sees only World Kyr after expansion |

All three are Mercy for one reason: each says something *about* World Kyr from above it. A command names a World act; an
ontology types World's declarations; a macro writes World's text. None of them is a new runtime.

## The ontology: a form declared, an instance written

Today the setting's words are the grammar's keywords. LocalKind's `worth`, `weighing`, `granting`, `teaching`,
`worn as` and `using`, Species' `tame`, `temperament` and `living in`, and Milestone's `worth` are written into
Kyr.ohm, and LocalKindSpec carries them into TypeScript (packages/kyr-lang/src/vocabulary.ts). The fantasy economy is
part of the language. The Atlas's aspects are a TypeScript table (src/presentation/emphasis.ts: tones, words,
precedence).

An ontology says these as data. It declares a **form**, a shape of declaration with typed fields. A module then writes
**instances** of the form in one generic production:

```kyr
// Mercy: the fantasy-rules domain's ontology (installed before any module that writes its forms).
Ontology fantasy "the fantasy rules" {
  Form Category(word: string) ordered.
  Form Kind(name: string, base: Category | Kind, worth: integer?, weighing: integer?, worn: Slot?, using: Effect?).
  Form Slot(word: string).
}

// World: an instance, read by the generic production, checked against its form.
Kind day_tonic "a day tonic" base consumable worth 3 using { Heal (2d4) health to ally. }.
```

**How an instance reaches each reader, with no TypeScript change per form:**

1. **The grammar.** World gains one generic production, `Declared = ident ident string? (ident Value)* "."`: a form's
   name, an id, a name, then fields by name. It names no form, so the grammar knows no setting word. A field's value is
   read by the production its declared type names (an integer, a name, a predicate, an Effect parsed in place,
   OR-2231's principle). The form chooses the production, not a keyword.
2. **The symbol table.** Each form is a namespace, and each instance is a SymbolDeclaration in it (origin authored,
   its span the instance's). A field typed by another form (`base: Category | Kind`) is a reference, resolved and
   checked as a Relation's argument is today: wrong form, unknown name or missing field, each at the field's line.
3. **The typed vocabulary.** The Vocabulary port's fixed questions (`kind`, `item`, `species`, `signature`) become one
   question asked by form: `vocabulary.instance(form, id)` returns the instance's fields as silver values. The canon
   still answers for its catalogs (bronze JSON compiled to instances of the same forms at ingest), so a module's own
   kind and the catalog's are one shape.
4. **The engine.** The runtime reads the installed ontology by form name, through a port it owns
   (`installed.instances('Aspect')`), and gets typed silver nodes. TypeScript keeps only the meta-model: a form, its
   fields, and their types (string, integer, flag, a reference to a form, a predicate, an Effect). A new form or field
   is a new Mercy declaration, read by code that already reads forms.

Forms compose with what World already declares. `Form Resource(measure: Measure, most: integer?)` names a Measure and
bounds it, so a resource is a measure with a role the economy reads, not a new kind of measure.

## Macros: hygienic, expanded before compiling, traced

A macro is a shape of World Kyr with typed holes:

```kyr
Macro scene_passes(scene: integer, done: Relation, theatre: place, ignored: Predicate, cost: integer) {
  Rule $passes when sceneV(theatre) == scene and not done(theatre) {
    Assert done(theatre). If ignored, Increase chaos(theatre) by cost.
  }
}
Use scene_passes(3, s2Done, rierdan, posing(party), 1) as s2.
```

- **Typed holes.** Each parameter's type is a form or a production (integer, Relation, place, Predicate), checked at the
  use's line before anything is expanded. A hole is filled by a parsed node, never by pasted text.
- **Hygiene.** A name the macro introduces (`$passes`) is made from the use's id (`s2__passes`): deterministic, so
  replays by semantic id and the random draws keyed by identity still hold. Every other name in the body is a parameter,
  or a name the macro's own module or its imports declare, checked where the macro is defined. A body cannot capture a
  name of the module that uses it.
- **Traced.** Each declaration an expansion makes is a SymbolDeclaration of origin `lowered`. Its span is the use's
  span, and it carries the macro's id and the definition's span. A semantic record (kind `expansion`) holds the
  bindings. A diagnostic in an expansion is said at the use, with the definition's line as a note. A rule's id in a
  trace (`s2__passes`) names its use.
- **The first macro exists already.** `Verb … lowers to <change>` (OR-1332's module verbs) is a one-change macro. Mercy
  generalises the lowering it does.
- **Not kits.** A kit (data/situations/<id>, Stage, OR-2152) is a whole situation, installed as a module of its own with
  roles bound across modules. A macro is a shape within a module, gone once expanded. Stage stays for situations; Macro
  is for the repeated small shapes no situation is worth. If written in place (OR-1842) is for one rule's split; Macro is
  for a shape written again across rules or files.

## How it serves separation and language independence

- **The kernel carries no setting words.** KyrCore, Effect and World keep only structural words (Module, Place, Rule,
  If, Relation, Measure, Query, Verb, Stage, Declared). `worth`, `weighing`, `using`, `tame` and the Atlas's aspects move
  into forms that the fantasy-rules domain's ontology declares. Westernesse installs that domain; the allotment society
  installs only the kernel, or an ontology of its own.
- **The Vocabulary port shrinks to one question,** asked by form. The language no longer defines LocalKindSpec's
  fantasy fields. This is the separation's first category ("parsing and type declarations: kyr-lang's vocabulary"),
  done by data instead of by a port per word.
- **The engine reads forms, not Canon.** A runtime reader that asks `installed.instances('Condition')` replaces an
  ambient `Canon.conditions` read. That is the root blocker (the implicit installed domain) retired one form at a time,
  each with its edge ratchet.
- **Language independence.** A setting's words are its ontology's. Tethys declares `Form Cargo` and `Form Berth` with
  no change to Kyr. The reference interpreter (OR-2221) runs the door world on the kernel, its `key` a form declared in
  the door's own file. And words a client shows (an aspect's "to learn") are instance fields, so they can be given per
  language by the setting's presentation provider.
- **Commands and the ontology meet.** The act ontology (two-kyrs.md: kinds of act, their signatures and phases) is the
  ontology's first form: `Form Act(actor: Group, target: Thing?, phase: Phase…)`. A command is an instance of an Act
  form, grounded. The four's rows, a wish's variants (OR-2158) and an act's author and actor (OR-2159) are read from it.

## Layering

Mercy stands on World, but World reads what Mercy declares. The grammars keep their rule: World's `Declared`
production names no Mercy rule. The binding goes through the symbol table. An installation compiles its ontology modules
first, and their forms are entries every later module is typed against. This is principle 5 of the three Kyrs (the
ontology at the base, the procedures at the top), made concrete: the forms' *syntax* is Mercy's, and their *entries* are
the base's.

## The proving cases

1. **A setting vocabulary out of TypeScript: the Atlas's aspects (wired).** Emphasis's tables (five tones and
   their colours, seven aspects and their words, the precedence) are declared as an ontology in
   data/rules/atlas.mercy:

   ```kyr
   Ontology atlas "the Atlas" {
     Form Tone(red: integer, green: integer, blue: integer).
     Form Aspect(tone: Tone?) named ordered.
   }
   Tone gold red 242 green 189 blue 76.
   Aspect undertaking "your aim" tone gold.
   Aspect exploration "worth a look".
   ```

   - **The reader:** Mercy.ohm's OntologyText, read by MercyOntologies. TypeScript holds no type for an aspect or a
     tone.
   - **The spec:** test/small/mercy-ontology. The file makes exactly Emphasis.tones, words, precedence and rgb. Each
     instance is checked against its form at its line: a figure where words were wanted, a field missing or unknown, a
     name given none, a reference to no instance, a form not in the ontology, an instance written twice.
   - **Wired (29 November, lang-30-1129).** The setting gives the file's text to the player with its other
     presentation (PresentationResources.atlas, from src/canon/setting-install.ts), and Emphasis reads it at its first
     use (about 40 ms once a process, the Mercy grammar made). Emphasis keeps no word, tone or colour, and TypeScript no
     type of an aspect or a tone: an aspect is the id of an instance (`Aspect = string`), a tone likewise, and an
     aspect the Atlas does not declare is refused by name where it is first drawn (Emphasis.word, Signs.aspect). The
     aspects with no tone are the icons (Indicator.iconed), in the file's order, a companion first. The engine still
     names the aspects it infers (Aspects: the aim it gilds is `undertaking`); their meaning is its, their drawing the
     Atlas's.
   - **The proof.** Every reading a client draws by (Emphasis's ranked, drawn, of, prism, bar and said, Indicator's
     marks and words, the diamond, the terminal's paint, pip and prism, at every depth) over every set of the seven
     aspects in two orders, gilded or not, with each aspect sensed near and far: the same before and after, byte for
     byte, but for the order of the tables' keys, which nothing reads. The leaves the golden walk's first 120 lines
     draw: the same. The page's colours are its tokens (`var(--tone-…)`), unchanged.
   - **The signs and the reach (29 November, lang-33-1129).** The last two TypeScript tables keyed by aspect are the
     Atlas's too. Each Aspect has its sign and its plain sign (`sign "✦" plain "*"`), and names an emblem where the
     setting's emblems draw it (a companion: `emblem "companion"`, the ⚭ the page draws beside such an act). A form of
     its own says how far off an aspect is perceived: `Form Reach(aspect: Aspect, places: integer, by: string?)`, for
     anyone or by a capability (`Reach gregarious aspect companionship places 3 by "gregarious".`), the farthest the
     company has being its reach. Signs and Perception keep no table. Proved the same: every sign, icon and reach
     (with each set of capabilities) before and after, but for the key order; the golden walk's first 120 leaves
     byte for byte; the lookbook's record unchanged (`bin/kyrie lookbook --check`).
   - **What is left.** Only a companion is sensed off along a way (Perception.sensed), so a Reach for another aspect
     says nothing yet (test/small/atlas-perception's wanted ranger). The design above has instances in World's
     generic production, which comes with the first form a module writes.

2. **A macro that removes a repeated shape: the calling voices (built, OR-2600).** The corpus was counted first, for
   the shapes the 41 adventures write again. The scene ladder of Gosse's act five is five rules in one file, and the
   Weather Drove's Chorus is one act. The calling voice is 155 rules in 23 adventures and two situations: a member of a
   calling, awake, where the company stands, says what the calling sees there, once, or latched by what it asserts.
   data/rules/voices.mercy writes it once as two macros, voice and voice_kept, and 134 of the 155 are now uses:

   ```kyr
   Use voice_kept(candlewick, calling_ranger, qv_hCourt,
     "{?m} goes along the foot of the houses on one knee…") as qv_voice_court.
   Use voice(cinder_ward, calling_ranger, also: day(clock) >= 7,
     "{?m} licks a finger and holds it up…") as qv_voice_ward.
   ```

   - **World's side.** One declaration, `Use <macro>(<arguments>) as <id>.`, which names no macro. Each argument is
     read as words, a condition, or a name or figure. The setting's library says which macro it is and checks each
     argument against its hole. The vocabulary context gives the library, as it gives the setting's verbs.
   - **Mercy's side.** MercyMacros reads a macro's name, its typed holes and its body. A hole marked `?` is optional
     and is given by name at the use; a bracketed part of the body that names it is written only where it is given.
     The body is World's: once filled, World reads it as any declaration. It is checked where it is defined, filled
     with a value of each hole's type, its optional parts both written and left out.
   - **Hygiene and the trace.** `$` is the use's id, and `$x` is a name made from it (`<id>_x`). A condition is filled
     in parentheses, so it binds as it was written. What a use makes is declared at the use: its names are lowered from
     it, and a complaint is said at its line. A semantic record (kind `expansion`) keeps the macro, its definition's
     line and the names that filled it.
   - **The proof.** Every changed file's module, read in its folder among the canon's kinds, is the same as before,
     apart from where its names were written and the new expansion records (23 files). `bin/kyrie lint` says the same
     as before. test/small/mercy-macros holds the fragment, the refusals at the use's line and the definition's, and
     the corpus: 134 uses, and no voice of their shape written out again.
   - **The cost.** The page's engine now carries Mercy's recipe (about 140 KB of its 20 MB), which is made at the
     first use a module makes.
   - **What is left.** 21 voices of other shapes (OR-2602). The largest repeated shape in the corpus is an act's
     preamble (`Requires able(actor) and company(actor) and at(actor, site) and at(actor, <place>)`, written 1,275
     times). It is a question for the Action form, not a macro (OR-2601): see "The act's place" below.

Both are wired into play: every client draws by the first, and the voices are read through the second.

## The act's place (OR-2601): a question for the Action form

**The shape.** Of the corpus's 3,274 acts, 2,625 begin `Requires able(actor) and company(actor) and at(actor, site)`,
and 1,333 went on `and at(actor, <place>)`: an act the company does, standing at one place of the module. 1,286 of
those have exactly the parameters `(actor: group, site: place)`. The four conditions say one thing, "the company,
able, where it stands, and that is here", in about ninety characters, and the act's own condition comes after them.

**Why not a macro.** A macro writes a declaration; this is a part of one, the guard of an act, and every act of a
module is checked and offered by the form it is (World's Action). The phrase is the form's commonest case, so the
form should say it, as Topic says `with nest` and Observe says `at hiding`.

**The change, the smallest that says it once.** One optional clause in the Action's head, after its name:

```kyr
Action lift_trap "Lift the weir's trap" at weir {
  Time 1 hours.
  Requires not lifted(actor) and not dark().
  …
}
```

- `at <place>` means exactly the four conditions, put before the act's own: `able(actor) and company(actor) and
  at(actor, site) and at(actor, weir) and <its Requires>`, nested as the parser nests a written conjunction (`and` is
  right-associative), so that the act parsed is the act it was. An act with no Requires of its own requires the four.
- With no parameters written, an act with a place has `(actor: group, site: place)`, the form's own.
- With parameters written, they stand as written (their order is the act's, and a command names its arguments in
  it). They must give `actor: group` and `site: place`; an act with a place that does not is refused at its line.
- The parser lowers it: nothing after the parser knows the clause (the compiler, the planner, the facets inferred
  from what an act does, the lints that read an act's Requires), and no module changes.

**What it does not take.** An act whose Requires has an `or` at its top (the four would then have guarded only its
first branch) is left as written, and so is an act whose preamble is in another order or binds `site` to another
place. The 1,292 acts that begin with three of the four and then ask who else is at the site (`at(moll, site)`) keep
their form: a second clause for them is a second concept, to be asked for by a census of its own if ever.

**Built (lang-31-1129).** ActionPlace in Kyr.ohm, lowered by ActPlace (packages/kyr-lang/src/act-place.ts). The
corpus converted by a codemod: 1,333 acts in 345 files, 64 keeping their parameters as written, 8 left with no
Requires of their own; none had an `or` at the top of its Requires, or the four in another order.

**The proof.** Each of the corpus's 866 modules, read before and after in its folder among the canon's kinds, the same
apart from where its names were written and referenced (positions, and Sites.references, keyed by the reference); the
one module refused before and after (the Grand Tour's remainder, for an item of a kind the catalog lacks) refused
the same, a line earlier. `bin/kyrie lint` says the same, word for word. The corpus digest
(test/kyr-corpus-digest) 0 differ on the unchanged texts, then written again for the converted ones.
test/small/act-place holds the fragment (the clause lowered to the four, with and without a Requires of its own, the
parameters kept as written, the refusals at the line) and the corpus (no act writes the four out).

**The templates (lang-35-1129).** The generators' templates (data/generation, data/origins: `*.kyrt`) wrote the four
out 65 times in 14 files; 58 in 12 files say their place now (`Action {t}_room_read "Read the letter…" at {t}_room {`),
one keeping its parameters as written (the rats' Sleep, with its caster). The other seven are not the shape: a
survey of the tract where it stands, three openings where the act asks who else is at the site, the ewe's search, and
the nest burned from either of two places. Proved the same: each converted file, its clause written out again, is
the file it was, byte for byte; five seeds' worlds begun with each of eleven origins (54 worlds; s0 with kin refused before and after alike)
make the same module,
the order of a list and where its names were written set aside (a country's files are parted by their Kyr's length,
so a shorter text lists a declaration elsewhere), and the same game but for where its names were written; a world
begun with its values as text and as values the same module and game. test/small/act-place reads the templates too.
The casting audit read a place after an act's words only as a name (`at \w+`): it reads a template's name now.

## Rows

OR-2461 holds this direction (Mercy as an ontology and macro language, the two proving cases its first slices). The
Kyr product note's rubric is re-scored beside it.
