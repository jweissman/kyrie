# The grammar of Kyr

Written by `bin/kyrie kyr grammar --write` from the grammars (`packages/kyr-lang/src/*.ohm`) and their examples
(`packages/kyr-lang/src/examples/forms.kyr`); test/small/kyr-grammar fails while it is stale. Edit those, not this page.
The tutorial is [kyr-tutorial.md](kyr-tutorial.md), and what an act, a rule and a query mean is
[semantics.md](semantics.md).

## Reading the rules

The rules are Ohm's ([ohmjs.org](https://ohmjs.org)), as the grammars write them:

- `"Place"` is a word written as it is; a name is another rule;
- `A?` may be left out, `A*` is written any number of times, `A+` at least once, and `A | B` is either;
- `-- name` names one of a rule's choices;
- `ListOf<A, ",">` is any number of `A`, with commas between, and `NonemptyListOf` at least one;
- a rule named in lower case reads its characters with no space between them;
  every other rule allows space and `//` comments between its parts.

## The grammars

| Grammar | Stands on | Rules |
|---|---|---|
| `KyrCore` | (none) | 22 |
| `KyrEffect` | `KyrCore` | 26 |
| `Kyr` | `KyrEffect` | 271 |
| `Mercy` | `Kyr` | 28 |

**KyrCore.** Kyr's base (the three Kyrs, base first: OR-2156): what every level of the language reads alike, and nothing
of what any level says. Names (an identifier, a variable, the words kept from being names), literals (a string, a whole
number, a signed one), the Deem slot (a parenthesised Deem expression, read whole and handed to Deem), a typed parameter
(`who: person`), and comments as space. KyrEffect stands on it, Kyr (World) on KyrEffect, and KyrQuick follows Kyr; none
of them names a level above its own.

**KyrEffect.** Effect Kyr (the three Kyrs, base first: OR-2156): what an ability or an item's use does, a statement a
sentence. Its own forms (Defend, Apply, Remove, Drain, Revive, Flee, Summon, Travel, Cast), any verb a module or the
setting declares (Heal 1 health to ally: a VerbCall, its words resolved by the verbs installed), a condition, a save
against it and what saving does. It stands on KyrCore alone, its amounts Deem slots or whole numbers; Kyr (World) stands
on it, and reads its Program in place where an act's effect is written (a hazard's `means`, an item's `using`: OR-2231).

**Kyr.** World Kyr (the three Kyrs, base first: OR-2156): what is, and what happens when. A module of declarations:
places, ways, things, people and their talk, kinds, relations, measures, queries, verbs, acts, rules, occasions,
promises, situations and endings, with their conditions (Predicate) and changes (Change). It stands on KyrEffect, and
through it on KyrCore, whose names, literals, Deem slots and typed parameters it reads with; KyrQuick follows it.

