import type { Said, Offered } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';
import { Indicator } from '../../src/presentation/indicator';
import type { Aspect } from '../../src/presentation/glance-types';
import type { CampaignEvent } from '../../src/record/command-event';
import type { Reading, Readings } from './measures';
import type { PlaySession } from '../../src/session/play-session';
import { BoredomCensus } from '../boredom-census';

// A life's days, as the owner asked them measured (1 December): how often it fights a day of game time ("even off
// the Gladiator start and not led along the core loop, aim for 1–2 combats per day"), how many of the Atlas's colours
// it is offered and takes, and the interest of its choices ("how many new words a player sees as time goes on"). Read
// on the census walks (QuantityWalks: the golden walk and the gold-follower on each seed, off the reference game's
// core loop), each press: the colours of the rows shown, the colour of the row taken, and the words of the rows and
// the narration never shown before. The five-expedition lives (QuantityExpeditions) give their fights and game time.
export interface Lived {
  // Presses made; the rows offered by colour, summed over the presses; the rows taken by colour; the words not seen
  // before, at each press.
  presses: number; offered: Record<string, number>; taken: Record<string, number>; fresh: number[];
}
interface Below { minutes: number; fights: number; nights?: number }
interface Walk { name: string; minutes: number; fights: number; days?: Lived; grounds?: { below?: Below } }
interface Life { name: string; minutes: number; fights: number }

