# Three stories, one cast

30 December 2026. For OR-13623, under DR-593; decided as DR-616. In world s0, 190 of 221 named people belong to one story
each. This is one try, by hand, at a player meeting fewer people who matter more.

## The three, and why these

| Story | What it is | What it asks of a person |
|---|---|---|
| The missing bell (`missing-bell`) | the last shrine-keeper took the bell off so that nobody would wake, and went to the stones | her daughter, wrong about a tinker; a keeper with an empty frame; a trader who would buy it |
| The founder's bushel (`founders-bushel`) | the measure nine farms have paid by since the first harvest is a hand short | a keeper who believes in it; a trader who does not; **somebody who has paid by it, and has it in writing** |
| The room in the barley (`growing-room`) | a room of green glass falls into the last field, and grows | somebody who buys a drawing of it; **whoever has the field**, whom the story had left out |

All three are staged in the first village. The delver who never came home was the other candidate, but the first descent's
fifty presses stand on his family.

## Who can be one person, and who cannot

**The smith** kept a shop and was in no story. Now she has the ninth farm, and the glass room lies in her field. The trader
and the keeper cannot take that part, since they disagree about the measure; nor can the healer, who buys the drawing and is
the one wronged below. The woman with the sack stays written, for a village whose smith is dead or gone.

## The promise

Three years ago the smith promised the healer to go to the fallen stones with the healer's mother, who was the last keeper.
She came out too late, and the old woman went alone. It is a kept act (`doneBy`, `doneTo`, `doneAgo`, `witnessed`), and it is
owed for (`owedFor`) until it is made good or let go. **The smith, the healer and the priest know of it.** The priest heard
it given. The trader and those for hire were not by, and have no word of it on any page.

The second time the company comes home from below, the smith asks it to take a lantern to the stones. That is the reason to go
out to the wood again, inside the first hex. What each story does with the promise:

- **The bushel:** while she owes, she does not come into the church. The priest sends the company to the forge. Once the
  promise is good, she brings the ninth sack in herself of a morning.
- **The glass room:** the healer pays two coin for a drawing. Once the two are speaking they buy it together, for four.
- **The bell:** when the healer understands why the bell was in her mother's pocket, she sees that nobody was woken, and lets
  the smith off. The promise can so be ended without the lantern.
- **Her own** (`unkept-word`): the lantern lit at the stones, and answered from further off (below). It is seen
  from the village after dark. The healer knocks at the forge, and all three speak of it otherwise. The smith is grateful,
  and her prices fall.

None of the four asks which story the promise is of. They ask `owesWord(who, to whom)` or `standsOwing(who)`.

## Out of the village

With the stories in and nothing leading on from them, On demand read led lives as meeting two towns or sites where three
is kept, and none of four on s0 came into an adventure (run 52808037211). In three lives the smith's question took the
place of the row that had sent them to the wood. Five of sixteen went to hear her. Once she had asked, that aim was over and
nothing followed it, and two of the five lit her lantern. A fourth life missed the wood by the fall of its fights.

- **Her question is one thread to its end.** To hear her, to answer her and to light the lantern follow one after another
  (`Objective … after`), so that a company that takes the lantern is led to the wood with it.
- **The light is answered.** By it there are words to be read, cut low in the stone: a light here is answered at the way in
  to the first adventure the town leads to. The track there is known from then, and is the company's aim. A lamp burns at
  the wayside when it gets there. If the smith went herself, she saw it answered, and says so.
- **It adds no errand.** The town led there already, once somebody had been asked about it, and that aim to ask is over.

It cost one place and one fact bound to her story, three rules, one thing seen, one aim, and six sentences; and one
change to what is followed next. A way to an adventure that an aim's own end tells of is followed in the town too,
where no other aim that it opens is (OR-8125). The bell's story and the bushel's lead no further than they did. If the
healer lets her off over the bell, no light is lit and nothing leads out. A company that has been to that way in
already is led nowhere new.

Read again on 30 December, with the stories in: towns and sites is 3, where 3 is kept, by nine lives of sixteen (seven
with nothing leading on, eleven with no stories). Nine is the least that makes it, so nothing is to spare. Two lives
are back in the wood because they carried the lantern there. A third was at the forge, asked, when its hundred moves
were over. On s0 three of four lives came into the Lull (runs 52822914624 and 52822919695).

## When somebody is taken away

- **She goes herself.** Told that the promise was hers, the smith takes the lantern out at dark and is two nights at the
  stones, unless she is fetched. The priest says that she is gone and that another farm will be in; the woman comes.
- **She is dead.** The priest says so, tells the promise in her place, and says that the lantern is on its hook. It can be
  lit for her. The bushel has its woman, and the healer still buys drawings.
- **The healer is dead.** The light can still be lit, and the smith says who is not there to see it.

## Before and after

One walk through all three to their ends, in a fragment (`OneCast`, casts `three` and `one`) that has the game's own words.
In s0, s2, s6 and s9, one of each kind of country, the smith asks after the second return; s0 was played to the end of it.

| | before | after |
|---|---|---|
| People talked with on the walk | 3 (healer, priest, the woman) | 3 (healer, priest, smith) |
| Of those, strangers brought in by a story | 1 | 0 |
| Words that introduce a stranger | 12 | 0 |
| Stories the smith is in | 0 | 4 |
| Stories the priest, healer and trader are in | 2, 2, 2 | 3, 3, 2 |
| Words told on the walk | 613 | 654 |
| Coin from it | 2 | 4 |
| Private flags and counts in the stories' modules | 10 | 14 |
| Flags of the village's own, and relations any story may use | 0, 0 | 2, 2 |
| `said-held.ts`, claims held by nothing | 118 | 118 |

**What it did not save.** The words and the flags rose: four flags are the lantern's own story, and a person in four stories
needs a line in each for when she cannot come. The world has as many named people as before, since the woman is kept, and
the walk meets as many. What changed is that all three live in the village and are met again. Whether anybody remembers the smith better is not measured.

**The old three** are still played: `OneCast.start('three')` stages them with nobody bound to the new parts, and
`test/founders-bushel.test.ts` plays the bushel with its woman.

## What remains

One blind play of each cast, asking afterwards who the player remembers (OR-13623), before OR-13622 is built for every
adventure. Binding the smith took one line at each stage and an optional part in each story, with no casting system. The cost
is in what a story does when its person is not to be had.
