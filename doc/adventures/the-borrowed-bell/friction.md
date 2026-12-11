# The Borrowed Bell: authoring friction

Evidence from the plot, the first script pass, the material-state pass and the
placed-world pass on 10 December 2026.

## BB-1. Descriptive speech tags collided with unrelated cast names

**Found while lifting.** `says the second` in Parliament of Books was raised as
`THE SECOND`, then bound to the Second Canto rather than the clerks in view.
`Dagny's` and `Mr. Edwin Tolley` exposed the same ambiguity from a different
direction.

**Need.** A descriptive tag and a punctuated or titled cast alias must not share
one fuzzy-name path.

**Made.** The raiser treats an article-led tag as descriptive unless it exactly
matches a cast name or alias; aliases are searched by their parts. Tests pin
the Second Canto collision and `Mr. Edwin Tolley`.

## BB-2. A kept person used by an act was omitted from the raised script's cast

**Found while lifting.** Patient Star's rule changed Garret's willingness by a
Mercy phrase. Garret was kept in Kyr, but the script mentioned his id without
naming him in its front matter, so the raised ids check could not lower the
phrase.

**Need.** A raised script's front matter must include every kept person an act
in that file names, not only a person it cues in dialogue.

**Made.** The raiser names every cast id used anywhere in the generated script.

## BB-3. A deep Thing with script choices did not stay a Thing

**Found while authoring.** A `THING` page with a `* choice [...]` treated its
state lines (`SET`, `LOOSE`, `CARRIED`) as speakers. The same page is routed
through `SceneOptions`, so the Thing's page lowering never gets to interpret
its states.

**Workaround.** The shard owns its own `shard.scene`, and each transition is a
plain Thing `Change`. The state prose still lives in the script; the choice
labels and state transitions remain Kyr-shaped Thing parts.

**Cost.** The material mechanism is readable, but not yet fully on the
screenplay's own vocabulary. A small dialect cut should lower Thing choices as
`Change` values while preserving their success prose and explicit flow.

## BB-4. Claims need one comma and a cast identity the author may not yet know

`held by Mara Venn firmly` was parsed as one cast description. The current
front-matter form requires `held by Mara Venn, firmly`.

The error did name the cast miss, but the syntax looked like ordinary prose.
The worked example should show the comma in its shortest form, not only in a
large reference script.

## BB-5. A glossary claim is testimony, not known fact

The first condition used `knows(party, loan)`. The claim form creates a belief
entity; `(you hear the loan)` writes `heardOf`, so the condition must read
`heardOf(you, loan)`.

This is semantically right and the errors were explicit. It is still a new
author trap because `facts:` use `knows` and `claims:` do not.

## BB-6. A page break is mechanically meaningful

Without `---` before a following `SITUATION`, its prose and heading were folded
into the last Topic's result. The player saw an impossible situation at the
priory while still in the market.

The script linter does not currently warn that an indented page's capitalized
heading has been swallowed by the prior option. A page separator or `Scene`
flow validation should name it before play.

## BB-7. An ending is not a state summary

An ending conditioned on a loose shard fired on the loosening act, before Mara
could propose a replacement. The design needed an explicit "leave it so" act
and a `marketLeft` fact.

This was useful authorial pressure: ending state and the player's choice to
accept it must be different facts. The script should make that distinction
visible in examples.

## BB-8. Authored cities do not interoperate yet

Directly placing Cavel in Quittance, Calamy or Sennet would create separate
namespaced people and no shared state. A province cannot import another
province's town.

**Workaround adopted.** Cavel lives once in the generated-town factor scenario.
Six province entries bind to that scenario's exported person and two facts.
This is the same herald mechanism already used for Merrowdale, Low Water and
Tolleth.

## BB-9. Optional herald state is not a prerequisite

A placed adventure needs to read the herald when present, but still load where
an old or standalone world has none. The placed bundle declares optional
imports; the standalone module supplies the same fact ids as unasserted
placeholders.

The local mark-and-witness route proves the adventure without a herald. Cavel's
two facts add a different witness route and do not become a gate on play.

## BB-10. Scenario lint is not world lint

`bin/kyrie lint data/scenarios/factors.scenario.json` reports `@party`
unresolved because that role is bound by the generated world. It is not a valid
standalone proof.

The reliable checks were scene lint on the scenario's own files and the
existing world-assembly factor handoff spec, which proved the scenario is
placed once and bound to every country that names it.

## BB-11. A province earns two more obligations than a standalone adventure

Bell Landing could not be entered through the shared world merely by appearing
in `countries.json`. Every province also needs a first-town lead, and every
returning character needs a local evidence-gated succession witness.

Mara's town lead follows the factor-side rubbing. Her seat reflection opens only
after the company has made a replacement promise, teaches a durable fact, and
is listed in the Empty Seat's proposed Act III contributions. This added two
small authored surfaces, not a hidden exception.

## BB-12. The fifty-ninth province exceeded the edge fit

The world can place every existing province by its side and terrain, but there
was no suitable edge cell left for one more. The new entry was silently absent
from a kite world's province report.

Marking Bell Landing `late` gives it the supported interior placement contract,
off the first country's edges. The all-adventure world test then holds all
fifty-nine provinces again.

## BB-13. Herald choices must be facts, not imported relations

The first Cavel arc exported `cavelReturns(group)` as if a relation were a
module import. It bound as a name with no signature, and Bell Landing failed
when the placed module compiled.

The working form is an ordinary exported fact: the player learns
`cavel_returns` or `cavel_keeps`. That matches the existing herald contract
for news, knowledge and evidence, and keeps the choice replayable as a
world fact.

## BB-14. Optional pages belong to the placed bundle

Mara's reply to Cavel cannot live in the standalone `story.scene`: in a world
without the herald its condition is permanently false and lint warns that the
act has no possible target.

The response moved to `cavel.scene`, which only the placed manifest installs.
Standalone play remains complete; the generated world gains a page.

## BB-15. A chosen character arc needs a gate, not only alternate prose

Mara's duty choice now writes `maraReleased` or `maraKeepsDuty`, and the shard
cannot be handed on until she has chosen. The two endings read those facts.
Without the gate, a player could reach the old generic ending while both new
character outcomes were still available.

## Verification

- the raiser now dry-runs and writes all eleven adventures that previously had
  no scene script;
- the stable-id raiser spec passes on the established corpus;
- The Borrowed Bell has a local and a Cavel-assisted path;
- both Bell Landing endings are pinned by visible-label journeys;
- the factor herald is still placed once and bound to multiple provinces.
