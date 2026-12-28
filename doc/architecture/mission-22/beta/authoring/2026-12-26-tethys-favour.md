# A favour aboard Halcyon Station: what it cost to write

26 December 2026. The second authoring exercise of OR-9280, on OR-11669's commission. Its author was an agent, given
[authoring.md](../../../../dev/authoring.md), the manual it links, the content of `data/` and the tools' own words.

**The piece** (data/adventures/tethys-halcyon/halcyon.kyr). Sully, at the Gilded Comet, asks it for Dova Osei, who sits
on the concourse and asks nobody. Her air runs out at 6:00 p.m., and the ore hauler takes her to pay for it.
Ilse Varga may be talked into losing the debt (a check, one try): Dova is then at the Comet. Or Dova is asked about her
last ship, and Okafor is told (no roll): Dova is then in operations. Kept either way, she says how a cold core is fed,
and the outpost's core wakes in ten minutes with no roll. Refused, Sully serves the table behind first. Run out, she is gone
from the station, and that way with the core is never offered. Never heard of, she is gone all the same, and the episode is as it was.

## The numbers

| | This piece | The herb-dealer's boar (18 December, from OR-9280's row) |
|---|---|---|
| Native files changed | 0 | 0 |
| Lines of Kyr | 62 (758 words, 422 of them readable in play) | 15 |
| Lines of spec | 62 of Kyr, 41 of TypeScript | not kept |
| Start to first version that lints | 4 min 30 s (15:00:14 to 15:04:44), nearly all of it reading | not kept |
| Start to first spec that passes | 9 min 15 s (15:09:29), two of them waiting for a slot of heavy.sh | 4 min |
| Start to last spec that passes | 21 min (15:21:20) | not kept |
| Edit-and-run rounds | 20: 2 to lint, 5 more to the adventure's specs, 13 after, 9 of those on the aims | not kept |
| Engine read to write it | once | not kept |
| Papercuts | 12 | 4 |

Forms used: Thing with states, Measure said `as time`, Person with `Greets … when` and `Greets again`, Topic with
`answering`, Action with `at … with` and a check, Rule `heard at`, `heard near`, `heard within` and `once`, Objective with
`until` and `toward … by`, facts, relations. No scene, no Mercy, no situation of the library.

The words were given back from the notes at the head of eleven modules: the corpus went from 1,608,063 to 1,608,010.

## The one look into the engine

The page followed the first aim and lost the second. `src/presentation/undertakings.ts` (`part`) says why: one aim is the
next part of another where their ids have as many words and differ in the last alone, and so with the answer that gives
them (`dova_air_yes`, `dova_air_ask`, `dova_air_kept`). The sentence that would have saved it, for authoring.md's
Objective: "Name the aims of one errand, and the answer that gives it, alike but for the last word: the page goes on from one to
the next by that." The instruments that hold a walk (scripts/census/held.ts, test/support) were read as the commission allows. Engine files
were looked at again for no line of the piece: to be sure that no page shows a module's Description, and no trace keeps it.

## Papercuts

1. `Action … with broker at comet` is refused with `Expected "{" or "for"`. The order is `at`, then `with`; no message says it.
   *Mended 26 December: the refusal says the order.*
2. **An aim whose end is somebody's being in a place is led to by nothing.** With `until` a Query of `at(dova, ops) or
   at(dova, comet)`, the page said in operations "nothing that would further it can be done here now", over the act that ends it.
   A fact written beside the move (`Assert kept(dova). Assert at(dova, ops).`) mended it.
3. **`until` alone leads only where `toward` points.** authoring.md says the page "leads to what brings the end about".
   One aim toward Dova led nowhere between her answer and Okafor's desk. Two aims are needed.
4. **Two aims with one end call the first lost.** Given over to the second by `not knows(party, dova_cores)`, the first is told as "Your aim is
   past doing". Each step has to have an end of its own.
   *Mended 26 December (OR-12076): the first is led on to the second. One end is now the way to tie two steps.*
5. `toward chief` is no lead until she has been met; `toward ops` leads there and not to her. `toward chief by ops` does both
   (the first two tried before 2 was mended).
6. A person whose `Greets` all wait on a condition that does not hold is spoken to, and the page is blank.
   *Mended 26 December (OR-12297): they turn to the company.*
7. `Greets again` is not said at a first meeting, nor a second `Greets` at a later one, so words for both are written twice
   (data/origins/weir/origin.kyr does so for Nest). A rule says Dova's thanks instead.
8. A spec may have one `Expect told`. Only failing says so.
   *Said 26 December: authoring.md now lists every step and claim of a spec.*
9. `Given state(shuttle, free).` did not open the shuttle's way on the next press.
   *Said there too: what waits on a fact given answers with the press after, not at once.*
10. `bin/kyrie verify` takes the campaign's name (`tethys`) and then finds no tests, the specs lying under the folder's
    (`tethys-halcyon`), a name it refuses.
    *Mended 26 December: a campaign's specs are those of the folders it installs.*
11. `--probe "hour clock"` ends in a stack trace; a measure is `--probe "#hour clock"`.
    *Mended 26 December: a measure is answered with its `#` or without, and `kyrie play tethys` finds the campaign.*
