# Graveside Manners: friction

## Creative intent
Dame Ysolde Ardwick, the Rì's old Crier, lies in her own coffin to hear what is said at her wake, and hires the player as a mute so that the family will talk at them as at a coat on a hook. Her horn sounds only for what the Crier means. Twenty-two years ago she cried a lie into it on purpose, so that it would break and Fellgate would run, and she has let the Llys call it her lungs. The night is a hunt for that truth (dispatch, a calm face, a yearly cheese), and then a choice of who cries it aloud: the estranged daughter, the scullery girl with the carrying voice, or the Llys's own Crier, who wrote the dispatch. Lore it leans on: the Llys, the Bards' Hall's Harp Tower, the open succession at Dun Rì. It avoids ledgers and dusk-deadline customs; the clock is nine hours of vigil counted from arrival, and the house is shuttered so no time of day is claimed.

## What works
- The opening beat: a girl at the gate hiring mutes, then a whisper from the knot-hole in the third board.
- Scenes you overhear by staying mute: Garran, Piers (three versions drawn with the world), and Brisen (two versions, by whether she was told her mother lives).
- The priest at the lid: deceive, persuade, tell the truth, or do nothing and be found out. Each reshapes his Words at the third hour.
- Three clues combine in an Inference; the truth can be told to the Dame, who then tells it.
- Five endings, plus the Dame's own fallback at the twelfth hour, with epilogue lines for what the company did on the way.

## Verification
- `bin/kyrie test graveside`: 26 specs pass, covering the lid's three outcomes, privacy of the box, the Words, the daughter turned away or told, and five of the six endings by journey (cry_brisen, cry_garran, cry_tilda, case_garran, quiet), plus the Dame's fallback.
- `bin/kyrie verify graveside`: compiled, lint clean, no shared names; reach (greedy) ends at case_garran.
- `bin/kyrie preview` serves the campaign (HTTP 200). I could not look at it in a browser, so no page has been judged by eye. No human play recorded.
- Passing tests do not say the night is satisfying. The middle hours have a lot of waiting; I have not felt whether the nine hours drag.

## Incomplete or thin
- Nothing is written to the canon registry: `data/imbar/events.kyr` has no fact for Fellgate being cried, and I did not edit it. The truth cried, and which heir carried it, is local to the adventure. The country is not added to `data/adventures/countries.json`; placement is for integration.
- Ebbsworth has little to do after the Words. Tilda's trial of the horn is the only place the player handles the horn's rule themselves.
- Garran's draw-out (a deception check) is a side door; the pigeonhole is simply readable at the start, so the study is easier than I meant.
- Piers is reachable in one hour only (the eighth to the ninth), by design but tight.
- The "Dame decides" fallback sends the horn to the Llys, which reads as failure; no ending is truly bad.
- Wait text says "It is still morning/afternoon" in a shuttered, lamp-lit house, because the clock starts when the company arrives. The wake claims no hour, but the Wait line does.

## Authoring difficulties
- Told lines cannot carry inline emphasis and quotation marks together: a line with two pairs of asterisks parsed wrongly and silently swallowed the next event. The lint did not flag it; a play did.
- `Set` is not allowed in a spec, so a die-drawn variant needs a seed hunt (seeds a, b, e here).
- `knows`-learn needs a Discovery even for beats that only gate a choice; I deleted one rather than declare it.
- Timed phases wanted ten hand-written queries (`nightH1()`…); there is no parameterised clock query.
- A mute scene (the player present, silent) has no first-class form. It is a talk option with the speaker; "who may overhear" is a hand-built `hallPrivate()` query over where each person stands.

## Proposed Kyr/Deem improvements
- A lint for told lines with unbalanced inner asterisks.
- `Set` (or a named die roll) in specs.
- A `Query since(fact, hours)` form for relative time.
- A scene primitive for "present but unseen", with an automatic privacy query.
- Deem tables for "what a person says alone with the dead" so that a mourner's confession can be drawn from a table by temperament, not hand-written as three variants.
