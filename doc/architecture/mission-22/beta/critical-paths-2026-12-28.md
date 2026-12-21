# The critical paths (28 December)

**The owner, 28 December:** "maybe we could do some analysis of the work streams and the register, and try to think
about the arch reviews, and make some determinations -- what is the critical path to language expressivity, deep
procgen variation, architectural boundaries/maturity? And -- separately, perhaps -- what is the critical path to a
significant leap forward in capability/depth/interest of the demo?"

**Read for it:**
- the register, through its generated views (`bun scripts/planning-views.ts`; `planning-instruments.ts next` and
  `roadmap`);
- the architecture reviews of 20 November to 26 December, the synthesis and the bible;
- the latest judged cold rounds and the owner's playtest asks since 9 December;
- the last two weeks of main's commits.

## The determinations, in brief

1. **There are two critical paths, and they share three nodes:**
   - **the ground:** choice keyed by identity, and specs that assert properties;
   - **the first generative chain;**
   - **the undertaking.**

   Work on a shared node advances both. Those three nodes come first.
2. **Package extraction is on neither path.** Of its gate, only "the command result complete" (words told from the
   delta) is on both paths. The rest of the gate is throughput and hygiene: the player's contract, the word reads and
   the contract suites. It follows the undertaking, except kyr-lang's own contract, which is cheap and buys a second
   stream.
3. **Most performance work is on neither path.** The start *in the page* is on the demo's path: it is the first
   impression, and r5 takes it under a snapshot. The rest of the start (4.3 of its 5 s is drawing and composing the
   country) rides on typed, lazy generation, which is on the procgen path. Decision and leg micro-performance keep one
   platform slot and no more.
4. **The demo's leap is the second expedition.** Today no cold player makes one: Return scores 0 and Variety 1. And
   every round is capped by the world lying (a capped score cannot pass 50). So the leap is, in order:
   - a trust floor;
   - a hex whose woods and roads hold findable stories;
   - danger with teeth;
   - quests that connect the town forward to the deep and grow.
5. **The effort has gone mostly elsewhere.** Of 1,021 commits on main in the last two weeks:
   - 41 touched the language package and 56 generation and the canon;
   - 582 touched documents, 576 specs and 179 scripts;
   - about 200 were performance.

   The two paths' longest poles, the undertaking and typed generation, got the least effort. r5 should invert that.
6. **The register is a hundred times larger than either path.** It holds 485 live defects and 1,358 wanted scenarios.
   The two paths need about forty rows, named below. Everything else is off-path until the owner's triage: worked
   only where it is the cheapest proof of a path's node, and never filed against without a path.

## Path 1: language expressivity, deep procgen variation, architectural maturity

```
 ground ─┬─► first generative chain ─► typed generation ─┐
 (keyed  │   (RegionElements, a       (typed holes,      │
 choice; │    picayune table)          element kinds,    ├─► the undertaking ─► beats ─► shapes, sagas
 property│                             a typed generate) │   (thread, commitment,
 specs)  └─► words told from the delta ──────────────────┘    situation scope)
                                                                    │
            kernel expressivity (effects write facts, overlays,     │  then, off the critical path:
            witnessed inference, participant sets, lineage) ◄───────┘  the player's contract, word reads
                                                                       census-wide, contract suites,
            kyr-lang's contract (OR-10369): early, cheap, a second stream   the oubliette through the spine,
                                                                            the packages
```

### The nodes, in order

**1. The ground.** Size S, then M.
- **Keyed choice everywhere (OR-10361):** world assembly draws once over all fitting scenarios, and region threads
  pick by position. A library entry added must move nothing else. Without this, every node after it moves every
  world and its pins.
- **Property specs for the adventures lifted first:** decomposition's Phase 0, scoped to what Path 1 touches first,
  not all 24 adventures. Today one content change moves about 44 specs.

