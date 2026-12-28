# The telling, read: who carries the story, in whose voice, and how it sounds

*28 December 2026, for the owner's ask of the same day
([asks/2026-12-28-narratology.md](../architecture/mission-22/beta/asks/2026-12-28-narratology.md)). A cloud builder's
review: each of the ask's five dimensions measured, the mends that were small enough made at once, and the rest
proposed as rows. Rulings: DR-526, DR-527, DR-525. Every proposal here is a call that can be taken back.*

**How it was read.** Four instruments were built for this review and are kept (`scripts/support prose
sound|words|exposition|voices`). Each reads the corpus the speech census reads (2,116 files; 1.2 million words), and
each says the first hour apart (origins, generation and the voice tables: the prose a new player meets). A first town
was also played headless, and the talk page was photographed before and after at 1280 by 800, 1366 by 650, 820
by 1180 and 390 by 844. §7 lists the checks that were run and the ones that were not.

## 0. In brief

| The ask | The finding | Mended now | Proposed |
|---|---|---|---|
| Exposition into dialogue | In the first hour the narrator carries 78 in a hundred words of history; speech is a fifth of the telling | An instrument and a worklist of twenty lines | Trace by the narrator, meaning by a person (OR-13316) |
| Voices; asking the world | A speaker's lines are told from a neighbour's 23 times in a hundred, 8 by chance; half of all speakers never ask a question | An instrument | A voice of three habits; a first slice of asking (OR-13317, OR-8358) |
| Quips; talks of only a leave | 224 of 345 cells of things said hold one line; 98 in a hundred of a first town's questions are asked once | **The leave-only talk is gone** (OR-13310, DR-526) | Quips made of parts; a floor of three (OR-13318) |
| The page; checks and questions | The name stood in a box on a line the page drew for it | **The talk is drawn in the place** (OR-13313, DR-527) | Checks said in the talk (OR-13314) |
| Sound | The vowels and consonants are English's own. The rhythm is not: all beats, shut syllables, no breath | **A sound census, held by ratchet**; two lists of words kept back (OR-8555, DR-525) | The first hour brought within the books' range (OR-13312) |

Three findings run under all five.

1. **The house's prose rules all take away.** No long sentence, no list, no simile, no clause past its load. Prose
   that passes them is short and stress-dense, and that is the "monstrous mouthfeel" (§5). The first count that asks
   for air is the one added here.
2. **People answer; they do not ask.** Four spoken sentences in a hundred are questions. A talk in which the other
   side never asks anything is an examination, and it is the same gap as "questions put to the player" (§4).
3. **Everyone runs dry by design.** Nearly every question in a first town is asked once, so every person there was
   one press from a talk of only its leave. The mend takes the row away; the cure is renewal (§3), and the best
   source of renewal is §1's: the company has seen something, and can now ask about it.

## 1. Exposition: who tells the history

`bun scripts/census/exposition.ts` sorts every sentence into narration, speech or the Book's notes, and marks the
ones that tell history, age, custom, cause, making or hearsay: things nobody standing there could perceive. It marks
by six families of words, and it was judged by hand on two draws: nine marked sentences in ten are exposition (53 or
54 of 60), and about one unmarked sentence in fourteen is exposition it missed. So the counts are a floor, and each
share below is good to about ten points.

| | First hour | Whole corpus |
|---|---|---|
| Speech, of the words told on the scene | 20.0 % | 30.4 % |
| The narrator's share of the marked exposition, by words | 78.1 % | 56.4 % |
| The same, the Book's notes counted with the narrator | 79.9 % | 63.7 % |
| Facts taught to the company by a person | 45.6 % of 526 | 59.8 % of 4,262 |
| Facts taught by the narrator | 48.6 % | 30.7 % |

The first hour's narrator is no denser in history than the corpus's (3.0 marked sentences in a hundred against 2.9).
It carries more of it because so little is spoken there, and because two families are almost wholly narrated: who made
a thing (75 narrated sentences to 10 spoken) and how old it is (104 to 24).

**One sentence in four tables.** "The warlords who came after the Barrow-Kin made a fort of the forecourt: a bank of
earth thrown up across it, with a palisade's post-holes along the top" (data/generation/deep/barrow.json:291) is also
waterworks.json:294, deep.json:962 and singing.json:257, with the people and the building changed. Its second half is
a trace anyone could see. Its first half is a historian's.

