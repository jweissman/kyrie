# What an act did is not told: the owner, 9 December (afternoon)

**The owner, 9 December (afternoon)**, verbatim:

````text
I feel like one core thing that inhibits clarity might be down to Kyr or the runtime -- it feels like we can't tell the consequences or outcome of an action very clearly. Just something to look into but it feels very significant to me. Another tiny thought is item placement -- is it possible to situate a book in a box on a shelf eg? And finally it still seemed like I was seeing a completely different page layout for 'item focus', eg gathering coins -- which shouldn't just a a single action, it shouldn't require five clicks just to pick up some coins? And again it doesn't really tell you how many you found or anything, which I feel like hints at the bigger problem; in any case maybe good to review how consequences are managed throughout
````

**What the lead found (9 December):** an act's narration is its authored `Result` sentence alone. Gathering a pile
says "{recipient} gathers up what lies here." (data/rules/belongings.kyr, take_pile), while the runtime commits exactly
which things moved and how much coin changed hands, and nothing tells it back. The cause is in the runtime, as the
owner suspected: the committed change set (receipts, the world's writes) never reaches the narration. Containment is
one level deep: `inside(find, box)` is taken only where the box stands in the place itself (take_out), so a book in a
box on a shelf cannot be reached.

**Decided (the lead as creative director):**

- **Every act tells what it changed** (OR-8131). The runtime turns an act's committed change set into typed
  consequences: things gained or lost, with counts, coin gained or spent, people joined or parted, places opened,
  facts learned, conditions taken or shed. A narration policy tells them after the act's own sentence, briefly and in the
  game's voice ("You gather fourteen silver pennies, a bone comb and a ring."). The author's sentence stays the
  feeling; the consequence is never only in prose, and never missing. This is the maturity path's slice 7 (typed
  narration, OR-5203) carried to the act itself, built on receipts (OR-7634) and typed feedback. A census over the
  census walks: every act whose change set holds a player-relevant write tells it.
- **Things inside things inside things** (OR-8132): containment nests (a book in a box on a shelf in the study). Taking
  reaches through open containers, seeing stops at shut ones, and the place-mark of a thing says where it is.
- **Gathering is one act and says what it found** (OR-8133): the item focus page draws in the one frame like every other
  page, four rows at most; a pile is taken in one press ("Gather up the coins and the comb") and told by OR-8131's
  consequence line.
