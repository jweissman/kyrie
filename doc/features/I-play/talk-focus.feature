# I. Play › Conversation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Conversation held to its focus

  Scenario: gives the words after Aster's doing to her, three things in her turn and the rest hers to ask for
    Spec: test/features/interface/speech-kept.pin.test.ts
    In: Interface › Speech kept with its turn
    Test: gives the words after Aster's doing to her, three things in her turn and the rest hers to ask for

  Scenario: keeps what was told by the command that caused it, the same after a save, a restore and the world gone on, with nothing told twice
    Spec: test/features/interface/speech-kept.pin.test.ts
    In: Interface › Speech kept with its turn
    Test: keeps what was told by the command that caused it, the same after a save, a restore and the world gone on, with nothing told twice

  Scenario: draws her topics alone, every one within reach over its pages, and the turn to the green beside each
    Spec: test/features/interface/talk-focus.pin.test.ts
    In: Interface › A conversation held to its focus
    Test: draws her topics alone, every one within reach over its pages, and the turn to the green beside each

  Scenario: says three things of a long answer in the talk, and the rest as Rudd is asked to go on
    Spec: test/features/interface/speech-in-turns.pin.test.ts
    In: Interface › Speech said in turns
    Test: says three things of a long answer in the talk, and the rest as Rudd is asked to go on

  Scenario: offers the asking at the place too, after the four, in the terminal as on the page
    Spec: test/features/interface/speech-in-turns.pin.test.ts
    In: Interface › Speech said in turns
    Test: offers the asking at the place too, after the four, in the terminal as on the page

  Scenario: tells what he does apart from what he says, a paragraph each
    Spec: test/features/interface/speech-in-turns.pin.test.ts
    In: Interface › Speech said in turns
    Test: tells what he does apart from what he says, a paragraph each

  Scenario: has Orym say the old woods in one turn, within both bounds
    Spec: test/features/interface/speech-latch.pin.test.ts
    In: Interface › A turn says three things or fills five lines, whichever first
    Test: has Orym say the old woods in one turn, within both bounds

  Scenario: has Aster tell where the woundwort grows in one turn, within both bounds
    Spec: test/features/interface/speech-latch.pin.test.ts
    In: Interface › A turn says three things or fills five lines, whichever first
    Test: has Aster tell where the woundwort grows in one turn, within both bounds

  Scenario: breaks a turn of four things into two, and of six lines into two, and restores neither
    Spec: test/features/interface/speech-latch.pin.test.ts
    In: Interface › A turn says three things or fills five lines, whichever first
    Test: breaks a turn of four things into two, and of six lines into two, and restores neither

  Scenario: shows a short list whole, with nothing folded
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: shows a short list whole, with nothing folded

  Scenario: shows three, folds the rest, and sets trading apart
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: shows three, folds the rest, and sets trading apart

  Scenario: asks of the lands beyond as one question, the next not yet heard
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: asks of the lands beyond as one question, the next not yet heard

  Scenario: asks of the country's word and the lands beyond as one question for news
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: asks of the country's word and the lands beyond as one question for news

  Scenario: asks first of the land the company has reason to ask about, and says which
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: asks first of the land the company has reason to ask about, and says which

  Scenario: puts first what the page leads them with, keeps what the last answer opened, and last what was asked
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: puts first what the page leads them with, keeps what the last answer opened, and last what was asked

  Scenario: puts first what the company has come to ask, say or settle, by what saying it does
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: puts first what the company has come to ask, say or settle, by what saying it does

  Scenario: makes room for an answer owed
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: makes room for an answer owed

  Scenario: keeps the stay order out of what can be said
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: keeps the stay order out of what can be said

  Scenario: puts a refused reply after the replies that can be taken
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: puts a refused reply after the replies that can be taken

  Scenario: asks it at one press: the talk opens on its answer, and does not offer it again (OR-2324)
    Spec: test/small/question-asked-at-a-press.test.ts
    In: a row of the four titled by a question
    Test: asks it at one press: the talk opens on its answer, and does not offer it again
    Sources: OR-2324 (P1; the blind phone cold round of 7 December, every led talk two presses, seven times in 146):
      "Ask Owain how many head came down" had opened Owain's talk, which offered the same question again, gold

  @OR-13384 @P1 @defect
  Scenario: A row that names what somebody is needed for opens on it
    Wanted: "Talk to Clovis about a bed" opens on the bed. It had asked her at its press what the shrine was short of,
      and by day, the bed wanted for a level earned, none of her talk's six pages had a bed on it | the impatient
      presser's cold play of the live village, 28 December (v3-11, P107)
    Spec: test/small/needs-answered.test.ts
    In: a need, answered on the page
    Test: is what the talk opens on, by day and for a level earned as at night, and asks nothing else of them
    Status: closed (29 Dec, played-pages-1229): a row called by a need is led for what meets it alone (Doable.row), and
      the conversation keeps what it was opened for till that is had (Conversation.led, TradeUse.called)
    When: M22-beta, Game

  @OR-13385 @P1 @defect
  Scenario: A row says its word at its press, or says that it is a talk
    Wanted: "Ask Godwin Sallow to come with you" asks him at the press, under the ground as in the town; "Sell a silver
      sanctus-bell" is "Talk to Ziven, to sell a silver sanctus-bell", for a talk opened sells nothing (OR-9890). Each
      had opened a page whose first row was the same words, lit | the impatient presser's cold play of the live
      village, 28 December (v3-11, P23 and P141)
    Spec: test/small/four-asks-what-it-says.test.ts
    In: one of the four, pressed
    Test: says that it is a talk, and what for, where what it is led for is done and not said
    Status: closed (29 Dec, played-pages-1229): a word is said by the row titled by it, wherever the page puts the row
      (FourAsks, which had counted from the top of the offer's four, none of them on a site's page); what is done with
      somebody and not said to them (Services.done) names their talk, and what for (QuestionTitle.toward)
    When: M22-beta, Game

  Scenario: is counted where an act says it outside their talk, and the rules' own outside it each say why
    Spec: test/small/speech-in-talk.test.ts
    In: what is said to someone
    Test: is counted where an act says it outside their talk, and the rules' own outside it each say why

  Scenario: asks someone to join in their talk, spoken with them, the talk going on while there is more to say
    Spec: test/small/speech-in-talk.test.ts
    In: what is said to someone
    Test: asks someone to join in their talk, spoken with them, the talk going on while there is more to say

  Scenario: is over once they have come along with no more to say, their answer told where the company is
    Spec: test/small/speech-in-talk.test.ts
    In: what is said to someone
    Test: is over once they have come along with no more to say, their answer told where the company is

  Scenario: counts no word of the rules said outside a talk without a reason, and no more said outside one than it did
    Spec: test/consequence-census.test.ts
    In: the consequence census over the reference country
    Test: counts no word of the rules said outside a talk without a reason, and no more said outside one than it did

  @OR-9642 @P2 @direction
  Scenario: A conversation holds more than one speaker where a scene has them
    Wanted: "I'd rather expand conversation to handle multiple speakers than have conversation that isn't semantically
      conversation in the engine!" A talk with two or more people at once (Wenna and Kell in the pit, Pell and Fell,
      the hobs' parley): each topic said by its own speaker within the one conversation, its turn theirs, the page's
      likeness the one speaking; so that an act now said to several people outside a talk (OR-9641) can be made
      conversation rather than kept a deed | the owner, 21 December (asks/2026-12-16-dialogue-and-review2.md), split
      from OR-9500 (speech-1223)
    Status: open (23 Dec)
    When: M22-beta, Game

  @OR-1463 @P2 @requirement
  Scenario: Stopped for, the old woman's riddle is the engaged frame (OR-177), but since a thing's acts…
    Wanted: Stopped for, the old woman's riddle is the engaged frame (OR-177), but since a thing's acts are its own
      page's (OR-1295) the page leads with the riddle's row, and her three answers are a tap away on its page, not
      drawn together as the frame | the World builder's mend of main's reds, 27 November
      (test/features/pleasure/the-old-womans-riddle.pin, re-pinned to the riddle's page)
    Status: open (27 Nov)
    How: a requirement, the frame's (Copilot's): an engaged frame opens on its engagement's page, or draws its acts as
      the scene's; acceptance: the pin's page case reads her answers first from the scene itself
    When: M22-beta, Game

  @OR-424 @P2 @requirement
  Scenario: Reflection: what the company knows is put together by an act of its own
    Spec: test/small/inference.test.ts
    In: an inference, drawn from what is known
    Test: is offered once both facts are had, drawn as knowledge, teaches in the one command, and is not offered again
    Wanted: Reflection: a bounded act by which evidence the character holds joins into an insight; not every inference
      needs it, and it is never an endlessly repeatable clue button. For beta: one combination of evidence producing one
      insight by reflection, the Atlas showing the knowledge opportunity before and after, truthful across headless
      walks and the page | the owner's playtest and a cold play, 25 Nov
    Status: closed (28 Dec): `Inference … from … says …`, a form of the language's own, with three in play (the wake's
      lodger, the two who write, the Palazzo's heir)
    When: M22-beta, Game, language

  @OR-1338 @P3 @direction
  Scenario: A conversation's experience is told by the skill and the one asked ("experience
    Wanted: A conversation's experience is told by the skill and the one asked ("experience: persuasion with Wat"),
      not as the deed: a past-tense deed in the author's words ("talked Wat round") needs a field the Topic carries,
      or a rule | The lead's review of OR-1337, 27 November
    Status: open (27 Nov)
    When: M22-beta, authoring

  @OR-674 @P3 @requirement
  Scenario: Talk that moves its speaker ends the conversation, and its label does not say so
    Wanted: Talk that moves its speaker ends the conversation, and its label does not say so: "Ask Varnish to come and
      look at the river wall" sends him to the ladder and the talk is over, which is right, but the player learns it
      only after (the Going Bank's friction). Wanted: such a topic's label, or what follows it, says that the speaker
      goes | doc/adventures/the-going-bank/friction.md (archived: docs-compact-2026-12-28)
    Status: open (25 Nov)
    When: M22-beta, Game

  @R11-02 @P1 @requirement
  Scenario: Conversation cannot be steered: villagers have one stock topic; "ask me which, go on" with…
    Wanted: Conversation cannot be steered: villagers have one stock topic; "ask me which, go on" with nothing to ask;
      no asking about one's own aim (the map, a missing man) of anyone but its giver (U, R)
    Status: open: content and design · From FH-15: talk is topics, not an exchange: the first hour's three or four
      people to hold an exchange with progression, one substantial NPC verified (M19-227). From FH-17: nobody but
      family can be asked about the main story; greetings copied word for word between people. From R10-15: most
      townsfolk have one line; the lost sister asked of one person only, at item 13 of his topics, and his clue not in
      the Notes. From AB-10: topics that change on repeat (98 % of the first town's are `once`). From AU-05, Kyr's
      talk forms: Says again (120 `_again` topics in Quittance); a Topic through a party member; questions with
      parameters; several-exchange topics; speaking through a window; Known as without its teaching; Seen when hides a
      person but not their greeting. Typed in M21: talk weighed by the engine (`small/talk-weight`), what a talk
      teaches (`small/talk-learned`) · **17 Nov (round 7):** "ask me which, go on" with nothing to ask was a carter's
      stock line (data/generation/scenes/occupations.json): it no longer invites a question it cannot answer ("Most of
      them twice."); bundles rebuilt. The rest (asking anyone but its giver about one's aim, exchanges with
      progression) is content and design, larger than a round: the smallest next step is one topic, `Ask about <the
      followed aim>`, offered of townsfolk who know of its place (knows(x, place's fact)), answered from what they
      know · **19 Nov (mt-6):** two of AU-05's and AB-10's talk forms: a return greeting that reads the world (`Greets
      again "…" when …`, R57) and a question answered otherwise when asked again (`Says "…" again "…"`, R60),
      test/small/talk-again; exchanges with progression and asking anyone about one's aim remain
    Note: moved from the buglist (29 Nov, map-1129): 29 Nov, map-1129: its remainder is content and design, as its
      status says (exchanges with progression; asking anyone of one's own aim): a capability wanted, no claimed
      contract observed broken
    When: M21, playability

  @OR-8358 @P2 @direction
  Scenario: Talk as a query of the world: anyone asked what they would know
    Wanted: Any person may be asked a question the world can answer ("where's the nearest smith?", "who buys furs?", "is there a healer near?"), answered from what that person would know (their place, their trade, their bonds, what they have seen and heard), in their voice, and shaped by what the company needs now (hurt: the healer; poor: work; lost: the road); a wrong or partial answer where they know no better, never the system's omniscience. One query layer over what is known (OR-7718), asked through talk. Acceptance: in the reference town, three people asked the same question answer by what each would know | the owner, 12 December (asks/2026-12-12-voice-and-generativity.md (archived: docs-decisions-2026-12-28))
    Status: open (12 Dec)
    How: the first slice is built as OR-13319 (a healer and a bed asked after, DR-528); OR-13307 holds the next
    When: M23, Game

  @OR-8595 @P3 @direction
  Scenario: A language of intentions, contexts and sensible interactions, people the world's query layer
    Wanted: "use people as a general world query layer ('the nearest X' is the simplest version …) … individual
      objects in certain cases could be instruments (clairvoyant spells too). However the real thing here would be a
      more general language around intentions, contexts and sensible possible interactions. It would be nice to have
      simulationism be one of the 'shocking depths' here overall." Beyond OR-8358's question asked of anyone: what a
      company means to do (an intention), where and with whom (a context), and what may sensibly be done there,
      worked out by the world from what it holds rather than authored row by row; voiced by setting and social
      class; asked of a person, an instrument or a spell alike | the owner, 14 December
      (asks/2026-12-14-perf-pins-intentions.md (archived: docs-decisions-2026-12-28))
    Status: open (14 Dec)
    When: M24, Game

  @OR-8374 @P2 @requirement
  Scenario: The hero's own portrait large in conversation, subject and field composed
    Wanted: In a conversation the hero's portrait drawn large beside the speaker's, composed by what the TV prototype taught (a clean subject against its field), so the content is shown off. Acceptance: the conversation page looked at with both portraits at 1280 and 390 | the owner's playtest, 12 December, night (asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28))
    Status: open (12 Dec)
    Note: 23 December, the owner (asks/2026-12-17-design-threads.md): "Explore the hero and interlocutor as figures
      composed within the same field, drawing on the TV prototype, without requiring two equally large portraits in
      every conversation"; the composition one field, not two plates (OR-9683)
    When: M23, Game

  @OR-8692 @P1 @requirement
  Scenario: One standing pattern of play that works, in either world
    Wanted: "Tethys still doesn't come close to working as a game ... it's not obvious how to do anything ... Is it able to reuse canned situations from the adventuring pool? We should try to create at least one standing pattern -- eg go out on patrol, find an Incident, resolve it, return to hq ... this much should work in Westernesse too, ie it seems like the core game engine motion still isn't working anywhere": go out from the base on an errand of the place's kind (a patrol), meet an incident drawn from the situations pool, resolve it by the acts it offers, come back and be told what came of it; the same pattern in Westernesse and in Tethys, held by a walk of each that a gold-follower and a wanderer finish | the owner's play, 17 December, evening (asks/2026-12-17-playtest-title-tethys.md (archived: docs-decisions-2026-12-28))
    Status: open (17 Dec)
    When: M22-beta, Game

  @OR-9683 @P2 @direction
  Scenario: Conversation as one composition: portraiture, darkness, typography and choices in one field
    Wanted: "Make conversation a unified composition of portraiture, darkness, typography and choices rather than a
      rectangular picture pasted beside a separate application panel." And: "Preserve a very small vocabulary of
      presentational components. Use the lookbook to examine and compare compositions. The interface itself should
      become quieter and more spatially dependable as the fiction becomes richer." Continue ratcheting toward the global
      page frame. Acceptance: two or three compositions of one conversation in the lookbook, compared on contact sheets
      at 1280 and 390, one chosen, and the presentational components it uses counted, their number only falling | the
      owner, 23 December (asks/2026-12-17-design-threads.md)
    Status: open (23 Dec)
    How: builds on OR-149 (talking to someone), OR-8374 (the hero's figure, extended the same day) and OR-8557 (big
      heads while speaking); dark-field portraits from OR-1095; the frame census of OR-2540
    When: M22-gamma, Game

  @OR-13523 @P1 @requirement
  Scenario: Whoever is spoken with fills the height of a desk's page, beside words on plain black
    Wanted: The likeness in a talk at a desk's size drawn by the figure in it, never by the picture's frame: standing
      on the page's foot and against the black the words stand on, as tall as the page can hold with the head whole, no
      side the painter cut straight left showing in the open. The owner: "lots of negative space beneath the
      character ... some of the seated figures have sharp discontinuities ... flush with the bottom and right (and
      always as full-height as we can represent)" | the owner, 29 December (asks/2026-12-29-the-likeness-in-a-talk.md)
    How: DR-548; the paint's bounds and cut sides measured from the cut-outs (scripts/sitters-cut.py); two or three
      compositions of a dozen sitters on one sheet at 1280, 1600 and 1920, one chosen; the setting-out page and the
      character's page (OR-13511) draw their figure by the same measure
    Spec: test/small/sitters.test.ts
    In: a sitter for whoever they fit
    Test: has its edges measured, for every one, and a side cut straight never left in the open unsaid
    Status: closed (29 Dec, talk-figure-1229): each sitter's edges, the crown of the head and the sides cut straight are
      measured once from the cut-out (data/paintings/paint.json), and the page sets the figure by them: 94 hundredths of
      the page's height, or as wide as leaves the whole of them to be seen; measured in the browser at 1280 and 1600 by
      test/talk-composed-browser and looked at at 1280, 1366 by 650, 1600, 1920, 820 and 390. Three compositions of
      twelve sitters are kept in /var/tmp/kyrie/sheets-talk-figure-1229. The other reading of the owner's words, the
      figure on black at the page's far right with the words left of it and the place left out, is its sheets
      3-figure-on-black, should it be asked for
    When: M22-beta, Game

  @OR-9744 @P1 @requirement
  Scenario: A talk is left by a dismiss every client draws, not by a row
    Wanted: A talk is left by a dismiss every client draws, not by a row: the engine offers leaving (and going back)
      on every page of play as a question's hint, and each client draws its own affordance for it, the page an × at
      the upper right of a talk and Escape, the terminal and Spectrum their own key; "Take your leave" is a row of the
      four only where there is nothing else to say or do. The owner: "remove 'take your leave' from conversation
      options unless there's literally nothing else; expect the 'x' to be pressed instead, and we will need to provide
      analogous affordances for all clients". It amends the four (Back is the fourth where there is somewhere to go
      back to) for a talk and every page that is left by dismissing it; one projection, never a client's own control |
      The owner's playtest, 24 December (asks/2026-12-17-playtest.md)
    Spec: test/small/talk-over.test.ts
    In: the rows of a talk
    Test: are never the leave where there is anything to say, though she waits on an answer
    Status: closed (29 December, talk-x-1228): the engine offers leaving with every page of a talk as its dismiss, and
      each client draws its own affordance for it: the page an × at the upper right and Escape, the terminal its typed
      back and its picker's, the Spectrum a cross in its console line, the runner a row of the rest; it is a row of the
      four only where there is nothing else to say or do. The pages of play that go back by a row are OR-13423
    When: M22-beta, Game

  @OR-13456 @P2 @requirement
  Scenario: A trade is gone back from by the same cross as a talk
    Wanted: Going back from a trade is the talk's dismiss while it is traded in, drawn by each client as leaving a talk
      is, and Back is no row of the trade, but where the aim's gold is in what is to be said beside it | OR-13423's
      first part, split from it
    Spec: test/small/trade-question.test.ts
    In: trade's question
    Test: goes back by a row only where the aim's gold is in what is to be said, or nothing is open to trade
    Status: closed (29 December, back-x-1229): the dismiss of a talk traded in goes back to what can be said in it, and
      each client draws it as it draws leaving a talk; Back is a row of the trade only where the aim's gold is in what
      is to be said beside it, or nothing is open to trade
    When: M22-beta, Game

  @OR-13457 @P2 @requirement
  Scenario: A page of a place turned to is gone back from by the same cross as a talk
    Wanted: A page of a place turned to, and what is asked in place of the four, are left by the engine's own way out,
      drawn by each client as leaving a talk is, and Back is no row of theirs, so that such a page has four things to
      do | OR-13423's second part, split from it; the owner, 17 December (asks/2026-12-17-playtest.md); DR-540
    Spec: test/small/way-out.test.ts
    In: the way out of a page
    Test: is drawn by every client apart from the four things there are to do
    Status: closed (29 December, back-place-1229): WayOut is the engine's one way out of a page turned to and of what is
      asked in place of the four, and each client draws it as it draws leaving a talk; Back is a row there only where
      nothing else can be pressed, and such a page has four things to do
    When: M22-beta, Game

  @OR-12096 @P2 @defect
  Scenario: The wait alone is no page of a place
    Wanted: A place whose four rows leave only the wait over has no page for it: the time mark, which every client has,
      asks for how long | a life that read every page had turned to one row, Wait…, at almost every new place, sixteen
      turned pages in its first 44 presses (the loop's census, 29 December)
    Spec: test/small/place-rows-gathered.test.ts
    In: the ways to let time pass
    Test: are no page by themselves beside four rows, but had by the time mark or among the ways asked for
    Status: closed (29 December, land-1229-j78): the wait that would have been a page alone is left to the time mark,
      which asks for how long; in the dark, where no mark is drawn, it keeps its page; the same life turns twelve
      pages in 40 presses
    When: M22-beta, Game

  @OR-13469 @P2 @requirement
  Scenario: A page of a fight's hand turned to is left by the same cross as a talk
    Wanted: A kind of move opened, what More… holds and whom a move is aimed at are left by the engine's own way out, drawn by
      each client in its place, and never by a row of the page, but where nothing on it can be pressed. The way out of the
      fight itself is a row, Flee | OR-13423's third part, split from it; the owner, 17 December
      (asks/2026-12-17-playtest.md); DR-540
    Spec: test/small/lens-question.test.ts
    In: a fight's hand
    Test: is four at most on every level, More… the fourth where a page follows, the way back no row of it (OR-13469)
    Status: closed (29 December, fight-hand-1229): WayOut.hand answers for each page of the hand, drawn as the × in the page's
      corner and the Spectrum's cross, with Escape; the two walk the hand by one path (HandWalk), a page at a time, so that a
      kind opened from More… goes back to More…; such a page has four rows, all of them in the one menu, where Back, Not now
      and the turn to the next page had stood apart from it on the painted page
    When: M22-beta, Game

  @OR-13423 @P2 @requirement
  Scenario: A page that is gone back from is left by the same cross as a talk
    Wanted: A lens focused is left as a talk, a trade (OR-13456), a page of a place (OR-13457) and a page of a fight's hand (OR-13469) are, by the engine's own way out drawn by each client in its place, and Back is no row of it; and so is a step of creation, if its Back is judged one of these.
    How: WayOut answers for a lens's page (LensLevel.back) as it does for a talk and a place; its page gets the fourth row.
    Status: open (29 Dec)
    When: M22-beta, Game

  Scenario: puts news of whatever they have heard last
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: puts news of whatever they have heard last

  @OR-11080 @P1 @requirement
  Scenario: Someone who comes to you with something to ask speaks first, and the page is their talk
    Wanted: Someone who arrives where the company stands, by an act not the company's, and has a question of their own
      for it, puts it: the page turns to their talk until they are answered or left. It is read from the world (who came,
      whether they have anything to ask, whether they can and would speak to it), never from a flag a script sets |
      the owner, 28 December ("Morrow isn't a _character_, just a gate at the end"; asks/2026-12-24-perfect-the-oubliette.md);
      DR-390
    Spec: test/small/who-comes-asks.test.ts
    In: whoever comes with a question
    Test: asks it of a company that stood where they came, and the page is their talk
    Status: closed (28 Dec, pit-1228): Comers (src/campaign/comers.ts), spoken as a watch passes. A company that comes to
      them is spoken to as before. In the written country only Magister Callow, on the ice (The Liberty of the Ice), is
      both moved by the world and has a question to put; a town's innkeeper has five, and keeps to the taproom
    When: M22-beta, Game

  Scenario: Someone the company comes to says nothing first (OR-11080)
    Spec: test/small/who-comes-asks.test.ts
    In: whoever comes with a question
    Test: says nothing first to a company that comes to them

  @OR-12916 @P2 @defect
  Scenario: Whoever is asked answers before anyone else speaks, and is not heard again as the talk is left
    Wanted: Asked to join, Averne answered after a stranger across the green had spoken; and the page the talk was left for
      told all of the last exchange again, 12 times on 565 pages | eight led lives read page by page, reader-1228,
      27 December
    Spec: test/small/speech-in-talk.test.ts
    In: what is said to someone
    Test: has their answer before what anyone else then says, and is not told again on the page it is left for
    Status: closed (27 Dec, reader-1228): the answer is told before the world's events (Narrator.exchange), and a talk left
      leaves the place's page only what happened and what the rules say (EngineAside.heard); 12 on 565 pages to 2, a
      joining said once more by the page after its talk, and a foe still on its way
    When: M22-beta, Game

  @OR-14123 @P2 @defect
  Scenario: Words a rule has somebody say in their talk are not told again on the page it is left for
    Wanted: "'That was only the door,' says Elara …" stood on two pages running, in her talk and then under her house | the
      blind play wanderer-c, turns 76 and 77, 31 December
    Spec: test/small/speech-in-talk.test.ts
    In: what is said to someone
    Test: is not told again on that page where a rule had them say it
    Status: closed (31 Dec, telling-1231): of a rule's words told in the talk, the page after it keeps those of anybody else,
      and a question still to be answered (EngineAside.heard)
    When: M22-beta, Game

  @OR-12958 @P2 @defect
  Scenario: A talk opened by a row that says only whom it is with asks nothing
    Wanted: "Talk to Hadrian" opened on "You ask Hadrian what lies under the fallen stones" | careful-reader-v3-14,
      P95, 27 December
    Spec: test/small/question-asked-at-a-press.test.ts
    In: a row of the four titled by a question
    Test: is not asked by a row that says only whom it talks to
    Status: closed (27 Dec, cold14-1228): a question too long for its row leaves the row the talk's, and is then the
      talk's first row, to be asked there; one the row is titled by is asked at the press, as before. The aim's gold goes
      on to it in the talk, and stays on the talk while only a greeting has been said (Leaves.talked; Tethys's gold had
      led to Malvane and to nothing after)
    When: M22-beta, Game

  @OR-13440 @P2 @defect
  Scenario: A row titled by a question asks it wherever the first page puts it
    Wanted: With the ways gathered behind More ways…, the drover's lad of iscoed's green came after a row of the page's
      own: his row said "Piers Tolley: where his drove went", and pressed only opened the talk, the question unasked
    Spec: test/small/four-asks-what-it-says.test.ts
    In: one of the four, pressed
    Test: asks the question its label says, and only that
    Status: closed (29 Dec, loop-join-1): it asks as it is titled, wherever the page has put it (OR-13385: FourAsks.after
      reads the title drawn, RowDepths); drawn as the talk alone, its press opens the talk
    When: M22-beta, Game

  @OR-13310 @P1 @defect
  Scenario: A talk is never only its leave
    Wanted: "No diving into conversations that have only 'take your leave' (a longstanding bug)": a carter asked his one
      question kept "Talk to Wat" among the four, which opened on "Wat turns to you." over the leave and a turn to
      what could be asked again; so with nearly everyone in a town, whose questions are asked once | the owner, 28
      December (asks/2026-12-28-narratology.md); DR-526
    Spec: test/talk-not-its-leave.test.ts
    In: a talk is never only its leave
    Test: has no row for one of whom everything has been asked, and tells of them as having nothing to say
    Status: closed (28 Dec, narratology-1228): whoever has been asked everything has no row and is told of as having
      nothing to say for now (Attending.opener; DR-500), till something new can be said to them; one who only greets is
      heard at the place, and no talk is opened (Focusing.sayable). Within a talk the leave still stands alone once the
      last thing is asked, and what was asked can be asked again from there (DR-332). One still asked a deed in so many
      words keeps their talk, which holds that deed (test/small/blue-teaches)
    When: M22-beta, Game

  @OR-13319 @P2 @requirement
  Scenario: A company in want asks anybody after it, and is answered by their own knowledge
    Wanted: "conversation as a query-mechanism for the world": the first slice of OR-8358. A company with one of it
      down and no healer known, or weary with no bed known, asks anybody it can speak with after one; a townsman
      names their own town's by name and place, the keeper of a town's talk the next town's by hearsay, anybody else
      a name to ask; the place told is kept by the world, and the page leads there | the owner, 28 December
      (asks/2026-12-28-asking-and-kind-words.md); DR-528
    Spec: test/asked-after.test.ts
    In: asking after a healer
    Test: is answered with their own town's healer by name and place, which the world keeps, and asked no more
    Status: closed (28 Dec, narratology-1228): services.kyr's ask_after and its five answers; the place told kept as
      toldWhere and read as a telling (Knowing.toldAt); the care step leads to somebody to ask, then toward the
      healer told of (AimCare, CompanyBed.told, Leaves.asked)
    When: M22-beta, Game

  @OR-13307 @P2 @requirement
  Scenario: More is asked after, and hearsay may be wrong
    Wanted: OR-13319's remainder. The wants a company has most: a buyer for a full pack, the next place or person its
      aim names, work. Hearsay that is out of date or wrong, said as hearsay (DR-045), and a healer gone from the
      place told. An answer in the voice of the one asked, by OR-13317's habits, in place of three manners. The
      question put to a company that is hurt and not yet down | DR-528's trade-offs
    Status: open (28 Dec)
    How: acceptance: a want of each kind asked after in a tiny world on services' horizon, and one answer that is
      stale told as hearsay and found so. A want that no service answers takes two relations more, who answers it and
      who is in need of it (the pull request had them with nothing in play to use them)
    When: M23, Game

  @OR-13308 @P2 @requirement
  Scenario: Words that warm: praise, a jest and a heartening word, heard by a part of the hearer
    Wanted: "several conversation-carried actions that are available to everyone (inspire, praise/compliment/etc...)
      and give minor relational bonuses; for most people these are unlikely to have much effect but if you have high
      charisma or other perks they may be heuristically favored more often" | the owner, 28 December
      (asks/2026-12-28-asking-and-kind-words.md); DR-522
    Spec: test/words-that-warm.test.ts
    In: words that warm
    Test: are heard by a part of the hearer: demeanor, wit and faith, and their nature
    Status: closed (28 Dec, narratology-1228): bonds.kyr's praise, jest and hearten, each a check to beat by the
      hearer's grade and nature (word_weighed), with an edge by the company's persona (word_edged); one standing where
      it lands, one word a day to each, none past warm; in a talk one word at most, the likeliest, after everything
      to ask, never in a question's place and never making a fold (TalkFocus.unforced; photographed at 1280 and 390;
      and no word holds a talk open past its last question, TalkOver)
    When: M22-beta, Game

  @OR-13309 @P2 @direction
  Scenario: A word has an occasion, and regard is read and worn
    Wanted: OR-13308's remainder, toward a model of regard. A word with an occasion of the world's: thanks for a
      service done, praise for a fight seen, heart for one hurt or in trouble, each easier for it. A word that goes
      badly wrong costs something with the proud. The hearer's nature shown as the company comes to know them, so that
      the choice of word is read and not guessed. Regard that cools with a season's absence. A companion's own word
      for the company. A perk that names a word. A word for one with nothing left to be asked, by an occasion and
      never by the day alone (DR-093) | DR-522's trade-offs
    Status: open (28 Dec)
    When: M23, Game

  @OR-13324 @P2 @requirement
  Scenario: An answer is kept back by one close-mouthed, and won three ways
    Wanted: "skill checks posable 'live' in conversation (but also able to gate possible questions/interactions
      entirely)", where nobody wrote a topic. One close-mouthed, asked after a thing they know, keeps it back. The
      need plainly told wins it, or misses and leaves only the purse; a coin wins it surely; a hard word wins it or
      shuts them to that company for good. Won, they answer that company from then on | the owner, 28 December (asks/2026-12-28-conversation-overall.md); DR-524
    Spec: test/asked-after.test.ts
    In: an answer kept back
    Test: is won by the need plainly told, or lost by it: then only the purse is left with him, and another may be asked
    Status: closed (28 Dec, narratology-1228): services.kyr's after_kept and the acts plead_need, coin_down and
      press_for; the three are rows of the talk, the two words with their odds and "one try"

  @OR-13434 @P1 @defect
  Scenario: Whoever has a question for the company puts it, whichever word was said to them
    Wanted: Finnan, asked about the crypt by the word of a life's origin, told of two carried in from there, and asked
      nothing: not what brought the company up to the woods, nor, his herb brought back to him, whether it knew what it
      had. A word begins speaking with whoever has a question only where the question's own module has it, and an
      origin's is another | main's whole suite, 29 December (run 52499257491: the herb-wife's pin, the reference loop's)
    Spec: test/small/who-comes-asks.test.ts
    In: whoever comes with a question
    Test: asks it as well when another installation has the word that is said to them
    Status: closed (29 Dec, keepers-pins-1229): Comers.greeted, as the act is done. What the company asked is answered
      first; theirs, told after it at the one press till 31 December (OR-10820), waits for a later one (OR-14094)
    When: M22-beta, Game

  Scenario: One breath holds one turn of a talk (OR-14094)
    Spec: test/one-breath.test.ts
    In: one breath of a talk
    Test: holds an answer and no question of theirs, which is put as they are next turned to

  Scenario: What the company chose to ask is answered at one press, and theirs is put the next time (OR-14094)
    Spec: test/small/question-asked-at-a-press.test.ts
    In: a row titled by a question, of one with a question of her own
    Test: is answered alone by one who has a question of her own, and hers is put when she is next spoken with

  @OR-12098 @P2 @defect
  Scenario: Whoever pays a wager knows what brought the company, and does not ask
    Wanted: Finnan, handed the bell, counted out the wager he had held the money for, said what lies at the bottom of the
      stair, and asked in the same breath what brought the company up to the old woods | the experience gate on main, 29
      December (run 52529070973: an answer of 2.8 sentences on the mean against 2.6, this the longest, at five)
    Spec: test/road-meeting.test.ts
    In: the wager, followed by the page
    Test: goes down for the bell, is led home with it, and is paid at the counter
    Status: closed (29 Dec, finnan-1229): what brought the company is told to whoever holds the money as the wager is
      paid (toldReason), and the question is not asked of a company whose reason they know; an answer is 2.5 sentences
    When: M22-beta, Game

  @OR-13435 @P1 @defect
  Scenario: What the aim leads to somebody for is on their page beside the answers they wait on
    Wanted: Finnan's row was gold for what the aim would have him asked, and turned to, he asked first: with three
      answers to give him the page had one row more, who would come along had it, and the gold of his talk was
      nowhere | main's whole suite, 29 December (run 52499257491: the second expedition's three pages, the town's lead)
    Spec: test/small/question-asked-at-a-press.test.ts
    In: a row of the four titled by a question
    Test: keeps the aim's question on the page beside the answers to theirs
    Status: closed (29 Dec, keepers-pins-1229): the aim's question is not let go while the page has a row to spare
      (Affordances), and has that row before any other colour (TalkPages.promised)
    When: M22-beta, Game

  @OR-13617 @P2 @requirement
  Scenario: A row of a talk is said to the person the talk is with
    Wanted: a row pressed in a talk opened a talk with somebody else, whom the aim led to | the owner, 29 December: "I can
      select an option and suddenly I'm talking to someone else"
    Spec: test/small/talk-over.test.ts
    In: the rows of a talk
    Test: are never a talk with somebody else, whom the place's own page leads to
    Status: closed (29 Dec, talk-1229): a row that opens a talk with somebody else is not lent to a talk; whom the aim led
      to is on the place's own page, in its gold (TalkOnward, DR-591)
    When: M22-beta, Game

  @OR-13618 @P2 @requirement
  Scenario: No heading stands over what may be said
    Wanted: "Your answer" stood over the rows of a talk, whether or not a question had been put | the owner, 29 December:
      "it's not always a question?"
    Spec: test/grave-browser.test.ts
    In: a grave act on the page
    Test: shows the answers to a question put, as answers
    Status: closed (29 Dec, talk-1229): "Your answer" is gone from over the rows of a talk; a question put is read in what
      they said above the rows
    When: M22-beta, Game

  @OR-13620 @P2 @requirement
  Scenario: The page shows plainly that a talk has ended
    Wanted: a talk ends with the last answer read under the face of whoever gave it, and the next thing pressed is the
      way on or the turn back to the place, never somebody else's | the owner, 29 December: "it feels like conversation
      is jumbled now"
    Spec: test/small/talk-over.test.ts
    In: a talk is over
    Test: with the last thing said in it, her page still up with her words and the way back
    Status: closed (29 Dec, talk-ends-1229): the last answer is read under the face of whoever gave it, their page left
      up with the way on from the talk and the turn back to the place, and nothing of somebody else's
    When: M22-beta, Game

  @OR-14031 @P2 @defect
  Scenario: What somebody has heard of a place is asked for by name once they have told where the place is
    Wanted: An innkeeper asked how things are told the way to a door in the end of a glacier, and said to shut it after
      you, for she can feel the cold; and the forty who lie behind it could be asked after only as news, drawn from
      whatever else was said that week, on the thirteenth question of a4. "A building nobody hears of is not finished" |
      the lead, 31 December, of OR-13739
    Spec: test/small/town-knows-less.test.ts
    In: the first town
    Test: and by the matter itself once the company has been told of the place it is of (OR-14031)
    Status: closed (31 Dec): the matter is the next question after the place's own, one such at a time (NewsFold,
      Knowing.placed); everything else that is heard is still asked for as news
    When: M22-beta, Game