**The model is already in the same files.** waterworks.json:183 has a person say it: "The old folk held the springs
in there, they say, behind gates of bronze, and you can hear the water running under the hill on a still night." So
does companions.json:87: "I stood at a chain for seven years because someone counted a different sum from mine." The
spoken exposition that works has a speaker with something at stake in it: a grievance, a boast, a custom they keep.
Whole-corpus, speech carries cause and custom two to one over the narrator (620 to 327, 385 to 181). That is what
people are good for.

**Proposed: trace by the narrator, meaning by a person** (OR-13316).

- The narrator says the bank, the post-holes, the half-filled ditch. It does not say who dug them.
- Seeing the trace teaches the company a question, not an answer. Whoever would know (an elder, the hallkeeper, a
  companion of that people) gains something to be asked: "Ask about the bank across the forecourt."
- That question is new talk for someone the company had asked everything. DR-526 took their row away; this brings it
  back, and for a reason the player made. Looking becomes the way to renew a town.
- No new concept is wanted in Kyr (DR-023): an Observation that teaches a fact, and a Topic that waits on it.
- Held by a count that only falls: the narrator's share of the first hour's marked exposition, from 78 toward 50.

The trade-off: a player who talks to nobody learns less history. That is the intent, and the Book still keeps the
notes. The worklist of the first twenty lines is printed by the census under "A worklist".

Most of the narrated exposition outside the first hour is one work's: The Book of Faces holds 11 of the 15 files
with the most.

## 2. Voices, and asking the world through people

`bun scripts/census/voices.ts` keeps the 1,127 speakers who say eight sentences or more, gives a half of each one's
lines to the nearest speaker blind, and counts how often that is the same person.

| Told apart from | Right | By chance |
|---|---|---|
| The others of their own adventure | 22.6 % | 7.6 % |
| Strangers from other adventures | 30.5 % | 7.6 % |
| The same, for the 112 who say 64 sentences or more | 36.6 % and 51.8 % | 5.2 % |

Three times chance, and still three halves in four go to the wrong neighbour. Strangers are easier to tell apart than
neighbours at every size, so part of each voice is its author's hand and not the person's. There is no outside cast
to set this against; the method caps itself where a speaker says little.

**Three levers are in use, and the rest lie flat.**

| A habit of speech | Speakers with none of it | Is it personal? |
|---|---|---|
| Contractions | 32 % | Yes, strongly |
| Exclaiming | 89 % | Yes, in a handful |
| Breaking off, trailing | 98 % | Yes, in a handful |
| Asking a question | 48 % | Weakly |
| Hedging ("I think", "maybe") | 73 % | No |
| Opening on "Well," or "Now," | 25 % | No |
| Dialect or an old word | 98 % | No |

By count over all Kyr and scenes: "aye" 48 times, "ain't" 6, no dropped g, no "'tis". The people who stand furthest
from their neighbours are the ones given one habit and held to it: the groom of the Silent Lord, who stammers; Pip
Treen of The Book of Faces; Callow on the ice.

**Manner does little.** Seven manners are declared for 357 people. In answers alone, seven measures of sixteen
differ by manner beyond chance, all weakly: the proud contract least (1.3 in a hundred words), the grim and the
cheerful most (4.0, 3.9); the stoic are shortest. A person's manner is guessed from their style 23 times in a hundred
against 18 for the commonest. The reason is in the code: a manner picks lines of address and farewell
(src/manners.ts, data/voice/), and no answer to a question is ever voiced. Twenty-three answers in data/rules are
worded once for everybody, among them the ones heard most: "{informant} has had it from the road"
(discovery.kyr:115), "'That was well done,' says {?g}" (roles.kyr:365), and one that narrates the answer away,
"{informant} tells you what they have heard about {topic}" (discovery.kyr:100).

**Proposed: a voice of three habits** (OR-13317).

- A voice is three habits out of a small closed list: how long they go on; whether they contract; whether they ask
  back; how they address you; a byword; a hedge.