12. A spec that names the Tethys campaign counts as starting a whole world, a count that may not rise, though it is one module.
    The held walk stands in test/boundary-coexist, which plays that campaign already.

Said in two places: the guard `agreed(party) and state(board, due)`, in both aims. The hour is said once, as a number.

## Is a change of several steps written twice? (OR-11271)

**In Tethys, yes: three times, the third mine.** `restart_core`, `warm_core` and `feed_core` each write
`Assert powered(lab). Assert knows(actor, relay_found). Assert knows(actor, fault_found).`

**In the fever, yes: twice.** data/goings-on/fever/situation.kyr, in the act `sit_up` and in the rule `kept_by_sister`:
`Assert mended(mother). Set mendedOn(mother) to day(clock). Assert stale(sick). Assert stale(bark_lore). Assert grateful(mother,
party). Assert grateful(sister, party).`

**Between the two, no.** No change of several steps is in both. The nearest is a refusal: Tethys writes one fact
(`Assert declined(actor).`), and data/situations/dark-lamp writes `(the lamp stays dark) ({asker} is refused)`, whose second
half is a named change already, in Mercy. There is no data/situations/beacon in this tree. So each story repeats a change of its
own, and none is shared.

**Tried the same day, with the language as it is, and enough for Tethys.** A rule that asserts the two facts once the core is
powered is refused, and the refusal names the form wanted: a rule may not change what is known, it teaches what it says. The log
is what says it. `lab_log` is now two observations, one teaching each fact, and each of the three acts asserts `powered(lab)` alone.
The three acts were played both ways, nine starts each:

| | each act asserts the facts | the log teaches them |
|---|---|---|
| when the facts are known | in the act's own command | in the act's own command |
| the record of what was learned | both facts, each with its note | the same |
| the aim to learn why the outpost is silent | met, by `relay_found` | the same |
| the way led to it and home, by any of the three | the act, then the airlock | the same |
| the page | the act's result, then the log | the same words |
| the act answered (middle of seven, ms) | 84, 63, 54 | 85, 59, 51 |

The author writes the facts once, beside the words that carry them, and a fourth way to wake the core needs neither. The fever's
six are not knowledge, so a rule waiting on `mended(mother)` can say them; that one was not tried. A named change (OR-11271) waits
for a repetition neither form can carry.

## What the language lacked

Nothing stopped the piece, and no operation of Kyr was missing for it. Two are wanted by it: an end that may be a person's place
(papercut 2), and a step that belongs to a larger aim, so that the larger one is not called lost as a step is done (papercut 4).

## Written again, 28 December (OR-12937)

The same favour, its answers and its two aims renamed as an author might (`sully_promised`, `talk_to_dova`,
`engineer_wanted`), and an aim of something else arising on the same answer of Dova's (`pallas_berth`, to find when the
liner sailed). Played by Okafor's way through `bin/kyrie inspect --why process`, asked of the first aim.

| | 26 December | 28 December |
|---|---|---|
| Edit-and-run rounds on the aims | 9 | 2 |
| Engine source opened | once | not at all |

Round 1: nothing was followed after Dova's answer. The inspector said that two aims had arisen with it, where each was
written, and that nothing tied either to the first. Round 2: the first aim given the end of the second, and
`not knows(party, dova_cores)` in its condition. It was led on to the second, and the inspector said by what. The
station's specs passed. Papercut 4 is mended, then: one end for two steps leads on from the first to the second
(OR-12076), and is the way to tie them.

No name ties two aims any more. The sentence asked for above was in authoring.md for two days and is out of it; the
favour's two aims have one end; and the inspector writes out the end to give where nothing was followed.
