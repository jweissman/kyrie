# The Looking-Water — friction

## Creative intent
A wonder with a price and no villain. Once a year the tarn at Sennow stills and shows the sky a year ahead, with the
shore's windows in it. The Rì is building a lamp at the Gate that will save drovers' lives and drown the water's sky.
Eluned (whose husband died on the pass road) wants the lamp; Tegwen, the Reader, wants the dark; Idris, her brother and
the Tower's disgraced examiner of lamps, wants his comet and has not spoken to her in forty-one years. The way through
is small and personal: a plumb-bob carried forty steps, a boat with a brother and a sister in it, a slate, and a hood
of iron on a quarter of the lamp. Connections: the Star-Readers' towers and lamp-oil of Tailrace (Tolt's rape-oil is
named as what the lamp will burn), Dun Rìerdan's sky-and-stone arts, the Hart, the Sower and the Bear of the sign
calendar. Not a ledger, a debt or an obligation: its currency is a thread, a window and a quarter-circle of light.

## What works (as far as automation can say)
- Ten journey specs: the boats refused until the rule is sworn and the water stills; the sibling boat; the Hooded Lamp,
  the Bright Pass and the Dark Pass endings each reached by a played route; the hood refused after the rivets; the
  bearing worked out from the sky with a forced check and no water; the window told to Tegwen; Tegwen's lesson.
- Reading the water is one act, but the wonder is told on arrival, by a rule, not by pressing it. Idris's moment
  ("There you are.") comes of its own in the boat, only if he was brought.
- Deem: `(1d3)` at install picks which sign the red wanderer crosses (Bear, Sower or Fox). It is the one real variation; it
  changes a line, not a plot.
- `verify` is clean; reach found the Hooded Lamp and Bright Pass by itself; preview serves (HTTP 200).

## Incomplete or thin
- **No human has played it and I never saw the page.** No browser here; preview was only checked by status code.
- **Not registered in countries.json** (a shared registry). It plays from its campaign; placed.json is written. Proposed
  entry: id `sennow`, province, bundle `sennow/placed.json`, entry `road`, marker `tegwen`, terrain hills or mountain,
  name "the Sennow country", topic "Sennow, whose tarn shows next year's sky", rumour "'Up past the last farm,' says
  {keeper}, 'there is a tarn that goes flat one night a year. They say the Rì is building a lamp over it.'".
- Tegwen's dark window is left deliberately open: she may be dying, or merely in the boat. Nothing resolves it except the
  Hooded Lamp's epilogue, which says twenty-four lit windows and does not say why.
- The astronomy route uses `lore`, not `astronomy`; the failed check can be retried for time only.
- Boarding rules say their lines before the water's own, so the order on arrival is jumbled; Idris and Tegwen arrive in a
  paragraph that the page cuts at three sentences. Needs playing, not testing.
- The Dark Pass is a single act with no check and no witness; Eluned's reaction is a fate line, not play.
- Mabon is a mood, not a person. Ffion's talk repeats the rule three times from three people (deliberate, but dense).
- Night waits are an `=until turned()` skip: a human will wait on the quay and may not know the boats open at ten.

## Authoring difficulties
- A rule may not both `teach` and `Assert knows(...)`; I split it and lost the second lesson. Rules cannot teach two
  things at once without two rules.
- `noticed by astronomy` and `brings(pupil, astronomy)` are refused though the skill exists in the catalog and
  `check(actor, astronomy…)` loads. The error ("not a capability") does not say which skills are.
- Movement of companions in a boat is hand-written: six rules moving three people in and out of `mid`. A `Carries`/
  `Aboard` notion for a boat would remove them.
- No `If`-free way for a rule to vary its words by who is aboard except by writing a rule per combination.
- Endings and fate rules cannot be anchored, so `verify` always lists the three endings as heard-everywhere.
- Deem has no hook for an authored adventure beyond an install-time roll; I could not draw a variant per visit.

## Proposed improvements
- Kyr: `Vessel` or `Aboard` (people who travel with the company on a named passage).
- Kyr: lint a skill named in `noticed by`/`brings` that exists in the catalog but is not a capability, and say which are.
- Kyr: let a rule teach and assert knowledge, or teach a list.
- Kyr: a named repeating clock ("the Turning") instead of watch numbers in queries.
- Tooling: `verify` could run the specs' endings and mark them reached (it still says one ending "wants a journey").

## Integrated (29 November, integrate-1129)
- Placed: a province of the first country, to the north on heath and meadow under a pass (the Sennow country, its
  marker Tegwen), after the others so that no way in moves; never within four hexes of the first town
  (test/sennow-placed).
- Mended: its pitch said the template's words, and says its own; eleven talks whose words were all they did teach what
  they tell (the Notes); Tegwen, told her window is dark in the water, says she would not be at home, and comes down
  to the boat. Eluned and Ffion were Teasels, Woadsel's painter's surname, and Eluned's husband had the Empty Seat's
  claimant's name: they are Prydderch, and he is Gwilym.
- Its prose cut to one fact a sentence; its labels unchanged.
- A witness for the Empty Seat: Tegwen Corvane, once she has told you where the Hart stands.
- Carried into the registers: OR-4146 (its thin parts), OR-4147 (a defect: astronomy refused as `noticed by`),
  OR-4148 (its Kyr and tool proposals), OR-4149 (a kit from it: the good that costs a wonder).
