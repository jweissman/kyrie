# Fine-comb corpus friction, 11 December

## FC-1. A page can be atmospheric but still mechanically opaque

The inert census classified `sit_with_lady`, `listen_seals` and `pet_admiral`
as words-only even when they clearly occupied time or changed the reader's
understanding. The census is intentionally narrow: it asks whether another
rule reads the act's state.

The pass therefore kept the prose and added a downstream reader. It did not
claim that every atmospheric act must create a quest.

## FC-2. Trust and intimacy use measures, but repeated acts need their own meter

Petting Admiral could not simply raise `dogTrust`: the existing forced-catch
rule intentionally resets that measure whenever a caught dog is not a friend.

The repair uses `dogKindness` as a separate meter. Catching still costs the
existing trust, while repeated acts of care can repair the relationship.

## FC-3. Scene act phrases cannot imply facts the situation never reads

Sallowfield's three short conversations were easy to write in Scene, but
their relations must be declared in ordinary Kyr and read by later actions or
rules. A phrase like `(ellandCounted)` only becomes useful because a ration
action and defence resource consume it.

## FC-4. Failure is a better conversation hook than a generic "tried" flag

Quittance's tinder action became useful when failure changed Hob's available
conversation. A separate `ll_tinderTried` flag was not enough by itself; the
player also needed a response from the person who owns the taper.

## FC-5. Public acts have better leverage through existing world measures

Wrayford's denied toll motion did not need a private "anger" relation. It now
raises `temper(wray)`, which already gates the mothers' march and civic
settlement rules. This is cheaper and more legible than a new incident.

## FC-6. A witness demonstration can become a precondition without becoming a quest

The Book of Faces' Fitting-frame action already contained the decisive failure.
The mask conversation now waits for that witness. The result is a clearer
evidence chain, not an extra objective or item.

## FC-7. Consequence state and news still split by file

The Grand Tour's shop-book burning is written in `fire.kyr`, while Fabian
reads it in `murrey.kyr` and news belongs elsewhere. The language can carry
that relation across files, but the author must still remember to maintain the
whole chain by dependency search.

## FC-8. The inert census is a ratchet, not an editorial verdict

A removed row means the fact has a reader; it does not prove the resulting
scene is good. Conversely, remaining word-only rows may be deliberate respite.
The focused specs are needed to distinguish a useful consequence from a
mechanical reader.

## FC-9. A topic's first word was already a kernel fact

The people rules own `acquainted(person, company)`: it is why someone first
called by a description is known by name after the greeting or first direct
word. Pure Topics were not committing it when the page offered a topic without
the explicit Talk action.

`PutQuestions.lower` now appends the acquaintance write to every Topic's
success and failure. A check that fails still happened: the speaker remembers
being spoken with, and the player retains the name. This retires the whole
words-only Topic class without inventing quest flags or increasing regard.

## FC-10. The remaining action entries required authored readers, not kernel memory

Automatic acquaintance is correct for Topics, but not for acts that wait,
count, search or watch. The last five census entries were closed in their local
mechanics:

- sitting the watch now gates keeping it;
- counting bare numbers teaches why names are needed;
- searching the Pound case reveals what a warrior can force;
- watching the Lull writes a witnessed turn;
- the remaining repaired civic and preparation actions were already mended
  by the preceding pass.

The distinction matters: a generic engine consequence must not turn every act
into a prompt or friendship.

## FC-11. Conflict still needs a local vocabulary

The conflict pass could use the existing bout, hazard, relation, route and
measure machinery. It did not need a parallel combat engine:

- the drowned ring keeps champion yield apart from a slain champion because
  `routed` and `able` answer different questions;
- the Dorothea uses ordinary `troubled(hull)` state, so a failed ship manoeuvre
  actually stops the voyage until the boarding is settled;
- Carth's strike needs authored public terms as well as `strikeCalled`, because
  a won strike and a negotiated settlement should leave different history;
- the Grand Tour's rival withdrawal reads the same `florianStopped` fact as
  its existing court rules.

These are deliberately local verbs, not a common "conflict won" relation.
Large-force, ship and public conflicts currently agree on consequences, not on
a single mechanism. Extracting one now would lose the different recovery and
failure states that make the four encounters legible.

## FC-12. Acquaintance keeps the census floor but does not prepare a fight

The zero-inert ratchet proves that a Topic leaves a fact the engine can carry;
it does not prove that the words help the player succeed. The final pass
therefore turned encounter-adjacent conversation into authored preparation:

- Brack's keeper lends a wrist-wrap the combat catalog reads as brawn;
- Nipper's account of the swivel gun opens a warning shot that changes the
  Kestrel encounter without a body-combat;
- Rune's debt becomes a way to send the Kestrel's hands away even when the
  company has not first shamed him into its debt.

The mechanical lesson is narrow: one Topic should answer a concrete
opportunity with an item, relation or alternative act. It should not manufacture
a generic "combat bonus" that later prose merely claims.
