# What a Kyr module does: the reference semantics

Kyr's reference interpreter (packages/kyr-lang/src/kyr-interpreter.ts, `KyrInterpreter`; OR-2221) says what a module does on the
language alone, without Kyrie. A host's runtime (Kyrie's, today) may do more: time, fighters, what a character
perceives. Where the reference speaks, the host agrees with it, and test/small/kyr-reference holds it so, act by act,
over the examples below. Every example on this page is a file in packages/kyr-lang/src/examples and is run by that spec. To
learn the language by growing one example into a small story, begin with [the first chapter](../manual/tutorial.md).

```
bin/kyrie kyr check packages/kyr-lang/src/examples/door.kyr
bin/kyrie kyr run packages/kyr-lang/src/examples/door.kyr "Pick up the key" "unlock(party)"
```

`check` reads and checks a module: `ok`, or what is wrong at its line and column. `run` begins it, takes each act
given (by its id, `unlock(party)`, or by its words, `Unlock the door`), shows what each changed and why, and then lists
the acts offered, or says the goal is reached.

## A world

A world is a set of facts (`at(key, cell)`, `locked(door)`) and measures (`light(hall) = 2`). A module begins in the
world its `Initially` changes make, and a `Place` and a `Company` write where things are (`at`). Then its rules are
read once, and those that settle again until none fires (below). The only relation the reference knows of itself is
`at(entity, place)`, which places and companies are written with; the only kinds it knows are theirs, `place` and
`group`. Everything else a module declares.

## An act

An `Action` is offered once for each binding of its parameters to the module's entities of their types (a parameter
of type `entity` takes any of them) for which its `Requires` holds, and whose changes the world admits: none takes a
count below nothing. Taken, its `On success` changes are made, bound, as one moment: each `If` is read as the act
begins, before any of its changes is made. The compiler refuses an `If` that reads what a change above it writes, said
at the act's line, and that is the same rule. Its `Result` is what it says.

An act's changes may be written by the `?variables` its `Requires` binds, as a rule's are by its `when`:
`Requires at(nan, ?p).` and `Retract at(nan, ?p).` take Nan from wherever she is, and an `If` that names `?p` reads the
same place. A rule fires for each answer; an act is done once. Where its `Requires` finds more than one answer for a
variable its changes are written by, the act is not offered, and taken by its id it is refused by that variable and its
answers (`?p may be hall or yard`). A variable its `Requires` does not bind is refused as the module is checked.

In lamps.kyr, `Light the lamps` writes `If lit(tin), Increase light(hall) by 5.` above `Assert lit(tin).`. The tin lamp
is not lit as the act begins, so the hall gets no five.

An act that runs under a watch says what may break it off (`Interrupted when …`), whether it notices more (`Watchful.`)
and what holds while it runs and not after (`Meanwhile …`). One that may be broken off and has no check is done by one
of two means: it ran its course while its watch kept, and its `On success` changes are made; or it was broken off, and
its `On failure` changes are made instead. Its condition is read as it begins, not again as it ends. Whether the watch
kept is a host's to say, whose clock runs it; the reference keeps no clock, and there nothing breaks an act off.

## A check

An act resolved by a check (`Resolve check(company, capability, difficulty)`) is offered as any act is: once for each
binding for which its `Requires` holds and its `On success` changes are admitted. Taken, it comes off or it does not,
as the dice say. Come off, its `On success` changes are made and its `Result` said; not, its `On failure` changes and
its `Otherwise`. The trace says which (`came`).

The dice are a port (`KyrDice`), asked with the act's identity as the reference names it (`force(party)`), how many
times that act has been taken before in the run (0 the first), and the check bound (`check(party, brawn, dc_hard)`).
A host gives its own, keyed by the same identity, so that the two agree draw for draw: a draw is keyed by what is
drawn for, never taken from one stream in turn. Given none, the reference rolls its own d20 from the identity and the
attempt, and the check comes off at 11 or more. The same act, taken the same time in a run, always draws the same.
What a capability and a difficulty are, and what a company brings to them, the module declares (its kinds) and the
host weighs; the reference reads none of it.

In stuck.kyr, `Put your shoulder to the door` is a check of brawn against a hard door. Failed, the company takes a
bruise and the door holds; forced, the door is no longer stuck, and the yard is open.

