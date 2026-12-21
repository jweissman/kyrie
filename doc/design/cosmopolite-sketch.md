# Cosmopolite: a sketch (15 December)

The owner, 15 December: "It would be nice to sketch Cosmopolite if we think we have the pattern down." The brief is
the owner's of 9 December ([asks/2026-12-09-campaign-structure.md](../architecture/mission-22/beta/asks/2026-12-09-campaign-structure.md),
"Literary client and Cosmopolite"): a very small experiment in contemporary life (an apartment, a few relationships, a
profession, a continuing undertaking, conversation, news, ordinary activities), presented by a modest textual client.
It is to investigate:
- platform and product separation;
- literary expressivity;
- social simulation;
- institutional relationships.

It is "not … a second vast world alongside Westernesse". This page is the lead's sketch, not a commission.

## Is the pattern down?

**Half.** Of a world of its own, these parts are proven:
- **Reached at the door:** the world door (OR-8598).
- **Its own campaign, saves and way in:** OR-8611, OR-8618.
- **The page's theme:** chosen by the world, the untheme for one that declares none (OR-8599).
- **A runtime that loads none of Westernesse:** since 15 December the campaign's runtime closure holds no canon or
  setting file, and every reading of the setting goes through a port the installation gives (OR-8590), with plain
  defaults where none is given.

Not proven: **a world of its own playable as a loop.** Tethys, the only one, goes in circles (OR-8620). It still rides
the fantasy rules underneath: a noble, a sailor's background, a fantasy company page (OR-8589). Cosmopolite should
therefore be the first world built on **no fantasy rules at all**. That is what it proves; built as a third Tethys,
it would prove nothing new.

## What it is, at its smallest

One week in a contemporary city, from the protagonist's one-room apartment.

- **Places (one tree, a handful):**
  - the apartment;
  - the stairwell and a neighbour's door;
  - the street with a café and a newsstand;
  - the workplace;
  - one place that is someone else's (a friend's kitchen, a parent's flat).
- **People (four to six), each with an occupation, an intention and a memory:**
  - a neighbour;
  - a colleague;
  - a superior;
  - an old friend;
  - a stranger met by chance.
- **A profession:** one, with a daily shape: hours, a task that can go well or badly, a superior who notices.
- **A continuing undertaking:** one thread across the week, with a few ways to its end. A flat to keep, a friend's
  trouble, or a decision at work.
- **News:** the world going on while the protagonist is elsewhere, read at the newsstand or overheard. It is told,
  never only told: something read is something that happened (AGENTS.md, "What the world keeps").
- **Ordinary activities:** cooking, a walk, a phone call, sleep, read for what they change (time, mood, a
  relationship), never as filler.

## What it is built from

- **No fantasy rules installed.** A setting of its own answers the ports it needs:
  - names;
  - person words;
  - vocabulary;
  - the presentation resources: its scenery, its untheme.

  It answers no bestiary, catalog of arms, callings or spells. Every port it leaves unanswered must have a plain default
  or refuse by name. Finding which do neither is the first finding.
- **The scene dialect for all of it.** Pages, talk, the cast, places and the clock in the front matter, no Kyr on any
  page (OR-8097's goal, met first here, where there is no legacy).
- **The textual client.** The typewriter renderer or the untheme: text first, a durable literary trace, no paintings
  but the door's square.
- **Its own standing at the start:** the apartment held, a job, a little money. The company core of OR-8622 in
  contemporary words: the apartment the safe-house, friends and colleagues the retinue.

## What it would prove, and how it is checked

1. **Separation:** a campaign that installs no fantasy rule plays to its end. It's held by a spec: the runtime's
   closure for its campaign holds no canon file, and a seeded headless walk reaches an ending.
2. **Literary expressivity:** a week told as prose a reader would keep. It's held by the prose ratchets and read
   aloud.
3. **Social simulation:** a relationship that changes by what was done and said, and remembers it. It's held by a
   seeded walk where two choices on the second day give two different fifth days.
4. **Institutions:** the workplace as an institution with roles, hours and a superior's regard. It's held by the same
   kind of walk.
5. **Every instrument applies to it** (the owner, 15 December): the contact sheets, the census walks, cold play and the
   quality gate's walks draw and walk it as they do Westernesse (OR-8645).

## Order, if commissioned

1. **First, Tethys's loop out of the circles (OR-8620)**, so that a world of its own is proven playable once.
2. **A one-day vertical slice:** the apartment, the café, one person, one undertaking begun, played to an evening.
   The ports it lacks are found and given defaults.
3. **The week**, its ending and its walks.
4. **The literary client** fitted to it.

Each step is small. None needs Westernesse's content, and none should slow beta's exit (the owner: "small experiments
can proceed in parallel where they do not undermine the critical path").

## Risks

- **The ports' plain defaults may assume fantasy.** Some will: a sheet that asks for a calling, a fight page.
  Finding them is the point, but each is a fix in the generic player, not in Cosmopolite.
- **Social simulation is the hard part.** A relationship that remembers has to be a fact the world keeps, not a
  flag; the kernel's relations and beliefs (belief.kyr) are the start.
- **Scope.** A week, a handful of people, one undertaking. More is a second vast world.
