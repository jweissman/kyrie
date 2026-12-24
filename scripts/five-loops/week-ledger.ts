import type { Said } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';
import type { PlaySession } from '../../src/session/play-session';
import { BoredomCensus } from '../boredom-census';
import { ColourHoldings, Colours, type Colour, type Holdings } from './colour-holdings';

export interface Move { day: number; minute: number; act: string; at: string; out: boolean; colour: Colour; by: number }
export interface Day { day: number; held: Record<Colour, number>; wonders: number; draughts: number; idle: number;
  lost: number; turns: number }

export interface Lived { life: string; days: Day[]; moves: Move[]; asked: Record<Colour, number>; turns: number;
  adrift?: { turn: number; day: number; at: string }; refused?: string[]; ended: string; ms: number }

// One life's week, its every act's moves kept as it goes.
export class WeekLedger {
  static readonly day = 1440;
  readonly moves: Move[] = []; readonly days: Day[] = [];
  readonly asked: Record<Colour, number> = { red: 0, gold: 0, green: 0, blue: 0, violet: 0 };
  turns = 0; private held: Holdings; private readonly from: number;
  constructor(readonly session: PlaySession, readonly length: number) {
    this.held = ColourHoldings.holdings(session); this.from = BoredomCensus.minutes(session);
    this.today();
  }
  get minute(): number { return BoredomCensus.minutes(this.session) - this.from; }
  get over(): boolean { return this.minute >= this.length * WeekLedger.day || !this.session.campaign.running; }
  // The day the clock stands in, every dawn passed since the last kept with what is held.
  today(): Day {
    const day = Math.min(Math.floor(this.minute / WeekLedger.day), this.length - 1);
    while (this.days.length <= day) {
      this.days.push({ day: this.days.length, held: {} as Day['held'], wonders: 0, draughts: 0, idle: 0, lost: 0,
        turns: 0 });
    }
    const d = this.days[day]!;
    d.held = Object.fromEntries(Colours.map(c => [c, ColourHoldings.held(this.held, c)])) as Day['held'];
    d.wonders = this.held.wonders; d.draughts = this.held.draughts;
    return d;
  }
  read(act: string, at: string): void {
    const now = ColourHoldings.holdings(this.session), out = ColourHoldings.out(this.session, at), minute = this.minute;
    for (const [colour, by] of ColourHoldings.moved(this.held, now)) {
      this.moves.push({ day: Math.floor(minute / WeekLedger.day), minute, act, at, out, colour, by });
    }
    this.held = now;
    this.turns++; this.today().turns++;
  }
  offered(said: Said): void {
    const rows = RunnerOffer.flat([...said.offer.primary, ...said.offer.rest]);
    const all = new Set(rows.flatMap(o => ColourHoldings.asks(this.session, o.does ?? o.id, this.held)));
    for (const c of all) { this.asked[c]++; }
  }
  get ended(): string { return !this.session.campaign.running ? 'fallen' : this.over ? 'week' : 'stopped'; }
  told(ended: string): Omit<Lived, 'life' | 'ms'> {
    return { days: this.days, moves: this.moves, asked: this.asked, turns: this.turns, ended };
  }
}
