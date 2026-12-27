# Friction: The Straw King of Nanthaver

## Intent
A stranger bites the bean in a village's cake and is Straw King for eight hours. Three Great Edicts, and the parish does them. Each house has tied a trouble to the cloak, and at the bell the knots are burned at the parish stone. The question is what a day of licence is for. Four troubles can be mended: a horse "stolen" from a jilted betrothal (Nest, Eurig, the steward, a sergeant with a paper), a steward's grief (the Lady's knot, left open), two widows either side of a wall, and a smith who cannot read his wife's letters. At the stone the player burns the troubles, which is the custom and mends nothing, or hands them back untied. Variation: a die at world start picks the dusk weather (frost keeps hoofprints, fog and snow hide them), which decides whether sending Nest off on the mare works. Elis the sexton tells the day's weather.

## What works
- Edicts are a real budget (3 of 6), and each shows up as a persistent fact: lock-up open, table laid, plain day, late bell, fool's hour, boy heard.
- The two Cadwy Edicts differ by what the player has learned (`gwen_joke`): the same order either frees him or shames him.
- Nest's pride is a mechanism: Eurig speaking because the player carried her words (`eurigFreely`) and Eurig frightened into it (`eurigPressed`) both free her, but she answers them differently.
- The widows' scene needs no check once both truths are carried. 15 specs cover every ending except `e_gone` (reach by posset or flight) and `e_taken` by the caught flight.

## Not done or weak
- **Human play: none.** No browser was available to me. `preview` builds and serves (HTTP 200) but nobody looked at it. Whether four to six rows per page read well, and how the grouped "Proclaim" choices look, is unchecked.
- Reach cannot enter the plain-day topics, the flight, the sisters' last scene or four endings. Specs cover most; `e_gone` and the frost-caught flight have no spec. Weather is drawn from the seed, so a spec cannot choose it.
- Ifor leaves only in the stone's epilogue text. He is not a person who goes with the company.
- Not registered in `data/adventures/countries.json` (a global registry, so I left it for integration). `placed.json` is only the scaffold.
- Dai's and Cadwy's grief runs close to the "ancient obligations" themes the brief wanted avoided. I kept it to a personal scale (letters, an apron, ears of straw).

## Authoring difficulties
- A talk topic cannot hold a check with OTHERWISE, or take time. Five topics had to move into SITUATIONs by hand; the lint said so well, but one rule on this would help the scaffold.
- Choices sharing a verb prefix ("Proclaim: …") fold into one "Proclaim" row, and pressing it takes the first. A spec cannot reach the later ones. I renamed the labels. It surprised me, and it is easy to hit.
- A SCENE topic is offered only where its person stands. An Edict that moves people (the Table) changes which pages offer their topics. I had to pull Eurig's confession into a SITUATION at the stable.
- Spec syntax differs from guard syntax (`Expect measure x() = 3` against `==`).
- No way to pin a die in a spec (`Initially Set weather() to (1d3)`).

## Proposed
- A spec `Set weather() to 1.` step.
- Let a talk topic carry `(check …)`/OTHERWISE and time.
- Warn when two choice labels share a colon prefix and will fold.
- A scene phrase for "moves with the company" that does not need Efa-style hand-written moves.
