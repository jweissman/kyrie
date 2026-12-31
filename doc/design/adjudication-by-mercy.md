# Open-ended adjudication through Mercy phrases

Built as `propose_ruling` and `rule` (DR-472; first designed under DR-469, OR-12011). What follows the next heading
is the design as it was proposed; "As built" says where it went further. The owner asked, on 26 December, to "round out adjudication into general
open-ended Mercy eval".

## Where it stands

`propose_adjudication` and `adjudicate` covered one case, the Merrow relief's surety, until DR-675 took them away with
the one-shots. The extension behind it,
data/adventures/the-long-man/relief/bond.kyr, is an ordinary Kyr action with five parts:

- guards (`Requires …`);
- a time;
- a keyed check (`Resolve check(actor, persuasion, dc_fair)`);
- success and failure effects;
- a line for each outcome.

The service installed it on a private copy of the session, found the grounded action, showed the terms, and committed
only on a second call that named the same proposal id. Nothing about that path was particular to the surety except
the file.

## The general form

A narrator proposes, on the player's explicit attempt:

| Field | Meaning |
| --- | --- |
| intent, reason | The player's words and why the narrator allows it; public on commit, as now. |
| actor, at | The company, and where it stands; never chosen freely. |
| skill, difficulty | From the catalog's skills and the rules' difficulty ladder. |
| success, failure | Each a short list of Mercy phrases from data/rules/scene.mercy, such as `Nell liked that`, `+1 clue [the rod]`, `pay Hob 2 gold`. |
| result, otherwise | One line of prose each, kept apart from the effects as authors' are. |
| minutes | Bounded by the action's kind. |

The service lowers the phrases with the same library the scene compiler uses (`SceneModules.phrases`). From those
and the fields it writes one Kyr action, installs it on a private copy as the bond is installed, and offers the
terms. On commit, the keyed draw resolves the check, so a replay gives the same result. The receipt's category is
`adjudicated`, its intent and reason public, its effects the typed delta.

## The guardrails, mechanical

- **Only on an attempt.** The intent must not match an offered action (as now): the ordinary act comes first.
- **No phrase outside the library.** Free Kyr is never accepted; an unknown phrase fails as it would in a scene.
- **Never a fall, a death or a system shock.** Phrases that touch hit points, conditions, death or revival are
  refused by name. So is any proposal while a member of the company has fallen (built: PlayAdjudication.prepare).
  Death is the dice's alone.
- **Bounded magnitude.** Gold, standing and gifts are capped per proposal, from the purse and the setting's scale.
  The world's economy is not to be printed by talking.
- **Once per intent and revision.** A refused attempt is a fact (`tried(actor, intentKey)`); the same request is not
  rolled twice in the same circumstances.
- **Every present change in the receipt.** The adjudicated action is an action like any other: its consequences are
  told from its delta, and the told-is-not-done rule holds.

## Why phrases rather than free expressions

Mercy phrases are already the authors' vocabulary for what a scene's act does. Each carries its `needs`, and each
is held by the phrase-collision tests. A narrator who can only speak in them cannot reach the world's private
truth, nor make a change that an author could not. Growing what a narrator may adjudicate is then the same work as
growing what an author may write: one vocabulary, one set of guarantees.

## What it costs, and the order

1. Lower a phrase list to Kyr effects outside a scene file. The scene lowering takes whole scenes today; it needs a
   function for one act's effects.
2. Compile a one-action module at run time and install it on a copy (the bond is precompiled to bond.json).
3. Draw the guard lists and caps from the catalog; refuse by name.
4. Specs: one adjudication accepted and replayed to the same digest; one refused for touching hit points; one
   refused for magnitude; one refused while a member has fallen.

The first two are the risk: run-time compilation must stay within a command's time budget (the engine's median
is 123 ms a command today).

## As built (DR-472)

- **Phrases or Kyr changes.** An effect is a Mercy phrase or one Kyr change of names alone (src/cli/service/play-ruling.ts).
  Free Kyr was first refused; it is accepted now because the guard moved from the words to what they compile to.
- **The vet is the authority** (src/cli/service/play-ruling-vet.ts). It reads the compiled action's changes. It
  refuses the engine's own relations (bodies, places, powers, dice), any relation a goal or ending reads, and the
  world's verbs that make things. A truth may be learned only if some act already teaches it. It caps gold,
  rations, items and standing, requires a check for a gain and refuses a failure's reward.
- **Once per attempt, or standing.** The attempt's key latches it; `standing` makes it an act of the place, once a day.
- **Saved compiled,** so a ruling outlives a reload and a replay; the run-time compile costs 0.3–0.45 s a proposal.
- **Spec:** test/play-ruling.test.ts (the vet and the writer); test/the-long-man-company.test.ts ("a ruling at the table").
