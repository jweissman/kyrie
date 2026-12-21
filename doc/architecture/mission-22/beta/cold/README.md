# Cold play with blind agents (beta)

BRIEF §2's rung 4 and §11.7: blind agents of stated kinds play the rendered page as a player does; their
success is never reported as human acceptance. The lead launches them; this folder holds the kit's briefs and their
results. The method of M22's cold plays is in ../../mission-22/cold/.

## Starting a session (the lead)

    bun scripts/cold-play/blind-page.ts /var/tmp/kyrie-cold/<date>-<kind>-<n> \
      --world iscoed --size 1280x800 --brief doc/architecture/mission-22/beta/cold/briefs/<kind>.md

It builds the current page, serves it over http as Pages does, opens it in one headless Chromium at the given size
(390x844 is a phone, by touch) and waits. The session folder gets `play.sh`, `brief.md`, `about.txt` (revision,
world, viewport, when) and `shots/`; give the agent that folder only, with `briefs/common.md` and its kind's brief.
`echo quit >> <folder>/in.txt` ends it. Run with `KYRIE_BROWSER=1` and, on this machine, the nss libraries
(`LD_LIBRARY_PATH=$HOME/.cache/kyrie-nss/root/usr/lib/x86_64-linux-gnu`).

What the agent is given is the page's own words: its heading and text, each control by its visible words with the
colour of its mark named, and the drawers as they are drawn; and pictures on request. Never an id, a selector, the
engine's state, or the source. A control is pressed as a player presses it (a click, or a tap at a phone's size).

## Kinds

- briefs/careful-reader.md, briefs/impatient-presser.md, briefs/wanderer.md, briefs/gold-follower.md,
  briefs/gold-ignorer.md; and briefs/common.md for all.

## Results

Each session's log.md, report.md, turns.txt, about.txt and any pictures worth keeping go in
`results/<date>-<kind>-<n>/`; findings go to the register through the usual triage (checked against main,
deduplicated, given a priority and a verification), not straight from a report.

## Rendered play over time

Run `bun scripts/health/played.ts` for the same v3 reading the nightly writes
into health and STATUS. Each kind has its own last three judged runs and,
where available, the three immediately before those. Compare runs within
each kind. In the first paired runs the careful reader played at 1280×800,
the impatient presser at 390×844 by touch. The two also went different distances.

Count each numbered basic failure once, even if it spans several turns.
Divide the total by all attempted presses, holds and key commands in
`turns.txt`, then multiply by 100. Looks and screenshots observe the game.
The player's handwritten press numbers can differ from the input log.
Each rate uses the whole window's denominator. This measures findings per
100 inputs, not the probability that a press failed.

Keep about.txt, turns.txt, log.md, report.md and judge.md together in
results under the session name. Add the furthest confirmed milestone to
window.json. In judge order, give one family number per finding.

1. Telling disagrees with what changed or omits a consequence.
2. Reckonings disagree or a forecast lies.
3. An act does nothing or an event repeats.
4. Words promise something the world does not keep.
5. Other failures, including gold loops.

The first four reader sessions predate this classification. The lead
classified reader 5 and presser 1 from the judgments. The remaining
sessions use the judges' classifications. Missing or mismatched classifications
appear as unclassified. Depth comes from the log, with the foot of the winze
on level two and the drowned level third (data/generation/deep/deep.json).

Only after a judge passes the basic elements may the annotation include
`"passed": true`, `clarity` and `continuation` out of ten from report.md.
A failed run never contributes a score. Keep these readings separate from
the v2 terminal rubric and the owner's own verdict.
