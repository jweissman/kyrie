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

## Round record

Save each completed round as `doc/cold-play/rounds/YYYY-MM-DD-kind.json`. Its JSON object has `date` (UTC date),
`sha` (full commit hash played), `kind`, a unique `session` identifier, `rubric` (`id` and `version`), `criteria`
(an object whose values contain numeric `score` and `max`), `total` (the sum of scores divided by the sum of maxima,
times 100), and `evidence` (nonempty repository-relative transcript or contact-sheet paths). Different kinds in the
same session must not be recorded as separate rounds. The evidence files must be checked in with the record.
The reader validates this rubric's five integer scores and rejects unknown rubric versions until their rules are
implemented.
