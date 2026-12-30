# The Thursday Stone: friction

## Intent
A peace kept by a game. Two lords settled a water quarrel with one slow chess game and are both dead; their stewards each go on shuffling a rook, each believing the other has not seen the mate. The couriers read every note and say nothing. The player stands in for the Hall's courier for one Thursday and has to decide whose note crosses. The story is the open secret, and what it costs to say it aloud. Story notes are in STORY.md.

## What works
- The central choice (Ullyot's note or Corin's) is a real one, and each carries a fair case: an orchard against a mill.
- Nan's stalemate flaw gives a third road between mercy and conquest: the draw by play, which a courier can make possible by carrying an opinion.
- The oath scene, with the heirs in couriers' straps saying the Words they do not know.
- Maud's jar of quince, carried home every Thursday for thirty-one years.
- Nine journeys: slow, forfeit, oath, stalemate, mate, truth. All pass (`bin/kyrie test sarrow`).

## Incomplete or thin
- Endings fall at sunset, so "mate in four" is told, not played: it takes four Thursdays and the adventure is one.
- Corin's mate note, once exchanged, cannot be recalled. Nothing tells the player so before the exchange.
- Wynn's lines do not change if the mate note has already crossed. Pernell does not react to it either.
- Ullyot is never told what Pernell sees; only the player knows both halves. A player cannot reconcile the two stewards directly.
- Chess is never actually modelled; positions are prose. The flaw is claimed by Nan, not verified by the engine.
- No Deem. I could not find a meaningful variation that was not decoration, and did not add one.
- Not placed in countries.json (a global registry; left alone as instructed), so it is reachable by its campaign only.
- No browser preview was run in this environment, and no human has played it.
- Prose lint gives ~95 advisories (run-ons, turns of four to nine things said, overused words such as door/first/house). I trimmed none of them; the dialogue is deliberately talky and should be read aloud and cut.

## Authoring difficulties
- A guarded line inside a choice's body is refused ("told whatever holds"), so one exchange became two choices. A guarded line per choice would be kinder.
- `[when exchanged and …]` needs `exchanged(party)` but `[if exchanged]` is accepted bare; the error names a grammar position, not the fix.
- Spec language has no `=until`; waiting for noon is a string of "Wait an hour" and breaks if an earlier step's time cost changes.
- One `Expect told` per spec forces ending checks to be made by choosing a single sentence.
- Endings are checked as conditions, so an ending that wants a story's aftermath (four weeks) has nowhere to be played.

## Proposed improvements
- `Play wait until hour 12.` in specs, and `Expect ending e_slow.`
- Allow guarded prose lines inside a choice body.
- A relation named in a scene should say whether it is a party flag or a person's.
- A note-carrying primitive (`carries(party, note)` with a sealed content) would let the notes be read, swapped and refused without four flags.
