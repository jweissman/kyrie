import { PressedMeasures } from './pressed-measures';

// The experience gate's rule for whether a reading holds (scripts/quality/quality.ts), apart from the walk and the
// census it reads, so that the health meter's acceptance component (scripts/health/acceptance.ts) reads the gate's
// readings as the gate does without loading what it measures: a count may not rise; a time (or the heap kept) may not
// pass its baseline by more than its slack.
export class QualityBands {
  // What a run of the gate prints its readings after (Quality.run), for whoever finds them in its log.
  static readonly said = 'quality readings: ';
  // Times may drift this far over their baseline before the gate fails; counts may not rise at all. Half again for a
  // median (five local runs at load 5 spread 1.14 to 1.22 a median; five CI nights 1.38 the turn, 1.55 the decision
  // across a day's commits). More where the readings spread more: the start, cold on every runner (five CI runs
  // 1.58, a cold local one twice a warm); the leg's median, of about seventeen legs of two kinds (1.76 locally); and a
  // p95, one of the walk's three slowest turns, acts or legs, which one pause moves (1.27 to 1.38 locally, CI's p90s
  // 1.52 and 1.58). The heap's far less: a tenth, its readings spreading within half a MB (three local runs, 28
  // November: begun 157.1-157.5, plateau 223.7-224.6).
  // The start's installs (compile) are the start's, so its slack; the bindings (bind), about 10 ms over five
  // installations (three local runs, 5 December: 9-10 ms), twice, for a reading that small moves by a pause.
  // The start's stages beside them (OR-7711: country, the country drawn; compose, the campaign composed around it,
  // its installs within it) are the start's too, so its slack.
  // The first act pressed at once (atOnce, OR-9361) is the start with the take-up and one act after it: the start's.
  // A start from a world made ahead (ahead, aheadFirst) is a new process's too: three local runs at load spread 1.53
  // (29 November: 482-738 ms to the frame, 826-1138 to the act), so the start's.
  // The start over a fixed reckoning (startSteady): three runs of one commit read 218, 221 and 250 (28 December, runs
  // 51180728527, 51180734441 and 51180721631), the highest on the fastest runner; so its median, and 15% over it.
  // A turn, a still one, a decision and a leg over the reckoning read beside each (OR-12855; ReckonedBeside), by six
  // walks of one tree here and three more crowded on two cores, 27 December, in which the milliseconds of the same
  // turn ran from 146 to 329: turn 4.5 to 5.4, still 4.3 to 4.9, its p95 9.8 to 12.1, the decision 0.8 to 1.2, its p95
  // 2.0 to 3.9, the leg 0.7 to 1.3, its p95 4.6 to 7.1. So a quarter for the first three, and what the rest spread:
  // none more than its milliseconds had, a half or twice, which were the runner's too. CI's baselines begin at the
  // middle of the last seven nights' over the reckoning read as each job ended, for none had read it beside a turn yet:
  // so held, a turn of 5.0 times on a runner that reads it in 17.65 ms, where 99 ms had been let by, 5.6 times.
  // The same few acts in the same place (SameActs, OR-13589), and a start from a world made ahead, over the reckoning:
  // a fifth. Three runs of one tree read within a thirtieth of each other on a quiet machine, and within a seventh with
  // three helpers' suites beside them (29 December). They are what says a slow creep: over the revision of December an
  // act waited grew by a quarter to a half, and every band above was too wide to say so, or had been taken again.
  // A new life's first presses (OR-14009) have theirs beside their names (PressedMeasures.slack).
  // A journey's parts (OR-8443) are a leg's, so its slack; the microsecond readings (move, commitment) twice, a
  // median of thousands of runs that a collection moves.
  static readonly slack: Readonly<Record<string, number>> = { legMove: 2, legRules: 2, legSchedule: 2, legWorld: 2,
    legDerived: 2, headless: 2, move: 2, commitment: 2, start: 1.75, atOnce: 1.75, ahead: 1.75, aheadFirst: 1.75,
    leg: 2, still95: 2, decision95: 2, leg95: 2, page: 2, page95: 2, begun: 1.1, plateau: 1.1, compile: 1.75, bind: 2,
    country: 1.75, compose: 1.75, startSteady: 1.15, turnSteady: 1.25, stillSteady: 1.25, still95Steady: 1.25,
    decisionSteady: 1.4, decision95Steady: 2, legSteady: 1.75, leg95Steady: 1.6, aheadSteady: 1.2, sameWait: 1.2,
    sameAimed: 1.2, sameWalk: 1.2, ...PressedMeasures.slack };
  static readonly slackOf = 1.5;
  // The walk's times held over the reckoning read beside each turn, by the milliseconds they are read from, which are
  // reported (reported, below).
  static readonly steady = { turn: 'turnSteady', still: 'stillSteady', still95: 'still95Steady',
    decision: 'decisionSteady', decision95: 'decision95Steady', leg: 'legSteady', leg95: 'leg95Steady' } as const;
  // What a time is owed, in ms: BRIEF.md §4's targets, and the owner's for the start's. None holds the gate, and each
  // is said unmet while it is (DR-286).
  static readonly owed: Readonly<Record<string, number>> = { start: 1000, first: 1500, atOnce: 1500, decision: 15,
    still: 30, leg: 5 };
  static owing(m: string, value: number | null): string | undefined {
    const owed = this.owed[m];
    return owed === undefined || value === null ? undefined : value <= owed ? `owed ${owed} ms: met`
      : `owed ${owed} ms, ${(value / owed).toFixed(1)} times it: unmet`;
  }
  static readonly walked = ['start', 'first', 'ahead', 'aheadFirst', 'turn', 'still', 'still95', 'decision', 'decision95', 'leg', 'leg95',
    'page', 'page95', 'heap', 'code', 'wide', 'begun', 'plateau', 'toFight', 'compile', 'bind', 'country', 'compose', 'readings',
    'packless', 'packlessFirst', 'atOnce', ...Object.values(QualityBands.steady)] as const;
  static readonly same = ['sameWait', 'sameAimed', 'sameWalk'] as const;
  static readonly journeyed = ['legMove', 'legRules', 'legSchedule', 'legWorld', 'legDerived', 'headless', 'move',
    'commitment'] as const;
  // What each measure is, as the gate's table says it.
  static readonly labels = { slice: 'Supported slice P0/P1 defects',
    start: 'New life to first frame (headless ms)',
    packless: 'New life to first frame, no parses shipped or kept (headless ms; reported, never a gate)',
    packlessFirst: 'New life to first act, no parses shipped or kept (headless ms; reported, never a gate)',
    startSteady: 'New life to first frame, over a fixed reckoning read beside it (times)', first: 'New life to first act answered (headless ms)',
    atOnce: 'New life to first act pressed at once, what was held through the first frame taken up first (headless ms)',
    aheadSteady: 'New life to first frame, its world made ahead, over a fixed reckoning read beside it (times)',
    sameWait: 'A while waited where a life begins, no aim followed, over a fixed reckoning read beside each (times)',
    sameAimed: 'The same, an aim followed, over a fixed reckoning read beside each (times)',
    sameWalk: 'A step between the green and the next place, over a fixed reckoning read beside each (times)',
    ahead: 'New life to first frame, its world made ahead (headless ms)',
    aheadFirst: 'New life to first act, its world made ahead (headless ms)',
    turn: 'Median turn, warrior walk (headless ms)', still: 'Median turn setting out on no journey (headless ms)',
    still95: 'p95 turn setting out on no journey (headless ms)',
    decision: 'Median decision, act and legal actions (headless ms)',
    decision95: 'p95 decision, act and legal actions (headless ms)', leg: 'Median journey leg (headless ms)',
    leg95: 'p95 journey leg (headless ms)',
    turnSteady: 'Median turn, over a fixed reckoning read beside each (times)',
    stillSteady: 'Median turn setting out on no journey, over a fixed reckoning read beside each (times)',
    still95Steady: 'p95 turn setting out on no journey, over a fixed reckoning read beside each (times)',
    decisionSteady: 'Median decision, over a fixed reckoning read beside each (times)',
    decision95Steady: 'p95 decision, over a fixed reckoning read beside each (times)',
    legSteady: 'Median journey leg, over a fixed reckoning read beside each (times)',
    leg95Steady: 'p95 journey leg, over a fixed reckoning read beside each (times)', page: 'Median journey leg, the page\'s host (headless ms)',
    page95: 'p95 journey leg, the page\'s host (headless ms)', heap: 'Heap kept a turn, warrior walk (KB)',
    code: 'Code compiled as the walk first reached it (MB; reported, never a gate)',
    wide: 'Intents wider than one of the four on a phone, warrior walk',
    case: 'Corpus case, six steps of Ombra (headless ms)',
    fight: 'Rehearsed fight, three against three gnolls (headless ms)',
    duel: 'Rehearsed fight, a warrior against a rat (headless ms)', case80: 'Corpus case, eighty watches waited (headless ms)',
    toFight: 'The act that begins the first fight, to its first turn, warrior walk (headless ms)',
    compile: 'Modules installed and compiled within the start, warrior walk (headless ms)',
    bind: 'Installations bound within the start, warrior walk (headless ms)',
    country: 'The country drawn within the start, warrior walk (headless ms)',
    compose: 'The campaign composed within the start, its installs within it, warrior walk (headless ms)',
    readings: 'Kept readings a still turn asks of the world, held or worked out (mean), warrior walk',
    begun: 'Heap after the start and first act, warrior walk (MB)',
    plateau: 'Heap after the last turn, warrior walk (MB)',
    words: 'Words a first hour reads, warrior on the reference seed (reported, never a gate: the corpus holds the words, OR-9211)',
    answer: 'Sentences a talk\'s answer tells, first hour (mean)',
    crowded: 'Screens past four lines or ten clauses, four first hours',
    lines: 'Most lines on one screen, four first hours', clauses: 'Most clauses on one screen, four first hours',
    doubled: 'Aims narrated that the menu offers, four first hours',
    updates: 'Engine updates in the narrative flow, four first hours',
    unsensed: 'Sentences of no sense, four first hours', mixed: 'Sentences of more than one sense, four first hours',
    wordsOnly: 'Commands with only words or clock bookkeeping, the three continuity walks',
    tabled: 'Changes covered by the kernel\'s table alone, no line witnessing them, the continuity walks',
    told: 'The telling\'s contract broken (untold, false, lie, inert, retold, named), the continuity walks and three lives',
    verbs: 'Verbs the rows offer, over all the pages of four first hours (reported, never a gate: no player meets them together, DR-481)',
    pageVerbs: 'Most verbs the rows of one page offer, four first hours',
    pageVerbsMid: 'Verbs the rows of the middle page offer, four first hours (median)',
    surfaces: 'Kinds of page asked from, four first hours (distinct)',
    resources: 'Kinds counted in the purse, four first hours (distinct)',
    legMove: 'A journey leg\'s move and its transaction, warrior walk (headless ms)',
    legRules: 'A journey leg\'s rules woken, warrior walk (headless ms)',
    legSchedule: 'A journey leg\'s scheduling and interruption, warrior walk (headless ms)',
    legWorld: 'A journey leg\'s other world processes, warrior walk (headless ms)',
    legDerived: 'A journey leg\'s derived reads and player-facing, warrior walk (headless ms)',
    headless: 'Median journey leg by the campaign alone, no session (headless ms)',
    move: 'The company departed and arrived, the warm world (µs)',
    commitment: 'A thousand journey commitments in one transaction (µs each)',
    breaches: 'Continuity census breaches', ci: 'Main CI on a push (minutes)',
    ...PressedMeasures.labels, text: 'Generated declarations handed the bundle as Kyr text, a world\'s start on s0',
    staged: 'Library situations a country stages at a new life\'s start' } as const;
  // Of the walk's readings, the counts: the four's intents wider than a phone's line (OR-2223), and the readings a
  // still turn asks of the world (OR-8587), which may not rise.
  static readonly counted: ReadonlySet<string> = new Set<string>(['wide', 'readings']);
  static readonly timed: ReadonlySet<string> = new Set<string>([...this.walked.filter(m => !this.counted.has(m)),
    ...this.journeyed, ...this.same, ...PressedMeasures.timed, 'case', 'case80', 'fight', 'duel', 'ci', 'startSteady', 'aheadSteady']);
  // Readings reported beside the gate and never held by it, nor kept in its baseline: the start with no parses shipped
  // or kept, which no player's start is (scripts/quality/shipped-parses.ts says why); and the words a first hour reads,
  // which no longer stop a change from adding to it (the owner, 21 December: "I'm not sure the ratchet should prevent
  // us from adding first hour words"): the corpus's budget holds the words (OR-9211: scripts/corpus-words.ts). And the
  // verbs of every page of four first hours together (DR-481): held at 23 since 11 December, they were 38 on the 27th
  // because the game had more in it to do, while the most on one page had gone from 11 to 10 and the middle page's
  // stood at 6. The gate holds those two in their place (pageVerbs, pageVerbsMid): the instrument was changed, and
  // nothing in the world. And the milliseconds of a turn, a decision and a leg (OR-12855), which are the runner's as
  // much as the game's: held over the reckoning read beside each (steady), they are said here with what they are owed.
  static readonly reported: ReadonlySet<string> = new Set<string>(['packless', 'packlessFirst', 'words', 'staged',
    'verbs', ...Object.keys(QualityBands.steady)]);
  // And those held under a cap in place of a baseline: what a country stages (RegionElements.most, OR-10375).
  static readonly capped: Readonly<Record<string, number>> = { staged: 12 };
  static holds(m: string, value: number | null, base: number | undefined): boolean {
    if (value !== null && this.capped[m] !== undefined) { return value <= this.capped[m]; }
    if (base === undefined || this.reported.has(m)) { return true; }
    // A walk that reads nothing where it has read something does not hold: the page's journey leg had read 0 over no
    // legs since 9 December, and passed (OR-8108). What is asked of the network (CI's minutes) may go unread.
    if (value === null) { return ![...this.walked, ...PressedMeasures.timed].includes(m as never); }
    return value <= this.band(m, base);
  }
  // The most a reading may be and hold.
  static band(m: string, base: number): number {
    return this.timed.has(m) ? base * (this.slack[m] ?? this.slackOf) : base;
  }
}
