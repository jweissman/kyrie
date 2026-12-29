# Conversation: a model

The owner, 28 December 2026, in four asks of one day (doc/architecture/mission-22/beta/asks/2026-12-28-*.md): talk
"as a query-mechanism for the world"; "some basic psychological models"; "questions to the player, skill checks
posable 'live' in conversation (but also able to gate possible questions/interactions entirely)"; and "zoom out a bit
and try to deepen our approach to conversation overall". This page is the zoomed-out answer. Its rulings are DR-522
to DR-524 and DR-528; the review it grew from is doc/reviews/2026-12-28-narratology.md.

The doctrine's question decides each point: does this help the player forget the interface and become interested in
the next thing that happens?

## 1. The state of talk, counted

`scripts/support prose talks` (scripts/census/talk-forms.ts), on 28 December:

| | |
| --- | --- |
| topics | 3,502 |
| of them an answer to a question put to the company | 374 |
| of them a question a person puts when greeted | 14 |
| of them opened by a faculty of the company | 6 |
| of them resolved by a check | 0 |
| riddles | 2 |
| acts said by a person | 226, and 122 of them a check |

The language can already put a question, try a check in a talk and open a topic by a faculty. Almost nobody
written does. A talk today is a list the company reads down: it asks, they answer, and the next row is the next
thing on the list. The machinery is not the want. The model is, and a layer that puts it in every talk unwritten.

## 2. Three facts that shape a talk here

1. **Four rows** (DR-267). A talk cannot be a menu of everything a person might be asked. It is a run of small
   pages, and the thing just said gives each page its meaning. So the unit to design is the **exchange**: one line of
   theirs, and at most three replies. The topic is only the stock exchanges are drawn from.
2. **A made world.** Most people a company meets were drawn, and no author wrote their topics. Depth that must be
   written person by person reaches the adventures and stops. Depth that is read from the world (a town's healer,
   a person's manner, the company's own deeds) reaches everybody. The systemic layer is the body of talk; the
   written topic is its peak.
3. **The engine owns the question** (DR-006). Every form a talk takes is a step the engine hints and three clients
   draw. So the forms are few and closed (DR-523), and a new one is a ruling.

## 3. A person, as a talk reads them

Five things, each already a fact of the world or one step from it.

| | Held as | Read by a talk today |
| --- | --- | --- |
| Their knowledge | their own town's people and services; the talk a keeper hears; a place they were told of | asking after (services.kyr) |
| Their regard for the company | `standingWith`; won over or not | words that warm (bonds.kyr); an answer kept back |
| Their make | nature, five grades, manner | the difficulty of a word; the wording of an answer |
| Their wants | a trouble to bring up; a favour; a thing they would ask | `bringingUp` only |
| Their memory of the talk | things asked, told, tried and answered | each latch, singly |

The fourth row is the thin one, and it is the cause of the list. A person who wants nothing from the company has no
reason to speak first, to test it or to hold anything back.

## 4. The moves

A small vocabulary on each side. A talk is these and nothing else.

| The company | Built | The person | Built |
| --- | --- | --- | --- |
| asks (a query of the world) | a healer or a bed; written topics | answers, in their manner | three manners |
| tells (news, a deed, a fact) | `tell_outing`; written topics | keeps back, and is won | DR-524, today |
| offers (coin, goods, help) | trade; a coin put down | asks | written, 14 times |
| tries (a faculty, live) | the trial, today | sets a trial | the form, today |
| warms (praise, a jest, heart) | DR-522 | brings up a trouble | `bringingUp` |
| answers | written | sends on, or says no | DR-528 |
| leaves | always | closes the talk | not yet |

## 5. The forms, as the page says them

Four, each the engine's (DR-523).

- **A question put to the company.** Its answers stand under "Your answer". Written 374 times.
- **A trial.** A person sets it; each way of meeting it is a row with its odds and "one try"; it is met once, and
  the world keeps its end. Built as a `Riddle` whose answers are tried by a check (OR-13320):
  "Lift it · likely · one try", "Rig a bar under it · an even chance · one try", "Say that he never said how ·
  unlikely · one try".
- **An offer.** A price, a wage, a bargain. Trade and hire have it.
- **A thing noticed.** A row that is there because of a member of the company, with a line naming that member.
  The condition can be written today (`when capable(actor, lore)`); the line cannot yet (OR-13322).

## 6. Six laws

Each is a test a talk passes or fails, and each can be counted.

1. **An exchange changes something the world keeps, or it is not offered** (DR-045). A place told, a regard moved,
   a coin gone, a trial met.
2. **The company's make shows.** In a talk worth having, one row is there, or is likelier, because of a
   member of it. A row's odds are the plainest place a player sees their character being the reason (DR-422).
3. **People want things.** They ask, they test, they keep back. A named person has one thing they would ask the
   company, and remembers the answer.
4. **Knowledge has a price:** regard, a coin, a try, or news in trade. An answer anybody gives at once is a sign
   on a wall.
5. **News is the company's own coin.** It has seen places the town has not. The first thing a town wants of a
   stranger is word of the road, and telling is as much a move as asking.
6. **One line, three replies.** An exchange that needs a fold has two exchanges in it.

## 7. Built on 28 December

- **Asking after** (DR-528): anybody is asked after a healer; each answers by their own knowledge, in their manner.
- **An answer kept back** (DR-524): the close-mouthed say "Who is asking?". The need plainly told wins it, or
  misses and leaves only the purse; a coin wins it surely; a hard word wins it or shuts them for good. Laws 2, 3 and
  4 in one exchange, with no topic written.
- **Words that warm** (DR-522): praise, a jest, heart; heard by a part of the hearer.
- **The trial** (DR-523): `Answer id "label" by check(...) "said" otherwise "said".` inside a `Riddle`.
  One stands in play: Honoria Bulstrode's arm-wrestling at the circus every first country keeps, by an arm, an eye or
  a joke (OR-13325; test/circus-trial.test.ts).
- **The census** of section 1.

## 8. An order of work

Cheapest and widest first.

| Row | The step | Law |
| --- | --- | --- |
| OR-13307 | more to ask after: a smith, a ferry, a person by name, the way to a place, the news of a town | 4 |
| OR-13323 | a person holds the floor: they ask the company for word of the road, and close a spent talk | 3, 5 |
| OR-13321 | a trial written into a drawn town's own table (one stands in the circus: OR-13325) | 2 |
| OR-13322 | a thing noticed names the member who noticed it | 2 |
| OR-13314 | a check names its faculty; its end is a line of the talk, not a toast | 2 |
| OR-13309 | a word with an occasion; regard that cools | 1 |
| OR-13326 | the six laws counted, and held by ratchet | all |

## 9. Weighed and refused

Each a call that can be taken back.

- **A second interpreter for the flow of a talk.** Kyr's rules run it now; a script of turns would want its own
  saves, replays and drawing. A form is a block the language lowers, as `Riddle` is.
- **Arbitrary widgets.** The terminal and the Spectrum draw every step. Four forms, held by specs.
- **A tree of dialogue for each person.** It is the list again, deeper, and it does not reach a drawn town.
- **A row shown shut** ("wants a reader of the old script"). Four rows are too few to spend one on a thing that
  cannot be pressed. A line of the telling may say it instead.
- **A meter of mood on the page.** No colour or mark on anything but a row (DR-031). Regard is read in the odds
  of a word and in the wording of an answer.
- **A word in every talk.** The first build of the words that warm put three rows in every talk and pushed
  questions behind a fold. A systemic move enters a talk only where the talk has a use for it.