- It is inferred before it is declared: from calling, people, age and manner, by a keyed draw (DR-013), so that the
  same person is the same on every replay. An author may declare it where they care.
- **The byword comes from the world.** Fen folk swear by the eel; a reeve cites the roll; a pilgrim names the shrine
  of their own town. This is the cheapest way to make a voice say where it is from.
- An answer is split into what is known, which is the world's, and how it is framed, which is the speaker's. The 23
  answers worded once become 23 things known and a dozen frames by habit. Variety is bought in the frame.
- Held by two counts: the blind attribution among neighbours rising from 22.6; the share of speakers who never ask a
  question falling from 48.

**Asking the world** (OR-8358, DR-215, OR-8595) is not built. The nearest things are the informant's rumour and the
hall's survey. A first slice that keeps the four rows (DR-267):

- One row in a talk, "Ask after…", opens what the company wants now, three at most: hurt, a healer; a full pack,
  who buys; an aim followed, its next noun. The questions are the company's needs, never a form to fill in.
- The answer comes in one of three grades, from what this person would know by their place, trade and bonds:
  they know it (the way, the name); they have heard it (a direction, hedged, and it may be wrong: told things may
  exceed the simulation when framed as told, DR-045); or they do not know and name who would.
- The third grade is the one to build first. "Not me. The ferryman has the river" gives the company a person to find,
  the aim's gold stays continuous to him (DR-010), and people become a map that is walked.

## 3. Quips, and the flow of a talk

**Mended: a talk is never only its leave** (OR-13310, DR-526).

It was reproduced in a tiny world. A carter with one question, asked once, kept "Talk to Wat" among the four; the
press opened "Wat turns to you." over the leave and a turn to things already asked. The cause was that the copy of a
question kept for asking again counted as something to say. In a first town 98 questions in a hundred are asked once,
so this was nearly everyone, each a press after they were first spoken to.

- Whoever has been asked everything has no row. The place tells of them with the others who have nothing to say for
  now (DR-500), in one sentence, by their names.
- Their row returns with the first new thing that can be said to them.
- One who only greets is heard where the company stands, and no page is opened for it.
- Within a talk, the leave still stands alone once the last thing is asked, as DR-332 has it.
- One who is still asked a deed in so many words ("Offer the wagoner a hand") keeps their talk: it holds that deed.

The trade-off: asking again is now reached only from a talk that is open for another reason. The Book has what was
answered.

**The rows around it in the register.**

| Row | What it asks | Where it stands |
|---|---|---|
| OR-9744 (P1) | A talk is left by a dismiss every client draws, the leave a row only when nothing else is | Open, unbuilt. It is an engine hint and three clients' drawings of it; not begun here. It is smaller now that no talk opens on its leave |
| OR-7714 | People have something new to say as days pass (DR-093) | Open. §1's trace questions, news heard, and the company's own deeds are three sources |
| OR-8358, OR-8595 | Talk as a query of the world | Open. §2's slice |
| OR-9642 | A talk holds more than one speaker where a scene has them | Open. §4's fourth form, a companion heard in someone else's talk, is a first step |
| OR-342 | Checks put in conversation | Open; OR-13314 says how they are seen |
| DN-05 | An authored greeting is a sentence or two | Open for the town templates |
| OR-9683, OR-8374 | The talk one composition; the hero in its field | Advanced by DR-527; §4 |

**How much there is to say.** `voices.ts` (e) counts the tables of things said by their cells: a cell is one set of
conditions, and its lines are everything that can be heard under them.

- 345 cells in 29 kinds; **224 hold exactly one line.**
- Address: 151 lines in 106 cells, 74 of them of one line. Farewell: 26 lines in 20 cells. Joining: 25 in 17.
- "Asked again" has four lines in all.
- Twenty of the 29 kinds have no line that differs by manner.
- The lists of talk that feed townsfolk number 87, none longer than three; 43 occupations have two lines each.

So a person met twice in the same mood says the same thing, and two bakers say the same two things.

**Proposed: quips made of parts, and a floor** (OR-13318).

- A quip is an opening, a body and a close, each from a short table, joined by the speaker's habits (§2). Five of
  each give 125 from fifteen lines written, and the join is where the voice shows.
