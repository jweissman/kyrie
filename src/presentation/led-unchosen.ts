import { JourneyLeg, type CampaignEvent } from '../record';
import type { CampaignView } from '../campaign-view';
import { Delta } from 'kyr-lang';
import type { Candidate, Situation } from './promotion';
import type { Why } from './glance-types';
import type { Screen } from './screen-types';
import { LedPages, type Pages } from './led-pages';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { Undertakings } from './undertakings';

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
// along into a fight beyond the company), nor where a company hungry or worn is fed or sleeps (DailyNeeds), nor the
// followed aim's own step (the gold stays continuous to its destination); and never where it would leave the four with
// nothing to lead.
// A row as the four hold it, or a candidate.
interface Row { for?: string; command?: string; choice: string }
// Before one command: the rows led in the four (or given way by this rule), and every row drawn; owed: the
// word a talk of the four's is owed, by its act, drawn as a row of its own ("Promise Maudlin that Edric's name …").
// talks: whom the four's talks are with, whatever each opens on.
// before: the page an aim was taken up from at the same place in the log (aim: the one followed on this page): chosen
// from the four as a command is, though it is none (OR-10853: "Resolve to ask at Finnan's house about the unravelled
// cloth" taken up at the shrine, and the way to the woods in the four an eighth turn).
// offers: the aim the four had a row to take up (HeldWay.offered).
// way: the way out the page had for an aim to take up (HeldWay.offered), which going by it takes up.
export interface Drawn { here: string; shown: Set<string>; led: Set<string>; drawn: Set<string>; owed: Set<string>;
  talks: Set<string>; offers?: string;
  aim?: string | undefined; before?: Drawn | undefined; way?: { command: string; aim: string } }
