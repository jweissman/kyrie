# What beta was for, how it stands, and a deeper simulation

The lead's review of 29 December 2026, on the owner's word (DR-580). Readings are of batch 89 of main unless another is
named. The seven are the owner's own words for what beta was to establish; [the brief](../architecture/mission-22/beta/BRIEF.md)
says the same at length, and asks last that "the first fifteen minutes should finally be worth playing".

## How it stands

| What beta was to establish | Stands? | Why I say so |
|---|---|---|
| Coherent, isolated layers | **Mostly** | No import goes the wrong way, and a second setting plays, is kept and taken up again with none of the first's canon. But the fight is still run from inside the campaign, and 21 files on the player's side read the campaign itself |
| Kyr and Mercy expressive and reliable | **Expressive, yes; reliable, nearly** | Whole adventures arrive from other hands in Kyr alone. It is strong at stories and people's questions, and thin at things that go on by themselves: see below |
| Assembly and activation economical | **No** | A new life takes 2.9 s to set out: 0.9 drawing the country, 1.6 composing it, of which 1.1 installs twelve modules. A world made ahead hides it. A turn costs 77 ms, and keeps about a megabyte |
| Campaigns preserved and resumed | **Yes in one build; not promised across builds** | Saves, replay and digests are exact. A game kept by an earlier build is checked when opened, and if it cannot be opened the player is told so and must begin again |
| Navigation intelligible | **No, though better** | Eight of the last 62 faults judges named are the gold wandering or stopping. Players mark "found what to do" at 5 to 7.5 of 10, the lowest of their three marks, or level with it, in every play marked |
| The ordinary experience genuinely playable | **No** | One blind play in eleven of the last two days passed, at 66, and that player had seen the builders' rules. The owner's own mark is not above 3 |
| The loop of adventure and advancement works repeatedly | **It goes round; it does not grow** | All sixteen led lives go down a second time. But of five outings, 74 moves in 100 after the first are walking and housekeeping, no outing is ever forced home hurt, and there is not one ware on the second rung of prices to save for |

One holds, two mostly hold, and four do not, among them all three that a player feels. The work has gone where instruments
could see it.
Six of the seven exit conditions read "structurally proved", which is true and has flattered us.

## What the failures are made of

Ten of the eleven blind plays of 28 and 29 December failed, and their judges named 62 faults (at most nine a play are
counted). Sorted by hand:

| Kind | Of 62 |
|---|---|
| **The page or a person says what the world does not hold** | 32 |
| Something happens and nobody says so | 14 |
| The gold goes round, or stops | 8 |
| A row or a press does not do as it says | 8 |

Half are one fault. About a dozen of the 32 are about people: a hired reader who cannot read, a stranger who sold you a
map last year, a man who "has slept in here ever since" and is not there. The rest are aims, and things: a candle out and
then burning out, water down and then up, a stick in the hand and on the floor.

We have been mending these one sentence at a time. They have one cause: **our prose is richer than our world.** An author
writes that somebody has slept here since the harvest, because it is good; the world holds a name, a place by the hour
and a greeting. There are two ways to close that gap: say less, which makes a duller game, or *hold more*. The owner is
right that the friction and the playfeel are the same thing.

## What the engine cannot simulate yet

- **Nothing spreads.** Sound goes exactly one room, by one rule written for it, and is gone. Fire is a mark on a place.
  Smoke, light, water, smell, cold and alarm do not travel, though stories speak of all of them.
- **Nobody has a past.** That Elara sold you a map is a sentence pasted into her greeting. No sale, map or coin is
  behind it, so no one else can know of it and she cannot act on it.
- **Nobody needs anything.** People stand in the right place at the right hour. They do not eat, run short, make, owe or
  buy. So a shop's shelf is a list, a price means nothing, a raid costs nobody, and a village has no reason to send you
  anywhere but the one an author wrote.

## What I would build: three mechanisms, not more content

**1. Things spread (OR-13580).** One construct: something let loose in a place goes along its ways, weaker by each, less
through a shut door, and dies away. An author says what it is and what it does; the engine carries it. Sound, smoke,
light seen round a corner, scent, water let down a level, an alarm. *What a player would feel:* shutting a door matters;
you hear the next room before you choose it; a fire is a plan; cooking bait draws the dog. *Words made true:* every "you
hear", "it smells of" and "the water has gone down". It is first because it is local, small, and changes every room we
already have.

**2. A past that was played (OR-13581).** Before you arrive, the village lives a season by the same rules it will go on
by, each deal, quarrel, debt and descent kept as an event with who, whom, what and when. People then speak *from* the
record: "she sold you a map" is said because she did. Whoever saw it knows it, and what they think of each other and of
you comes of it. The dozen failures about people have no other cure that lasts.

**3. Households and bands want things (OR-9258).** A household, a shop and a robbers' den are one kind of thing: it has
stores, uses them, makes some, and goes and gets the rest. Shelves empty and fill, prices follow, a lost cart is felt at
supper, and robbers come *because* they are hungry and stop when they are fed or broken. This is what the second rung,
the fifth outing and a reason to come home are waiting for: something in the world to be changed by you.

**First, a measure (OR-13583).** A count, over the village's own templates, of the sentences that say something of a
named person, place or thing that no fact behind them holds. Today nobody knows that number. Each mechanism must make it
fall, or it has not earned its place.

## What it costs, and how that is held

A deeper simulation means more states, slower turns and stranger faults. So:

- **Only what is near is worked out.** What is far moves when it is next looked at, all at once, by the hours gone by,
  keyed so that it comes out the same.
- **The turn pays for it.** No mechanism lands that makes a turn slower: it is incremental, or it waits.
- **It replaces.** Each lands with the hand-written rules and pasted lines it makes needless taken out.
- **One village.** Nothing is widened until a blind player has noticed it there.
- **Every state it can come to is one the page can say.** If it cannot be said plainly, it is not simulated.

## In what order, and what gives way

The count first, then spreading, then the past, then households. Spreading and the past belong to beta. Of households,
the shop and one band do; the rest is gamma's, and is the ground that creative expansion should stand on.

What gives way: new rows of polish from a play's lesser faults, more adventures placed than arrive, and any structural
work that none of the seven needs. Reds on main, the start's cost and the gold do not give way.
