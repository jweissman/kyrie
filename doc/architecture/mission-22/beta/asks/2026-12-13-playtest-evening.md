# The owner's playtest, 13 December (evening): the action row's lines, height and layout; pressing's juice; active combat

Verbatim:

> Okay, just some light playtesting notes -- things to file, I'm not trying to disrupt fixing main, or rerouting from
> the larger important startup perf and language blockers work.
>
> > I'm noticing what feel like p1 violations of the menu action item requirements. Menu action item titles that spill
> > over two lines (we should be very strict about this since they'll be unreadable on other platforms). Another problem
> > is just layout within the menu action item. There's a huge open area and then things are scrunched at the edges
> > (and sometimes don't fit; ie the subtitle will be broken onto two lines and make the menu action item a different
> > height, which itself should be always forbidden -- they're always the same size if we can). In general we shouldn't
> > have lots of subtitles; what's within the card is spare. But pressing it/interacting with it should be satisfying.
> > Juice for the interaction design of pressing. Long-press could shudder/shake. Prismatic glass when multicolor
> > gradient indicator is present. In any case it just needs a lot more attention. You're going to be doing this so
> > many times; it needs to be inherently satisfying/rewarding and unlocking something should especially feel
> > significant. We should conceptualize a few different interactions (pulling something heavy, investigating a complex
> > mechanism, knocking on a huge door etc) and see if there's special interactions ("contested" roll against an
> > opponent or crowd; triple-click to rap on a door or to cast _knock_ etc)
> > I'm not sure I like the solid rounded right-border effect on a menu action item at all. Let's remove any hint of it
> > for now.
> > I do think combat needs to be more active/engaging by default. Certainly you should only be able to control your PC
> > at the beginning; maybe a certain level of companion intimacy lets you control their casting and item use. But for
> > now it's just you; everything else is automatic and on a timer. You select actions but they go into a queue. You
> > should also be able to setup 'automations' that react a certain way (every role/archetype starts with one, eg
> > healers heal at 20%, tanks attack highest defense, skirmishers attack lowest HP etc)

## Rows

- OR-8558 (P1, defect; first filed as OR-8484, renumbered: that id was taken on main by the SRD breadth branch): a row’s title broken onto two lines.
- OR-8485 (P1, defect): a row's inside laid out as an empty middle with its parts pressed to the edges; a subtitle
  broken onto two lines makes that row taller than the rest.
- OR-8486 (P1, requirement): no solid rounded right border on a row, nor any hint of one.
- OR-8487 (P2, requirement): subtitles spare; few rows carry one.
- OR-8488 (P2, direction): pressing made satisfying, an unlocking most of all, and kinds of press (a heavy pull, a
  mechanism, a knock, a contested press, a triple rap). It extends OR-125.
- OR-8489 (P1, direction): combat active by default, the hero alone in the hand, everything else on a timer, chosen
  acts queued, an automation for each role.

The lead's call: filed, none started tonight (the owner: "not trying to disrupt"). OR-8558, OR-8485 and OR-8486 are the
cheapest and the slice's P1s; they go to the next Game slot, after startup-1213 and main's mend. OR-8489 changes the
fight's model (rounds to a clock) and waits for the fast combat simulation (OR-8477).
