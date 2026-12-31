# The shapes of story we have, and a table to draw them from

A reading and a proposal of 30 December, for DR-628 (OR-13789 to OR-13791). The late draw, the value and the reason kept are built, with the three rows of the slice: *The name
asked for*, *Too late* (`came-after`) and *The year not cut* (`year-uncut`). The other shapes are not.

**In short.** `data/situations` holds 70 situations of 17 shapes, and half of them are two shapes: the small pleasure and
the companion's favour. A led life last night acted in one situation at the median. None is a betrayal, a night held
against somebody, a wrong that grows, a rescue too late or a bargain with something below. The proposal is one table of
three stories, drawn in the crypt under the village's church when the company goes down again.

## How a situation comes into a world today

| Who chooses | What | On what grounds |
|---|---|---|
| The assembler (`src/world/world-assembler.ts`) | den, brood-hollow, unquiet-tower from `data/scenarios/library.json`; arcology, bound-howe, silent-lord, walk, fellowship from its standing lists | Terrain, people, domain, and places to put it; a race by weight |
| A town's template (`data/generation/town`) | stranded, trial, debt-due, toll in the village's neighbour; growing-room in the woods; missing-bell, founders-bushel, unkept-word in the village | A weighted draw, or the village's own story |
| The land's chains (`data/generation/wild`) | Eight small ones: cats-bell, crossed-lines, false-tokens, lent-lamp, open-lock, peat-man, pound-heifer, toll-dish; own-kin inside false-tokens | The ground they stand on; at most twelve in a country |
| A companion (`scenes/fellows.kyrt`) | Nine favours | `of any complication on` town, road or indoors |
| The pastimes (`src/world/region-pastimes.ts`) | 29 pleasures | The place and the hour |
| Nobody, in a world left to itself | hole, ravine, undercroft (a life asked for by name); ash-count (adventures); short-handed, silent-bell, caught-below (tests) | |

All of it is chosen as its country is made. What comes in later was named then, and only waits, so nothing is chosen
because of a thread the life has opened. Before one is placed, a tool can read its roles,
their conditions and its stakes; 19 have tables that generate names, and 16 say in words what they are about.

**How often one is met.** In last night's `met` census (Nightly 52708380356; 16 led lives of 100 moves, four countries)
nine of the 70 were acted in, seven of them favours. Nobody acted in den, brood-hollow, unquiet-tower, silent-lord, walk
or fellowship. These are the least it can be: the census keeps only the row each page led with, so it does not see
pleasures, and it ran before the smith's lantern landed.

## What keeps a led life out of them (30 December, evening)

The count above could not see a story taken up by any row but the one the page led with. The census now reads what was done
(`scripts/census/situations-met.ts`), and how far a life came with each. Four lives of a hundred moves were then read a page
at a time, before anything was changed: s4's mage, s0's warrior, talirawe's thief and kite's cleric. They had 57 stories
between them, favours and pleasures apart. Near is there and back in a day: four hexes, at an hour a hex.

| How far the life came | Of 57 | Which |
|---|---|---|
| Never near | 16 | den in all four; the lake's and the mill's small ones; brood-hollow, unquiet-tower |
| Near, and not said | 25 | arcology, bound-howe, silent-lord, fellowship and walk, in each of the three villages; what waits for a lakeside or a mill |
| Said, and no row for it | 5 | the smith's word (2), the boy in the vault (1), silent-lord, walk |
| A row, and never led to | 6 | the growing room (2), arcology, bound-howe, fellowship, unquiet-tower |
| Led to, and not gone through with | 2 | the boy in the vault: gone by, and then nobody had said where his neighbour lives |
| Acted in | 3 | the smith's word, the toll-dish, the name asked for |

- **Near and not said is mostly meant.** A village says little of the country round (DR-037, DR-510), and those five are held
  back until the company comes within a hex. In kite, which begins in a town, all five were told of or met there.
