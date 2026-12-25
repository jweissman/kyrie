#!/usr/bin/env bun
// How much a player must hold in mind over a first hour (OR-8559; the owner, 13 December: "the core things to focus on
// would be simplicity; maybe this is even part of the mission gate. Not just click-counts for specific milestones!").
// The four first hours of the screen census (FirstHour, HonestPlayer: the reference seed, the page's leads), and of
// every screen met, three vocabularies, each counted once however often it comes back:
//   verbs: the first word of each row the page draws, and of those its rows unfold to ("Ask", "Go", "Buy"), the
//     verbs a player must learn;
//   surfaces: the kinds of page the game asks from (the place, a talk, a trade, an opening, a fight, a journey, a
//     table of cards), each a way of being asked to learn;
//   resources: the kinds of thing counted in the company's purse (coin, rations and each other kind it names).
// Each a count that may only fall on main once the gate holds it; the fifth expedition's reading is to come with the
// reference loop's walk.
//   bun scripts/quality/simplicity-census.ts [--callings=warrior,mage,monk,thief] [--moves=40] [--show]
import { FirstHour } from '../../test/support/first-hour';
import { HonestPlayer } from '../../test/support/honest-player';
import { QuestionMenu } from '../../src/frame/question-menu';
import type { Choice } from '../../src/presentation/choice-list';
import { Typography } from '../../src/presentation/typography';
import type { Frame } from '../../src/creation/protocol';
import type { Screen } from '../../src/presentation/screen-types';
import type { Reading } from './walk-timings';

export interface Held { verbs: Map<string, string>; surfaces: Map<string, string>; resources: Map<string, string> }
export class SimplicityCensus {
  static readonly callings = ['warrior', 'mage', 'monk', 'thief'];
  static readonly moves = 40;
  // A row's verb: its first word as the player reads it, after whose it is where it says ("Wenna Hale: light a
  // torch"); a way's, whatever its words ("Down to the cellar", "To the landing"), is going. One of the company
  // tended by the one way there is says it after whom ("Tend Hob: bind the wounds"), and is tending (Tending).
  static verb(row: Pick<Choice, 'id' | 'label' | 'tone'>): string | undefined {
    if (row.tone === 'way') { return 'go'; }
    if (/^mend:/.test(row.id) && row.label.includes(': ')) { return 'tend'; }
    const said = Typography.plain(row.label).trim().replace(/^[^:]{1,40}:\s+/, '');
    return /^[A-Za-z][a-z'’-]*/.exec(said)?.[0]?.toLowerCase();
  }
  // The kind of page a frame asks from.
  static surface(frame: Frame): string {
    if (frame.combat) { return 'fight'; }
    if (frame.travel) { return 'journey'; }
    if (frame.screen.engaged?.table) { return 'card table'; }
    const focus = frame.question?.focus;
    if (focus?.kind === 'talk') { return focus.trading ? 'trade' : 'talk'; }
    return focus?.kind ?? 'place';
  }
  // The kinds the purse counts: its coin by the campaign's word for it, rations, and each other kind it names.
  static resources(screen: Screen): string[] {
    const p = screen.purse;
    return [...p.uncounted ? [] : [p.currency ?? 'coin'], ...p.rations ? ['rations'] : [],
      ...p.other.map(o => Typography.plain(o).replace(/^\d+\s+/, '').toLowerCase())];
  }
  // The kinds of page a step went through, as the honest player tells it (it settles a talk or a trade within the
  // step, so the frame after it is the place again).
  static passed(log: string[]): string[] {
    return log.flatMap(l => /^ {2}trades: /.test(l) ? ['trade'] : /^ {2}says: /.test(l) ? ['talk']
      : /^ {2}journey: /.test(l) ? ['journey'] : []);
  }
  // What the screen after a step asks of a player, each kind noted where it was first met.
  private static note(held: Held, at: string, h: HonestPlayer, passed: string[] = []): void {
    const frame = h.glanced.frame();
    for (const c of this.rows(QuestionMenu.drawn(frame, 'here', []).choices)) {
      this.first(held.verbs, this.verb(c), at);
    }
    for (const k of [this.surface(frame), ...passed]) { this.first(held.surfaces, k, at); }
    for (const r of this.resources(frame.screen)) { this.first(held.resources, r, at); }
  }
  // The rows the page draws, and those each unfolds to (Go…, Explore…).
  private static rows(choices: Choice[]): Choice[] {
    return choices.flatMap(c => [c, ...this.rows(c.children ?? [])]);
  }
  private static first(m: Map<string, string>, k: string | undefined, at: string): void {
    if (k && !m.has(k)) { m.set(k, at); }
  }
  static async walk(calling: string, held: Held, moves = this.moves): Promise<void> {
    const { s } = await FirstHour.made(calling), h = new HonestPlayer(s);
    this.note(held, `${calling} 0`, h);
    for (let i = 0; i < moves && s.campaign.running; i++) {
      const from = h.log.length, ok = await h.step();
      this.note(held, `${calling} ${i + 1}`, h, this.passed(h.log.slice(from)));
      if (!ok) { break; }
    }
  }
  static async census(callings = this.callings, moves = this.moves): Promise<Held> {
    const held: Held = { verbs: new Map(), surfaces: new Map(), resources: new Map() };
    for (const c of callings) { await this.walk(c, held, moves); }
    return held;
  }
  static said(h: Held): string {
    return `verbs ${h.verbs.size} · surfaces ${h.surfaces.size} (${[...h.surfaces.keys()].join(', ')}) · `
      + `resources ${h.resources.size} (${[...h.resources.keys()].join(', ')})`;
  }
  // The experience gate's readings (scripts/quality), each a count that may only fall.
  static readonly measures = ['verbs', 'surfaces', 'resources'] as const;
  static async played(): Promise<Record<typeof SimplicityCensus.measures[number], Reading>> {
    const h = await this.census(), note = `the distinct kinds over four first hours (${this.callings.join(', ')})`;
    return { verbs: { value: h.verbs.size, note }, surfaces: { value: h.surfaces.size, note },
      resources: { value: h.resources.size, note } };
  }
  static async main(args: string[]): Promise<number> {
    const callings = args.find(a => a.startsWith('--callings='))?.slice(11).split(',') ?? this.callings;
    const moves = Number(args.find(a => a.startsWith('--moves='))?.slice(8) ?? this.moves);
    const h = await this.census(callings, moves);
    if (args.includes('--show')) {
      for (const [name, m] of Object.entries(h)) {
        console.log(`${name}:\n  ${[...(m as Map<string, string>)].map(([k, at]) => `${k}  (first at ${at})`).join('\n  ')}`);
      }
    }
    console.log(this.said(h));
    return 0;
  }
}
if (import.meta.main) { process.exit(await SimplicityCensus.main(process.argv.slice(2))); }
