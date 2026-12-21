# Cold-play rubric: first-hour experience

**Accepted · id `first-hour` · versions `1` and `2`** (the owner's delegation, 27 November; regimen.md). It is calibrated by its
first three rounds; a change is a new version, applied only to later rounds.
Earlier cold plays reported an overall score, but did not use a recorded criterion rubric.

An independent agent plays the rendered page without a route or source knowledge. Record its kind, revision, date,
viewport, choices and evidence. A session, even one involving several agents, is one round. Record the session only
after it is complete; do not score an interrupted session.

Score each criterion from 0 to 4: 0 means absent or blocked, 1 poor, 2 mixed, 3 good, and 4 excellent. Cite the
transcript or contact sheet for each judgment. Score what was actually encountered, not an imagined full hour.

| Criterion | Question |
|---|---|
| beginning | Could the player understand and begin acting? |
| agency | Were choices intelligible and consequential? |
| trust | Did the game behave as its offers and feedback promised? |
| discovery | Did attention uncover interesting things worth pursuing? |
| continuation | Would the player willingly make another expedition? |

**Version 2** (29 November) adds three criteria. The owner's verdict that day was "miserable … not fun to play yet
really at all", while version 1's rounds had read the first hour at 80 and 85. Version 1 measured whether play was
legible, never whether it was any good. Rounds from 29 November score these as well, and version 1 rounds stand as
they were.

| Criterion | Question |
|---|---|
| economy | Did each screen give little at once: terse, one thing at a time, nothing told twice, the rows in view? |
| anchors | Was there always a reliable next thing (someone who gives work, an institution, a clear place to go back to)? |
| pleasure | Was it fun? Would the player keep playing for the pleasure of it, not only because they understood it? |

Score these three without generosity. A first hour that is clear but woolly, wordy or joyless scores low on them,
whatever its other five.

Add the scores and take their share of the most they could be, times 100, for the 0–100 total. Do not equate an agent's judgment with human
acceptance. The careful reader, impatient presser, wanderer and aim-follower are examples of agent kinds.

## The reference loop: rubric `reference-loop`, version 1

**Accepted · id `reference-loop` · version `1`** (the owner, 3 December: "don't make humans the gate. If you get three
cold-play reports in a row at 100, you can think about spinning down work … perhaps we should make the rubric more
comprehensive/challenging for us"). The first hour shows whether play is legible and pleasant; the product's question
is the fifth expedition, and what decides it shows only over several. A round on this rubric is one session of at
least three expeditions from a new life: out from the first town, into the deep, home, and out again. A session that
ends sooner (a death, a stall) is scored on what it reached, and the criteria it never reached score 0.

It scores version 2's eight criteria over the whole session and six more:

| Criterion | Question |
|---|---|
| return | Did coming home change what the player wanted or could do: a second return buying or opening what the first could not? |
| variety | Did the expeditions differ: new places, situations, foes and finds, not the same rooms and the same fights by rote? |
| responsiveness | Was any wait felt: a slow start, a turn that lagged, a fight slow to begin, an instrument that stuttered? |
| danger | Was danger genuine and fair: forewarned, survivable by care, a death that the player could see coming? |
| prose | Was the writing good: characters with their own voices, the senses beyond sight, no melodrama, nothing told twice? |
| memory | Did the world keep what happened: people, places and things as the player left them, deeds remembered? |

Score all fourteen without generosity, as version 2's last three. A 4 is excellent, not adequate: a session with no
complaint on a criterion but nothing remarkable scores it 3. Three reports in a row at 100 on this rubric, by players
of different kinds, are when the work may spin down; no human acceptance is the gate.

## Round record

Save each completed round as `doc/cold-play/rounds/YYYY-MM-DD-kind.json`. Its JSON object has `date` (UTC date),
`sha` (full commit hash played), `kind`, a unique `session` identifier, `rubric` (`id` and `version`), `criteria`
(an object whose values contain numeric `score` and `max`), `total` (the sum of scores divided by the sum of maxima,
times 100), and `evidence` (nonempty repository-relative transcript or contact-sheet paths). Different kinds in the
same session must not be recorded as separate rounds. The evidence files must be checked in with the record.
The reader (scripts/health/cold-play.ts) validates each rubric's integer scores and rejects unknown rubrics and versions
until their rules are implemented.

## The reference loop, version 2: a judge, caps and counts

**Accepted · id `reference-loop` · version `2`** (the owner, 9 December: "How are our cold play scores so decent while
the experience is so poor? I think our rubric needs work"; asks/2026-12-09-rubric.md (archived: docs-decisions-2026-12-28)). The last round on version 1 read
84 on 5 December, with prose, memory, anchors and responsiveness at 4, while the owner's play of 9 December found seven
P1s in one sitting. Version 1 let the player score itself on impressions, let a failure met leave its criterion
untouched, and counted nothing. Version 2 keeps version 1's fourteen criteria and changes how they are scored.

**1. The player plays; a judge scores.** The cold player keeps only its log and report, as the common brief says, and
scores nothing. A separate agent, the judge (cold/briefs/judge.md), reads the log, the report and the pictures, and
scores the round. The judge never plays and is briefed to find fault: it is the owner's eye, not the player's.

**2. Failures cap.** Each kind of failure met even once in the session caps a criterion at 1, and the judge cites the
press where it was met:

| Failure met | Caps |
|---|---|
| a control that did nothing, or said nothing of what it did | trust, agency |
| an act whose consequence went untold (things, coin, people, places, facts not said) | agency, trust |
| a page with more than four rows, or a "Something else…"/"More…" row | economy |
| a gold lead that went round between places, or stopped without a word | anchors |
| a softlock, a lost state, or an act that lies | trust (and the total, below) |
| the same sentence told twice in a row, or prose that has to be read twice to follow | prose, economy |
| a wait the player remarked on | responsiveness |
| a fight won without risk on every try of the session | danger |

A softlock, lost state or act that lies caps the round's **total at 50**. Two or more different kinds of failure cap it
at **70**.

**3. Counts beside judgments.** A script reads the log (scripts/cold-play/counts.ts, wanted: OR-8134) and records,
beside the scores:
- presses per meaningful outcome (a place first reached, a person met, a fight ended, a thing gained, a fact learned);
- wasted presses (paging, back, a control that did nothing, the same row pressed again for nothing);
- outcomes untold (the log says "I don't know what that did", or a press whose page shows no change);
- lines repeated;
- the pacing targets (the owner, 2 December): the Atlas by screen 2, a point spent by 3, a fight or talk by 5, a
  confrontation by 10, exploration by 20.

The counts carry no score. They are read beside the scores, and a round whose counts and scores disagree (a high trust
score beside many untold outcomes) is sent back to the judge.

**4. Anchored levels.** 4 is as good as the first hour of a polished commercial role-playing game on that criterion. 3
is good with a named flaw. 2 is mixed: it worked, but the player put up with it. 1 is poor, or capped. 0 is absent or
blocked. With no complaint and nothing remarkable, a criterion scores 2, not 3.

**5. Calibration.** The owner's own plays are the calibration set
(doc/cold-play/calibration/ (archived: docs-prune-2026-12-28)). Before a version-2
round counts, the judge scores each calibration play from the owner's words. The rubric is sound only if those score
where the owner placed them: the play of 9 December ("not quite a game yet") under 50. A judge whose calibration
scores land elsewhere is re-briefed, and the version is not used until it agrees.

Rounds on version 1 stand as they were. The spin-down rule (three reports in a row at 100) applies to version 2 only.

## The reference loop, version 3: a failed run, then no caps

**Accepted · id `reference-loop` · version `3`** (the owner, 24 December: "I'd say 'no caps' and I'd rather count any
test that fails the basic elements or hits p0s/gamebreakers as a 'failed run' and immediately patch any issues from it
and run it again. We need clean data here"; asks/2026-12-24-cold-play.md). Version 2's caps mixed two questions, whether
the game works and whether it is good, into one number that a single defect pinned. Version 3 asks them in turn.

**1. Passed or failed.** The judge first reads the run for the basic elements. A run **fails** if it meets even once:
- a softlock, a hang, a crash or an error said on the page;
- a lost or false state: the world tells something that is no longer so (a freed man still roped, fled rats still here),
  or forgets what was so;
- an act that lies: what a row or a line says happened is not what the world did;
- a control that does nothing, or a consequence of note left untold (coin, things, people, a place);
- the gold going round between places, or stopping without a word;
- a death or a loss the player could not have seen coming;
- any defect the register holds at P0.

A failed run carries **no score**. The judge writes `FAILED RUN` with each failure and its press. The lead files each one
(P0 or P1, against the slice), has it patched at once by the cheapest rung that reproduces it, and runs the same run again
(world, kind, size) on the patched main. A failed run is counted only as failed, never averaged with scored runs.

**2. Scored, with no caps.** A run that passes is scored on version 1's fourteen criteria by version 2's anchored levels
(4 is the first hour of a polished commercial role-playing game; with no complaint and nothing remarkable, 2), the judge
scoring and the player only playing, as in version 2. No failure caps a criterion or the total: what remains are lesser
faults (a line told twice, a page that has to be read twice, a dull stretch), each named against its criterion.

**3. Counts and calibration** are as in version 2. The rate of failed runs is read beside the scores: a round of runs
that pass is the data the owner asked for, and a run that fails is a defect found and mended, not a low score.
