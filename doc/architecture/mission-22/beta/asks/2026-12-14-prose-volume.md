# The owner, 14 December (night): the corpus's prose volume

Verbatim:

> 50k+ lines of prose? What is happening here, that's so much? No wonder everything is crawling. I think we need to (a)
> massively reduce that number [we should target _maybe_ 10k, I think it's a ratchet for now]; (b) still make sure
> everything actually loads in one world, it's an interesting/useful stress test in retrospect; (c) make `kyrie stats`
> display wc of prose including dialogue lines specifically. I can't imagine what it's doing with so much of it

## What it is (kyrie stats, main, 14 December)

- 61 adventures: 21,159 texts (13,398 prose, 7,761 dialogue), 1,165,193 words, about 84 hours to read once.
- The largest: the Book of Faces 177,101 words; Gosse's Company 81,108; Quittance 70,626; the Parliament of Books
  61,339; Low Water 54,807.
- 1,201 acts and topics are inert (nothing reads them), 12.7% of all.
- 2,105 texts are said word for word again.
- The walks meet almost none of it: on s0, 58 adventures placed and findable, none in the first hex, and 0 to 1
  entered by the census walk.

It is accumulation: every adventure branch integrated whole, Westernesse maximalist. The per-turn cost is the screen's
breadth, not the corpus. The corpus costs the start and the memory: every installed module is parsed and compiled, at
about 6 MB of heap each.

## Done the same night

- (c) `kyrie stats` leads with the prose and the dialogue apart, texts and words, toward ten thousand texts.
- (a) The world gate holds the texts as a ratchet that may only fall: `texts`, 21,159, ratchets.json
  quantity.texts, its goal 10,000 (scripts/quantity/targets.json).
- (b) Every adventure already loads in one world, and that is held: test/all-in-one-world and
  test/adventure-library (the world canary, CI). They stay as the stress test while the corpus is cut.

Row: OR-8600, the corpus cut toward ten thousand texts.

## Then: a million words, the limit

Verbatim:

> 1 million words overall does seem like a reasonable upper limit, for a ratchet but also maybe for Kyrie itself? We
> could balk on anything larger now that we've demonstrated we _can_ run it even with imperformant engine

The lead's call:
- **Now:** a words ratchet beside the texts one (`words`, quantity.words, 1,165,193, only falling), its goal
  1,000,000 (targets.json); `kyrie stats` says "under 1,000,000 words".
- **Armed once under it:** the world gate and `bin/kyrie lint` refuse a corpus, or one campaign's installed modules,
  over a million words, saying what is over and by how much. A limit of the platform (honest limits), not only a
  target.

Row: OR-8602.
