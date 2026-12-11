# The Borrowed Bell: interoperation passes

The plot began as nine fragments spread across one country. The useful
question was not whether names could be repeated. It was whether another
adventure could change what this one knows without importing that adventure's
private state.

## Pass 1: direct cameos

I first considered putting Cavel, Mara or a bell-mark in Quittance, the Grand
Tour and Parliament of Books. I rejected it.

An authored province is its own namespaced module. Duplicating Cavel would
create three different people with one display name; placing him only in one
city would not let the other province read his state. Directly sharing a city
is still unsupported ([the authoring trail, page 7](../../../packages/kyr-lang/doc/user-guide/introduction/settlements.md)).

## Pass 2: portable objects and words

I next tried the fictional fragments as portable evidence:

- an insurance seal in Quittance could carry the curved tooth;
- a line from a book in Parliament could preserve a verse of the Loaning
  Litany;
- a door inscription in the Grand Tour could remember what the priory had
  promised;
- an old bronze lot in Low Water could be weighed, sold and handed on.

These are good editorial places for later fragments, but words alone would
not make the next adventure different. The fragments need a shared fact, an
ordinary item or a person whose state is bound from the world.

## Pass 3: use the shared herald

The existing bronze-factor scenario is already an interoperation contract. It
is installed once in a generated town and bound into:

- Merrowdale, The Long Man;
- the Bowl of Ammerlin, Low Water;
- Tolleth, The Dorothea and Skerrow;
- Bell Landing, The Borrowed Bell.
- Quillet, The Eel Bell;
- Sennet, The Grand Tour.

I added Brother Cavel to that one installed scenario. He exports:

- `cavel`: the recurring person;
- `bell_borrowing`: the bell-mark and what it belonged to;
- `bell_road`: the direction the fragments took.
- `cavel_returns` or `cavel_keeps`: Cavel's final choice, imported only by
  Bell Landing where Mara can answer it.

Bell Landing imports those exports as optional facts. The placed form can use
them; the standalone campaign declares harmless placeholders, so the slice is
also playable without the herald.

The player must gather both Cavel clues before Mara accepts his rubbing as a
way to witness the shard. The local route remains available: the company and
Mara can copy the mark and put both their names beneath it. Cross-adventure
knowledge adds a second route, not a required one.

Sount uses the same two clues to read the Grandam's missing ownership. Tolley
uses them to read the "other side" of the House's promise. Neither Eel Bell nor
the Grand Tour requires the facts; each gives a different local observation.

## Pass 4: consequences, not a cameo

Bell Landing now has one material sequence:

1. hear a claim about the bell;
2. name a witness to the shard;
3. loosen the shard, changing the market immediately;
4. choose a common replacement, or leave the old rule removed;
5. give the shard to Mara, or end with the market arguing over its measures.

The shared clues change which witness route is possible. The local state
change remains ordinary to the world: the Thing's state, a named promise and a
milestone are what later modules can read.

## Candidate fragments for the next expansion

| Adventure | Fragment | Shared consequence to prove |
|---|---|---|
| Quittance | a Founders' mark in an old assurance policy | a policy becomes valid or void when a borrowed piece changes custody |
| Parliament of Books | a torn line of the Loaning Litany | a copied claim reaches a different keeper without moving that adventure's private state |
| The Grand Tour | a threshold that works as a promise | opening or closing a door consumes or restores an exported witness |
| Low Water | a bell-metal lot in the factor's custody | the same weighed lot changes hands in the generated town, the Bowl and Bell Landing |
| Half the Hive | a guide drawn by the path a bell once carried | a named route survives the departure of the people who first knew it |

These are not defects and are not wired in yet. Each needs an ordinary shared
fact or item before it is more than a reference in dialogue.

The first row of that table is no longer a mere proposal inside Eel Bell:
Cavel's clue and Sount's Grandam now form one physical reference. The other
candidate rows remain editorial direction.

## The call

Use one recurring person through the herald seam, not copies in separate
cities. Use a few shared facts as the breadcrumb chain. Keep each adventure
complete without them. This costs a small shared scenario and optional
imports; it avoids duplicating identity, state and dialogue across authored
modules.
