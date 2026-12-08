# Dark glass everywhere, a glossary, the Annals, and one transition algebra: the owner, 10 December

**The owner, 10 December**, verbatim:

````text
Just some quick playtesting feedback
> Options absolutely cannot be in parchment. I think we need to decide -- mono is the dark glass instrument. The encyclopedia as an app can still use the book/parchment theme though; note that currently it _switches_ ie the overleaf page of sections, still not updated to the three encyclopedia books, is in parchment; but then the library itself is in dark glass! Again, if we can think of some nice way to integrate this; maybe it's enough to have a 'booklike' svg frame around encyclopedia content (or 'letter-like', 'note-like' if there is just a little of content)
> Some of the most interesting things are not yet _in_ the Cyclopaedia; how about a Glossary of every named entity in the lore or stories? (Appropriately redacted where we genuinely don't know or there is intentional uncertainty even as DMs). But it feels like there are a whole bunch of other things we should provide here. What about the Annals? This even feels central to the conception of Westernesse, ie a crpg about history itself. The annals should have ages, aeons, eras, but pinpoint your own birth, changes at different levels of history; it should have planes and filters, it should have several columns of treeing events and processes. But it should also be readable simply as a history; and in particular, it should in essence be representable as a series of _dialogues_ eg as in Thucydides or Herodotus. These may be quite important discussions, ie about the fates of nations, or simple intimate chats in heightened circumstances. Some may be about mythic subjects (the early aeons) and later ages more prosaic. I'm not really sure how to make this work, since it seems like we'd need a really deep bench of simulated scenarios. Some of which are strange and unlikely to come up as game scenarios: ie discussions between the gods. But in order for the illusion of depth here to kick in, we have to actually build the background. And besides it would be nice to watch it as a tv show once that's working and see if it works at all

- Also this arch report might be interesting about unifying the transaction algebra across microlanguages
````

The report is packages/kyr-lang/doc/reviews/2026-12-08-one-transition-algebra-code-review.md (the owner's, checked in byte
for byte from the owner's checkout).

**Decided (the lead as creative director, 10 December):**
- **Mono, Westernesse's page, is dark glass, everywhere.** Options, the title's pages, the backstage and the book's
  overleaf of sections included: no surface switches to parchment as you move through it (OR-8148).
- **The encyclopedia keeps its bookishness as a frame, not a theme:** its content sits on the dark glass inside a quiet
  SVG frame drawn in the table's inks: a book's for a chapter, a letter's for a short entry, a note's for a line. The
  overleaf of sections becomes the three books' entry (OR-8149, carrying OR-7716's three tomes).
- **A Glossary** (OR-8152): every named entity of the lore and the stories, each with what the world lets a reader know,
  redacted where the truth is unknown or kept uncertain even to the authors, and linked to where it is met.
- **The Annals** (OR-8153, a direction, held after beta like the campaign-structure directions): history as the game's
  centre. Ages, aeons and eras with your own birth pinned in them; changes at several levels; planes and filters;
  columns of events and processes branching like trees; readable straight through as a history; and, above all, told as
  dialogues in the manner of Herodotus and Thucydides, from the gods' councils of the first aeons to intimate talk in
  heightened moments of the latest age. Its honest form is the same machinery the post-beta direction already wants:
  standing commitments and institutions running history forward, the script dialect for the exchanges, Kyrie TV to
  watch it. The deep bench of scenarios is built background-first and judged by watching it.
- **One transition algebra:** read alongside the lead's three shared concepts (doc/design/assessment-2026-12-09-campaign-structure.md).
  Its protocol (declare, plan without mutation, admit whole, commit once, durable events, typed continuations) is the
  substrate under all three: planning without mutation is speculative execution's isolation; typed continuations are
  standing commitments; receipts and events are the consequence spine. Its slices 1 (coverage and authority made
  visible) and 2 (durable receipts for the native families) continue work already landed (OR-7634, OR-8131) and join
  the Instruments backlog after the dialect; the rest is the post-beta order.
