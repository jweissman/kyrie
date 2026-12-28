# The Last Note: friction

## Creative intent
A champion handler dies mid-whistle; her dog waits at her stone for the last note. The phrase has three parts, each held by someone who withholds it for a reason of their own: the rival who heard her die from across the dale (the Out), the stone she cut to sing at evening (the Lift), the granddaughter who fled the fold (the Home). Under it a peat-face is moving, and the Trial crowd sits in its fall line. The surprise: the unfinished phrase turns out to mean "gather everything," and the dog gathers the crowd. Who finishes it (the company, or Tamsen) and whether the Reeve is persuaded give four endings.

## What works
- Journeys (specs/journeys.kyr) hold all four endings, both whistlers, the Home payoff and Tamsen's coach. 10 specs pass; verify is clean; names are free.
- Hearing the stone needs the evening wind; the humming needs night at the green. Both are time-gated and hinted.
- Three routes to the Reeve: persuasion check, lore, or Osmund's vouch.
- Deem-style variation is thin: two d6 draws of Trial mishaps (runA, runB). They are comic texture, not a driver.

## Incomplete or weak
- No human play. Prose not read aloud by anyone but its author; browser preview not run.
- hob_lore (lore route) has no journey: the test company is a ranger. reach did not touch whistle acts, the Tamsen trust ladder, or three of four endings; the specs cover them instead.
- Tamsen "goes up to the Stone" by teleport (Assert at) the moment she agrees; Route would be better but she then idles at the stone.
- The Run and the slide are told wherever the company is, in one voice; a company standing at the Stone sees the same words as one in the Dipper. No telling by vantage.
- The worst ending is short; the cost is told in epilogue lines, not played.
- Cob Hallam, Quill and the Rì's drove-master are named and never met. Tamsen's Hessel letter is the only link to the wider world besides the Rì's drovers.
- Hobbet's persuasion check can fail and then the topic is closed (once); only Osmund's vouch or lore remains. Intended, but unsignalled.

## Authoring difficulties
- A Kind id that is also a catalog id (bone_whistle) silently made `carries` fail; the lint said nothing.
- `carries(actor, kind)` wants an Item; for a Kind given by `(+1 kind)` the working test is `holding(actor, kind)`, found only by grep.
- Scene dialogue: a stage direction in parentheses mid-speech is an error, and `(time 1 hour)` is not accepted where Kyr accepts "1 hour"; `(time N)` is in 10-minute watches and not documented where I looked.
- `[unless f(party)]` is not accepted; `[when not f(party)]` is. Bare relation names work in `[if]` only.
- Kind names show lowercased mid-sentence ("A maud ellerby's whistle").
- A walk step in specs matches a label prefix as a regex; a movement label differs by direction ("Out to the green" vs "To the green"), which makes walks fragile. `?step` and an alternation solved it.
- Spec words must be one claim (doctrine test), found only at test time.

## Proposed Kyr/Deem improvements
- Lint a Kind or Relation whose id is a catalog id.
- One query for holding a Kind, documented beside `carries`.
- A scene-level "told from the stone" anchor: rules that narrate differently by where the company stands.
- `(time 1 hour)` in scenes.
- A Route that ends at a place and stays (Tamsen at the Stone).