- **What reached the page was passed by for the gold.** With an aim followed, its next step was the first row and the story
  the second or third, in the vault as on the market. It is turned to first now (OR-13851, DR-651).
- **Two of the five said and given no row were said on a journey.** Talirawe's thief was led from the shop to the mine
  mouth, by way of the green where the smith hailed him and the vault where the boy lay, and stopped at neither (OR-13852).
- **A town gives its held work few rows:** of 83 town pages with an aim followed and another held, 13 had a row for another.
  That is OR-13903's.

**Which aim a company at home is led to next** (OR-13903, DR-652). The first mend (whoever is here turned to before the way
on, DR-651) was held because the sixteen lives came to fewer places by it: 44 where there had been 52, and 2 at the median
where there had been 3. Twelve lives lost none. The four that did:

| Life | Places | At which page | What it held besides |
|---|---|---|---|
| s0's cleric | 6 to 2 | The shop and the shrine, moves 64 to 67 and 75 to 80 | The pinfold, the Lull, the smith's word, the bushel. No row for any: her aim was open, and went down again each time. Before the mend it had been blocked at move 68, and only for that was she offered another |
| kite's mage | 5 to 3 | The shop, move 69, no aim followed | The way into Battlegate, second to one man's next job at the toll-hall he had come from. Three jobs there, one after another |
| talirawe's cleric | 3 to 2 | The shop, move 85, no aim followed | The mill, the smith's word. She was offered her sister, below, where she had come from |
| s4's mage | 6 to 5 | Wrayford, move 99 | Nothing kept back: the same story in another order, not done by the hundredth move |

- **The measure is not at fault, but for the last.** The stories' own presses come to three in a hundred at the median. Three
  of the four lost their places by the aim that was offered next.
- **One thing it does not see.** All the floors under a church are one place to it.
- **A row beside the gold moves no led life,** for a led player takes the first row. The order at home does. Read again so,
  kite's mage went by Battlegate to Streamhold, and talirawe's cleric brought the delver home, carried the smith's word and
  came to the woods. S0's cleric has the row at each homecoming, and goes down all the same: her aim's next part is below, and
  is followed on into.

## The shapes

A shape is what is at stake, who opposes, what the company can do, and how it can end.

