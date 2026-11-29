# Mercy: commands, an ontology and macros

**29 November, the owner's direction,** with the lead's design for it: what Mercy is for beyond the command language,
how a declaration made in it reaches the compiler and the engine, and the two cases that prove it. It extends the three
Kyrs (direction-2026-11-28-two-kyrs.md), Kyr as a product (direction-2026-11-28-kyr-product.md) and the platform
separation (doc/architecture/mission-22-beta/platform-separation.md).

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

1. **A setting vocabulary out of TypeScript: the Atlas's aspects (prototyped).** Emphasis's tables (five tones and
   their colours, seven aspects and their words, the precedence) are declared as an ontology in
   test/fixtures/mercy/atlas.mercy:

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
   - **What is left:** wiring Emphasis to read the file is a later change, gated on the page's specs. The prototype
     writes instances in Mercy beside their forms. The design above has them in World's generic production, which
     comes with the first form a module writes.
2. **A macro that removes a repeated shape.** The scene that passes, or costs the evening chaos when it is let run
   (act five of Gosse's company, five rules of one shape after OR-1842), written as one macro and five uses. Proved when
   the expanded module is the same as the authored one (the corpus digest's comparison, as OR-1842's proof did), and the
   expanded rules' ids and spans name their uses.

The first is built behind a spec and wired into nothing; the second is its next slice.

## Rows

OR-2461 holds this direction (Mercy as an ontology and macro language, the two proving cases its first slices). The
Kyr product note's rubric is re-scored beside it.
