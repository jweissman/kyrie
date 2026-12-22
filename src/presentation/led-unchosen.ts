import { EventDelta } from '../campaign/event-delta';
import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../campaign/campaign';
import { Delta } from 'kyr-lang';
import type { Candidate, Situation } from './promotion';
import type { Why } from './glance-types';
import { CompanyRecall } from './company-recall';

// A row led again and again, unchosen, gives its place (the owner, 1 December, morning: boredom first; OR-5440).
// LedAgain holds what was done here with nothing happened since; this holds what was never done: a row in the four
// turn after turn while the player does other things has been seen and passed over, and the place it takes is better
// given to what the player has not yet been shown. The repetition census had found "To Tegwen's eel-weir", a held
// aim's way, in the mage's four for thirteen turns running and most of a sixty-turn walk; the warrior's "To the
// customs-house" twelve; on the reference world "Down to the foot of the crack" ten.
// The rule: led (or given way by this rule) before each of the last `after` commands, and none of them its own, it is
// passed over: never led, still drawn where it is (Go…, the rest), and still the aim's way where it is one. It
// stays passed over until it is chosen, so that it does not flicker back on the next turn.
// Never what cannot wait (an answer owed, a danger, the way back from it, a warning, the dark, someone who would go
// along into a fight beyond the company) nor the followed aim's own step (the gold stays continuous to its
// destination); and never where it would leave the four with nothing to lead.
// A row as the four hold it, or a candidate.
interface Row { for?: string; command?: string; choice: string }
// Before one command: the rows led in the four (or given way by this rule), and every row drawn.
interface Drawn { here: string; shown: Set<string>; led: Set<string>; drawn: Set<string> }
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
  // census's worst were all ways); a talk, an act on someone or the aim to take up is theirs to weigh,
  // and its rows are the talk's own question.
  static readonly ways = new Set<Candidate['kind']>(['way', 'step', 'travel']);
  static subject(c: Candidate, s: Pick<Situation, 'aimed'>): boolean {
    return !c.barred && this.ways.has(c.kind) && !c.whys.some(w => this.kept.has(w)) && !this.aims(c.whys, s);
  }
  // Whether a row is offered as the followed aim's own step (its gold stays continuous to its destination: never
  // passed over here, and never counted as repetition by the census: scripts/repetition-census.ts).
  static aims(whys: readonly Why[], s: Pick<Situation, 'aimed'>): boolean {
    return !!s.aimed && whys.some(w => this.aimed.has(w));
  }
  // The first way normally stays, even on a return. If it has been shown through a whole run of other
  // choices without leaving, let another lead for a run. Never leave the player without a lead.
  static hold(campaign: CampaignView, cands: Candidate[], s: Pick<Situation, 'aimed'> & { here: string },
    first: (cands: Candidate[]) => string | undefined): Candidate[] {
    const log = campaign.history, by = this.logs.get(log);
    if (!by || log.length < this.after) { return cands; }
    const runs = new Map(cands.filter(c => !c.held && !c.passed && this.subject(c, s))
      .map(c => [c.choice, this.run(log, by, this.key(c))]));
    const long = [...runs].filter(([, n]) => n >= this.after);
    if (!long.length) { return cands; }
    const lead = first(cands);
    const way = lead && !s.aimed && long.some(([c]) => c === lead) && cands.find(c => c.choice === lead);
    const ignored = way && this.ignored(by, log, s.here, this.key(way));
    const held = long.filter(([c]) => c !== lead)
      .sort((a, b) => a[1] - b[1] || this.order(cands, a[0]) - this.order(cands, b[0])).map(([c]) => c);
    if (ignored && lead) { held.push(lead); }
    for (; held.length; held.shift()) {
      const out = cands.map(c => held.includes(c.choice) ? { ...c, passed: true as const } : c);
      if (first(out)) { return out; }
    }
    return cands;
  }
  // Seven successive offers at this place, followed by six decisions of respite. Count the rows actually
  // shown here, unlike run(), which carries a passed row across visits. Looking again spends no decision.
  private static ignored(by: Map<number, Drawn>, log: readonly CampaignEvent[], here: string, key: string): boolean {
    let n = 0;
    const oldest = Math.max(0, log.length - this.reach);
    for (let i = log.length - 1, decisions = 0; i >= oldest && decisions < 2 * this.after; i--) {
      if (this.leg(log[i]!) || this.talked(log[i]!)) { continue; }
      decisions++;
      const at = by.get(i);
      if (at?.here !== here) { break; }
      n = at.shown.has(key) ? n + 1 : 0;
      if (n > this.after) { return true; }
    }
    return false;
  }
  // What may be led: all but what was passed over.
  static led4(cands: Candidate[]): Candidate[] { return cands.filter(c => !c.passed); }
  private static order(cands: Candidate[], choice: string): number {
    return cands.find(c => c.choice === choice)!.order;
  }
  // The four the page offers now, what this rule gave way, and every row drawn, kept against the next command.
  static led(campaign: CampaignView, here: string, four: readonly Row[], cands: readonly Candidate[]) {
    const log = campaign.history, by = this.logs.get(log) ?? this.logs.set(log, new Map()).get(log)!;
    const shown = new Set(four.map(a => this.key(a)));
    const led = [...shown, ...cands.filter(c => c.passed).map(c => this.key(c))];
    by.set(log.length, { here, shown, led: new Set(led), drawn: new Set([...led, ...cands.map(c => this.key(c))]) });
  }
  // How many commands running it was led before, and not chosen: a command it was not drawn before at all (the company
  // elsewhere, a journey's later legs, a fight's blows) is passed over, so that a row passed over in the kitchen is
  // still passed over on coming back from the cellar; one it was drawn before and not led ends the run. Read back no
  // further than `reach` commands.
  static run(log: readonly CampaignEvent[], by: Map<number, Drawn>, key: string): number {
    let n = 0;
    for (let i = log.length - 1; i >= Math.max(0, log.length - this.reach); i--) {
      // A journey's legs after its first are one decision (test/journey-receipt); and what was said in a talk was
      // chosen from the talk's own page, the place's four not on it (OR-10273: "To Myriil's store" passed over for
      // the questions put to Dayereth).
      if (this.leg(log[i]!) || this.talked(log[i]!)) { continue; }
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
  // A command chosen from a talk's page: a word put to someone (its speaker), or the leave taken of them.
  static talked(event: CampaignEvent): boolean { return !!event.speaker || event.action.startsWith('take_leave('); }
  // Whether a command was this row's: the act itself, or a way taken to where it leads.
  private static chosen(event: CampaignEvent, key: string): boolean {
    if (CompanyRecall.same(key, event.action)) { return true; }
    const to = /^to:(.+)$/.exec(key)?.[1];
    return !!to && Delta.facts(EventDelta.of(event), 'at').some(a => a.length >= 2 && a.at(-1) === to);
  }
}