| Shape | No. | At stake, and who opposes | What can be done | How it ends | Situations |
|---|---|---|---|---|---|
| A small pleasure | 29 | Nothing; nobody | One of two or three ways to do it | Well, and it is remembered when met again | barbers-chair, bean-draughts, brown-dog, clock-street, cold-swim, copper-tub, far-storm, fireflies, first-loaf, first-to-the-gate, gap-in-the-wall, guest-book, hand-shadows, hay-barn, hedge-side, hill-echo, lap-cat, limner, long-table, nine-ducklings, puppet-wolf, red-cow, shrine-garden, skimming-stones, star-glass, stone-for-somebody, strong-arm, wall-song, wedding-barley |
| A companion's favour, by an hour | 6 | Something small to them, twice a life; time | Help, help badly, refuse | It comes back hours later, for good or ill | bad-tooth, black-hand (refused, they die), dark-lamp (dark, an old man is lost), hares-in-the-wall, left-wedding, white-horse |
| One with a just claim, following | 2 | What a companion took or sold; its owner | Give it back, pay, face them, keep it and fight | Settled on the road, or a fight | tin-bird, warm-egg |
| The truth or a kindness | 2 | What somebody will believe of the dead; nobody | Tell it, tell it kindly, say nothing | They live by what they were told | unread-letter, peat-man |
| A lost thing brought home | 3 | What a house or a hall was; nobody (in fellowship, whoever holds a piece) | Find it, carry it back | One good end | cats-bell, lent-lamp, fellowship |
| Sure, and wrong | 4 | A good name; somebody's certainty | Find the proof; show, keep or sell it | They are put right, or the wrong stands | founders-bushel, missing-bell, open-lock, toll-dish |
| An officer with right on his side | 7 | Somebody's goods, stall or freedom; the law | Talk, pay, trick or force by night, give him his way | He goes, or he has it | ash-count, debt-due, false-tokens, pound-heifer, stranded, toll, trial |
| Shut in | 3 | The way out; whoever holds it | Talk, trick, pay, fight, or find the other way | Out, by one way or the other | hole, ravine, undercroft |
| Two in the right | 2 | One thing both live by; each other | Take a side, or find what serves both | Both keep it, or one is ruined | brood-hollow, crossed-lines |
| Several parties and one day | 3 | A seat, a crown's grave, a road; each other | Join, trade secrets, spoil, hold back | By who has what when the day comes | bound-howe, silent-lord, walk |
| A den cleared | 1 | The road's safety; what lives there | Fight, smoke out, say the rites, plunder | Empty, by one way or another | den |
| A wrong done for love | 1 | The dead of a parish; one who grieves | Learn her name, tell him, send him off, fight | He lets her go, or is ended | unquiet-tower |
| Caught, and the water rising | 1 | A life; the hour | Lever, dig, lift, bind, carry | Brought home, or drowned | caught-below |
| Work wanted by an hour | 2 | A town in the dark, a cargo; the hour | Ask, make, take a hand, make do | Three ends, by what was ready | short-handed, silent-bell |
| A strange place nobody holds | 2 | What it is; the place itself | Learn its rule, draw it, answer it | Known, or left | arcology, growing-room |
| A promise not kept | 1 | Two people's peace; what was not done | Carry it out for them, refuse, tell | Made good, let off, or left | unkept-word |
| A secret of whoever bars the way | 1 | A sister; whoever stands there | Use it gently, or sell silence | Aside, by love or by fear | own-kin |

- **Half is two shapes:** 35 of 70. With the officer and the one who is sure, they are 46. Without the pleasures, 41
  situations have 16 shapes.
- **One set of answers is overused.** Talk, pay, trick or force serves ten situations in two shapes.

**Missing from the library:** a betrayal by one of your own; a night held, at a door or a bridge; a debt or a wrong that
grows; a rescue that comes too late; a bargain with something below; guilt taken up in another's place; two to be saved
and time for one; the company hunted. The goings-on have a siege (theemptyseat). The adventures I searched by word and did
not read; OR-11303, OR-11364, OR-11757 and OR-11868 already name nine shapes to distil from them.

## A scenario as a value

**A scenario is a row of a table, its situation's manifest, and what that generates.** Most of it exists:

- *Needs*: the manifest's `roles`, with their types and conditions.
- *Brings*: the people its tables generate, and the things, places and facts its module declares that are not roles. It is
  derived, never written by the author. The generator is pure, and is already called before a module is installed
  (`src/campaign/story-casts.ts`).
- *Theme*: the row's `on`, the ground word `data/situations/bricks.json` already has. The place offers one.
- *Thread*: one role, of a fact, found by its condition: `stillOwed(word)`. A new key, `carries`, names that role.

**The draw** is `Stage … of any situation on grave at … when …`. When its condition comes true, the table is narrowed to
rows of this ground, not already in the world, whose every role is answered. Rows that carry on a thread go before the
rest. Among equals the present race decides: each row's number is keyed by the seed, the staging and the row's id, so
a row added takes only the draws it wins (DR-013). The one drawn is installed whole, and the others leave nothing.

**A ruling proposed (DR-650): a thread counts once the company has met it, and a row that carries on one it has not met is
left out.** Every village has the smith's promise from the start. Otherwise every life would be drawn the same story
first, and it could settle the promise before the smith had spoken of it.

**Why it was drawn** is kept with the staging, for each row: wrong ground, a role nobody answers, a thread not met,
outdrawn. `inspect --why`, which answers for placements today, reads it. A second command prints a table's values for a
seed and a place, with nothing installed.

**What today's contract stops:**

