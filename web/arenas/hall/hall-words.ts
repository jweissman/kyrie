import { HallClock } from '../../../src/survival/hall-clock';
import type { Happening, Offered, Standing } from '../../../src/survival/hall-types';
import type { HallLevel } from './hall-level';

// What there is to say of a run: how whoever plays stands, which spells are offered and were learned, what was found
// (had) and what the last thing found does (finds), how many have fallen, and whether it is over, or there are no rules
// to be had. edge: how red the edge of the page is, for what they have just lost; asks: what of how to go about they
// have not done yet, and are told; arms: they strike, and throw no missiles.
export interface Saying { you?: Standing; offers?: Offered; taken: readonly string[]; fell: number;
  had: readonly string[]; finds?: string; edge: number; asks: Ways;
  over?: Extract<Happening, { kind: 'ends' }>; none: boolean }
interface Ways { walk: boolean; fan: boolean; things: boolean; arms: boolean }
// What can be asked of the run by its words: one of the spells, another run, what whoever plays wears and carries, and
// the way out, where there is somewhere that it leads.
interface Asks { level: HallLevel; takes(which: number, into?: number): void; begins(): void; opens(): unknown;
  leaves?(): void }

// The words over the hall (OR-14055). While it is played they are hit points, level and time and nothing else; at a
// level at which one is learned, the spells to choose from; what a thing does, for a moment, once it has been picked
// up; and at the end, how it went, and another run.
export class HallWords {
  readonly box = document.createElement('div');
  private readonly line = HallWords.made('p', 'hall-line');
  private readonly life = HallWords.made('i', 'hall-life');
  private readonly sparks = HallWords.made('i', 'hall-sparks');
  private readonly edge = HallWords.made('div', 'hall-edge');
  private readonly how = HallWords.made('p', 'hall-how');
  private readonly told = HallWords.made('section', 'hall-told');
  // What is laid over the hall now, and since when: a press of the mouse that was meant for the hall is not taken for
  // an answer.
  private laid: 'none' | 'cards' | 'end' | 'away' = 'none';
  private since = 0;
  private static readonly waits = { none: 0, away: 0, cards: 250, end: 700 } as const;
  constructor(private readonly asks: Asks) {
    this.box.className = 'hall-words';
    this.told.hidden = true;
    this.told.setAttribute('role', 'dialog');
    this.box.append(this.edge, this.how, this.sparks, this.line, this.life, this.told);
    // By a finger, the line is itself the way to them (hall.css).
    this.how.addEventListener('click', this.asks.opens);
    this.box.addEventListener('contextmenu', e => { e.preventDefault(); });
  }
  private static made(tag: string, className: string, textContent = ''): HTMLElement {
    return Object.assign(document.createElement(tag), { className, textContent });
  }
  // By keys as by the mouse: a number for one of what is offered, and Enter for another run.
  key(code: string): void {
    const which = Number(code.replace(/^(Digit|Numpad)/, '')) - 1;
    // No number is a key of the hall's, so none of them was meant for it (DR-744).
    if (this.laid === 'cards' && which >= 0) { this.asks.level.press(which); }
    if (this.laid === 'end' && /Enter$/.test(code)) { this.begins(); }
  }
  private get early(): boolean { return performance.now() - this.since < HallWords.waits[this.laid]; }
  // Not by a press that was meant for the hall.
  takes(which: number, into?: number): void { if (!this.early) { this.asks.takes(which, into); } }
  private begins(): void { if (!this.early) { this.asks.begins(); } }
  static time(tick: number): string {
    const all = Math.floor(tick / HallClock.ticks);
    return `${Math.floor(all / 60)}:${String(all % 60).padStart(2, '0')}`;
  }
  // What a run came to, in a line, for wherever one has come up to from it.
  static came({ tick, level }: Standing, fell: number, over: boolean): string {
    const came = over ? 'You were brought up' : 'You came up';
    return `${came} at level ${level}, after ${this.time(tick)}. ${fell || 'None'} of them fell.`;
  }
  says(how: Saying): void {
    const { you } = how, line = you ? [`${you.hp} of ${you.of} hit points${you.bleeds ? ', bleeding' : ''}`,
      `Level ${you.level}`, HallWords.time(you.tick)].join('   ') : '';
    if (this.line.textContent !== line) { this.line.textContent = line; }
    if (you) {
      HallWords.part(this.life, you.hp / you.of);
      HallWords.part(this.sparks, you.got / you.needs);
    }
    const edge = how.edge.toFixed(2);
    if (this.edge.style.opacity !== edge) { this.edge.style.opacity = edge; }
    const laid = how.none ? 'away' : how.over ? 'end' : how.offers ? 'cards' : 'none';
    if (laid !== this.laid) { this.lays(laid, how); }
    const ways = laid === 'none' ? how.finds ?? HallWords.ways(how.asks) : '';
    if (this.how.textContent !== ways) { this.how.textContent = ways; }
    this.how.toggleAttribute('data-opens', laid === 'none' && how.asks.things);
  }
  static get touch(): boolean { return matchMedia('(pointer: coarse)').matches; }
  // How to go about, said at the start: each part of it until it has been done. By touch there is no fan yet.
  private static ways({ walk, fan, things, arms }: Saying['asks']): string {
    const { touch } = this, goes = touch ? 'Touch the floor to walk.' : 'WASD or the right button to walk.';
    return [...walk ? [goes, arms ? 'You strike whoever is before you.' : 'Missiles go off by themselves.'] : [],
      ...fan && !touch ? ['The ring is full. Q or the middle button lets it go.'] : [],
      ...things ? [`${touch ? 'Touch here' : 'I'} to put on what you have found.`] : []].join(' ');
  }
  private static part(bar: HTMLElement, part: number): void {
    const by = `scaleX(${Math.min(1, part).toFixed(3)})`;
    if (bar.style.transform !== by) { bar.style.transform = by; }
  }
  private lays(laid: HallWords['laid'], how: Saying): void {
    [this.laid, this.since] = [laid, performance.now()];
    this.told.hidden = laid === 'none';
    this.told.dataset.laid = laid;
    if (laid === 'cards') { this.told.replaceChildren(this.asks.level.lays()); } else {
      this.asks.level.away();
    }
    if (laid === 'end') { this.told.replaceChildren(...this.end(how)); }
    if (laid === 'away') {
      this.told.replaceChildren(HallWords.made('p', '', 'The rules are not to be had here. You can walk about.'));
    }
  }
  // What brought them down, or that nothing did. Whoever is in the hall is known by the first word of their name.
  private static killed({ by, who = '', about }: NonNullable<Saying['over']>): string {
    if (by === 'won') { return 'None of the last of them is left standing.'; }
    if (by === 'wound') { return 'You bled to death of a bite.'; }
    const how = { rat: 'The bite of a rat killed you', slinger: 'The stone of a kobold killed you',
      trapper: 'The arrow of a kobold killed you', archer: 'The arrow of a goblin killed you',
      ogre: 'The club of a dead ogre killed you', goblin: 'The blow of a goblin killed you',
      wolf: 'The bite of a wolf killed you', adept: 'The spell of a goblin adept killed you', zombie: 'The hands of a dead man killed you',
      gnoll: 'The axe of a gnoll killed you', captain: 'The spear of a captain killed you',
      boar: 'The tusks of a great boar killed you' }[who.split('-')[0]!] ?? 'A blow killed you';
    return `${how}${about > 2 ? `, with ${about} of them about you` : ''}.`;
  }
  private static way(says: string, goes: () => void): HTMLElement {
    const way = HallWords.made('button', 'hall-again', says);
    way.addEventListener('click', goes);
    return way;
  }
  private end({ you, fell, taken, had, over }: Saying): HTMLElement[] {
    const many = new Map<string, number>(), again = HallWords.made('button', 'hall-again', 'Again');
    for (const name of had) { many.set(name, (many.get(name) ?? 0) + 1); }
    const learned = taken.join('. ');
    const found = [...many].map(([name, n]) => n > 1 ? `${name}, ${n} times` : name).join('. ');
    const { leaves } = this.asks;
    again.addEventListener('click', this.begins.bind(this));
    return [HallWords.made('h1', '', over!.by === 'won' ? 'The hall is won' : 'You are down'), HallWords.made('p', '', HallWords.killed(over!)),
      HallWords.made('p', '', `You lasted ${HallWords.time(you!.tick)}, and came to level ${you!.level}.`),
      HallWords.made('p', '', `${fell} of them fell.`),
      ...learned ? [HallWords.made('p', '', `Learned: ${learned}.`)] : [],
      ...found ? [HallWords.made('p', '', `Found: ${found}.`)] : [], again,
      ...leaves ? [HallWords.way('Up the stair', leaves)] : []];
  }
}
