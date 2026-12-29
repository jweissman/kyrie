# The Common Fire: friction

## Intent
Smoor lights every hearth from one ember. On Sweeping Day all fires are out, the ember waits in the warm Hob under the crag, and the apprentice who carries it is shut in by a roof-fall that a soot-factor's diggers caused with the Master Sweep's leave. The novelty is the geography: every house's hearth is a door to the Flue, so the company travels through the town's chimneys and meets each household from the inside. The moral weight is a small, concrete question: what makes a fire the same fire, and who may say so. Nobody is a villain: a Warden who pretends not to know about an illegal brazier for fifteen winters, a Master who took a bribe for his lungs, a factor who ran, a child who burns her stockings last.

## What works
- Four real routes to the Hob: Mossop's rope and word, the Warden told the truth (opens the Common Hearth), the bakehouse oven, the Almshouse range. Three sources for the roof-holding knowledge (Mossop's confession, Cressy by check or by leverage, none other): props_known is not reachable by luck.
- Four fires can light Smoor: the true ember (fed before two), a coal struck in the dark (honest or hushed by Pim, a check), the old men's brazier (with a Warden who yields only when she has been told about the winter of 'nine), or one carried past her.
- Endings are exclusive and fates (Cressy, Mossop, Tegan, Pim) are told before them; clock endings (seven o'clock, eight) catch idle or failed play.
- Journey specs (data/adventures/smoor/specs) play eight endings or branches: true ember, struck-and-hushed, brazier, defiance, late, cold, hearth by truth with Cressy broken.

## Verified
`bin/kyrie lint` 0 errors/0 warnings, names none shared, 12 journeys pass, reach: topics 25/48 (reach is greedy and ends on e_late; the specs are what cover the rest), voice repeats read and left, the preview served (HTTP 200). I did not look at it in a browser: no human or browser play is recorded, so "satisfying" is unproven.

## Incomplete
- e_struck_told is not journey-tested (needs a failed Pim check); e_pot variants with Cressy/Mossop fate branches are only partly walked; Tegan's bread, cressy_pay/hush/say and ysolde_cressy are untested.
- Pim is teleported to the bakehouse with the company (one act); she is not a follower. The climb out is one act rather than a place-by-place climb.
- After the rescue the Warden can still be handed a cold pot and nothing says what she will take next; the answer is "bring me something that is a fire" and the brazier, which a player must infer. A pimTold flag is written and never read.
- Darkness: the Flue is "underground" and a lantern is carried, but nothing makes the lantern matter. Mossop's `Firewood`, rope etc. come from the stock company.
- Not integrated into countries.json: no rumour, no placement record. Left alone on purpose (global registry).
- No Deem tables. The place wanted per-seed soot-finds in each hearth (a ring, a nest, a boot) and I did not build them.

## Authoring difficulties
- Journey specs chain through walks.json, not other specs; a failing label gives a good message but I wrote `from` against specs first.
- A `Rule … once says` wants `when` first, which the checklist says but the grammar message does not.
- State names like `dead` collide with shared rules silently until lint; place names collide with other adventures' (Seam, Throat, Gullet), which cost three renames.
- A shaft must change level or lint warns, which forced an invented level.
- Endings can't read other flags in their text, so every combination of fates needs its own rule; I wrote fate rules instead of endings with holes.

## Proposals
- Ending text with {if cond: …} fragments, so fates need not be separate rules.
- A first-class `Follows` for a rescued person, so passages carry them.
- A lint that flags an Action whose only write is a flag nothing reads, with the suggestion to make it a Rule's trigger (it already does; the fix is to name what read it).
- Deem: a tables.json example for per-seed finds in rooms of a fixed layout.