- No cell that is heard more than once an hour holds fewer than three: address, farewell, asked again, parting,
  joining. Held by the count of one-line cells, 224, falling.
- A person does not say the same quip twice running. The last thing each said is kept in the world (DR-045), where
  later play can read it.
- A count for the experience gate: over a seeded walk of two hundred turns, the share of spoken lines heard twice.
  Not built.

## 4. The conversation page; checks and questions in a talk

**Mended: the talk is drawn in the place** (OR-13313, DR-527).

Before, the page was two slabs: the likeness in a column of its own, the words on a dark half, and the name in a
bordered box set across the line between them. Now:

- The place's painting lies over the whole page, a little out of focus, as the resting page has it.
- Whoever is spoken with stands in it, left of the words. One of the page's own sitters is cut out and stands on the
  page's foot; an old painting is hung there with its sides and head let go into the place, so that it has no edge.
- Their name stands where the place's name stands on its own page: the same corner, the same ground, the title's
  type. It is still out of the reading (the owner, 25 December), and it is never over their face.
- The words are in the column of the place's telling and rows, on the telling's ground, as tall as what is in them.
- On an upright screen the place is behind the likeness in its band, the band's foot goes into the page's ground,
  and the rule under the name is gone.

Pressing "Talk to the wagoner" now changes three things on the resting page and leaves the rest: the title, the
figure, the words.

What it costs, and what is left:

- A toast in a talk now lies over the figure's coat at the page's foot. It stood over the likeness before too, above
  the card. The cure is below: what a check came to belongs in the words.
- On a phone the name is still the first line under the likeness, not at the place's corner (OR-13315): at 390 the
  corner is over the face, and the sign that more was said hangs from the name's line.
- OR-9683 asks for two or three compositions compared in the lookbook and their components counted. One was drawn.
- OR-8374's hero has a natural place now: small, at the right foot of the place, facing in.

