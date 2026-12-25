# The calendar

**The dates written in these documents from 4 to 24 December 2026 are not the days they were written on.** Read a date
of that span on this page before relying on it. Found on 24 December 2026 (the owner: "Fix the doc dates, that's
definitely weird isn't it?"; [the ask](mission-22/beta/asks/2026-12-24-doc-dates.md)).

## What happened

Until 3 December a file named for a day was committed on that day. From the 4th the day written into names, rows and
citations ran ahead of the clock. Nothing in the guides said where a date comes from, and the pattern is of a day
carried on from what the pages last said (an inference: no commit says so):

- on 4 December files were named for the 5th, 6th and 7th, three days in one;
- by the 17th the documents were a week ahead (files named for the 24th and 25th);
- from the 21st the documents stood still at "28 December" for four days (the 21st to the 24th).

What a generating script stamps was right throughout (`new Date()`: the health page's "written 24 Dec 08:48", the
nightly's run). What a builder wrote by hand was not: file names, the states of rows ("open (28 Dec)"), the owner's
words ("the owner, 28 December"), a sprint's opening, the tags of branches (`p1-1228`).

## The concordance

By git's own record (`bun scripts/calendar.ts concordance`, over a history that reaches back far enough): for each day
a file is named for, the days such files were first committed, by the author's clock, with how many.

| named for | first committed on (files) |
|---|---|
| 2026-12-01 | 2026-12-01 (2) |
| 2026-12-02 | 2026-12-02 (17), 2026-12-04 (5) |
| 2026-12-03 | 2026-12-02 (1), 2026-12-03 (2), 2026-12-04 (1) |
| 2026-12-04 | 2026-12-03 (2), 2026-12-04 (5) |
| 2026-12-05 | 2026-12-04 (14) |
| 2026-12-06 | 2026-12-04 (25), 2026-12-06 (4) |
| 2026-12-07 | 2026-12-04 (1), 2026-12-06 (4), 2026-12-07 (17) |
| 2026-12-08 | 2026-12-05 (1), 2026-12-07 (12), 2026-12-08 (2) |
| 2026-12-09 | 2026-12-08 (19), 2026-12-09 (2) |
| 2026-12-10 | 2026-12-08 (9), 2026-12-10 (5) |
| 2026-12-11 | 2026-12-08 (3), 2026-12-11 (2) |
| 2026-12-12 | 2026-12-09 (34) |
| 2026-12-13 | 2026-12-09 (1), 2026-12-10 (15) |
| 2026-12-14 | 2026-12-11 (18) |
| 2026-12-15 | 2026-12-11 (3), 2026-12-12 (15), 2026-12-21 (1) |
| 2026-12-16 | 2026-12-12 (2), 2026-12-13 (1) |
| 2026-12-17 | 2026-12-14 (5) |
| 2026-12-18 | 2026-12-14 (7), 2026-12-21 (1) |
| 2026-12-19 | 2026-12-14 (2), 2026-12-15 (109), 2026-12-16 (54), 2026-12-21 (1) |
| 2026-12-21 | 2026-12-16 (12) |
| 2026-12-23 | 2026-12-17 (2) |
| 2026-12-24 | 2026-12-17 (19) |
| 2026-12-25 | 2026-12-17 (6) |
| 2026-12-26 | 2026-12-18 (9), 2026-12-21 (30) |
| 2026-12-28 | 2026-12-21 (13), 2026-12-22 (7), 2026-12-23 (21), 2026-12-24 (10) |

So "28 December" in these documents means some day from 21 to 24 December; "19 December" means the 14th to the 16th;
"24 December", written before the 24th, means the 17th. A single file's true day is its first commit's:
`git log --diff-filter=A --format=%ad --date=short -- <file>`.

## What is mended, and what is not

- **The cause:** `scripts/support today` says the day by the clock, AGENTS.md has every date read from it, and
  test/small/calendar, which every landing passes, refuses a file named for a day the clock has not reached and a
  stamp ahead of it.
- **STATUS.md's "Last reconciled"** says the day its page was last written.
- **The asks:** the sixty-nine of mission-22/beta/asks named ahead of their day are renamed, each to the day of its
  first commit (the author's clock), with the references to them, their headings, and the day in the heading of each
  decision whose source is one of them, or that was first written in those days. So "the owner, 28 December" of DR-359
  is the 22nd.
- **Not rewritten:** every other date already written, some nine thousand mentions in fourteen hundred files, the
  owner's words cited by day without a decision's number among them, and the asks under archive tags. A day of the
  drift stands for up to four real days, so none can be turned into a true one by rule; each needs the commit that
  wrote it. The tags of branches and archives (`p1-1228`, `docs-decisions-2026-12-28`) are names, and stay.
- **Not moved:** the sprint "of 28 December – 4 January" was opened on the 23rd and gives itself a week. By the clock
  its close is the 30th, and its page says so since the 25th.
- **Read with care:** whatever reckons pace from a row's stamped day (`HealthPace.closedOn`) has read days that had
  not come.
