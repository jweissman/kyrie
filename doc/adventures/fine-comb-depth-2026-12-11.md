# Fine-comb depth pass, 11 December

## Method

The pass used the repository's inert-action and inert-topic census rather than a
new editorial score. It selected acts that were memorable in play but wrote
only private prose, then gave each a later reader:

- a battle resource;
- a trust or permission change;
- a witness or recovery route;
- a material aftermath;
- a character's ending.

No private province was made to import another province's place or person. The
only cross-adventure mechanism added in the prior pass remains the factor
herald's shared facts.

## Corpus changes

| Adventure | Before | Added consequence |
|---|---|---|
| Sallowfield | three conversations only said that the notice, grain count and coach route existed | the notice raises the green's defence once battle begins; Elland can mark ration bundles for every post; Teasdale can carry the helpless before the coach is sacrificed to the wall |
| Quittance | trying tinder at the glaziers' lamp changed a private flag | Hob can be asked what the failed tinder proved; he gives the taper route without a hidden lapse in the conversation |
| Wrayford | refusing Jennet's bread and moving a toll motion only wrote self-read flags | refusal now raises Jennet's guarded trust; the public toll motion raises Wrayford's temper, which the mothers' march and later civic events already read |
| Skeel | listening to seals and petting Admiral were private pleasures or pure set-pieces | listening can earn Ewan's trust when the player names the song without claiming Morva; repeated kindness after a forced catch can repair Admiral's trust |
| Hollins | sitting through the Lady's last hour wrote only its own permission flag | the accounting now has a distinct final-sitting aftermath |
| The Book of Faces | running the Fitting-frame was a demonstration with no reader | Thole's mask conversation now waits on seeing the public failure; the demonstration earns the next clue |
| The Grand Tour | showing a shop copy to the Hour Court only marked the book as shown | the copy's burning becomes a real fact Fabian can answer, changing his first sentence for the seventh edition |

Together with Phase II, this pass now includes:

- **puzzles:** Cavel's mark, Sount's physical old/new bell comparison, the
  Fitting-frame's public failure, the glaziers' tinder/taper fork;
- **combat:** Orlane's open-hand bargain, Sallowfield's ration posts, public
  notice, coach evacuation and defence changes;
- **conversation:** Wrayford's refusal and public motion, Skeel's Ewan and
  Admiral, Quittance's Hob, the Lady's last sitting, Thole and Fabian;
- **hooks:** the factor herald, the Eel Bell's borrowed-metal line and Tolley's
  public/private witness;
- **arcs:** Mara, Cavel, Avarrax, Tolley, Fabian, Ewan and Admiral.

## What was not changed

Many conversation-only rows remain deliberate respite. The census still holds
them as words-only; this pass did not turn every speech into a quest flag.

The Book of Faces' `rv_search_case`, the Lull's watching and similar repeated
atmosphere actions were left alone where the visible time or authored beat is
the point. No generic "talked to X" flag was added across the corpus.

## Ratchet result: zero

The hand-written pass first lowered the inert acts/topics baseline by eleven:

- `hollins sit_with_lady`
- `quittance ll_glaze_tinder`
- `sallowfield elland_count`
- `sallowfield stansfield_notice`
- `sallowfield teasdale_leave`
- `skeel listen_seals`
- `skeel pet_admiral`
- `book-of-faces mg_engine`
- `the-grand-tour show_shop_book`
- `the-third-night give_jennet_bread`
- `the-third-night move_toll`

The remaining 1,243 rows were one class, not 1,243 unrelated defects: Topics
that said words but did not commit the fact that the speaker and the company
had spoken. The people layer already owns `acquainted(speaker, company)` for
names and returning conversation. A topic now commits that kernel fact on
success **and on a failed check**; it is therefore a real conversation
consequence even when the words alone are respite.

The census is now:

```text
1248 -> 0
acts: 5 -> 0
topics: 1243 -> 0
```

The last five census entries covered four authored actions, each repaired in
its own mechanics:

- Hume's dark watch is now a prerequisite to keeping the watch;
- the Patient Star's failed number count becomes one real clue toward the
  hour-names;
- the Pound's case must be inspected before a warrior can force it;
- the Lull records that the player stayed for the Watching's turn;
- the other hand-written repairs above remain ordinary actions and state.

This is the proof that the ratchet changed from "look again later" to a kernel
contract, not that the audit was merely hidden.

## Next corpus opportunities

The remaining large counts are mostly word-only topics in the big city
adventures. A later pass should take them by narrative cluster, not one row at
a time:

1. Parliament of Books: one ordinary consequence per witness family.
2. The Book of Faces: masks and civic tests as chains of conversation, not a
   catalogue of single speeches.
3. Quittance: one downstream reader per small adventure, already strongest in
   Mark Street and the Barge.
4. Low Water: the hearing's duplicated testimony as rebuttal, corroboration or
   absence.

Those are held as future work, not claimed as complete here.