export class QuantityDays {
  // An hour of play, in presses (QuantityLeads: each a choice the player makes, about a minute of play).
  static readonly hour = 60;
  static empty(): Lived { return { presses: 0, offered: {}, taken: {}, fresh: [] }; }
  static rows(said: Said): Offered[] { return RunnerOffer.flat([...said.offer.primary, ...said.offer.rest]); }
  static tone(o: Offered): string | undefined { return Indicator.of({ aspects: o.aspects as Aspect[] }).tone; }
  // The words a press shows: its rows' labels and the scene's lines (its heading, its narration, the aim), lower
  // case, letters alone.
  static words(said: Said): string[] {
    return [...this.rows(said).map(o => o.label), ...said.scene.lines].join(' ').toLowerCase()
      .match(/[a-z][a-z']*[a-z]/g) ?? [];
  }
  // What the press's acts told: each one's response, its perceptions and the words voiced (CampaignEvent).
  static told(events: CampaignEvent[]): string[] {
    return events.flatMap(e => [e.response ?? '', ...(e.perceptions ?? []).map(p => p.text),
      ...(e.voiced ?? []).map(v => v.text)]).join(' ').toLowerCase().match(/[a-z][a-z']*[a-z]/g) ?? [];
  }
  // One press: what was shown before it (prev), what it did (its events) and what it shows now.
  static press(d: Lived, seen: Set<string>, step: { prev?: Said; events: CampaignEvent[]; now: Said }): void {
    d.presses++;
    const fresh = [...this.words(step.now), ...this.told(step.events)].filter(w => !seen.has(w));
    for (const w of fresh) { seen.add(w); }
    d.fresh.push(new Set(fresh).size);
    if (step.now.moment !== 'fight') {
      for (const o of this.rows(step.now)) {
        const t = this.tone(o);
        if (t) { d.offered[t] = (d.offered[t] ?? 0) + 1; }
      }
    }
    const taken = this.taken(step.prev, step.events);
    if (taken) { d.taken[taken] = (d.taken[taken] ?? 0) + 1; }
  }
  // The colour of the row the press took: the first of its acts that a row shown before it does.
  static taken(prev: Said | undefined, events: CampaignEvent[]): string | undefined {
    if (!prev || prev.moment === 'fight') { return undefined; }
    const rows = this.rows(prev);
    for (const e of events) {
      const row = rows.find(o => this.does(o.does ?? o.id, e.action));
      if (row) { return this.tone(row); }
    }
    return undefined;
  }
  // Whether an act done is a row's: its name the same and the row's arguments among the act's (the act names the
  // company first, and the place it was done in), or a journey to where a leg of it came.
  static does(row: string, action: string): boolean {
    const [name, args] = this.call(row), [did, with_] = this.call(action);
    if (name.startsWith('travel:')) { return did === 'go' && with_.at(-1) === name.slice('travel:'.length); }
    return name === did && args.every(a => with_.includes(a));
  }
  static call(s: string): [string, string[]] {
    const at = s.indexOf('(');
    return at < 0 ? [s, []] : [s.slice(0, at), s.slice(at + 1, s.lastIndexOf(')')).split(',').filter(Boolean)];
  }
  // The game clock, in minutes; and an expedition's fights and minutes since it began (QuantityExpeditions).
  static clock(s: PlaySession): number { return BoredomCensus.minutes(s); }
  static spent(s: PlaySession, from: number, began: number): { fights: number; minutes: number } {
    return { fights: s.campaign.history.slice(from).filter(e => e.combat.some(x => x.type === 'initiative')).length,
      minutes: this.clock(s) - began };
  }
  static perDay(fights: number, minutes: number): number {
    return Math.round(100 * fights / Math.max(1 / 60, minutes / 1440)) / 100;
  }
  static walks(r: Readings): Walk[] { return [...r.golden ? [r.golden] : [], ...r.gold]; }
  static lives(r: Readings): Life[] {
    return Object.entries(r.lives ?? {}).map(([seed, trips]) => ({ name: `life ${seed}`,
      minutes: trips.reduce((n, t) => n + (t.minutes ?? 0), 0),
      fights: trips.reduce((n, t) => n + (t.fights ?? 0), 0) }));
  }
  static median(xs: number[]): number {
    const s = [...xs].sort((a, b) => a - b);
    return s.length ? s[Math.floor(s.length / 2)]! : 0;
  }
  static said(w: { name: string; minutes: number; fights: number }): string {
    return `${w.name} ${w.fights} in ${Math.round(w.minutes / 6) / 10} h (${this.perDay(w.fights, w.minutes)} a day)`;
  }
  // Combats a game day off the core loop: the census walks' fights over their game time pooled, a fight being too rare
  // an event to read a rate from one walk's few hours (each walk's said, and the five-expedition lives' beside them).
  // Off the first dungeon (QuantityPlaces.below): since the page's gold leads a new life to its mouth (OR-1501), the
  // gold-followers go down into it within their first hours, and a1's and thorn's every fight was there (the rats'
  // warren, the buck, the bear, the keeper), the core loop's own; read with them, a1's two hours below had made it 15
  // fights a day and held the census at 2.48 (OR-7128). With those fights go the nights slept in the town for them
  // (QuantityPlaces.night, OR-12097), as sleep is no hour among the fights of a combat place (OR-12497). Each walk's
  // time and fights below, and those nights, are said beside it.
  static daily(r: Readings): Reading {
    const ws = this.walks(r).map(w => this.off(w)).filter(w => w.minutes > 0);
    const lives = this.lives(r).filter(l => l.minutes > 0);
    if (!ws.length) { return { value: null, note: 'not read' }; }
    const fights = ws.reduce((n, w) => n + w.fights, 0), minutes = ws.reduce((n, w) => n + w.minutes, 0);
    return { value: this.perDay(fights, minutes), note: `${fights} in ${Math.round(minutes / 144) / 10} days off the `
      + `first dungeon: ${ws.map(w => `${this.said(w)}${w.below ? `, below ${w.below.fights} in `
        + `${this.hours(w.below.minutes)}${w.below.nights ? ` and ${this.hours(w.below.nights)} asleep for them` : ''}`
        : ''}`).join(', ')}${lives.length
        ? `; on the core loop, five expeditions: ${lives.map(l => this.said(l)).join(', ')}` : ''}` };
  }
  private static hours(minutes: number): string { return `${Math.round(minutes / 6) / 10} h`; }
  // A walk's time and fights off the first dungeon, and what it had below.
  static off(w: Walk): Walk & { below?: Below } {
    const below = w.grounds?.below;
    if (!below?.minutes && !below?.fights) { return w; }
    return { ...w, minutes: w.minutes - below.minutes - (below.nights ?? 0), fights: w.fights - below.fights, below };
  }
  // Of the Atlas's colours, how many each walk was both offered and took; every colour's offers and takes summed.
  static exposure(r: Readings): Reading {
    const ws = this.walks(r).filter(w => w.days?.presses);
    if (!ws.length) { return { value: null, note: 'not read' }; }
    const each = Object.fromEntries(ws.map(w => [w.name, Object.keys(w.days!.taken)
      .filter(t => w.days!.offered[t]).length]));
    const tones = [...new Set(ws.flatMap(w => Object.keys(w.days!.offered)))].sort();
    return { value: this.median(Object.values(each)), note: `${ws.map(w => `${w.name} ${each[w.name]}`).join(', ')}; `
      + `offered / taken: ${tones.map(t => `${t} ${this.sum(ws, 'offered', t)} / ${this.sum(ws, 'taken', t)}`)
        .join(', ')}` };
  }
  static sum(ws: Walk[], k: 'offered' | 'taken', tone: string): number {
    return ws.reduce((n, w) => n + (w.days![k][tone] ?? 0), 0);
  }
  // New words an hour of play, hour by hour: the curve, each walk's, an hour's part of fifteen presses or more scaled
  // to the hour (less is dropped); the measure, the median of the walks' second hours, the first being every word new.
  static readonly least = 15;
  static curve(d: Lived): number[] {
    const out: number[] = [];
    d.fresh.forEach((n, i) => { const h = Math.floor(i / this.hour); out[h] = (out[h] ?? 0) + n; });
    return out.flatMap((n, h) => {
      const presses = Math.min(this.hour, d.fresh.length - h * this.hour);
      return presses < this.least ? [] : [Math.round(n * this.hour / presses)];
    });
  }
  static novelty(r: Readings): Reading {
    const ws = this.walks(r).filter(w => w.days?.presses);
    if (!ws.length) { return { value: null, note: 'not read' }; }
    const curves = ws.map(w => ({ name: w.name, c: this.curve(w.days!) })), later = curves.filter(x => x.c.length > 1);
    return { value: later.length ? this.median(later.map(x => x.c[1]!)) : null, note: curves.map(x => `${x.name} `
      + x.c.map((n, h) => `h${h + 1} ${n}`).join(' ')).join(', ') };
  }
}
