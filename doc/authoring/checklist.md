# The author's checklist: before an adventure is handed in

This is one path, in the order to take it. `bin/kyrie new` prints it after scaffolding and keeps it in the adventure's
`NOTES.md`, and `bin/kyrie verify` runs it whole. Each step answers one question. None of them answers another's.

**Before the first name, see what is told already:** `grep -h '"text"' data/campaigns/*.json`, and what is being written
now, `git branch -r --list 'origin/adventure/*'`. The tale told most here is a small place's odd custom, due at dusk;
begin from another trade, place or trouble.

| # | Command | Answers |
|---|---|---|
| 1 | `bin/kyrie names <Surname> <Place> <relation> … --in <id>` | Is each name free? One world holds every adventure, so a surname or a place's name is one adventure's own, and a relation, a measure or a query of the shared rules' name is refused. Ask before you write it, or draw free ones with `bin/kyrie suggest names`. |
| 2 | `bin/kyrie lint data/campaigns/<id>.campaign.json` | Does it load, and lint clean? An error fails it, and so does a warning; advice does not. The night lints every campaign so: an adventure's specs need no case for it. |
| 3 | `bin/kyrie play data/campaigns/<id>.campaign.json --choices` | Does it play as you meant, by your own hand? |
| 4 | `bin/kyrie inspect --why fact <campaign> "<fact>"` | Why is something so, or not so? Use it when a step does not do what you expected. |
| 5 | `bin/kyrie reach data/campaigns/<id>.campaign.json --detail` | What does a curious player never reach: rooms, people, topics, acts, observations, endings, milestones? |
| 6 | `bin/kyrie voice repeats data/adventures/<id>` | Which of your own phrases come again and again? |
| 7 | `bin/kyrie test <id>` | Do its specs (`data/adventures/<id>/specs/*.kyr`) play as written? |
| 8 | `bin/kyrie verify <id> [--played "who, when, how far"]` | All of it at once, before you hand it in. |

`verify` runs these checks in order: compiled, lint, names, repeats, tests, traces and reach. It ends with the
evidence, each kind for itself:

- **compiled**: it loads and lints clean, or what is to fix, and any name another adventure gives too.
- **tests**: how many passed and how many failed, or none written.
- **explored**: what a curious player's play reached of what was written, and what the kept traces came to. This is
  automated exploration. It is not a test, and it is not play.
- **human play**: `no human play recorded`, unless you say who played it, when and how far (`--played`).

It then lists what no play here answered: the topics, acts, observations, milestones and endings never offered, seen
or reached. Each one is either a way in still to write, or something to cut. A clean compile is not a passing test. A
passing test is not exploration. Exploration is not anyone having enjoyed it.

Some things to know about these checks:

- **New ids.** `bin/kyrie new` refuses an id that is taken: an adventure of that name, a `Module <id>` in any
  adventure's files, or a `test/fixtures/<id>` that is not empty. `lint` and `verify` report two adventures of one
  module id. The scaffold leaves `web/bundles.generated.json` (the browser's copy of `data/`) alone: a build or
  `bin/kyrie preview` rewrites it.
- **The test company.** The campaign's company is a test company of one, *Tester*. No line of the adventure names
  them, as no line names a player's company.
- **Names.** A surname or a place's name another adventure gives fails `verify`. A first name another adventure gives
  is said as advisory (`bin/kyrie names` says so too). First names may be shared, but a distinctive one reads as kin.
- **Reach is greedy.** It takes the first way that ends the story. Its line says which ending it came to, and that
  the others want journeys of their own.
- **A rule that only tells, once.** `Rule <id> when … once says "…" { }` needs no change in its braces, and lint asks
  for none. `once` comes before `says`.
- **Deadlines.** Talk takes no time unless its choice says so (`(30 minutes)`, `(2 hours)`), so a deadline that is to
  be felt wants what is asked for to cost hours, or an answer that comes tomorrow. Play the shortest path to each ending
  against it (AU-30).
- **Names of the canon's.** A relation, measure or query of a name the shared rules or the engine use already, and a
  rule and an ending of one name, fail `verify`'s names (`bin/kyrie names <word>` says which; AU-35).
- **Heard everywhere.** `verify` counts the telling rules with no anchor, each by name: heard wherever the company is.
  Anchor any that is not news for everywhere (`at`, `near`, `within`; AU-36).
- **Sign or ambience.** A sign is told whenever it holds. Ambience is the place's passing life: told the first time
  each line of it is seen, and within the place's three sentences, the rest held for a look. A line to be read every
  time it holds (a stage of what is afoot) is a sign (GR-26; the guide's place lines).

**What authors have asked for, and how it is written.** Each of these was once filed as lacking:

- **How a check comes out in a spec.** `Roll pass.` or `Roll fail.` before the step, and `Roll free.` after it: no hunt
  for a seed. Play both.
- **An ending that says more where more is so.** `Ending x "…" when … "…" also when barnPaid(party) "He builds it
  again.".`; on a script's `ENDING` page, a line begun `[when barnPaid(party)]`. No rule for each fate.
- **Somebody there who cannot be talked to:** a sleeper, a beast, a voice. No PERSON page: name them in the script's front
  matter, `cast: brazier (the Brazier, she)`, and they speak in its scenes by that name and are offered to nobody. What is
  seen of them is a THING's.
- **Somebody who walks with the company for a while.** `(Assert following(hesper, actor).)`, and `(Retract
  following(hesper, actor).)` where they stop. `JOINS:` on their own page is for one who may stay: it is
  their words, asked with "Ask … to join the company", and wants no package beside `world`.
- **A deadline in a world that is already some days old.** Never `day(clock) >= 3`: mark the day the company came, and
  count from it (Lot Forty-One's `came_early`).

**What none of these prove**: that a player finds it, understands it, or wants to go on. Only someone playing it can
say that (page 8 of the trail, [08-testing.md](../../packages/kyr-lang/doc/user-guide/introduction/testing.md)).

**People and scenes in files of their own** is an option, not a check. `bin/kyrie new character <id> --in <adventure>`
(`--incidental`, `--recurring`, `--major`, `--companion` or `--antagonist`) and `bin/kyrie new scene <id> --in
<adventure>` each write a part of the module and a test of it.