**2. The first generative chain (S–M; the story-shapes investigator's smallest next step).**
- `RegionElements` beside `RegionMeetings`: the lake as an element, its hut, its fisherman, keyed by element id.
- The chain and picayune tables moved from the prototype's fixtures into data/generation, and lent-lamp into
  data/situations.
- One picayune table filled from detachable scenes.

It needs no new language: `Stage` already holds the unit. **Do it before typed generation, not after.** It gives
typed holes a real consumer and puts findable stories in the woods (Path 2).

**3. Typed generation (M–L).**
- Typed holes for `.kyrt` (OR-8707).
- A kind on every generated element (it retires one family of OR-9547's reads: kind from a name).
- `spawns` and `attach` generalised over the forty bespoke region choosers.
- A typed `generate` from Kyr into Deem.

This is also the start's lever: one parse, and lazy by element.

**4. Words told from the delta (M; the extraction gate's first condition).**
- A command's words are settled before its delta exists (src/campaign/campaign.ts:351 against :366), and the result
  is amended after it is written.
- OR-10210 (a fight told from the delta) and OR-10216 (words alone are not an act).

It is on Path 1 because an undertaking's history and a beat's tension read the result. It is on Path 2 because
untold and contradicted outcomes are what cap the cold rounds.

**5. The undertaking (L; gamma's first language work).**
- One runtime object for a story's thread, a standing commitment and a situation that scopes play. The semantic
  records (Promise, Situation, Staging) are kept live and in saves, not only for tools.
- Roles bound to people, places, things and conditions, with defaults and pronouns (the prototype's `{he}` is the
  hole).
- A lifecycle: proposed, active, fulfilled, abandoned, failed.
- A history read from the lineage by participant. The prototype proved that this needs no new record.

The oubliette is its first case, and the extraction gate's real scenario at once (OR-10218).

**6. Beats, then shapes and sagas (L).**
- Staging when reached (the install-under-way hook).
- `after` and `when` on a staging.
- List roles.
- A stake checked against the deltas, so that a beat's tag is a request the compiler verifies, never an author's mark.

**Beside the path:**
- **Kernel expressivity** (effects that write facts, overlays for form, witnessed inference, participant sets,
  lineage): gamma's, after the undertaking. It moves the ripeness meter's probes, and no node above waits on it.
- **kyr-lang's contract** (OR-10369): a snapshot of its exports, the corpus's lint as its contract test, its own lane.
  About a day. With the owner's exception to the one-builder rule, it lets the undertaking's language half run beside
  the engine work.

**After the path,** the architectural boundaries:
- the coordinator offering grounded acts with their identities (OR-8696);
- the aim's lead read from the world, not the page (OR-8712);
- the word-read census widened to the runtime, then near zero (OR-9547);
- the 164 player imports of the campaign put behind a lifecycle;
- contract suites without Westernesse;
- then `kyrie-runtime` and `kyrie-player`.

None of these makes Kyr say more or the world vary more. They make the system safer to change and let builders work
apart. They are worth doing once the undertaking exists, because the undertaking is what the player's contract must
carry.

## Path 2: a leap in the demo's capability, depth and interest

**What the evidence says:**
- **The latest judged cold round,** 39 of 100:
  - capped by acts that lie: a prisoner who untied himself; "sunny" at night; a puzzle's state lost; a companion
    leaving untold;
  - Return 0 and Variety 1: one expedition, one kind of fight, nothing to compare;
  - its judge's first remedy: "make the world's state hold".
- **The owner's play:**
  - "almost no adventures in the hex" (OR-8125, P1);
  - "combat is quite trivial" (OR-8129, P1);
  - the biggest complaint of 27 November, pointless wandering among thin, unconnected fetch quests;
  - the conversation page not yet right (OR-149, OR-165);
  - the start slow in the page (OR-1138, OR-7110);
  - the iPad hang (OR-9660, P0).
- **The fifth-expedition question needs a second expedition first.**

```
 trust floor ──► the start in the page ──► the hex present ──► danger with teeth ──► quests that connect and grow
 (every cold     (a prepared snapshot)     (adventures' heads    (OR-8129: forewarned,   (the town's investigation
 cap made a                                 and places present;   varied, costly)         leads to the deep; the
 lower-rung                                 picayunes in the                              undertaking: emprise)
 test, mended)                              woods: shared node)                                 ▲ shared node
```

### The nodes, in order

**1. The trust floor (S, continuous).**
- Every cap in the last six judged rounds made the cheapest reliable lower-rung test and mended: state that holds,
  weather and light told true, departures told, puzzles retryable.
- The told contract and the continuity census exist, and cold play still finds breaches they miss. Each miss is a
  hole in them, closed by a spec.
- With node 4 of Path 1 this is the most direct route from 39 to 50 and above: a lie caps a round at 50.

**2. The start in the page (M; r5's third aim).**
- A prepared world restored from a snapshot (OR-7850's line), measured in the page, where it is two to four times the
  headless start (OR-1138, OR-7110).
- It is the first thing a player feels.

**3. The hex present (M; shares Path 1's first chain).**
- **OR-8125:** every adventure's heads and key places present in the hex at assembly, hidden until found, each with a
  findable entry. This is the owner's ruling of 14 December: places immutable from the start, and contents generated
  as the company nears.
- **The first chain's picayunes:** findable stories in the woods and on the roads, so that exploring the old woods
  pays.

This is where the demo gains depth without new hand-written content.

**4. Danger with teeth (M).**
- **OR-8129:** fights that are forewarned (DangerSense already reckons the odds), varied in kind, and costly in ways
  that persist.
- The cold round's danger scored 2: "all comfortable".

**5. Quests that connect and grow (L; shares Path 1's undertaking).**
- The first town's jobs uncovered by investigation (OR-310) and leading forward into the deep, so that a return is
  wanted.
- The answer to "thin, unconnected fetch quests" is the vision's emprise: an undertaking that grows beyond its first
  meaning.

That is Path 1's node 5 seen from the player's side.

**Beside the path:**
- **Conversation as one page** (OR-149, then OR-165): it matters to interest, but no cold round is capped by it. Take
  it after node 4.
- **The iPad P0** (OR-9660): it waits on the owner's device record and is mended at the boundary it names.

**The reading of the leap:**
- cold rounds with Return above 0 and Variety at 2 or more;
- no cap;
- the median from 39 toward 60 (exit 4's bar);
- then the owner plays once, as design, not as a gate.

## One builder: the sequence

Under the one-builder ruling, the two paths are one sequence, shared nodes first:

| | Node | Paths | Size | When |
|---|---|---|---|---|
| 1 | Keyed choice everywhere (OR-10361) | both | S | r5 |
| 2 | The trust floor: the last six rounds' caps as lower-rung tests, mended | demo | S | r5, then continuous |
| 3 | Property specs for the adventures lifted first (Phase 0, scoped) | both | M | r5 |
| 4 | The start in the page under a snapshot | demo | M | r5 |
| 5 | `RegionElements` and the first chain; one picayune table | both | S–M | r5's close |
| 6 | The hex present (OR-8125's census as a ratchet) | demo | M | gamma's first week |
| 7 | Words told from the delta (OR-10210, OR-10216, the response after the delta) | both | M | gamma's first weeks |
| 8 | Danger with teeth (OR-8129) | demo | M | gamma |
| 9 | Typed generation (OR-8707, element kinds, a typed generate) | expressivity | M–L | gamma |
| 10 | The undertaking; the oubliette as its first case (OR-10218) | both | L | gamma |
| 11 | Beats; quests that connect the town to the deep | both | L | gamma |

**With a second stream,** if the owner grants it (OR-10369): kyr-lang's builder takes the undertaking's language half
(roles with conditions, defaults and pronouns; the record kept live) and typed holes from node 5 on. The engine builder
keeps the sequence. The undertaking then arrives weeks sooner.

## What this asks of r5

**r5's four aims stand, reordered by this:**
1. **The ground:** nodes 1 and 3.
2. **The trust floor and the first chain:** nodes 2 and 5. Decomposition's phases 0–1, scoped.
3. **The start in the page:** node 4.
4. **Triage against the two paths:** each of the asks' 441 rows and the sweep's candidates said on-path (which node),
   gamma's, or dropped.

**Its scoreboard adds two columns:**
- **effort on-path:** the share of landed commits that touch a path's node;
- **cold play's caps:** rounds capped, and by what.

## The rows the paths need

**The ground:**
- OR-10361;
- decomposition Phase 0 (filed with r5);
- OR-10369 (kyr-lang's contract).

**Generation:**
- OR-8707;
- OR-8740 (draws keyed by a town's name);
- OR-8125;
- OR-8126 and OR-8127 (Explore as a keyed lottery; feature → keeper → hook);
- the first chain (filed with r5).

**The spine:**
- OR-10210, OR-10216;
- OR-10212, OR-10213 (the told identity and places);
- OR-10218 (the oubliette through the spine).

**The undertaking and the story layer:**
- the story-shapes findings' blockers 3–5 (roles binding conditions, threads, beats), to be filed as rows with the
  undertaking;
- OR-8124 (the character told in play, the oubliette first).

**The demo:**
- the trust floor's rows from the last six judged rounds;
- OR-1138, OR-7110, OR-7850 (the start in the page);
- OR-8129 (combat);
- OR-310 (jobs by investigation);
- OR-149 (conversation, after node 8);
- OR-9660 (the iPad).

**After the paths:**
- OR-8696, OR-8712, OR-9547 (census-wide);
- the contract suites;
- the packages.
