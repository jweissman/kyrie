import { Charms, type Cast } from '../rules/charms';
import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body } from './hall-types';

// A ward in the slot of reactions, as Shield is (DR-727): at a blow that would have landed a pane stands up on the side
// it comes from, and takes it. It stands for a moment and takes whatever else comes from there, and not from behind;
// and then it is a while before there is another.
//
// One that returns gives each blow back to whoever struck it and to those at their side, and throws them off; and with
// each it stands for longer, and closes further about whoever has it. So it is well fed by a crowd that strikes, and
// falls where nobody does. One with an echo lets go, as it falls, all that it took, at once.
// A club breaks it, and it is then twice as long before there is another.
export class HallWard implements Stands {
  // How many seconds it stands, and rests after; and how far to either side of it a blow still falls on it.
  // fed: how much longer it stands for each blow that it gives back, and most, for how long at all; soon: how long it
  // rests where it has let go of what it took; closes: how much further to either side it covers for each.
  private static readonly is = { stands: 1.6, rests: 5, covers: 1.35, fed: 0.3, most: 6, soon: 2,
    closes: 0.15 } as const;
  // Of what it lets go: how far, in squares; how many squares past its edge it throws whoever it meets; after how many
  // blows at the least another stands up the sooner, and one that returns lets go at all; and how many of them are the
  // whole of one on each, and how many fill it, and it goes at once.
  private static readonly out = { far: 4, back: 2, least: 3, whole: 6, full: 10 } as const;
  // Of a blow that goes back: how near to whoever struck it it still falls on others; and how far those are thrown, and
  // whoever struck.
  private static readonly back = { near: 1.2, far: 1.8, own: 3.6 } as const;
  // Which way each pane is from whoever plays, in turns of a circle; and until when they stand.
  private panes: number[] = [];
  pace = 1;
  private until = 0;
  private from = 0;
  private ready = 0;
  // What each pane has taken since it stood up; and who struck the hardest.
  private took: number[] = [];
  private worst?: Body;
  private tick = 0;
  constructor(readonly ability: string, private readonly around: Around, readonly cast: Cast) {}
  on(tick: number): void {
    this.tick = tick;
    if (this.panes.length && tick >= this.until) { this.falls(this.lets() ? HallWard.is.soon : HallWard.is.rests); }
  }
  private falls(rests: number = HallWard.is.rests): void {
    const { player: { fighter } } = this.around;
    this.ready = this.tick + Math.round(rests * this.pace * HallClock.ticks);
    [this.panes, this.took, this.worst] = [[], [], undefined];
    fighter.statuses = fighter.statuses.filter(s => !this.lays.has(s.id));
    this.lays.clear();
  }
  // What the spell has laid on whoever plays, by the rules, for as long as a pane stands.
  private readonly lays = new Set<string>();
  private laid(): void {
    const { around, around: { player: { fighter } }, tick } = this, had = new Set(fighter.statuses.map(s => s.id));
    around.self(this.ability, String(tick));
    for (const { id } of fighter.statuses) { if (!had.has(id)) { this.lays.add(id); } }
  }
  // Whether it takes a blow that comes from a place. A spell that lays something on whoever casts it lays that too.
  turns(by: Body): boolean {
    const { at: from, fighter: { id: who } } = by;
    const [x, y] = HallSpace.way(this.around.player.at, from), way = Math.atan2(y, x);
    if (!this.panes.length) {
      if (this.tick < this.ready) { return false; }
      this.stands(way);
    }
    const pane = this.panes.findIndex((p, n) => HallWard.off(way, p) <= this.covers(n));
    if (pane < 0) { return false; }
    const heavy = by.kind === 'ogre';
    if (!heavy) { this.fed(by, pane); }
    this.around.say({ kind: 'turned', who, from, pane, way: this.panes[pane]!, covers: this.covers(pane),
      until: heavy ? this.tick : this.until });
    if (heavy) {
      this.around.say({ kind: 'cracks', who, pane, way: this.panes[pane]! });
      this.falls(2 * HallWard.is.rests);
    }
    return true;
  }
  private stands(way: number): void {
    const { cast, tick } = this;
    this.panes = Charms.turns(cast, false).map(turn => way + turn);
    [this.took, this.from] = [this.panes.map(() => 0), tick];
    this.until = tick + Math.round(HallWard.is.stands * (cast.large + cast.stays / 4) * HallClock.ticks);
    this.laid();
  }
  // How far to either side of its middle a pane takes a blow.
  private covers(pane: number): number {
    const { covers, closes } = HallWard.is;
    return this.cast.path === 'returns' ? Math.min(Math.PI, covers + closes * this.took[pane]!) : covers;
  }
  // How far one way is from another, in turns of a circle.
  private static off(a: number, b: number): number { return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); }
  // A blow that a pane has taken: what is grafted on the spell makes something of it.
  private fed(by: Body, pane: number): void {
    const { around, around: { player: { at } }, cast: { path, force }, tick } = this, { fed, most } = HallWard.is;
    this.took[pane]!++;
    if (!this.worst || by.fighter.maxHp > this.worst.fighter.maxHp) { this.worst = by; }
    if (path !== 'returns') { return; }
    this.until = Math.min(this.from + most * HallClock.ticks, this.until + Math.round(fed * HallClock.ticks));
    if (this.cast.again && this.took.reduce((a, b) => a + b, 0) >= HallWard.out.full) { this.until = tick + 1; }
    around.say({ kind: 'returns', who: by.fighter.id, from: at, to: by.at });
    const { near, far, own } = HallWard.back;
    for (const foe of around.foes().filter(f => f === by || HallSpace.far(f.at, by.at) < near)) {
      around.gives(by, foe, { when: `back:${tick}:${by.fighter.id}`, force, from: at, back: foe === by ? own : far });
    }
  }
  // All that it took goes out again at once, all round, on whoever is near; whether that was so much that it is not so
  // long before there is another.
  private lets(): boolean {
    const { around, around: { player: { at }, ground }, worst, tick } = this;
    const { far, back, least, whole } = HallWard.out;
    const blows = this.took.reduce((a, b) => a + b, 0);
    if (!this.cast.again || !worst || (this.cast.path === 'returns' && blows < least)) { return false; }
    around.say({ kind: 'gives', at, far, blows });
    for (const foe of around.foes()) {
      const off = HallSpace.far(at, foe.at);
      if (off - foe.round > far || !ground.clear(at, foe.at)) { continue; }
      around.gives(worst, foe, { when: `out:${tick}`, force: Math.min(1, blows / whole), from: at,
        back: Math.max(0, far - off) + back });
    }
    return blows >= least;
  }
  get shown(): readonly number[] { return this.panes; }
  ends(): void { this.falls(); }
}
