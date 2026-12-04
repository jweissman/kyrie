# The four controls

The owner's playtest of 4 December: the first page showed five rows, "Something else…" among them. The ruling on
the menu's grammar is that a page asks at most four acts, and beside them the player has four baseline controls at
the level of the interface, never counted among the acts:

| control | what it does |
|---|---|
| **yes** (accept) | the positive response or act; or accepts the highlighted, soft-committed act |
| **no** (reject) | the negative response; or cancels a soft-commit |
| **see more** | the acts that are not among the four, a page at a time |
| **back** (gather your thoughts) | the page before this one; at the first page, a step back from the moment |

Wait stays in the lens rail for now.

## Who owns them

The engine. A control is carried by the question as its own (`PlaceAsked.controls`), apart from its rows, with the
same id, words, command and mark on every client. A client draws the controls the question carries and no others: the
page in one fixed place (the menu's last line, side by side, quieter than the acts), the terminal as typed words
(`next`, `back`), the runner as `page.next` and `page.back`, the Spectrum at its rows' foot. The page never invents a
control, and a control is never a fifth act.

A control is marked as any row is: by the fold of what it leads to (see more by what the pages ahead hold, Back by
what the pages behind hold), so that the gold is never lost behind one.

## On each kind of page

| page | yes | no | see more | back |
|---|---|---|---|---|
| the place at rest | *direction*: the act armed (soft-committed) | *direction*: the armed act put down | Something else… (`place:more`) while a page follows | Back (`place:back`) on every page after the first |
| a kind's own pages (Others here…) | *direction* | *direction* | More of … | Back, to the page before, or the page the kind's row stands on |
| a talk | *direction*: the answer the speaker asks for | *direction*: the refusal, or taking leave | Something else… (`talk:more`), a row today | *direction*: Back from trading (`talk:back`) is a row today |
| a trade | *direction*: buy the ware lit | *direction* | More… (`trade:more`), a row today | Back (`talk:back`), a row today |
| a fight | *direction*: the move lit, at its target | *direction*: the target put down (the hand's Back) | the hand's More… | the hand's Back |
| a question asked (a riddle, a check) | the answer that says yes, where the question is a yes or no | the answer that says no | none | none |
| creation and the pages before play | the card taken | the card put back | More… | Back |

What is built today: see more and Back as the place's controls (the place at rest and a kind's pages). Yes and no
are a stated direction: nothing carries them yet as controls, and the armed act (`Question.armed`) is where yes will
attach first. The talk's, the trade's and the fight's see more and back are still rows of their questions; they move
to the question's controls next, one question at a time, each with its parity specs at zero divergences.

## What changes for a player

The first page is the engine's four acts, and under them, on their own line, Something else…. Every page after it has
its rows, four at most, and on the same line Back, with Something else… beside it while there is more. A page no
longer comes round to the first: Back turns back.

Proved by test/features/interface/four-controls.pin.test.ts (Interface › The question's controls), with
test/small/one-menu.test.ts and the parity specs (focus-parity, offer-parity, client-parity) at zero.