export class LedUnchosen {
  static readonly after = 6;
  static readonly reach = 400;
  // What cannot wait, and the followed aim's own steps (LensKept's continuing reasons and what the aim names).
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
  // census's worst were all ways); a talk or an act on someone is theirs to weigh, and its rows are the talk's own
  // question. The aim to take up gives its place by a rule of its own (stood).
  static readonly ways = new Set<Candidate['kind']>(['way', 'step', 'travel']);
  // needed: the company goes first where it is fed or sleeps, and till then whoever would go along can wait as any row
  // can (the census's s0 wanderer, at night in the woods, a bed the gold: the inn stood second for eight turns).
  static subject(c: Candidate, s: Pick<Situation, 'aimed'>, needed = false): boolean {
    return !c.barred && !c.need && this.ways.has(c.kind)
      && !c.whys.some(w => this.kept.has(w) && !(needed && w === 'help')) && !this.aims(c.whys, s);
  }
  // Whether a row is offered as the followed aim's own step (its gold stays continuous to its destination: never
  // passed over here, and never counted as repetition by the census: scripts/repetition-census.ts).
  static aims(whys: readonly Why[], s: Pick<Situation, 'aimed'>): boolean {
    return !!s.aimed && whys.some(w => this.aimed.has(w));
  }
  // The first way normally stays, even on a return. If it has been shown through a whole run of other
  // choices without leaving, let another lead for a run. Never leave the player without a lead.
  static hold(campaign: CampaignView, all: Candidate[], s: Pick<Situation, 'aimed'> & { here: string },
    first: (cands: Candidate[]) => string | undefined): Candidate[] {
    const log = campaign.history, by = LedPages.told(campaign);
    if (!by) { return all; }
    const left = all.map(c => this.unasked(by, log, c, s) ? { ...c, passed: true as const } : c);
    const cands = first(left) ? left : all;
    // The page leads with the need where there is one, and so it is no other row that has to stay.
    const need = cands.find(c => !!c.need && !c.held && !c.barred)?.choice;
    const runs = new Map(cands.filter(c => !c.held && !c.passed && this.subject(c, s, !!need))
      .map(c => [c.choice, this.run(campaign, by, this.key(c))]));
    const long = [...runs].filter(([, n]) => n >= this.after);
    if (!long.length) { return cands; }
    const lead = need ?? first(cands);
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
  // A talk led for what an aim only held would have asked of somebody, and left with that unasked twice, is passed over
  // too, the question still in it: "Ask Ziven about the clerk" had stood in the four at every visit to his store for a
  // hundred presses, gone by each time (OR-12986).
  private static unasked(by: Pages, log: readonly CampaignEvent[], c: Candidate,
    s: Pick<Situation, 'aimed'>): boolean {
    if (c.kind !== 'talk' || c.need || !c.for || !c.whys.includes('held') || this.aims(c.whys, s)
      || c.whys.some(w => this.kept.has(w))) { return false; }
    const key = this.key(c), oldest = Math.max(0, log.length - this.reach);
    let left = 0;
    for (let i = log.length - 1; left < this.lets && i >= oldest; i--) {
      if (by.get(i)?.four?.led.has(key) && this.parted(log[i]!, c.subject)) { left++; }
    }
    return left === this.lets;
  }
  private static readonly lets = 2;
  // Whether an act ended the talk with somebody by being no word to them: their leave, or anything else (TalkOver).
  private static parted(event: CampaignEvent, who = ''): boolean {
    return event.speaker !== who && !!event.parted?.includes(who) || CompanyRecall.same(`take_leave(${who})`, event.action);
  }
  // Whether an aim to take up (its row) has stood in the four here for as many decisions since the company came, and
  // is still not taken up: it gives its place till they go elsewhere, its words still in the Notes. "Take up this aim"
  // had stood ten turns in Finnan's house, and thirteen for another wanderer, while they talked and played at cards.
  static stood(campaign: CampaignView, here: string, row: Row): boolean {
    const log = campaign.history, by = LedPages.told(campaign), key = this.key(row);
    let n = 0;
    for (let i = log.length - 1; by && n < this.after && i >= Math.max(0, log.length - this.reach); i--) {
      const at = by.get(i)?.four, came = log[i]!;
      if (at && at.here !== here) { break; }
      if (!at?.shown.has(key) || JourneyLeg.is(came) || this.grown(came)) { continue; }
      if (!this.talked(came) || this.turned(log, i, at)) { n++; }
    }
    return n >= this.after || (!!by && this.carried(by, log, key));
  }
  private static pages(campaign: Pick<CampaignView, 'history'>): Drawn[] {
    return [...LedPages.told(campaign)?.values() ?? []].flatMap(page => page.four ?? []);
  }
  // Whether a row once led the page here and the company went on from here without it (FindsFirst).
  static left(campaign: Pick<CampaignView, 'history'>, here: string, row: Row): boolean {
    const key = this.key(row), pages = this.pages(campaign);
    return pages.some((at, i) => at.here === here && [...at.shown][0] === key && (pages[i + 1]?.here ?? here) !== here);
  }
  // Whether the row to take an aim up has stood on a page the company went on from to somewhere else: gone by. Of a
  // trouble brought up again since, by the facts it rests on, only the pages from then count (OR-14075).
  static goneBy(campaign: Pick<CampaignView, 'history'>, here: string, aim: string, facts: readonly string[]): boolean {
    const pages = [...LedPages.told(campaign) ?? []].flatMap(([n, { four }]) => four ? [{ n, at: four }] : []);
    const by = pages.findLast(({ at }, i) => at.offers === aim && (pages[i + 1]?.at.here ?? here) !== at.here)?.n;
    return by !== undefined && by > campaign.history.findLastIndex(e => (e.perceptions ?? [])
      .some(p => this.reminder.test(p.id) && facts.some(f => p.id.split(/[@,]/).includes(f))));
  }
  // The rules by which somebody calls the company over about it a second time (data/rules/bonds.kyr).
  private static readonly reminder = /^brings_up_again/;
  // Nor from place to place for ever: passed over by as many decisions running on the way through several places, it
  // rests for as many, wherever they are made ("Resolve to get Lambert Pendle up", thirteen turns running about another
  // town: OR-12182). What is said in a talk counts too: the row stood by each question put to Corin Lindsell.
  private static carried(by: Pages, log: readonly CampaignEvent[], key: string): boolean {
    const at: string[] = [];
    for (let i = log.length - 1, decisions = 0; i >= 0 && decisions < 2 * this.after - 1; i--) {
      const page = by.get(i)?.four;
      if (JourneyLeg.is(log[i]!) || this.grown(log[i]!)) { continue; }
      decisions++;
      if (page?.shown.has(key)) { at.push(page.here); } else { at.length = 0; }
      if (at.length >= this.after && new Set(at).size > 1) { return true; }
    }
    return false;
  }
  // Seven successive offers at this place, followed by six decisions of respite. Count the rows actually
  // shown here, unlike run(), which carries a passed row across visits. Looking again spends no decision.
  private static ignored(by: Pages, log: readonly CampaignEvent[], here: string, key: string): boolean {
    let n = 0;
    const oldest = Math.max(0, log.length - this.reach);
    for (let i = log.length - 1, decisions = 0; i >= oldest && decisions < 2 * this.after; i--) {
      if (JourneyLeg.is(log[i]!) || this.talked(log[i]!) || this.grown(log[i]!)) { continue; }
      decisions++;
      const at = by.get(i)?.four;
      if (at?.here !== here) { break; }
      n = at.shown.has(key) ? n + 1 : 0;
      if (n > this.after) { return true; }
    }
    return false;
  }
  // What may be led: all but what was passed over.
  static led4(cands: Candidate[]): Candidate[] { return cands.filter(c => !c.passed); }
  // Nor a way on to an adventure only heard of, before the place's own ways are taken (CompanySenses.heardWays).
  static leadable(campaign: CampaignView, screen: Pick<Screen, 'exits'>, cands: Candidate[]): Candidate[] {
    const led = this.led4(cands), heard = CompanySenses.heardWays(led, campaign, screen);
    return led.filter(c => !heard.has(c.choice));
  }
  private static order(cands: Candidate[], choice: string): number {
    return cands.find(c => c.choice === choice)!.order;
  }
  // The four the page offers now, what this rule gave way, and every row drawn, for the record of the pages shown.
  static page(campaign: CampaignView, here: string, four: readonly Row[], cands: readonly Candidate[]): Drawn {
    const shown = new Set(four.map(a => this.key(a)));
    const led = [...shown, ...cands.filter(c => c.passed).map(c => this.key(c))];
    const held = cands.filter(c => shown.has(this.key(c)));
    const owed = new Set(held.flatMap(c => c.leaves?.owed ?? []));
    const talks = new Set(held.flatMap(c => c.kind === 'talk' ? c.subject ?? [] : []));
    const aim = Undertakings.followed(campaign)?.id, was = this.remembered(campaign);
    return { here, shown, owed, talks, led: new Set(led), aim,
      before: aim && was?.aim !== aim ? was : was?.before,
      drawn: new Set([...led, ...cands.map(c => this.key(c))]) };
  }
  // The page remembered for the next command: the last one shown (LedPages), none where none was since the last.
  static remembered(campaign: Pick<CampaignView, 'history'>): Drawn | undefined {
    return LedPages.last(campaign)?.four;
  }
  // Whether an aim was the one followed on a page since the last command, another taken up in its place from there.
  static putBy(campaign: Pick<CampaignView, 'history'>, aim: string): boolean {
    for (let page = this.remembered(campaign); page; page = page.before) { if (page.aim === aim) { return true; } }
    return false;
  }
  // How many commands running it was led before, and not chosen: a command it was not drawn before at all (the company
  // elsewhere, a journey's later legs, a fight's blows) is passed over, so that a row passed over in the kitchen is
  // still passed over on coming back from the cellar; one it was drawn before and not led ends the run. Read back no
  // further than `reach` commands.
  static run(campaign: Pick<CampaignView, 'history' | 'changed'>, by: Pages, key: string): number {
    const log = campaign.history;
    let n = 0, ended: CampaignEvent | undefined;
    for (let i = log.length - 1; i >= Math.max(0, log.length - this.reach); i--) {
      // A journey's legs after its first are one decision (test/journey-receipt), made for where it ended: a place gone
      // through on the way elsewhere was not chosen (OR-10830); and what was said in a talk was
      // chosen from the talk's own page, the place's four not on it (OR-10273: "To Myriil's store" passed over for
      // the questions put to Dayereth). But the first word to someone the four led with, and one owed them, was
      // chosen from the four: in Quillet the church green was passed over for each of three people.
      const at = by.get(i)?.four;
      if (JourneyLeg.is(log[i]!)) { ended ??= log[i]!; continue; }
      const came = ended ?? log[i]!;
      ended = undefined;
      if (this.grown(came) || (this.talked(log[i]!) && !this.turned(log, i, at))) { continue; }
      if (this.chosen(campaign, came, key)) { return n; }
      for (let page = at; page; page = page.before) {
        if (!page.drawn.has(key)) { continue; }
        if (!page.led.has(key)) { return n; }
        n++;
      }
    }
    return n;
  }
  // What a member makes of a level: asked for before the four (PerkAsked) or taken in the Book, and no row of the four
  // passed over for it. A thief brought home by "To Leofric's apothecary, to sell the bronze mirror" had taken the
  // company's three perks with that row the first of the page, and it was gone at the third (OR-12213).
  private static readonly growing: ReadonlySet<string> = new Set(['take_perk', 'take_feat', 'raise_quality',
    'learn_skill', 'learn_spell', 'prepare_spell']);
  private static grown({ action }: CampaignEvent): boolean {
    return this.growing.has(action.split('(')[0]!);
  }
  // A command chosen from a talk's page: a word put to someone (its speaker), or the leave taken of them.
  static talked(event: CampaignEvent): boolean { return !!event.speaker || event.action.startsWith('take_leave('); }
  // The first word to someone the four led with, or one owed them, or an act with them that was a row of the four
  // itself (Finnan's lesson to one after another of the company, on s0, had passed over the way to the woods three
  // turns uncounted: OR-10830); never what else is said to the same one. A talk gone on with opens on a word of its
  // own, and is with whom it is with all the same: Finnan's, come back to after a notice and a word with Thea, had
  // gone uncounted, and an aim to take up stood an eighth turn (the repetition census).
  private static turned(log: readonly CampaignEvent[], i: number, at: Drawn | undefined): boolean {
    const who = log[i]!.speaker, act = log[i]!.action;
    if (who && at && [...at.shown].some(k => CompanyRecall.same(k, act))) { return true; }
    if (!who || !at?.talks.has(who)) { return false; }
    return log[i - 1]?.speaker !== who || at.owed.has(log[i]!.action.replace(/\(.*$/, ''));
  }
  // Whether a command was this row's: the act itself, or a way taken to where it leads.
  private static chosen(campaign: Pick<CampaignView, 'changed'>, event: CampaignEvent, key: string): boolean {
    if (CompanyRecall.same(key, event.action)) { return true; }
    const to = /^to:(.+)$/.exec(key)?.[1];
    return !!to && Delta.facts(campaign.changed(event), 'at').some(a => a.length >= 2 && a.at(-1) === to);
  }
}