**Checks and questions** ("we really should think about how to introduce structured checks and questions to the
player in the conversation"). What is there today:

- A row that is a check already says who tries it and how it looks: "Tell Morrow he has no right · Wenna tries it ·
  likely · one try" (ChoiceWording). It does not say by what faculty.
- What it came to is a toast: "Coax the goat down off the wall: missed, woodcraft 7 against 13" (Toasts.rolled). The
  faculty is named only after, and out of the words.
- A question put to the company stands under "Your answer", above everything else that could be asked.
- About two Topics in 3,450 resolve a check; 218 spoken Actions do. A check in talk is an act that happens to be
  said, not a turn of the talk.

**Proposed: four forms, one grammar** (OR-13314). Each is the engine's hint, drawn by every client (DR-005, DR-006).

1. **A check says by what it is made.** "· by your word · likely". DR-422 asks that who a character is make a
   difference; a row that names the faculty it calls on is where a player sees their character being the reason.
   The faculty is said in plain words, never a rules term.
2. **What it came to is a line of the talk,** in the telling's type, the figures after it for whoever wants them:
   "He hears you out, and does not move. (Your word, 7 against 13.)" No toast in a talk.
3. **A question put to the company is the whole menu while it stands.** The asker's question is its title ("The
   keeper waits for your answer", QuestionTitle, OR-12933); its answers are the rows; going without answering is one
   of them, and has a consequence the world keeps.
4. **A thing noticed unasked is a line said of whoever noticed it:** "Wenna has seen that ledger hand before." It is
   a check nobody chose, made by who is in the company, and it may open a row. It is also the cheapest way for a
   companion to be heard in someone else's talk.

And one for the people: **they ask.** Half of them never do. A person who asks the company where it has come from,
and remembers the answer, has made an exchange that goes somewhere out of one sentence (FH-15's want, kept in
talk-focus.feature).

## 5. Sound

"We should try to find ways to measure sonority, but I feel like that requires extensive NLP if not modelling vocal
tracts?" It does not. A pronouncing dictionary (CMU's, 135,000 words, a development dependency) gives each word its
sounds and its stress. From those a sentence is scanned: which syllables take a beat, which are shut by consonants
and by how many, which vowels are long. Words the dictionary lacks are read by their endings or left out and counted.

**What sets the game apart was found, not assumed.** Twelve books were scanned the same way as a reference: four of
Dunsany's, Morris, Malory, Stevenson, Kipling, Grahame, MacDonald and Conrad. A measure was kept only if it told the
game's prose from theirs.

| In sentences of eight syllables or more | Told | Said | The books |
|---|---|---|---|
| Beats to the syllable | 0.463 | 0.422 | 0.411 |
| Beats that fall one on the next | 0.277 | 0.229 | 0.236 |
| Beats shut by two consonants or more | 0.235 | 0.210 | 0.186 |
| Syllables to the sentence | 15.4 | 8.9 | 27.6 |
| Beats on a long vowel; consonants that sound; hissing | the same | the same | the same |

So the gross-sound theory is wrong and the rhythm theory is right. The game's vowels and consonants are English's
own. Its sentences are half as long as the books', with more of their syllables stressed, stresses colliding, and
more of them slammed shut. "Stone shelves run round it, bare but for the white rings where jars once stood" is fifteen
beats in twenty-four syllables.

The cause is the rules. Empty words, clause load, answer length, the run-on, the list and the simile are each a
ratchet, and each takes something away. They select for short declaratives of monosyllabic nouns, and nothing has
asked for an unstressed syllable. The owner's own sample, "Then stand where the ladder lands", scans as three beats
in seven syllables, all three on one short vowel, every one shut, with an accidental rhyme.

**Three faults are named, and two are held** (`bun scripts/ratchets.ts`; test/small/sound.test.ts).

| In a hundred sentences of the first hour | Told | Said | The books | The most in any one book |
|---|---|---|---|---|
| Leaden: half its syllables beats, three beats in ten shut twice | 13.3 | 4.7 | 2.5 | 4.7 |
| Jingles: a short sentence with a rhyme in it | 0.98 | 0.83 | 0.32 | 0.7 |
| Staccato: three sentences of seven syllables or fewer, running | 0.19 | 1.93 | 0.87 | 2.2 |

The first hour holds 1,195 leaden sentences and 102 jingles; each count only falls. Staccato is reported and not
held, since the books do as much.

**Read this as a rate, not a verdict on a line.** Some leaden sentences are good ones: "Between two drops a fly
hangs upside down, its wings spread." A stressed, shut line is a tool. Thirteen in a hundred is a habit. The census
has also never been set against a line the owner calls good, and against one alone called bad (OR-13311).

**Words.** DR-227 kept certain words to once an adventure and had no list. There are two now, in
data/editorial/reserved-words.json, the owner's to add to and strike from:

- **The unlovely,** once an adventure. The truly gross (moist, slurry, phlegm, ooze, pus) occur nowhere in the
  corpus, so this list guards and does not yet cut.
- **The worn,** found by counting, a few times an adventure. The fixations are real: "ledger" is said 536 times, in
  29 of 72 adventures; "clerk" 709; "tally" 231; "chalk" and "chalked" 525; "slate" 314; "wax" 296; "seal" 321;
  "brass" 544; "bronze" 488; "wet" 828, in 71 parts of 80. Past their allowance they are said 4,277 times in the
  whole corpus and 448 in the first hour, which is held. "Nobody" is said 3,431 times and is not on a list: it is a
  habit of syntax, and DR-373's cousin.

A family of sounds that reads as ugly (sl-, gl-, squ-) was tried as a detector and dropped: most such words are
innocent.

**Proposed** (OR-13312): the first hour's telling brought from 13 leaden in a hundred to 5, a table at a time, worst
first (`--show=leaden`). Where this count and clause-load disagree over a sentence, clause-load holds, and the count
is brought down by the choice of word: "the cut stone gives out" has three beats running that "the masonry gives
out" does not.

## 6. The rows, and an order of work

| Row | What | State |
|---|---|---|
| OR-13310 | A talk is never only its leave | Closed, test/small/talk-not-its-leave |
| OR-8555 | Prose linted for sound | Closed, test/small/sound |
| OR-13313 | A talk drawn in the place, no card on the line | Closed, test/small/talk-settles and test/talk-composed-browser |
| OR-13311 | The sound census tuned to lines the owner calls good and bad | Wanted |
| OR-13312 | The first hour within the books' range for leaden sentences | Wanted |
| OR-13314 | A check in a talk seen before and told in the talk; questions put to the company | Wanted |
| OR-13315 | On an upright screen, the name at the place's corner | Wanted |
| OR-13316 | The first hour's history said by people: trace, then a question | Wanted |
| OR-13317 | A voice of three habits; answers framed by the speaker | Wanted |
| OR-13318 | Quips made of parts; no cell of one line where it is heard often | Wanted |

An order, cheapest and most felt first:

1. **OR-13316's first table.** Four files hold the one sentence about the warlords. Move its first half into a
   question and the loop of §1 exists end to end: seen, asked, a quiet person speaking again.
2. **OR-13314's second form.** The check's result as a line of the talk removes the toast from the figure and costs
   one hint.
3. **OR-9744.** The dismiss, now that no talk opens on its leave.
4. **OR-13318's floor,** then **OR-13317.** Lines first, because they are heard today; the voice after, because it
   multiplies them.
5. **OR-13312,** a table a week, read aloud.

## 7. What was run, and what was not

Run here, each read from its own exit status:

- `bun test test/small/talk-not-its-leave.test.ts` (3 pass); a ring of 166 talk, row, runner and opening specs chosen
  from the timings (505 pass, 0 fail); `bun scripts/features.ts run talk-focus` (30 met pass).
- `bun test test/small/sound.test.ts` (9 pass); `bun scripts/features.ts run lore` (25 met pass).
- `KYRIE_BROWSER=1 bun test test/talk-composed-browser.test.ts test/reply-in-view-browser.test.ts` (6 pass);
  `bun test test/small/talk-settles.test.ts` (7 pass); `bun scripts/features.ts run voices` (5 met pass).
- The talk page photographed before and after at four sizes, a cut sitter and a hung painting each, and looked at.
- Both censuses run twice to the same figures; the exposition marker judged by hand, by the helper that built it,
  on 160 sentences in two draws.
- `bun run check:fast` (ok) and every small spec, `bun run test:small:all` (1,485 specs, 0 fail). The small lane
  found two specs outside that first ring which the leave-only mend had broken (blue-teaches, talk-roll-said: one
  asked a deed in so many words had lost their talk). Both are mended, and they are the reason the full lane is
  wanted below.

Not run, and why:

- The full lane, the canary, the world gate and the contact sheet's contrast ratchet: CI's. The branch changes what
  a page offers (OR-13310), so it wants a green full-lane run before it lands.
- `test/rest-browser`, `test/press-place-browser`, `test/safe-zone-browser`, `test/frame-browser` and
  `test/action-census-browser` at the new composition. The first two read the speaker's name, which is unchanged in
  the page's markup; none was run.
- A place with no painting, a place in the dark, and a person with no likeness (the plate) were not photographed: no
  first scene offers one.
- The Spectrum and the terminal draw a talk their own way and were not touched.
- No human has read the sound census's worst lines aloud. Its faults are a builder's guess at an ear.

Found in passing and not mended: `bin/kyrie playtext talirawe 40` stops on `CrossingRefused`.


## 8. Continued the same day: asking the world, and words that warm

The owner's second word of the day: "Please try to continue, especially on conversation as a query-mechanism for the
world. It would also be nice to start incorporating some basic psychological models". Two slices built; §2's first
order of work and a new one.

### 8.1 Asking after

A company with one of it down and no healer known could do nothing but wander: the page said "no way to a bed or a
healer is known", and nobody in the town could be asked. Now the want is a thing of the world (services.kyr), and the
question is anybody's to be asked.

| The one asked | Answers |
| --- | --- |
| a townsman, of their own town or next door | "'Ruth Coll,' says Hob Ware. 'At the shrine.'" |
| the same, open-handed | "'Ruth Coll, at the shrine,' says Hob Ware. 'Say I sent you.'" |
| the same, close-mouthed | "'Ruth Coll,' says Hob Ware, and nods toward the shrine." |
| the keeper of a town's talk, of the next town | "'None here,' says Oswy. 'They speak of Mara Venn, over at Wick.'" |
| anybody else, where there is such a keeper | "'Not me,' says Hob Ware. 'Ask Oswy, at the taproom. All the talk of the road comes there.'" |
| anybody, where there is nothing to tell | "'No,' says Hob Ware. 'None here, and none near that I have heard of.'" |

The place told is written to the world as a telling (DR-045) and the page follows it: the banner reads "Wenna is
down, and no healer is known: somebody here may know of one", the gold is on the talk, and after the answer it is on
the way to the shrine, a place the company has never stood in. The question is offered only to a company with the
want and no answer, so it adds a row to no page that has no use for it.

This is the three grades of §2 in small: knowledge by living there, hearsay, and a sending-on to somebody likelier. Still to come (OR-13307): the wants a company has most often, hearsay that is wrong, and answers
in the voice of the one asked.

### 8.2 Words that warm

Three words anybody may say to anybody: praise of their work, a jest, a heartening word (bonds.kyr; DR-522). The
model is small and reads only the grades and natures the world already draws.

| The word | Is made by | Is heard by | Comes easier to |
| --- | --- | --- | --- |
| praise | persuasion | their demeanor | guardians, artisans |
| a jest | performance | their wit | artisans, rationals |
| heart | insight | their faith | idealists |

A carter nobody has graded is sixteen to beat for each of them: unlikely for an ordinary company. A quick goose-girl
who makes things is twelve for a jest, and her row says "likely". A company with one of wit says a jest with two
dice. A word that lands is one standing, once a day for each person, and never past warm.

The first build put the three rows in every talk, and the wide ring showed the cost. A talk of three questions
lost the third behind "Something else…" (Gatesend's Nest, and her word of the sea-gate). A captain who had hailed
the company with his six asleep was offered "Praise Captain Morrow's work", and the gold led to it. So the rule as
it stands: a word never takes the place of a thing to ask and never makes a page fold; it is said to the peaceable
alone; no gold follows it. A word likely to land stands on the first page where a row is free. One word stands at
most, the likeliest: photographs that evening showed three of them growing a second page under a wagoner's leave and
doubling a boy's talk, and the rule was restated (DR-522).

That is the owner's "heuristically favored more often" as built: for most companies a talk reads as it did, and for
one with the gift the word is there on the page.

Still to come (OR-13309): a word with an occasion, a word that goes wrong with the proud, a nature the company comes
to read, and regard that cools.

### 8.3 Leaden sentences: a first pass

The owner asked for ways to reduce the leaden sentences, and then to try it and see if the measure moves. One
table was taken in full (town/woods.kyrt, the worst, 84 lines), with a few lines of town/undertown.kyrt and
deep/barrow.json: 30 sentences changed.

| | before | after |
| --- | --- | --- |
| leaden sentences held (sound.leaden) | 1,195 | 1,172 |
| in a hundred told sentences | 13.3 | 13.0 |
| the corpus in words (corpus.read) | 1,644,286 | 1,644,221 |

The measure moves, a little under one sentence for each one rewritten, and three things were learned in the doing.

- The move that works is the cut of a second stressed modifier ("the old boar's tusk on the cold hearth" to "on
  the hearth"; "a crawlway of earth and old brick" to "of earth and brick") and the trade of a stacked noun for a
  phrase ("the torn earth" to "the earth torn up"). Cutting one "old" is seldom enough alone: "The ride runs
  straight between the oaks, grassed over" is still leaden.
- Two rules of the house pull against the measure. The lightest rewrite of "a big beast feeds" is "something big
  feeds", and the empty-words ratchet refuses it (rightly: six of them were tried and taken back). And a sentence
  is lightened by small words, where the corpus's count of words may only fall. So the pass must cut, not pad.
- Many flagged lines are good ones and were left: "Cold air comes out of it, steady as breath." The measure names
  a table to read aloud; it does not name a line to change. That is OR-13311's, and still the owner's ear.

The corpus's words had risen by 174 with §8.1 and §8.2, and the budget only falls. The headroom was made by
pruning: "very" before slowly, quietly and carefully, in telling alone and never in speech, 215 cuts in 177
files (the corpus holds 2,396 uses of "very"). It is a commit of its own, to be taken back alone if the adventures'
voice wants the word.

### 8.4 Run for these, and not run

Run here, each read from its own exit status, after the branch was set on main again (the owner: "You may want to
rebase onto main"):

- `bun run check:fast` (ok) and every small spec, `bun run test:small:all`: 1,529 specs, three red. A read of an
  act's spelling had moved files and wanted its class; two relations the new rules reckon wanted theirs; and the
  laboratory's rendered undertown was a pass of prose behind. Each is mended and its spec run again alone; the lane
  was not run whole a second time.
- `bun test` of words-that-warm (10 pass), asked-after (6 pass), favours, talk-not-its-leave, talk-settles and sound;
  iscoed-cold-five and opening-players, the two walks the first build of the words had broken.
- Before the rebase, 375 talk, bond and service specs in three parts: two parts green (517 and 527 tests), the third
  stopped on nine page-engine specs that read a stale generated copy of data (web/bundles.generated.json, written
  again by `AssetCatalog.write`). Not a fault of the work; a trap for the next builder who edits data/rules.
- `bun scripts/features.ts run talk-focus`, `talk-checks` and `lore` (33, 1 and 25 met, all pass).
- The sound census and the corpus's count, before and after each pass, to the figures of §8.3.

The rebase cost three renumberings, all on this branch's own lines: its rulings are DR-526 to DR-523 (DR-525, the
sound's, kept), its rows OR-13307 to OR-13323, and services.kyr's `sentTo` is `pointedTo`.

Not run:

- The full lane, the canary, the world gate and the nightly: CI's. The branch changes the rows a talk offers, so
  it wants a green full-lane run before it lands.
- The talk page was not photographed with a word on it. A likely word is one more row of the kind already there.
- The first hour's fixture of told pages (test/fixtures/prose/first-hour.json) was mended by hand in four lines for
  the cut of "very", not recorded again.
- `test/set-out-origin.test.ts` times out in a hook on this machine, and does so on a clean main as well.
- No human has read §8.3's thirty sentences aloud.

## 9. The forms of a talk: an answer to the owner's third word

"How can we make conversation more engaging in general -- questions to the player, skill checks posable 'live' in
conversation (but also able to gate possible questions/interactions entirely)? It's almost like we need a little
interpreter just for the conversation flow, or at least permit semi-arbitrary widgets (trials, questions etc)"

Counted first, in data's Kyr:

| | |
| --- | --- |
| topics | 3,502 |
| topics that answer a question put to the company | 377 |
| `Riddle` blocks (a question, answers, a recall by a check, a second try) | 2 |
| topics that resolve a check | 0 |
| things seen that a faculty opens (`noticed by`) | 74 |
| things asked that a faculty opens | 0 |

So the language has the seed of each thing asked for, and uses it almost nowhere. A talk today is a list the
company reads down. Three causes, and a cure for each (DR-523).

1. **Only the company moves.** The cure is a person with an agenda (OR-13323): they ask first, they set a trial
   before they trust, and they close a talk that has run out of patience. `bringingUp` already lets a person raise
   a trouble unasked; this is the same motion inside the talk.
2. **A character's build shows nowhere in a talk.** The cure is the trial (OR-13320) and the opened thing
   (OR-13322). "Lift it, then," says the smith, and the rows are three ways of meeting that, by strength, by craft
   or by a word, each with its odds. A reader of the old script is offered a question nobody else sees, and the
   talk says who noticed.
3. **Nothing in a talk has a cost.** A trial is met once and the world keeps its end. A word that misses spends
   patience. An answer given to a person's question is remembered by them.

On the interpreter: one is enough. `Riddle` is the pattern, a block the language lowers to topics and rules, and
widening it to any faculty adds no new word to Kyr. A second engine of turns would need its own saves, its own
replays and its own drawing in three clients.

On widgets: a closed set of four (a question, a trial, an offer, a thing noticed), each a step the engine hints.
"Semi-arbitrary" is the part refused: the terminal and the Spectrum draw every step too, and a form a page invents
is a control the engine does not own (DR-006, DR-007). The trade is fewer shapes for a talk in exchange for every
shape working everywhere and being held by a spec.

Built the same evening, on the owner's word: the trial (OR-13320), an answer kept back and won three ways
(OR-13324, DR-524), and a census of a talk's forms. The model they belong to is doc/design/conversation.md.