1. `of any` is resolved as the asking module is installed (`Bricks.fill`). The choice has to move to the moment the story
   comes in (`AwaitedStagings.begin`). I would move it for `any situation` alone, which nothing in the data uses, so the
   favours' draw and their kept traces stay as they are.
2. A role's conditions are asked only of roles found by the runtime, and only once the situation is chosen.
3. A `.scene` alone cannot generate anybody. The slice's rows are `module.json` situations with a scene in them.

**Layers** (DR-011): the draw is the runtime's; tables, grounds and situations are data; the setting says where a staging
stands. The assembler goes on choosing what stands from the beginning.

## What a floor has to offer

- One ground word that is true of it (grave, water, works, den).
- A room no band keeps, with a way in and a way on, which is never the only way down: a story may be refused.
- The moment it comes in: its leader dealt with, or the company there a second time.
- Who on it can speak, by name, or that nobody can.
- Its facts by name, for roles to find: its leader, its cache, its way down, what was carried out of it.

## The slice proposed

**One table, `grave`, in the crypt under the village's church,** whose rooms stand empty after the first outing. In
`met`, all 12 lives of the three village countries came to it again at moves 16 to 22, and six of them a third time by
move 92. One story comes in on the second going-down, after the first outing's budget of presses (DR-510), and one on the
third. The slice keeps clear of the floors being deepened now.

| Row | Shape | What can be done | How it ends |
|---|---|---|---|
| The name asked for | A bargain with something below | A voice behind the vault's broken wall gives one true thing about the way down for the name of somebody living. Give one; give a dead one's, off the floor; give your own; refuse; say the rites | Whoever was named is called by night, and says so. A dead name is found out. Refused, it asks again. After the rites it is silent |
| Too late | A rescue that comes too late | Somebody followed the company down after the founder's silver, by the way it left open, and is dying. Stay; carry them up; go on. Then tell their house the truth, a kindness, or nothing | They die in every case. Who was with them, where they lie and what their house believes are kept |
| The year not cut | Two in the right, over the smith's promise | The healer stands by her mother's name, cut with no year. Say to cut it; say to leave it open; take the smith's word on yourself | She lets the smith off; or he still owes it; or the company does, and is held to it |

The third carries on the smith's thread. He speaks of it only after two homecomings, so it can be drawn on the third
going-down and no sooner. A second commit adds *one who goes with you has sold the way in* (a betrayal, forewarned) and
*the church door held until morning* (a siege), to prove that a row added moves no other draw.

**Acceptance, as specs:**

1. The same seed read twice gives the same values, their people named, and the world has none of them.
2. Drawn, everything in its value is there, and nothing of the others. Undone, the staging waits again.
3. The promise known, *The year not cut* is drawn; not yet known, or the smith let off, it is left out, and the reason says
   which.
4. A place of another ground draws none of the three.
5. A fourth row changes only the draws it wins, over many seeds.
6. Each row is played to each of its ends on a small fixture, and each end leaves its own facts. One walk in a real
   village meets one by its rows alone.
7. The nightly census counts the shapes met in the first three outings (OR-13791), from a `shape` on each row.

**What it costs.** Three situations, one template group, one manifest key, the late draw and its two readings. The specs
are fragments but for one village walk (village-crypt, the nearest, is kept at 8 seconds). A story module costs 17 to 25
ms to install (`src/world/region-elements.ts`), so only the one drawn is compiled.

**What it could break:** kept traces and loop pins that go down a second time in a village; the four rows of a page in the
crypt, where going on down must stay among them; the way home, if a dying stranger holds a hurt company below; the
smith's lantern, which he no longer asks for once let off; the time and heap of the turn it comes in on.

## What was not checked

No world was built for this. The four largest situations, fellowship, unquiet-tower and the openings were read by their
manifests, acts, aims and endings, and not every line. How often the pleasures are met is not known. The clustering is one
reader's: another might part the officer in two (a claim on goods, a person held) or join the smallest shapes to others.
