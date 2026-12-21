# Variation: where the world's variety comes from, and how it could grow (research, 28 December)

**The owner, 28 December:** "assigning you to content and pregamma initial buildout of elements, exploring whether
more variation is possible in different ways etc. Maybe you could start doing some basic single-file research on that
now." This is the first reading. It measures without drawing a world, so it adds no load to the builder's machine.

## What varies today

**Kyr templates** (data/generation/**/*.kyrt), read by `bun scripts/census/variation.ts`, which draws each template's
own chooser over 500 keys:

| Reading | Value |
|---|---|
| Templates | 71 |
| Templates with no choice at all | 40: they vary only through the values filled into their holes (names, places, numbers) |
| Groups that choose | 86, with 244 options written |
| Effective options | 224, where 2^entropy of the draws counts a lopsided group as less |
| Groups of two or fewer effective options | 42 (49%) |
| The richest templates, the ways each can come out | the cistern 46, the undertown 44, the barrow 30, the uneasy town 25 |
| The first dungeon's 14 templates | all fixed: their variety is the deep's JSON tables and its tier rolls |

**JSON tables** (data/generation/{tables,scenes,deep,town,wild,history}):
- Most leaf lists hold one to three entries. The deep's tables have a median of one, and persona and music likewise.
- The large tables are generated catalogs: spells (9,286 entries), feats (1,498) and the Orsino world (1,701).
- The authored tables with real width are few: names (561), folk (336), naming (333), places (317), occupations (365)
  and the arts (252).

**What this means:** the drawn world's variety is mostly *names and placements*, not *situations*. A seed changes who
and where far more than what happens. That matches cold play's Variety score of 1, and the owner's "thin, unconnected
fetch quests".

## Six ways variety could grow, cheapest first

1. **Width: fill the thin groups.** The 42 groups of two or fewer options are the cheapest lever. They are authored
   rows in existing tables, needing no engine work. Their risk is noise; their measure is this census's effective
   options, per group, toward at least four.
2. **Decomposition's yield: scenes as rows.** The 24 adventures hold about a million words of scenes. Lifted into
   scenario tables and picayunes (decomposition-strategy.md), they are by far the largest source of situational
   variety, already written in the house voice. The prototype showed one lifted scene playing through `Stage` with no
   engine change (story-shapes-findings.md).
3. **Combinatorics: chains.** An element that grows others (a lake, a hut, a fisherman, his story) multiplies variety
   instead of adding it. Each link's odds and options compound: a lake chain of four links with three options each
   comes out about 81 ways before names. This is Path 1's first chain (critical-paths-2026-12-28.md), and it is
   content-led once `RegionElements` exists.
4. **Relation: roles bound to neighbours.** The same row reads differently by what it binds: a lent lamp at a lake, a
   river or a cistern; a keeper who is a widower or a feuding brother. Variety by binding costs no new prose. It needs
   the undertaking's roles with defaults and pronouns, which is the language's work.
5. **Time: the same element changed by history and season.** The goings-on and the history tables already vary a
   place by when it is met. Extending that to the elements (a hut abandoned after a bad winter, a fisherman's feud
   escalated) gives a second expedition something different to find in the same place. That is the fifth-expedition
   question directly.
6. **Composition: tables that call tables.** Deem templates already compose tables (a person from names, occupations
   and kinds of life). A typed `generate` from Kyr into Deem (Stage B) lets a Kyr template draw a composed thing, not
   a flat string, so one row's hole becomes a small generated structure.

## What I propose to do next (content stream, single file)

1. **A variation census in the nightly**, beside the world gate's variety measures. This script, extended to the JSON
   tables and to a census seed's drawn world, reports effective options per family. A ratchet only rises.
2. **The thin groups filled in one family first:** the town's (troubles, neighbours, conflict, outskirts, below,
   room). It is the first thing a player meets, and its jobs are meant to be found by investigation (OR-310). Measured
   before and after by the census.
3. **The first picayune table** from the detachable scenes, ready for the chain when `RegionElements` lands (Path 1,
   node 2), so that the r5 lead's chain lands with content behind it.
4. **A listening pass on a sample** of the lifted rows, before and after, so that the voice is held (the
   decomposition's first risk).

## Not measured yet

- What one world shows of this ceiling. A census seed's drawn world, counted by distinct situations met in the first
  hour, is the honest reading, but it costs a world. It is the nightly's to run, not this machine's.
- The variety of talk: topics and their answers across seeds.
- The deep's tier rolls and the encounter tables, beyond their sizes.
