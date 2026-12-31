# Kyr, the first chapter: out of the cell

This chapter grows Kyr's hello-world, a room, a key and a door, into a small story with a choice in it. It needs
nothing of Kyrie. Each piece of Kyr below is a piece of one file, packages/kyr-lang/src/examples/cell.kyr, and each run
is that file run by the reference interpreter. test/kyr-tutorial holds the page to both, and
test/small/kyr-reference holds Kyrie's runtime to the same file, both ways through it. What each construct means
exactly is on the semantics page ([semantics.md](../reference/semantics.md)).

## Where it begins: the door

packages/kyr-lang/src/examples/door.kyr is a whole module in thirty lines. A company stands in a cell with a key on the
floor and a locked door, and four acts take it out into the yard:

```
bin/kyrie kyr check packages/kyr-lang/src/examples/door.kyr
bin/kyrie kyr run packages/kyr-lang/src/examples/door.kyr "Pick up the key" "Unlock the door" "Open the door" "Go out into the yard"
```

The door has a world and a way through it, but no choice: every act it offers is the next one to take. The story here
gives the company a choice, and the world a way to answer a wrong one.

## A world: what there is, and what is so

A module says what there is: places, the company, the things, and the words for what can be so of them.

```kyr
  Place cell "the cell" is room indoors.
  Place yard "the yard" is room outdoors.
  Company party "You" of 1 at cell.
  Kind thing.
  Entity key: thing "an iron key".
  Entity door: thing "the door".
  Entity cup: thing "a cup of lamp oil".
  Relation holding(group, thing). Relation hidden(thing). Relation locked(thing). Relation shut(thing).
  Relation oiled(thing). Relation caught(group). Relation free(group).
  Measure noise(place).
```

A relation is a fact that holds or does not (`locked(door)`). A measure is a number kept for its arguments
(`noise(cell)`), 0 until something changes it. The world begins with what the module asserts initially:

```kyr
  Initially Assert at(key, cell). Initially Assert hidden(key). Initially Assert at(cup, cell).
  Initially Assert locked(door). Initially Assert shut(door).
```

## An act: offered by its guard, done by its changes

The key is under the straw now, so the company must find it before it can take it. An act is offered when its
Requires holds, and taking it makes its changes and says its words:

```kyr
  Action search(actor: group) "Search the straw" {
    Requires at(actor, cell) and hidden(key) and not caught(actor).
    On success { Retract hidden(key). }
    Result "Under the straw, where the wall meets the floor, your fingers find iron.".
  }
```

Picking up the key now asks that it is not hidden. Nothing else needs to be written for the order: the world answers
it, because the act is offered only once its guard holds.

```kyr
  Action take(actor: group) "Pick up the key" {
    Requires at(actor, cell) and at(key, cell) and not hidden(key) and not caught(actor).
```

## A choice, and a condition named

The door's hinges are dry. Opened dry, they make a noise, and the cup of lamp oil on the floor can quiet them. An act's
change can be guarded on its own with If, read as the act begins:

```kyr
  Action open(actor: group) "Open the door" {
    Requires at(actor, cell) and shut(door) and not locked(door) and not caught(actor).
    On success {
      If not oiled(door), Increase noise(cell) by 2.
      Retract shut(door).
    }
    Result "The door swings out onto daylight.".
  }
```

A query names a condition, so that acts and rules can ask for it by its name rather than say it again:

```kyr
  Query heard(p: place) means noise(p) >= 2.
```

## A rule: what the world does after an act

A rule is not offered to anyone. After every act, each rule is read once, in the order they are written, and fires if
its condition holds. (A module that says `Rules settle.` has its rules read again until none fires.) The gaoler comes
once the cell has been heard. Its condition asks that the company is not already caught, so it fires once and then
holds no more:

```kyr
  Rule gaoler when heard(cell) and not caught(party) says "Boots on the stair: the hinges were heard." {
    Assert caught(party).
  }
```

Every act asks `not caught(actor)`, so once the gaoler has come nothing more is offered. The door's own rule for the
yard is written `once`, which says the same of a rule with no condition of its own to stop it.

## Run it both ways

Oiled first, the door opens quietly and the company is out:

```
bin/kyrie kyr run packages/kyr-lang/src/examples/cell.kyr "Search the straw" "Pick up the key" "Oil the hinges from the cup" "Unlock the door" "Open the door" "Go out into the yard"
```

Opened dry, it is heard. The run shows each act's changes, and each rule that fired after it, with the condition that
held:

```text
> unlock(party)
  The lock turns over with a clank.
  - locked(door)
> open(party)
  The door swings out onto daylight.
  - shut(door)
  + noise(cell) = 2
  gaoler fired, because heard(cell) and not caught(party)
    Boots on the stair: the hinges were heard.
    + caught(party)
Nothing is offered.
```

The goal is the module's last line, `Goal free(party).`, and it is never reached this way.

## Next

- What each construct does, exactly, with its own examples: [semantics.md](../reference/semantics.md).
- Kyr as Kyrie writes it, with time, dice, fighters and what a company perceives: [forms.md](../reference/forms.md) and
  [guide.md](authoring-a-world.md).
