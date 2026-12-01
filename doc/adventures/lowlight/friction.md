# Act Three at Lowlight: friction

## Creative intent
A wonder with a clock: the sea leaves the Pellmouth Flats for one night in thirty-one years, a drowned theatre stands open, and its
play has never had a third act. The wonder is the setting, but the story is a marriage: the Ebb-Reeve who will not pass her own
rope, the husband who is sitting under the stage peeling one apple, and a sea that wants one true sentence spoken. The company
is a go-between with a deadline. See story.md for the fiction written before the Kyr.

Ties to the world: Iscoed's marsh coast, the Water-Wardens' failed sea-gates (they built the Playhouse for the sea-folk and lost it),
the Rì's grain-money at Porthalen, a critic of the Colleges at Dun Rìerdan. Nothing here is a ledger, a debt or a bureaucracy.

## What works
- Deem variation that changes the route, not the wording. Four masks are dealt six gifts at install (`(1d6)` each) and the Bore
  is early by none to two hours (`(1d3) - 1`). A tide may deal no mask that breathes water or lights; every purpose then has
  another road (Maugh carries the message and the peel, a bought lantern or Quince's whetstone gives light or mends Cue).
- One object, the unbroken apple-peel, carries the emotional recognition, and has two ways to the Reeve's hands.
- A plain mask changes what the same stage act means: the understudy cannot lie, and A True Sentence replaces A Good Understudy.
- Five endings plus Set Down (the Bore as a cost, not a death) and a Quiet Night.
- Tests: nine journeys, including mask-hunting by wearing, a gill-mask descent, a company of Quince and Tibyl, the Bore, and the dark stage.

## Verification
`bin/kyrie verify lowlight`: lint clean, names free, 9/9 tests, reach 11/12 rooms (kitchen needs a gill mask; the journey test
visits it), greedy reach ends by set_down. `voice repeats` lists only the shared virtue wordings the six gift texts reuse across four masks
(intended) and a few phrases ("three hundred years", "the pit is full of grey", "past the post") that a pass could vary.
`bin/kyrie preview` built and served the page (HTTP 200); I did not look at it in a browser, so no page-level judgement is claimed.
Not human play, and not tested by journey: marde_plain (wear plain, then reach the Stair in time), mg_afraid, mend_oil, mend_mask,
the Marde walk with Tibyl and Quince together under the Bore, and every case in which the Bore arrives mid-scene.

## Incomplete
- The Bore can only come early by two hours; a worst-case tide makes the Maugh route plus Marde's walk very tight. That is
  intended, but needs human play to judge whether it is thrilling or merely unfair.
- Marde and Holin never exchange a line in play; their reunion is the ending's epilogue. A staged exchange on the boards would
  be the next improvement.
- Not installed as a province: data/adventures/countries.json is a global registry and was left alone. It needs an entry (a coast
  or marsh country, marker the Playhouse, `beside` marsh/coast) and `after` lines. World events (a Long Ebb played to its end)
  would belong in data/imbar/events.kyr; local relations carry the consequences for now.
- placed.json and placed.kyr are the scaffold's; not exercised.
- Overlap to review at integration: Windfall (a Wardens' orchard on the Saltings), Wet Drusilla (the Ebb, a sea that left for
  good), Gosse's Company (players). Lowlight differs in kind (a night-long wonder with a tide clock and a marriage) but shares the coast.

## Authoring difficulties
1. The clock starts when the campaign does (morning in standalone play), not at dusk. Journey text ("the sun low behind you") contradicts
   a night festival. A campaign or scenario `start hour`, or an Occasion that moves the day's hour, is needed.
2. `hushed`, `stage`, `box` and `plain`-like words are shared names; the compiler says so one at a time. A single list of reserved
   names would save passes.
3. Recruiting (`willing`) retracts `at`, so `at(marde, boards)` is false for someone who walks with you. I wrote `travelsWith` queries
   beside every `at`. A `present(x, place)` that covers both would remove a family of bugs.
4. Deem draws are keyed by seed, and a test must find a seed that deals the gift it needs. I wrote seed-searching helpers by hand.
   A way to say `Journey.start(campaign, seed, { deal: { virtue(widow): 3 } })` would make branch tests direct.
5. Masks had to be written four times by a script (virtues x masks), because there is no way to say "a Thing of this kind, one of
   these, drawn". A `Draw` over a list of states would turn 150 lines into twenty.
6. Placing an actor by `Assert at(actor, room)` works and moves the company; people who travel with it do not obviously come
   with it, so `go_under` refuses while anyone walks with you and says so in a sign.
7. `Result … when` gives only the first holding line, so the curtain-call beats (Quince, Cue, Tibyl) are separate rules told with the ending.
   That worked; ordering relative to the ending's epilogue happens to be right.

## Proposed Kyr/Deem improvements
Start hour for a campaign; `present()`; a draw over states; a test seam to fix a draw; a lint for `Joins` text with a shared name.
