# The Long Firing: friction

## Intent
A pot-town fires its seven-chambered kiln once in seven years, in one night. The Firemaster will not fire above six and will not say why: the Aenean-built crown is cracked, and a white burn brings it down. The town's best order (Hessel's Pump Room tiles) needs white heat. Fuel is short. A child is hiding in a chamber that will be bricked up. The player chooses what the town burns and how the arch is held, and every household's fate is read at dawn from the Pinging, the sound of glaze crazing as it cools.
Deliberately not a ledger, a bureaucracy or an ancient obligation. The secret is physical and loving: an old woman fighting a wall with a lamp and a flat hand.

Links to the world: Hessel (the Pump Room, Mrs Scrope's cracked tiles; pump-scale as flux), the Aeneans' fish-and-flame stamp on a keystone (said once, not explained), Aenean ownership of a thing the town learned to light and never to mend.

## What works
- Three ways to the white burn, each costing something different: the ferry chain (Bede's ferry), Verrey's own men under the arch (needs him told, and his father's lamp), or pump-scale and a modest six (needs Hessel and Verrey's pride).
- Verrey, Isolde and Ottilie are each asking for something that harms another, and each turns out better than their first line.
- Nettie in the fifth chamber: found by day, she lights the kiln; missed, she is bricked in, knocks at the fourth hour, and the milk-ware pays for her rescue.
- Fuel is a real cost: fence (cows in Hessel), pears (Ottilie's husband's), racks (smoke on Isolde's cups).
- The ending is a quiet sound rather than a score.

## Journeys tested (specs/first.kyr, 12 passing)
glory by chain, glory by Verrey's crew, flux at six, grey firing, the crown falling, Nettie bricked in, the night watch with Ottilie, never lit. Passing tests are not play; no human has played it. I read the glory and fall transcripts only.

## Incomplete or thin
- Only one company member; no calling-keyed beats. No fight and no physical danger to the player: the danger is to the kiln.
- Bede's wife's bowl is mentioned and never paid off in play beyond a fate line.
- Heat is one number: no chamber-by-chamber placement of ware, so Isolde's and Verrey's fortunes are decided by a few flags, not by anything the player stacks.
- The ending fate chain is long; after unstacking the player reads about seven paragraphs.
- Pump-scale must be glazed before lighting, so a player who learns of the arch at night cannot use it. Intended, but unsignalled.
- Browser preview built and served (HTTP 200); I did not look at it by eye.
- The verify note about fatedWood in a "last case" is a false alarm: the fate chain is exhaustive over its endings' own conditions.
- Deem not used. A hand-written adventure has no place to hook a module-local table; for the ware descriptions at the Unstacking that would have given real seed-to-seed variation.

## Authoring difficulties
- A Result's `when` reads the measure after the action's effect, which I learnt by playing a stoke and getting the wrong colour.
- Text cannot interpolate a relation's value, so "what the town burned" needed three chained rules.
- Spec waits (`=day 2 9:00`) are good; one step before the walk begins must be `?`-prefixed to avoid duplicate-travel failures.

## Proposed Kyr/Deem improvements
- Conditional clauses inside a single `says` (an "and also when" for Rules, as Endings have).
- A way to give a hand-written module a Deem table for outcome prose.
- A lint that spots Results keyed on a measure the Action itself changes.
