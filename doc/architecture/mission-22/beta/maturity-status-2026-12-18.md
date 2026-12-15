# The maturity properties of r4 §6, read against the code (18 December)

r4 §6 asks for the status of six properties "against the actual maturity obligations", not as a package diagram. Each
below is what was measured or read on 18 December (main at 873ba9601 and the day's branches), its verdict, and the
row that carries what is left. The layers spec (test/small/layers) and the cycles spec hold the import graph at zero
wrong-way edges and zero folder cycles; these properties are about meaning, which an import graph cannot see.

| § 6 property | Verdict | Evidence | Left |
|---|---|---|---|
| 1. The language comprehensible and testable without Westernesse | **holds, narrowly** | packages/kyr-lang imports only ohm and Deem; its own 18 spec files (59 tests) run alone in 1.9 s. But only 18: of test/small, 18 more specs need kyr-lang alone, and 15 of them prove a language form on Westernesse's adventures (clock-routes on Sallowfield, company-pursuit on the Wrong Boat, declaration-parses on Hessel and Quittance) | the language's proofs as fragments in its package (OR-8703); `earned.ts` in kyr-lang is the product's rule of which surfaces a find earns (lenses, the map, the encyclopedia, the journal), not the language's (OR-8710) |
| 2. The runtime executes a minimal domain without a client or Westernesse's player machinery | **holds at the lifecycle** | test/small/boundary-allotment: an allotment society on the shared rules' kernel alone, no canon, played by talk and a vote to its end, saved and taken up again. It runs through PlaySession and the presentation (Narrator, ScreenModel), which are the generic player's | a runtime-only run (a command executed and its result read with no player layer) is not yet a spec; kyr-rules (OR-8704) is its smallest form |
| 3. The player layer exposes an authoritative participation contract without a presentation | **does not hold yet** (one of its two authorities moved the same day) | PlaySession imports nine presentation, ui and frame modules. Two carry authority: a command is resolved against the presented rows (PlayerView.resolve through the frame's choice ids, with a fallback by a row's place among its siblings), and the aim the company follows (`current.following`, `current.resume`: saved, and a part of CampaignReading's key) is written by src/presentation/undertakings.ts and src/ui/aim-open.ts | the command's identity on the offered act (language gate 2's remainder: OR-2324, OR-8068) carried by the coordinator (OR-8696); the aim's transitions moved into the player's participation model, presentation reading them (OR-8709: closed the same day, Pursuit in src/session, held by test/small/presentation-writes-nothing; its remainder OR-8712, a resume decided by building the page) |
| 4. Clients determine no meaning, availability or consequence | **mostly holds** | focus parity 0 apart; client decisions 0 (client-decisions.json); the page reads words in 7 places (test/small/text-inference-ratchet: 5 of them the hidden map's board, 2 the resting scene's plates) | OR-5201's seven, the resting scene's two first |
| 5. Setting concepts do not silently become universal runtime semantics | **partly** | the canon-reads ratchets hold the runtime's reads of the canon falling; one verified boundary leak is still pinned failing (test/small/boundary-leaks: a campaign of its own cannot make a company of its own kinds of people). The fight, its rounds and its rewards are orchestrated in Campaign itself (executeAsync's battle loop), which every domain inherits | the pinned leak; the structural ply (r4 §8) is where a fight's orchestration becomes one installable protocol among others |
| 6. Campaign-local state, catalogs and rules do not leak across sessions | **held, by construction** | test/small/installed-alternating (two installations alternating in one process). The sweep of process-wide caches over an installation's answers found four kept by whichever installation asked first: the conditions a harm sets off, composed things, a member's ability rows, creation cards (OR-8702, closed; test/small/harm-triggers-installed, four cases, each failing on the old cache). test/small/installed-caches now refuses a new process-wide Map in any module that reads an installation unless it is named with why it is sound (it fails on the old AbilityRows cache) | module-canon's parsed canon, kept by its texts but parsed in the installation's vocabulary, not yet shown sound (OR-8711) |

## What it means for the order

- Properties 3 and 4 are the same seam as r4 §7's complete command: one authoritative answer to what this participant
  may do and has committed to. OR-8695 (one projection per command) and OR-8696 (the coordinator returning the
  result and the projection) are where a command's identity stops being a presented row's id and the aim followed
  stops being presentation's to write. That makes them worth doing for authority, as the still turn's count already
  showed they are not worth doing for speed.
- Property 6 now holds by construction: the guard refuses the class, not only the four found.
- Property 1 is cheapest to deepen and pays the inner loop directly: each language proof moved from a Westernesse
  adventure to a fragment in kyr-lang's own tests is a spec that needs no world (OR-8703, OR-8706).

## A command's identity, read (18 December, for OR-8696)

Over the golden walk's first sixty lines, 2,658 offered rows: **97.7% carry an id that is not their act's**. The row's id
is an abbreviation of the grounded act, its actor and context bindings dropped (`put_item(<the longsword>)` for
`put_item(party, <the longsword>, <the member>, <the place>)`; `wait` for `wait(party)`), and the session turns it back
into the act through the presented frame (PlayerView.resolve: the frame's rows, then a row's place among its siblings
as an older build kept it, then the act's own id as the last resort). Every row already carries the grounded act and
its bound identity (`{installation, declaration}`, OR-7968).

So the participation contract can take the act itself: the coordinator (OR-8696) offers the grounded acts with their
identities, a client sends one back, and the row's id stays what it is for, a key for the page and the kept
transcripts. The positional fallback (ChoiceIds) then serves only old transcripts, and can be retired with them. This
is language gate 2's remainder (the offered row carrying the identity, OR-2324) and property 3's last authority, and it
needs no new representation: the projection already holds it.

## The language lifts gamma needs, read (18 December; r4 §9's list)

| An ordinary creative operation (r4 §9) | In Kyr today | Evidence |
|---|---|---|
| A capability, its conditions, costs and effects | **partly** | Perks are authored in Mercy (`Perk far_seeing … { Teach insight. Raise will saves by 1. }`); of 426 abilities, 37 are written in the Kyr effect language (`Heal 1 health to ally.`), the 340 generated from Orsino only typed JSON |
| A people or a calling | **no form** | ancestries and callings are the catalog's JSON alone; a module may declare a kind of thing (`Kind`) or a species `like` another, not a kind of person: the boundary's one pinned leak (L1, test/small/boundary-leaks) and the first thing Tethys and gamma's constitutional variation need |
| A historically intelligible situation; a character, relationship or undertaking | yes | situations and kits, the scene dialect, `Person`, objectives and milestones, promises |
| A question, answer, challenge and consequence | yes | `Topic … when … once`, `answering`, `Action` with `Resolve check(…)`, `On success`; the authoring exercise (authoring-exercise-2026-12-18.md): 15 lines, no native change |
| A generated creature, object or place | yes, untyped | Deem templates (`.kyrt`), variations, `Species … like`; but a template's placeholders are untyped (a `{x}` may be a name, a number, a condition, words, a duration or declarations, known only to the TypeScript writer that fills it), so a template cannot be checked by its file (OR-8707) |
| A higher-level process kept whole | partly | Occasions, Promises and Routes survive as declarations; the structural ply (r4 §8) is not yet authored |
| The mechanics explained to a person | generated | MechanicsText from the typed effects, for every ability, whichever way it was written |

The lift that unblocks the most: a people and a calling declared in Kyr (OR-8713), on the Perk's pattern (a
declaration of what is granted and taught, read by creation and the rules), which closes L1, lets Tethys make its own
company, and puts gamma's ancestries, callings and Arcana in the language.

## Why the resume reads the page (18 December, night; OR-8712)

A reader of whether a set-aside aim stands open, built without the screen, agreed with the page's verdict 22 times in
28 and disagreed 6, each settled only by the page's rows. The cause is deeper than the resume: **the aim's lead
itself** (AimLeading.lead, where the gold points) reads the screen's exits, which are the presented rows grouped, and
the aim's frontier is the union of about ten exits ordered behind ones that read the candidate rows. So the golden
path, which the session follows and the page gilds, is derived from presentation. The design on OR-8712 (a lead read
from a Stand of the world, the verdict apart from which row is gilded) is the same seam as OR-8094's gold, and it is
where property 3's third authority, after the command and the aim followed, comes out of the page.

