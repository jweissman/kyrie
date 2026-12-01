import type { Campaign, CampaignEvent } from '../campaign/campaign';
import type { Candidate, Situation } from '../ui/promotion';
import type { Why } from './glance-types';
import { CompanyRecall } from './company-recall';

// A row led again and again, unchosen, gives its place (the owner, 1 December, morning: boredom first; OR-5440).
// LedAgain holds what was done here with nothing happened since; this holds what was never done: a row in the four
// turn after turn while the player does other things has been seen and passed over, and the place it takes is better
// given to what the player has not yet been shown. The repetition census had found "To Tegwen's eel-weir", a held
// aim's way, in the mage's four for thirteen turns running and most of a sixty-turn walk; the warrior's "To the
// customs-house" twelve; on the reference world "Down to the foot of the crack" ten.
// The rule: led (or given way by this rule) before each of the last `after` commands, and none of them its own, it is
// held: never led, still drawn where it is (Go…, the rest), as LedAgain's are. It stays held until it is chosen or
// stops being drawn at all (the company gone where it is not), so that it does not flicker back on the next turn.
// Never what cannot wait (an answer owed, a danger, the way back from it, a warning, the dark, someone who would go
// along into a fight beyond the company) nor the followed aim's own step (the gold stays continuous to its
// destination); and never where it would leave the four with nothing to lead.
// A row as the four hold it, or a candidate.
interface Row { for?: string; command?: string; choice: string }
// Before one command: the rows led in the four (or given way by this rule), and every row drawn.
interface Drawn { led: Set<string>; drawn: Set<string> }
export class LedUnchosen {
  static readonly after = 6;
  static readonly reach = 400;
  // What was led before each command, by the command's place in the log (see led), and what this rule gave way.
  private static readonly logs = new WeakMap<readonly CampaignEvent[], Map<number, Drawn>>();
  // What cannot wait, and the followed aim's own steps (Promotion's continuing reasons and what the aim names).
  static readonly kept = new Set<Why>(['helpless', 'answer', 'danger', 'retreat', 'warned', 'dark', 'help']);
  static readonly aimed = new Set<Why>(['advance', 'bound', 'kin', 'about', 'named', 'toward']);
  // What a row is, across turns: what it is led for, else its command, else the page's id for it.
  // A way is the place it leads to, however it is taken from here (a step, a journey): "To Tegwen's eel-weir" is one
  // row to the player on the green and at the gatehouse.
  static key(c: Row): string {
    const k = c.for ?? c.command ?? c.choice, to = /^(?:go\([^,]+,([^)]+)\)|travel:(.+))$/.exec(k);
    return to ? `to:${to[1] ?? to[2]}` : k;
  }
  // Only a way (a step, a way about the town, a journey): what was passed over again and again was where to go (the
  // census's worst were all ways, and the aim to take up, see still); a talk or an act on someone is theirs to weigh,
  // and its rows are the talk's own question.
  static readonly ways = new Set<Candidate['kind']>(['way', 'step', 'travel']);
  static subject(c: Candidate, s: Pick<Situation, 'aimed'>): boolean {
    return !c.barred && this.ways.has(c.kind) && !c.whys.some(w => this.kept.has(w) || (s.aimed && this.aimed.has(w)));
  }
  // The candidates, those led unchosen too long held. Never the page's lead itself (first): what a player is led by
  // first is theirs to pass over, and every walk that follows the page's lead goes the way it went; only the rows
  // beside it give their place. And only where what is left still leads something: where holding them all would leave
  // nothing led, the one passed over least (of two alike, the first drawn) is let lead again, until something leads.
  static hold(campaign: Campaign, cands: Candidate[], s: Pick<Situation, 'aimed'>,
    first: (cands: Candidate[]) => string | undefined): Candidate[] {
    const log = campaign.history, by = this.logs.get(log);
    if (!by || log.length < this.after) { return cands; }
    const runs = new Map(cands.filter(c => !c.held && this.subject(c, s))
      .map(c => [c.choice, this.run(log, by, this.key(c))]));
    const long = [...runs].filter(([, n]) => n >= this.after);
    if (!long.length) { return cands; }
    const lead = first(cands);
    const held = long.filter(([c]) => c !== lead)
      .sort((a, b) => a[1] - b[1] || this.order(cands, a[0]) - this.order(cands, b[0])).map(([c]) => c);
    for (; held.length; held.shift()) {
      const out = cands.map(c => held.includes(c.choice) ? { ...c, held: true as const, passed: true as const } : c);
      if (first(out)) { return out; }
    }
    return cands;
  }
  private static order(cands: Candidate[], choice: string): number {
    return cands.find(c => c.choice === choice)!.order;
  }
  // One row offered beside the candidates (the aim to take up, offered while none is followed), unless passed over.
  // Never where it is all there is to lead (besides: the other acts led).
  static still<T extends Row>(campaign: Campaign, row: T | undefined, besides: boolean): T | undefined {
    const log = campaign.history, by = this.logs.get(log);
    return row && besides && by && this.run(log, by, this.key(row)) >= this.after ? undefined : row;
  }
  // The four the page offers now, what this rule gave way, and every row drawn, kept against the next command.
  static led(campaign: Campaign, four: readonly Row[], cands: readonly Candidate[]) {
    const log = campaign.history, by = this.logs.get(log) ?? this.logs.set(log, new Map()).get(log)!;
    const led = [...four.map(a => this.key(a)), ...cands.filter(c => c.passed).map(c => this.key(c))];
    by.set(log.length, { led: new Set(led), drawn: new Set([...led, ...cands.map(c => this.key(c))]) });
  }
  // How many commands running it was led before, and not chosen: a command it was not drawn before at all (the company
  // elsewhere, a journey's later legs, a fight's blows) is passed over, so that a row passed over in the kitchen is
  // still passed over on coming back from the cellar; one it was drawn before and not led ends the run. Read back no
  // further than `reach` commands.
  static run(log: readonly CampaignEvent[], by: Map<number, Drawn>, key: string): number {
    let n = 0;
    for (let i = log.length - 1; i >= Math.max(0, log.length - this.reach); i--) {
      // A journey's legs after its first are one decision (test/journey-receipt).
      if (this.leg(log[i]!)) { continue; }
      if (this.chosen(log[i]!, key)) { return n; }
      const at = by.get(i);
      if (!at?.drawn.has(key)) { continue; }
      if (!at.led.has(key)) { return n; }
      n++;
    }
    return n;
  }
  // A leg of a journey after its first, as Travel.go marks it: one decision of the player's, however many commands,
  // and however many frames are built on the way (a journey told leg by leg from its receipts builds none).
  static leg(event: CampaignEvent): boolean {
    return !!(event as unknown as Record<symbol, true>)[Symbol.for('kyrie.journey-leg')];
  }
  // Whether a command was this row's: the act itself, or a way taken to where it leads.
  private static chosen(event: CampaignEvent, key: string): boolean {
    if (CompanyRecall.same(key, event.action)) { return true; }
    const to = /^to:(.+)$/.exec(key)?.[1];
    return !!to && event.changes.some(c => c.startsWith('+ at(') && c.endsWith(`, ${to})`));
  }
}