```
bin/kyrie kyr run packages/kyr-lang/src/examples/stuck.kyr "force(party)" "force(party)"
```

An act resolved by anything else (a fight, `combat(…)`; a purchase; a spell, `invoke(…)`) is a host's: the reference
never offers it, and `check`, which does not know the name, refuses the module (OR-14101). A module with such an act is
checked by a `ModuleCompiler` given the host's signatures.

## A rule

After an act, the rules are read once, in the order they are written. Those that settle, which are all the rules of a
module that says `Rules settle.`, are then read again, pass after pass. In a pass each fires once for each binding of
its `?variables` for which its `when` holds, in the world the firings before it left. A firing that changes nothing is
no firing, and says nothing. The rules are at rest after a pass in which none fires. Rules that settle and never come
to rest (one undoes what another does) are refused, naming those still firing; without `Rules settle.` the same two
fire once each, and that is all.

In lamps.kyr, `glow` fires twice after the act, once for `?l` the brass lamp and once for the tin, and each says its
own words. A rule written `once` keeps its own latch (`outside_once()` in door.kyr), and the trace shows it.

Each firing is told with why: each test of its `when` as it held, bound (`at(party, yard) and not outside_once()`).

Kyrie's runtime reads its rules a pass a watch, as time passes, where the reference reads them after each act. For a
rule that latches what it does, which is how the corpus is written, the two agree. As a game begins it fires them
once, before anyone acts, as a watch fires them, so that what they make true holds from the start; but only those that
say nothing. One that says something waits for the first watch, where the company hears it and the runtime answers it
(a warning, a foe falling on the company), until an opening can tell it (OR-8030).

A module of several files is read as its files' declarations one after another, in the order its manifest names
them. In a watch, a rule that reads what a rule written after it writes waits for the next watch, so the order of its
files can decide a turn (OR-8052). A module that says `Rules settle.` does not wait: its rules come to rest in the
watch, whatever their order. `Rules settle.` is the module's, written in any of its files, and every rule of every
file settles, a scene script's rules among them (a script cannot say it; its companion Kyr can).

## A query and the goal

A `Query` is a condition named, asked with its arguments (`bright(hall)`, `light(p) >= 2`). The `Goal` is a condition.
It is reached when it holds, and `run` stops there.

## An observation

An `Observe` line is perceived by a company where it stands (`perceived(actor, dark)`), and what it `teaches` is
learned (`learn`):

- by its sense (`by smell`, else its aspect's: a sound heard, a thing felt touched, anything else seen); in the dark,
  by every sense but sight;
- set `against` a difficulty, it is noticed by the company's `keenness` against the difficulty's `toBeat`, swung by up
  to two either way by the line's own id: missed below it, told at it, sure at five or more over;
- `noticed by` a capability, only by a company `capable` of it;
- `at` its place (from one end only, where it says `from`), `within` an area anywhere inside it, `beside` a way from
  either end; at a variable place (`at ?r`, `beside ?w`), once for each its condition binds that the company is
  at or beside;
- `near` a thing, where the thing is near the company, and only while the thing is noticed. What is near is a relation
  the setting declares and the reader asks for (`ObservationSetting`: carried, guarding a way, inside an open box,
  travelling with someone); a reading given none leaves a near line unread;
- while its `when` holds, and what it is `of` is noticed by the company (a module's `noticed` query, where it has one);
- what two lines say alike is said once; a place's own lines come before the rest.

Kyrie's runtime reads them by this reader alone, declaring its setting's near (test/observations-court holds its
indexed near to the same relation said as a predicate, over every place of the reference country).

## An objective

An `Objective` is an aim the world holds while its `when` holds (`aims()`), in the order the module writes them, with
what it is `toward`. How a page leads to it is a host's. One written `after` another of its module is that one's next
step (`Objective.after`): it changes nothing of when either holds, and what is made of it is a host's too.

## Not yet

- A rule's place and its anchors (`at`, `near`, `within`), and what is heard, are a host's.
- A refusal from a change names no line (OR-1843).
- `Kind thing.` is the door's own. A host that has its own `thing` (Kyrie's kernel) installs the door without that
  line.
