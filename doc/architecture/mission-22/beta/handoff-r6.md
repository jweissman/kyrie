# The hand-over to r6, 30 December 2026

For a lead starting with nothing in mind. It takes the place of every hand-over before it. Read, in order:
[the bible](../../../BIBLE.md), [AGENTS.md](../../../../AGENTS.md), [STATUS](../../../STATUS.md), then
[what beta was for](../../../design/2026-12-29-what-beta-was-for.md) and
[r5's retro](retro-2026-12-29.md). [DECISIONS.md](../../../DECISIONS.md) is to look things up in. An hour is enough.

## What you are asked for

The owner's own words for beta: "a performant, architecturally-sound, engaging, meaningful play experience that achieves …
the bare minimum adventuring loop: enter a world, find a dungeon, return to town, use services, set out for open-ended
quests/investigations" (DR-508), and since the 29th, a deeper simulation (DR-580). Decide ordinary matters yourself and
write them down (DR-359). Only the lead lands.

## Where it stands

- `scripts/support health` opens with what moved and then says how each gate stands. `scripts/support trend` is every
  night of the last twelve. `scripts/support` names the rest.
- Beta's readings are [CLOSE.md](CLOSE.md)'s. Unmet: speed, three blind plays in a row above 60, a green nightly.
- No helper is running and nothing is half landed. Branches kept for you:

| Branch | Holds | What it wants |
|---|---|---|
| `companions-1229` | companions' lines that nothing in the world held, 38 down to 6 (OR-13601) | one line over the lint's limit; `bin/kyrie lint`; CI |
| `spreads-smoke-1229` | thunder, smoke and a church's trapdoor (OR-13590 to OR-13593) | staying in smoke must cost something; the lit row must not lead straight back in |
| `words-1229` | the priest asks after the crypt's stolen things (OR-13533 in part) | kept times, a news line |

**After the close, the same night** (batches 91 to 106): the buried cat gone and the tone ruled (DR-589); what a hex is and
what the first one holds (DR-590); a talk kept to whoever it is with, and ended under the face of whoever gave the last
answer (DR-591, DR-611); the title's company drawn as one (DR-610); [the paintings
wanted](../../../design/paintings-needed.md) counted again; and the owner's SRD branch joined whole (DR-552 to DR-609),
which makes a mage's page in a fight slower (OR-13660). The thirteenth impatient play failed
([its findings](cold/results/2026-12-29-impatient-presser-v3-13/findings.md)): its five
failures are mended but the last, a first press that did nothing (OR-13626, OR-13627, OR-13637, OR-13638).
Batches 107 to 109: a press in a fight no longer waits on the reckoning of it (OR-13663), and the gold's three lost
threads mended (OR-13637, OR-13664, OR-13665). Batches 110 to 112: the night of the 30th's reds mended, setting out made
quick again (OR-13681), and a world's structure read as one graph (`bun scripts/story-graph.ts <world>`, OR-13668), whose
next steps are OR-13672 (deep wonders told of before their rooms), OR-13674 (violet on the way to a wonder told of) and
OR-13683 (its word held to a played life). Batches 113 and 114: the fourteenth impatient play failed by three faults
([its findings](cold/results/2026-12-30-impatient-presser-v3-14/findings.md)), all three mended, and healing
below ground with them (OR-13687); what it leaves open is OR-13688 to OR-13690.

## In what order

1. **Main green at night.** Read the last nightly first (`bun scripts/health/reds.ts <run>`), mend, then take it in
   (`scripts/health/last-night.ts`). It has not been green yet, and condition 1 waits on it.
2. **What a life meets.** Errands and walking 73%, fights an hour 3.0, adventures entered 7.5 of what were 9: the world
   grew by two thirds and a life met less of it. Start from the world gate's five outings (OR-13588 first, so that they
   are read at the right door).
   Then fewer people who matter more (DR-593): three village stories laid over one set of people, by hand (OR-13623).
3. **The simulation, by its three mechanisms** (DR-580): the season played before you come (OR-13581, whose design's last
   part has its four steps); the rest of what spreads; a shop and a band that want things (OR-9258). Each must bring down
   the count of sentences nothing holds (`bun scripts/census/said-held.ts`, 118).
4. **Speed: measure what a player waits for first,** which the browser lane prints each night (`PLAY AHEAD`, `PLAY … warm`,
   `PLAY … cold`), and never a bare bun script, which parses what the site has baked. By those, Play to the first page is
   60 to 80 ms (2,185 on 20 December); the first press answered 1.2 to 1.6 seconds, no worse for the revision; setting out on
   a life drawn ahead had slipped from 183 ms to 742 and is back at 330 to 400 (OR-13681); a world drawn from nothing is still 7 to 10
   seconds, the longest wait there is (OR-7850). A turn with no aim followed is some 10 ms slower than then (OR-13587), a
   mage's fight page an eighth (OR-13660).
5. **Blind plays**, one after each batch, the worst cause mended first, until three in a row pass (OR-9867). How to run one
   is in [the briefs](cold/briefs).

Whatever is written on the way is held to DR-589, "high, purged of the gross", and ten small moments between people, with
something old behind each, are wanted beside the season (OR-13614).

Then the dancer alone, the owner's Friday slice of 1 January (OR-13402), and a lens's page for conversation (OR-13423).

## What will bite

- **The push's check is not the suite.** For a joined batch: `gh workflow run on-demand.yml --ref <branch> -f run="suite
  browser"`, beside the landing.
- **For anything that changes the gold,** ask for `suite held met` as well: on 30 December the suite alone caught a lead
  in and straight back, and "what is undertaken" is read best one lost life at a time (OR-13664, OR-13665).
- **The one red that is known, on 30 December:** towns and sites met, 2.5 of 3, in the lane of what led lives meet. Read
  life by life, nothing in them is broken: village, dungeon, home to sell and to sleep, and deeper in, some of them for the
  whole of their hundred moves, as a small first country gives (DR-037, DR-510). Raise it by a reason to go out to the wood
  after the second time home (item 2 of the order above), or rule that the floor is wrong; it was not lowered to pass.
- **Never edit a tree while a suite, a census or the lint runs in it.** Half the false reds of the last week were that.
- **Never search every branch.** Give a search its range. (Of some 2,280 local ones, 1,912 from before 29 December were
  taken away on the 30th; `/var/tmp/kyrie/branches-removed-2026-12-30.tsv` lists each with its commit.)
- **A helper gets a range of row numbers and of ruling numbers,** or two of them take the same.
- **After data or rules change:** `bun scripts/build-bundles.ts`, `bash scripts/bootstrap-artifacts.sh`,
  `bun scripts/kyr-corpus-digest.ts --write`. A stale one fails as "Unknown function or arity".
- **Rows:** a closed one names its spec, the spec's describe and its test, each clause met in its closing words. The
  closure lint refuses the rest.
- **The owner's checkout is theirs:** a fast-forward after a landing and nothing else. Their play service runs from
  `/var/tmp/kyrie/play-serve-1228`; never remove it.
- **Not ours to move:** the worktrees and branches of other sessions (`claude/*`, `hs/*`, the reading room, the SRD's,
  `lean-1229`), and pull request 106.
