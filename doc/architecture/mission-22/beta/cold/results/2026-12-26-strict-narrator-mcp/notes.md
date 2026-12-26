# Notes — strict narrator, The Long Man (seed merrow)

**How strict felt.** Easy and honest: the engine's prose is dense and quotable, so verbatim narration carried the scene with very little framing. The cost is pace: 41 commits in 45 player lines, nearly one commit per beat, because stops are frequent and conversations advance one line per `focus:on`. The ground rules ("never read out the offered actions", "always be closing") fit well; the guide's "tell the player what their own character can do" was the hardest to honour, because the useful capabilities are buried among ~50 `field_spell`/`prepare_spell`/give/set-down rows.

**Offers too thin.** The engine's own prose suggests acts it doesn't offer: the ridge names "a man in the furrow" (nobody in the low field); Bran says "Ask the foreman about his arm" (Dunnet has no such question); Bran and Dori end the green beat with "both are waiting for you to say which of them is right", but no answer is offered and `pursue` walked straight through (stopped: done). The Mower in the niche has no look or talk. The miner's lantern can't be lit; Bran the locksmith can't try the grate; the elf has no dark sight. That makes 7 unsupported wishes, most of them prompted by the engine's own words.

**Offers too many / confusing.** The start page shows 6 field_spell and many prepare_spell rows. The niche's "warned" mark on *Lift the stone bowl*, *Search* and *Wait* carries no text, so the narrator can't say what the warning is (I was tempted to invent one). `Look at the bottom sluice` has no `does`, only `id: longman__bottom_sluice#look` with `opens`. "Ask X to go on" is `focus:on`, which you commit with `command`, not the `focus` operation. Chapel primary offers numbered 5 at rev 30. "Put out your light for good" is the only way to save a candle in daylight.

**Bugs / text.**
- make_remedy → "It boils over, or goes to a brown sludge: bandages is spoiled." The "or" is template text and "bandages is" is wrong grammar. The offer said "likely" and the roll was 6 vs 13 (natural 1). Only the bandages were spent.
- examine(longman__shaft_notches) at rev 24 → "The notches on the font are water heights…": it assumes we have seen the font; we hadn't been to the chapel yet.
- `longman__wethered_notches` "Tell Osmund … what the notches under the Long Man count", but the party never learned a count.
- gauge stone at 1 p.m. outdoors: "Notches descend each edge beyond the light."
- Pursue's torch-out stop is labelled `harm`.
- Companion speech (Bran, Dori, Elen's "you say") is in `narration` with an empty `dialogue` array. The ditch quote ‘See how the grass is shorn…’ has no speaker at all.
- "A body of one element given shape and will." is a bestiary line pasted bare into the scene.
- The torch lasted under an hour.

**Temptation to fictionalize.** Highest at the Wet (what "hard fight" means for an 8-HP cleric), at the "warned" niche, and on the green, where the companions explicitly ask for a verdict the engine can't take. Also when introducing Osmund and Mother Ysolt, whom the engine names in offers before ever describing them.

**Note.** The wall clock read about 3 minutes from first call to last (14:30→14:33 by `date`). It seems compressed, so reported as measured.