**Mercy.** Mercy, the third Kyr (OR-2153; doc/design/direction-2026-11-28-two-kyrs.md): what an act is, in the world and
to the engine, on World Kyr as World is on Effect. Its first spike is the command language (OR-2157): every command any
client sends (the page's perform, the terminal's step, a runner's line) is a Mercy expression, read here and printed
back unchanged (MercyCommands). Its names are World's own (ident); what is read is a command, the rule `command`.

```text
take_item(origin__stick,region__member_party_1)    an act, grounded: an operator and its arguments
travel:drove__pens    focus:talk:pans__ianto       a way of acting on what follows it (a journey, a turn to talk)
adit__bait#look                                    one of a thing's facets (its look, its talk)
drove__owain/0:Talk/0:Ask Owain how many came      a row within what opens, by its place and its label
ability:cleave/region__s1_u_shamblers_person_2     an act at a target
focus:page:1                                       a figure, where one is asked
```

Read character by character (lexical rules): a command keeps its spaces where it has them, in a row's label.

`KyrQuick` stands on `Kyr` and reads the same texts faster: it is how the parser reads, and not a language of its own.

## A module

```ohm
Module = "Module" ident string "{" Declaration* "}"
Declaration = Kind | LocalKind | LocalSpecies | Relation | Measure | Query | Verb | Entity | Initial | Goal | Action | Budget | Description | Observation | WorldRule | Pursuit | Route | Information | Person | Topic | Place | Exit | Passage | Thing | Event | Objective | Ending | Chapter | Promise | Occasion | Situation | Stage | Use | During | Milestone | Company | ItemDecl | HazardDecl
```

## The declarations

### Description

The world, said once: what the module is about.

```ohm
Description = "Description" string "."
```

Words: `Description`.

```kyr
Description "A hamlet on a slow river, a ferry and a mill.".
```

### Place

A place to stand in: its id, its name, its kind (a room, a settlement, a building), within another, and where on its
grid; outdoors, indoors or underground.

```ohm
Place = "Place" ident string "is" ident PlaceParent? PlaceGrid? PlaceShelter? PlaceDepth? PlaceAlias? "."
PlaceShelter = "outdoors" | "indoors" | "underground" | "elsewhere"
PlaceDepth = integer "down"
PlaceParent = "within" ident
PlaceGrid = "at" integer "," integer
PlaceAlias = "seen" "as" string "until" ident
```

Words: `Place`, `is`, `outdoors`, `indoors`, `underground`, `elsewhere`, `down`, `within`, `at`, `seen`, `as`, `until`.

```kyr
Place hythe "Hythe" is settlement.
Place green "the green" is room within hythe at 0, 0 outdoors.
Place mill "the mill" is room within hythe at 1, 0 indoors.
Place bank "the far bank" is room within hythe at 0, 1 outdoors.
```

### Passage

A way between two places, of a kind (a path, a door, a road), and what it asks: how long it takes, what it needs,
whether it is hidden until something is known.

```ohm
Passage = "Passage" ident string PassageKind? "between" ident "and" ident PassagePart* "."
PassageKind = "is" ident
PassagePart = "one" "way" -- oneway
            | "hidden" "until" ident -- hidden
            | "needing" ident ("or" ident)* NeedsEnd? -- needs
            | "taking" integer timeUnit -- taking
            | "opening" "when" Predicate string? -- opening
// Needed only going one way: into a place, or out from it (GTR-X08).
NeedsEnd = "going" "to" ident -- to
         | "from" ident -- from
timeUnit = "minutes" | "minute" | "hours" | "hour" | "days" | "day"
```

Words: `Passage`, `between`, `and`, `is`, `one`, `way`, `hidden`, `until`, `needing`, `or`, `taking`, `opening`, `when`,
`going`, `to`, `from`, `minutes`, `minute`, `hours`, `hour`, `days`, `day`.

```kyr
Passage mill_door "the mill door" is door between green and mill.
Passage ford "the ford" is path between green and bank taking 20 minutes.
```

### Exit

A way known by name from one place to another, through a door, for one who knows it.

```ohm
Exit = "Exit" ident string "from" ident "to" ident "by" ident ExitDoor? ExitKnowledge? "."
ExitDoor = "through" ident
ExitKnowledge = "known" "by" ident
```

Words: `Exit`, `from`, `to`, `by`, `through`, `known`.

```kyr
Exit mill_race "the mill race" from mill to bank by ford known by race_known.
```

### Thing

A thing in a place: its states, and the changes between them that someone can make.

```ohm
Thing = "Thing" ident string ThingSite ThingKind? Concealed? "{" ThingPart* "}"
Concealed = "hidden" "until" ident
// Nowhere, as a person may be: in no place until something puts it somewhere (M19-95).
ThingSite = "at" ident -- at
          | "on" ident WayEnd? -- on
          | kwIn ident -- in
          | "nowhere" -- nowhere
ThingKind = "is" ident
ThingPart = StatePart | ChangePart | HurtsPart | GuardsPart | HoldsPart | MarvelPart | WonderPart | TriesPart | PersonKnown
HoldsPart = "Holds" "."
// A marvel of the place, the uncanny (a stone that hums, a door that speaks): violet, the atlas's wonder (AT-01).
MarvelPart = "Marvel" "."
// A wonder (OR-440): the thing itself, apart from any quest; whence it comes, how rare it is, what it matters for,
// and what meeting it by a light tells, which is the company's discovery of it (Wonder natural rare for aesthetic "…").
WonderPart = "Wonder" WonderKind string "."
WonderKind = ident ident WonderFor
WonderFor = "for" ident ("," ident)*
TriesPart = "Tries" ident ("," ident)* "."
StatePart = "State" ident StateFlag* string "."
StateFlag = "blocking" | "dangerous" | "closed"
ChangePart = "Change" ident string "from" ident "to" ident ChangeNeeds? ChangeAfter? ChangeConsumes? ChangeAt? ChangeWhen? "."
// Made only while something holds, and why not while it does not (GTR-07).
ChangeWhen = "when" Predicate string?
ChangeNeeds = "needing" ident ("or" ident)*
ChangeAfter = "after" "learning" ident
ChangeConsumes = "consuming" ident
ChangeAt = "at" ident
HurtsPart = "Hurts" "with" ident "when" ident "then" ident "."
GuardsPart = "Guards" ident "."
PersonKnown = "Known as" string RoleWhen "."
RoleWhen = "when" Predicate
```

Words: `Thing`, `hidden`, `until`, `at`, `on`, `nowhere`, `is`, `Holds`, `Marvel`, `Wonder`, `for`, `Tries`, `State`,
`blocking`, `dangerous`, `closed`, `Change`, `from`, `to`, `when`, `needing`, `or`, `after`, `learning`, `consuming`,
`Hurts`, `with`, `then`, `Guards`, `Known as`.

```kyr
Thing sluice "the sluice gate" at mill {
  State shut "The sluice is shut; the wheel stands still.".
  State open "Water runs under the wheel.".
  Change lift "Lift the sluice" from shut to open.
}
```

### Item (ItemDecl)

Something to be carried: its kind, where it lies, and whether it is hidden until found.

```ohm
ItemDecl = "Item" ident string? "is" ident ItemPlace Concealed? ItemOwner? ItemEnd
// A thing of its own, with states and changes, carried as well as lying somewhere (QTC-A23).
ItemEnd = "." -- plain
        | "{" ThingPart* "}" -- parts
ItemPlace = "at" ident -- at
          | kwIn ident -- in
          | "nowhere" -- nowhere
ItemOwner = "owned" "by" ident
```

Words: `Item`, `is`, `at`, `nowhere`, `owned`, `by`.

Written also with `Concealed` (under Thing), `ThingPart` (under Thing).

```kyr
Item key "the mill key" is iron_key at green hidden until key_seen.
```

### Company

The company: its name, how many, and where it begins.

```ohm
Company = "Company" ident string "of" integer CompanyMost? "at" ident "."
// Of as many as are chosen for it, from the first to the second (LUL-09).
CompanyMost = "to" integer
```

Words: `Company`, `of`, `at`, `to`.

```kyr
Company party "You" of 1 at green.
```

### Person

Someone: where they begin, and what they are (their role, people, manner, what they sell).

```ohm
Person = "Person" ident string PersonWhere "{" PersonPart* "}"
// Where someone is to begin with; nowhere, for one not yet in the story or gone from it (WPC-04, QTC-29).
PersonWhere = "at" ident -- at
            | "nowhere" -- nowhere
PersonArrival = "Arrives" ArrivalAt RoleWhen "."
ArrivalAt = "at" ident
PersonPart = PersonArrival | PersonRole | PersonKnown | PersonRace | PersonSpecies | PersonVariant | PersonSeen | PersonCreature | PersonCount | PersonCalled | PersonWants | PersonTrait | PersonCarries | PersonClass | PersonLevel | PersonUses | PersonHorizon | StatePart | ChangePart | GuardsPart | PersonPeaceable | PersonProfession | PersonBackground | OffersPart | SellsPart | BuysPart | PersonTemperament | PersonManner | PersonPronouns | PersonAgain | PersonLeavesTo | PersonWords | PersonHaunt | PersonRemarks
PersonTemperament = "Temperament" ident "."
PersonManner = "Manner" ident "."
PersonPronouns = "Pronouns" ident "."
PersonWords = ("Warns" | "Arrives" | "Comes" | "Flinches" | "Pleads" | "Objects" | "Resents" | "Joins" | "Leaves" | "Greets" | "Farewell" | "Likeness") string RoleWhen? "."
PersonAgain = GreetsAgain RoleWhen? "."
GreetsAgain = "Greets" "again" string
PersonLeavesTo = "Leaves" LeavesTo RoleWhen? "."
LeavesTo = string "to" ident
PersonRemarks = "Remarks at" ident string "."
PersonHaunt = ("Lair" | "Refuge" | "Fears") ident "."
PersonProfession = "Profession" ident "."
PersonBackground = "Background" ident "."
OffersPart = "Offers" ident string "for" integer "coin" "."
SellsPart = "Sells" ident "for" integer "coin" "from" integer "."
BuysPart = "Buys" ident "for" integer "coin" "."
PersonHorizon = "Plans" integer "steps" "."
PersonPeaceable = "Peaceable" "."
PersonRole = "Role" string RoleWhen? "."
PersonRace = ("Race" | "Ancestry") ident "."
PersonSpecies = ("Species" | "Device") kindPath "."
PersonVariant = ("Aspect" | "Undead" | "Variant") ident "."
PersonSeen = "Seen" "when" Predicate "."
PersonCreature = "Creature" NonemptyListOf<CreatureParam, ","> "."
CreatureParam = ident (ident | integer)
PersonCount = "Numbers" integer "."
PersonCalled = "Called" NonemptyListOf<string, ","> "."
PersonWants = "Wants" ident "."
PersonTrait = "Trait" ident "."
PersonCarries = "Carries" ident "."
PersonClass = ("Class" | "Calling") ident "."
PersonLevel = "Level" integer "."
PersonUses = "Uses" ListOf<ident, ","> "."
// A kind as the catalog composes it, its base and each variation laid over it (hound/skeletal): OR-158.
kindPath = ident ("/" ident)*
```

Words: `Person`, `at`, `nowhere`, `Arrives`, `Temperament`, `Manner`, `Pronouns`, `Warns`, `Comes`, `Flinches`,
`Pleads`, `Objects`, `Resents`, `Joins`, `Leaves`, `Greets`, `Farewell`, `Likeness`, `again`, `to`, `Remarks at`,
`Lair`, `Refuge`, `Fears`, `Profession`, `Background`, `Offers`, `for`, `coin`, `Sells`, `from`, `Buys`, `Plans`,
`steps`, `Peaceable`, `Role`, `Race`, `Ancestry`, `Species`, `Device`, `Aspect`, `Undead`, `Variant`, `Seen`, `when`,
`Creature`, `Numbers`, `Called`, `Wants`, `Trait`, `Carries`, `Class`, `Calling`, `Level`, `Uses`.

Written also with `RoleWhen` (under Thing), `PersonKnown` (under Thing), `StatePart` (under Thing), `ChangePart` (under
Thing), `GuardsPart` (under Thing).

```kyr
Person ada "Ada" at mill { Role "the miller". Ancestry human. Peaceable. Pronouns she. Sells flour for 2 coin from 6. }
```

### Topic

What can be asked of someone, and what they say; once, or again; what saying it changes.

```ohm
Topic = "Topic" ident "with" ident TopicTravelling? string TopicAnswering? "when" Predicate TopicOnce? "{" Grave? Resolve? "Says" string TopicAgain? "." Otherwise* Grave? TopicEffects? "}"
TopicAgain = "again" string
TopicAnswering = "answering" ident
TopicTravelling = "travelling"
TopicOnce = "once" TopicOnly?
TopicOnly = "only"
TopicEffects = "On" "discuss" "{" Consequence* "}"
Grave = "Grave" string "."
Otherwise = "Otherwise" string TextWhen? "."
TextWhen = "when" Predicate
// A try spent whatever comes of it: "Resolve check(actor, persuasion, dc_fair) once." (CB-05).
Resolve = "Resolve" Call ResolveOnce? "."
ResolveOnce = "once"
```

Words: `Topic`, `with`, `when`, `Says`, `again`, `answering`, `travelling`, `once`, `only`, `On`, `discuss`, `Grave`,
`Otherwise`, `Resolve`.

```kyr
Topic ada_race with ada "Ask Ada about the mill race" when true once {
  Says "'It runs to the far bank, if you can stand the cold.'".
  On discuss { Assert knows(actor, race_known). }
}
```

### Kind (LocalKind)

A kind of thing named for the module alone, like an installed one: what it is worth and weighs.

```ohm
LocalKind = "Kind" ident string KindBody
// What a hazard does, or an item's use: Effect Kyr in place, read by KyrEffect's own Program, one sentence or several,
// "{ Deal (1d6) fire damage to ally unless dexterity save against (12). }" (OR-2231); a string only where a generator
// or a catalog writes it (bronze), which `bin/kyrie lint` refuses in a .kyr.
EffectSlot = EffectWritten | string
EffectWritten = "{" Program "}"
KindBody = KindBase KindPart* "."
KindBase = "is" ident -- is
         | "like" ident -- like
KindPart = "worth" integer -- worth
         | "weighing" signed -- weighing
         | "described" string -- described
         | "granting" ident -- granting
         | "teaching" ident -- teaching
         | "worn" "as" ident -- worn
         | "using" EffectSlot -- using
```

Words: `Kind`, `is`, `like`, `worth`, `weighing`, `described`, `granting`, `teaching`, `worn`, `as`, `using`.

```kyr
Kind iron_key "an iron key" is treasure worth 1 weighing 1.
```

### Kind

A kind named without a body: an id the module's facts can be about.

```ohm
Kind = "Kind" ident "."
```

Words: `Kind`.

```kyr
Kind omen.
```

### Species (LocalSpecies)

A kind of creature for the module alone, like an installed one.

```ohm
LocalSpecies = "Species" ident string SpeciesBody
SpeciesBody = "like" ident SpeciesPart* "."
SpeciesPart = "tame" -- tame
            | "temperament" ident -- temperament
            | "described" string -- described
            | "living" "in" NonemptyListOf<ident, ","> -- living
```

Words: `Species`, `like`, `tame`, `temperament`, `described`, `living`, `in`.

```kyr
Species heron "a grey heron" like bird tame.
```

### Relation

A fact's shape: a name and what it is about.

```ohm
Relation = "Relation" ident "(" ListOf<RelationParameter, ","> ")" exclusive? "."
RelationParameter = Parameter | ident
exclusive = "exclusive"
```

Words: `Relation`, `exclusive`.

```kyr
Relation shut(entity).
```

### Measure

A number kept about something, at most so many.

```ohm
Measure = "Measure" ident "(" ListOf<ident, ","> ")" MeasureMost? "."
MeasureMost = "at" "most" integer
```

Words: `Measure`, `at`, `most`.

```kyr
Measure flour(entity) at most 12.
```

### Query

A condition named once and asked by name.

```ohm
Query = "Query" ident "(" ListOf<Parameter, ","> ")" "means" Predicate "."
```

Words: `Query`, `means`.

```kyr
Query milling() means state(sluice, open).
```

### Verb

A word for a change, with the words a page says for it.

```ohm
Verb = "Verb" ident "(" ListOf<Parameter, ","> ")" string "lowers" "to" Change "."
```

Words: `Verb`, `lowers`, `to`.

```kyr
Verb grind(who: person) "Grind for {who}" lowers to Increase flour(who) by 1.
```

### Entity

Something to know: a fact, a thing, a group.

```ohm
Entity = "Entity" ident ":" ident string MemberBinding? "."
MemberBinding = "bound" "to" ident
```

Words: `Entity`, `bound`, `to`.

```kyr
Entity race_known: fact "The mill race runs to the far bank.".
```

### Initially (Initial)

A fact true at the start.

```ohm
Initial = "Initially" Change "."
```

Words: `Initially`.

```kyr
Initially Assert shut(mill_door).
```

### Goal

When the game is won; false, never.

```ohm
Goal = "Goal" Predicate "."
```

Words: `Goal`.

```kyr
Goal false.
```

### Budget

A world's measure of effort.

```ohm
Budget = "Budget" NumberValue "."
```

Words: `Budget`.

```kyr
Budget 10.
```

### Action

An act of the company: where it is done, what it requires, what it changes, what it takes and what it says.

```ohm
// An act of the company where it stands, at a place of the module (OR-2601): "Action lift_trap "Lift the trap" at
// weir { … }" requires able(actor), company(actor), at(actor, site) and at(actor, weir) before its own Requires, its
// parameters (actor: group, site: place) where none are written.
Action = "Action" ident ActionParameters? string ActionPlace? "{" ActionPart* "}"
Speaker = "Speaker" ident "."
Result = "Result" string TextWhen? "."
ActionParameters = "(" ListOf<Parameter, ","> ")"
ActionPlace = "at" ident
ActionPart = Requires | Success | Failure | Cost | Time | Resolve | Description | Result | Otherwise | Speaker | Seen | Grave
  | Interruption | Watchful | Meanwhile
Interruption = "Interrupted" "when" Predicate "."
// What holds while its time passes, and not after (LUL-02): Meanwhile asleep(actor).
Meanwhile = "Meanwhile" NonemptyListOf<Call, ","> "."
Watchful = "Watchful" "."
Seen = "Seen" string "."
Requires = "Requires" Predicate "."
Success = "On" "success" "{" Consequence* "}"
Failure = "On" "failure" "{" Consequence* "}"
Cost = "Cost" integer "."
Time = "Time" integer ("minutes" | "minute") "." -- minutes
     | "Time" integer ("hours" | "hour") "." -- hours
     | "Time" "until" TimeUntil "." -- until
     | "Time" integer "." -- fixed
     // As many watches as a value comes to: a measure, or measures and numbers added (Time crossing(way) + 2.: M19-96).
     | "Time" Value "." -- measured
// Until an hour of the clock, or of a day: "Time until hour 19.", "Time until day 2 hour 6." (WPC-10).
TimeUntil = TimeDay? "hour" integer
TimeDay = "day" integer
```

Words: `Action`, `Speaker`, `Result`, `at`, `Interrupted`, `when`, `Meanwhile`, `Watchful`, `Seen`, `Requires`, `On`,
`success`, `failure`, `Cost`, `Time`, `minutes`, `minute`, `hours`, `hour`, `until`, `day`.

Written also with `TextWhen` (under Topic), `Resolve` (under Topic), `Otherwise` (under Topic), `Grave` (under Topic).

```kyr
Action open_door "Open the mill door" at green {
  Requires shut(mill_door).
  On success { Retract shut(mill_door). }
  Time 1 minute.
  Result "The door scrapes open over the flour on the step.".
}
```

### Observe (Observation)

Something told of a place while a condition holds.

```ohm
Observation = "Observe" ident Anchor ObservationInstead? ObservationAbout? ObservationAspect? ObservationBy? "when" Predicate string ObservationTeaches? "."
Anchor = "at" term -- at
       | "near" term -- near
       | "beside" ident WayEnd? -- beside
       | "within" term -- within
// Told in place of another while it holds (QTC-A25).
ObservationInstead = "instead" "of" ident
ObservationAbout = "of" term
ObservationAspect = "as" ident
ObservationBy = "noticed" "by" ident
ObservationTeaches = "teaches" ident
```

Words: `Observe`, `when`, `at`, `near`, `beside`, `within`, `instead`, `of`, `as`, `noticed`, `by`, `teaches`.

```kyr
Observe wheel at mill as ambience when milling() "The wheel turns, and the floor shakes with it.".
```

### Rule (WorldRule)

What follows of itself whenever a condition holds: its words, and its changes.

```ohm
WorldRule = "Rule" ident RuleWhere? "when" Predicate RuleOnce? RuleSays? RuleTeaches? "{" Consequence* "}"
// Only its words anchored: done wherever the company is, heard only there (QTC-A18, BOF-07).
RuleWhere = "heard" Anchor -- heard
  | Anchor -- plain
RuleOnce = "once"
RuleSays = "says" string RuleAgain?
// And after that each in turn, round again: a parrot's repertoire (QTC-A35).
RuleAgain = "again" string RuleThen*
RuleThen = "then" string
RuleTeaches = "teaches" ident
```

Words: `Rule`, `when`, `heard`, `once`, `says`, `again`, `then`, `teaches`.

Written also with `Anchor` (under Observe).

```kyr
Rule flood when milling() and not shut(mill_door) once says "Water comes in over the step." { Assert shut(mill_door). }
```

### Event

Something that happens once, where, when a condition holds, and what it changes.

```ohm
Event = "Event" ident Anchor? "when" Predicate string RuleTeaches? EventTail
EventTail = "then" "{" Consequence* "}" -- effects
  | "." -- plain
```

Words: `Event`, `when`, `then`.

Written also with `Anchor` (under Observe), `RuleTeaches` (under Rule).

```kyr
Event rise at bank when milling() "The river rises over the ford." then { Assert shut(ford). }
```

### Discovery (Information)

Something to be found out: who knows it, and where it is found by searching.

```ohm
Information = "Discovery" ident string "{" InformationPart* "}" -- parts
            | "Discovery" ident string "." -- plain
InformationPart = KnownBy | DeniedBy | InformationSource | FoundBy
FoundBy = "Found" "by" "searching" ident FoundWith? string? "."
FoundWith = "with" ident
KnownBy = "Known" "by" NonemptyListOf<ident, ","> "."
DeniedBy = "Denied" "by" NonemptyListOf<ident, ","> "."
InformationSource = "Source" ident string "at" ident "readable" "by" NonemptyListOf<ident, ","> Speakers? Destructible? "."
Speakers = "spoken" "by" NonemptyListOf<ident, ",">
Destructible = "destructible"
```

Words: `Discovery`, `Found`, `by`, `searching`, `with`, `Known`, `Denied`, `Source`, `at`, `readable`, `spoken`,
`destructible`.

```kyr
Discovery key_seen "Where the mill key is" {
  Found by searching green "The key is under the step.".
}
```

### Pursuit

Someone who goes after a thing while a condition holds.

```ohm
Pursuit = "Pursuit" ident "for" ident string? "priority" integer "when" Predicate "seeks" PursuitAim PursuitUsing? "."
// Wherever the company stands: a pursuit for each room of the module (see Routes.company).
PursuitAim = "the" "company" -- company
           | Predicate
PursuitUsing = "using" NonemptyListOf<ident, ","> PursuitPlanning?
// How many ways ahead they look, for someone another file declares (QTC-A31).
PursuitPlanning = "planning" integer "steps"
```

Words: `Pursuit`, `for`, `priority`, `when`, `seeks`, `the`, `company`, `using`, `planning`, `steps`.

```kyr
Pursuit heron_fish for ada "going down to the water" priority 5 when milling() seeks at(ada, bank).
```

### Route

A round on the clock: where someone goes, from which watch of the day.

```ohm
// A round on the clock, lowered into a pursuit for each leg (see Routes).
Route = "Route" RouteHead "{" RouteLegs
RouteLegs = RouteLeg+ "}"
RouteHead = ident "for" ident RoutePriority
RoutePriority = "priority" integer RouteWhen?
RouteWhen = "when" Predicate
RouteLeg = ident string? RoutePlace "."
RoutePlace = "at" ident RouteFrom
RouteFrom = "from" "watch" integer
```

Words: `Route`, `for`, `priority`, `when`, `at`, `from`, `watch`.

```kyr
Route ada_round for ada priority 10 {
  morning "grinding" at mill from watch 42.
  evening "on the bank" at bank from watch 108.
}
```

### Objective

An aim the company is given: when it holds, which way it leads, and its words.

```ohm
Objective = "Objective" ident "when" Predicate ObjectiveToward? string "."
ObjectiveToward = "toward" NonemptyListOf<ident, ","> ObjectiveRoute?
ObjectiveRoute = "by" ident
```

Words: `Objective`, `when`, `toward`, `by`.

```kyr
Objective cross when not been(party, bank) toward bank "Cross to {bank}.".
```

### Milestone

A step of the company's story, reached once, worth so much.

```ohm
Milestone = "Milestone" ident string MilestoneWorth
MilestoneWorth = "worth" integer MilestoneWhen
MilestoneWhen = "when" Predicate "."
```

Words: `Milestone`, `worth`, `when`.

```kyr
Milestone crossed "crossed the river" worth 10 when been(party, bank).
```

### Chapter

A part of the story, begun when a condition holds.

```ohm
Chapter = "Chapter" ident string EndingWhen
EndingWhen = "when" Predicate string "."
```

Words: `Chapter`, `when`.

```kyr
Chapter flood_season "The flood" when milling() "The water is high.".
```

### Ending

How it ends: its name, when, and what is said.

```ohm
Ending = "Ending" ident string EndingTail
EndingTail = EndingOver? EndingWhen
EndingOver = "over" NonemptyListOf<ident, ",">
```

Words: `Ending`, `over`.

Written also with `EndingWhen` (under Chapter).

```kyr
Ending drowned "Drowned" when not able(party) "The river takes you.".
```

### Promise

Something said to someone, kept or broken by what is done, with what follows each.

```ohm
Promise = "Promise" PromiseHead PromiseKept PromiseBroken
PromiseHead = ident string "to" ident
PromiseKept = "kept" PromiseClose? PromiseWhen PromiseKeptTail
PromiseKeptTail = string? PromiseEffects?
PromiseClose = "at" "the" "close"
PromiseWhen = "when" Predicate
PromiseBroken = "broken" "when" Predicate PromiseTail
PromiseTail = string PromiseEffects? "."
PromiseEffects = "{" Consequence* "}"
```

Words: `Promise`, `to`, `kept`, `at`, `the`, `close`, `when`, `broken`.

```kyr
Promise mill_promise "to mend the sluice" to ada
  kept when state(sluice, open) "Ada nods at the wheel." { Increase quantity(party, gold) by 1. }
  broken when shut(ford) "Ada does not look up." { }.
```

### Occasion

A gathering of a time and a place: what is the matter in turn, for how long, until what, and how it closes.

```ohm
Occasion = "Occasion" OccasionHead "{" OccasionBody
OccasionBody = OccasionMatter+ OccasionCloses? "}"
OccasionHead = ident string OccasionWhere
OccasionWhere = OccasionAt? "when" Predicate
OccasionAt = "at" ident
OccasionMatter = "Matter" ident string MatterFor
MatterFor = "for" integer MatterUnit MatterUntil
MatterUnit = "minutes" | "minute" | "hours" | "hour"
MatterUntil = MatterCondition? "."
MatterCondition = "until" Predicate
OccasionCloses = "Closes" string "."
```

Words: `Occasion`, `when`, `at`, `Matter`, `for`, `minutes`, `minute`, `hours`, `hour`, `until`, `Closes`.

```kyr
Occasion supper "the mill supper" at mill when milling() {
  Matter bread "Ada cuts the bread." for 30 minutes until been(party, mill).
  Closes "The lamps are put out.".
}
```

### Situation

A trouble of several incidents, each resolved when its condition holds, and done when all are.

```ohm
Situation = "Situation" SituationHead SituationBody
SituationBody = "{" SituationParts "}"
SituationParts = SituationIncident+ SituationTurn? SituationDone
SituationHead = ident string SituationWhere?
SituationWhere = SituationAt | SituationBegins
SituationAt = "at" ident
SituationBegins = "when" Predicate
SituationIncident = IncidentWord ident string IncidentTail
IncidentWord = "Incident" | "Core"
IncidentTail = IncidentOf? IncidentResolved "."
IncidentResolved = "resolved" "when" Predicate
IncidentOf = "of" NonemptyListOf<ident, ",">
SituationTurn = "Turn" string TurnWhen
TurnWhen = "when" Predicate "."
SituationDone = "Done" "when" Predicate "."
```

Words: `Situation`, `at`, `when`, `Incident`, `Core`, `resolved`, `of`, `Turn`, `Done`.

```kyr
Situation flood_trouble "the flood" at mill {
  Incident water "the water in the mill" resolved when shut(mill_door).
  Done when shut(mill_door).
}
```

### Stage

A situation of the library staged here, its roles bound to the module's people and places.

```ohm
// What holds over every declaration within (a phase of an ordered sequence: a scene of a play) said once.
// A situation of the library staged at a place, its roles bound, its tables drawn by its identity (see Stagings).
Stage = "Stage" StageHead StageBody
StageHead = ident string StageOf
StageOf = "of" ident StageAt
StageAt = "at" ident
StageBody = "{" StagePart* "}"
StagePart = StageBinding | StageGiven
StageBinding = ident MemberBinding "."
StageGiven = "Given" ident string "."
```

Words: `Stage`, `of`, `at`, `Given`.

Written also with `MemberBinding` (under Entity).

```kyr
Stage mill_fire "a fire at the mill" of fire at mill {
  keeper bound to ada.
}
```

### Use

A shape written once in Mercy (a macro), used by name with what fills its holes.

```ohm
// A shape of World Kyr written once in Mercy (a Macro: data/rules/*.mercy), used here by name with what fills its
// holes and the id its declarations are named by: expanded into World declarations as the module is made, each
// traced to this use (see MacroUses). World names no macro: which it is, and what its holes take, is the macro's.
//   Use voice(candlewick, calling_ranger, "{?m} goes along the foot of the houses…") as qv_voice_court.
Use = "Use" UseCall UseAs
UseCall = ident UseArguments
UseArguments = "(" ListOf<UseArgument, ","> ")"
UseAs = "as" ident "."
UseArgument = UseNamed? UseValue
UseNamed = ident ":"
UseValue = string -- words
         | Predicate -- predicate
         | Value -- value
```

Words: `Use`, `as`.

```kyr
Use voice(mill, calling_bard, "{?m} hums with the wheel.") as mill_voice.
```

### During

Declarations that hold only while a condition holds.

```ohm
During = "During" Predicate DuringBody
DuringBody = "{" Declaration* "}"
```

Words: `During`.

```kyr
During milling() {
  Observe dust at mill when true "Flour hangs in the air.".
}
```

### Hazard (HazardDecl)

A danger and what it does, in Effect Kyr.

```ohm
HazardDecl = "Hazard" ident string "means" HazardEffect
HazardEffect = EffectWritten -- written
             | string "." -- quoted
```

Words: `Hazard`, `means`.

Written also with `EffectWritten` (under Kind).

```kyr
Hazard cold "the cold of the river" means { Deal (1d4) cold damage to ally. }
```

## Shared by the declarations

Conditions, changes, values and the parts several forms are written with.

```ohm
// One end of a way: a thing on the way, or a line beside it, told only to a company at that end (GTR-08).
WayEnd = "from" ident
// A change made only where something holds as the act is done, read before any of its changes are made (OR-1333):
// "If lit(lamp), Assert seen(actor, door)."; or several under one condition, read once before them all (OR-1841):
// "If not lit(lamp) { Assert lit(lamp). Increase oil_burnt(party) by 1. }". The same in a Rule's changes, an
// Event's, a Promise's and a Topic's On discuss, read as the rule fires, the event comes or the topic is put.
Consequence = kwIf Predicate "," ChangeStatement -- guarded
            | kwIf Predicate "{" ChangeStatement* "}" -- block
            | ChangeStatement
ChangeStatement = Change "."
Change = Assert | Retract | Set | Increase | Lessen | Decrease | Give | Spend | Restore | Slay | Bring
// Whole again: every hit point, no condition, risen if fallen or dead (LUL-01).
Restore = "Restore" term
// Dead in the story and in the body (BOF-25).
Slay = "Slay" term
// Come to where whoever acts stands, or another named: a fight after a failed act (M19-94).
Bring = "Bring" term BringTo?
BringTo = "to" term
Assert = "Assert" Call
Give = "Give" GiveWhat "to" term
// How many of a kind (Give 2 lamp_oil to actor), or one thing or one of a kind.
GiveWhat = integer? term
Spend = "Spend" term "from" term
Retract = "Retract" Call
Set = "Set" Call "to" Value
Increase = "Increase" Call "by" Value
Decrease = "Decrease" Call "by" Value
Lessen = "Decrease" Call "by" ToNothing
ToNothing = Value "or to nothing"
Predicate = Or
Or = And kwOr Or -- binary
   | And
And = Unary kwAnd And -- binary
    | Unary
Unary = kwNot Unary -- not
      | "(" Predicate ")" -- group
      | Comparison
      | Call
      | kwTrue -- true
      | kwFalse -- false
Comparison = Value comparator Value
// Measures and numbers, added, taken away or multiplied as the world runs: "price(?x) * 2 + toll(road)", a product
// before a sum, and parentheses that group: "(price(?x) + toll(road)) * 2". A roll in parentheses, "(2d6)", is not
// arithmetic, and is Deem's (NumberValue).
Value = Product ArithTail*
ArithTail = sumOp Product
Product = Operand ProductTail*
ProductTail = ("*" | "/") Operand
Operand = "(" Value ")" -- group
        | ("min" | "max") "(" ExtremeArgs ")" -- extreme
        | "count" "(" Predicate ")" -- count
        | Call
        | NumberValue
        | ident -- given
ExtremeArgs = Value "," Value
sumOp = "+" | "-"
NumberValue = expression | integer
// A query's number is given to it as a figure: speaking(actor, 3) (GOS-12).
Call = ident "(" ListOf<argument, ","> ")"
argument = term | digit+
comparator = ">=" | "<=" | "==" | "!=" | ">" | "<"
```

## KyrCore

```ohm
// A parameter and the kind it is of (a relation's, a query's, a verb's, an action's).
Parameter = ident ":" ident
term = variable | ident
variable = "?" ident
// A Deem slot: a Deem expression in parentheses, read whole, its own parentheses and quotes balanced.
expression = "(" expressionPart* ")"
expressionPart = expression | quoted | plain
quoted = "\"" (escaped | ~"\"" any)* "\"" -- double
       | "'" (escaped | ~"'" any)* "'" -- single
escaped = "\\" any
plain = ~("(" | ")" | "\"" | "'") any
string = "\"" (escaped | ~("\"" | "\n" | "\r") any)* "\""
signed = "-"? digit+
integer = digit+
kwNot = "not" ~identPart
kwIf = "If" ~identPart
kwIn = "in" ~identPart
kwAnd = "and" ~identPart
kwOr = "or" ~identPart
kwTrue = "true" ~identPart
kwFalse = "false" ~identPart
identPart = letter | digit | "_" | "-"
ident = letter identPart*
comment = "//" (~"\n" any)*
space += comment
```

## KyrEffect

```ohm
Program = Statement+
Statement = AbilityAction Save? Outcome* "."
AbilityAction = Conditional | Defend | Apply | Remove | DrainLevel | Drain | Revive | Flee | Summon | Travel | Cast | VerbCall
Conditional = "If" expression "," AbilityAction
Save = "unless" ident "save" "against" Amount
Outcome = ";" "a" ident "save" "against" Amount Verdict "it"  -- saved
        | ";" "resisting" Verdict "it"                         -- resisted
        | ";" "only" "on" ident ("or" ident)*                  -- only
Verdict = "halves" | "negates"
Defend = "Defend"
Apply = "Apply" ident "to" Target "for" integer Span
Remove = "Remove" "any" "of" string ("," string)* "from" Target  -- any
       | "Remove" ident "from" Target                             -- one
Drain = "Drain" Amount "health" "from" Target
DrainLevel = "Drain" Amount Levels "from" Target
Levels = "levels" | "level"
Revive = "Revive" Target "with" Amount "health"
Flee = "Flee"
Summon = "Summon" ident "for" Target
Travel = "Travel" "to" ident
Cast = "Cast" ident "on" Target
VerbCall = ident VerbWord*
VerbWord = ~unlessKeyword (expression | integer | ident)
unlessKeyword = "unless" ~identPart
Span = Turns | Hours
Turns = "turns" | "turn"
Hours = "hours" | "hour"
Amount = expression | integer
Target = "dead ally" | "random enemy" | "enemies" | "allies" | "party" | "enemy" | "ally" | "self" | "all" | "it" | "here"
```

## Mercy

```ohm
command = commandStep commandWithin*
commandStep = commandAct | commandLens | commandFacet | commandName
// An operator and its arguments, each World's (argument: a name, a figure).
commandAct = ident "(" listOf<argument, ","> ")"
commandLens = ident ":" commandStep
commandFacet = ident "#" ident
// A name, or a figure where one is asked (focus:page:1, the page of a question).
commandName = ident | digit+
commandWithin = "/" digit+ ":" commandLabel -- row
              | "/" commandStep -- at
commandLabel = (~("/" digit+ ":") any)+
// An ontology (OR-2461; doc/design/direction-2026-11-29-mercy.md), a prototype wired into nothing: forms of
// declaration with typed fields, then instances of them, each read by one production that names no form. A form's
// fields are typed by a word of the language (string, integer) or by another form; `?` makes one optional, `named`
// asks each instance its name in words, and `ordered` keeps the instances' order as meaning.
//   Ontology atlas "the Atlas" {
//     Form Tone(red: integer, green: integer, blue: integer). Form Aspect(tone: Tone?) named ordered. }
//   Tone gold red 242 green 189 blue 76.
//   Aspect undertaking "your aim" tone gold.
OntologyText = Ontology Instance*
Ontology = "Ontology" ident string OntologyForms
OntologyForms = "{" Form* "}"
Form = "Form" ident FormFields FormTail
FormFields = "(" ListOf<FormField, ","> ")"
FormTail = FormNamed? FormOrdered? "."
FormNamed = "named"
FormOrdered = "ordered"
FormField = ident ":" ident FieldOptional?
FieldOptional = "?"
Instance = InstanceHead InstanceField* "."
InstanceHead = ident ident string?
InstanceField = ident InstanceValue
InstanceValue = string | integer | ident
// Macros (OR-2461's second proving case; doc/design/direction-2026-11-29-mercy.md): a shape of World Kyr written once
// with typed holes, used by name from World (`Use`), expanded into World declarations before the module is made.
// A hole is typed by a word of the language (string, integer, Predicate) or names a thing (place, calling, Relation:
// a name, checked by what it is used as once expanded); `?` makes one optional, and a part of the body in brackets
// that names it is written only where it is given. `$` is the use's id, `$x` a name made from it (<id>_x).
//   Macro voice(place: place, calling: calling, words: string, also: Predicate?) {
//     Rule $ at place when memberOf(?m, party) and … and at(party, place)[ and also] once says words { }
//   }
// The body is World's, read by World once filled (MercyMacros): Mercy reads only where it begins and ends.
MacroText = MacroDefinition*
MacroDefinition = "Macro" ident MacroHoles macroBody
MacroHoles = "(" ListOf<MacroHole, ","> ")"
MacroHole = ident ":" ident FieldOptional?
macroBody = "{" macroPart* "}"
macroPart = macroBody | string | comment | ~("{" | "}" | "\"") any
```
