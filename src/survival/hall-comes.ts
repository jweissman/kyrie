import { HallAnswers } from './hall-answers';
import { HallCast } from './hall-cast';
import { HallClock } from './hall-clock';
import type { HallDraws } from './hall-draws';
import type { HallFight } from './hall-fight';
import { HallLevels } from './hall-levels';
import { HallSpace } from './hall-space';
import { HallTide } from './hall-tide';
import type { Body, FoeKind, Ground, Hall, Happening, Place, Receipt } from './hall-types';
import { HallWaves, type From } from './hall-waves';

// Who comes into the hall, from where and when (DR-745): a wave, and then a breath in which the rest of them run and
// the next is told; and at the last level all who are left, at once.
export class HallComes {
  // How many foes of every kind there are at the most, the rats among them: more than the page can draw in time helps
  // nobody.
  static readonly all = 145;
  // From which level of whoever plays somebody seasoned is at the head of each wave, and by how many levels they are.
  private static readonly heads = { from: 20, by: 6 } as const;
  // How many seconds into a breath the next wave is told; and how near one stands to a door to knock there, for how
  // long, in seconds, and how late they may yet.
  private static readonly tells = 2;
  private static readonly knocks = { near: 1.7, long: 0.6, late: 1 } as const;
  readonly waves: HallWaves;
  private readonly tide: HallTide;
  private readonly answers = new HallAnswers();
  private stood = 0;
  // Of the last crowd, those who have yet to come.
  private due: FoeKind[] = [];
  private readonly ground: Ground;
  private readonly hall: Hall;
  constructor(draws: HallDraws, where: { ground: Ground; hall: Hall }, private readonly fight: HallFight,
    private readonly say: (what: Happening) => void) {
    [this.ground, this.hall] = [where.ground, where.hall];
    this.waves = new HallWaves(draws);
    this.tide = new HallTide(draws, where.ground, where.hall);
  }
  // Whether it is the breath between two waves.
  get quiet(): boolean { return this.waves.quiet; }
  // The next that comes in is of that number, in a run that is taken up at a tick.
  follows(tick: number, born: number): void { this.tide.follows(born); this.waves.follows(tick); }
  // A tick, before the fight has it. What part of a breath was left as it was ended by a knock, if it was.
  on(at: Place, sees: Place, level: number): number {
    const { fight, fight: { tick, foes }, tide, waves, hall: { doors } } = this;
    const now = waves.on(tick, foes.length, this.here('captain') > 0);
    if (now === 'breath') {
      fight.routs();
      this.say({ kind: 'breath', lasts: (waves.now.breath!.until - tick) / HallClock.ticks });
    }
    if (now === 'wave') { this.say({ kind: 'wave', n: waves.now.n, faces: waves.now.faces }); }
    tide.owes(tick, waves.now.n > 1);
    const early = this.quiet ? this.breathes(at, sees, tick) : 0;
    if (early) { this.say({ kind: 'calls', at: doors.reduce((a, b) =>
      HallSpace.far(a, at) < HallSpace.far(b, at) ? a : b) }); }
    if (!this.quiet) { this.come(at, sees, level); }
    tide.hastens(tick, foes);
    return early;
  }
  private come(at: Place, sees: Place, level: number): void {
    const { fight, fight: { tick, foes }, tide, waves } = this, here = this.here.bind(this);
    for (let n = waves.comes(tick) ? tide.many(tick, here('rat'), waves.rats) : 0; n > 0; n--) {
      const dire = tide.dire(tick), { n: born, at: door } = tide.place(at, sees, { round: HallCast.rat.round });
      this.enters(HallCast.foe(born, door, dire));
    }
    const head = level >= HallComes.heads.from && tick - waves.now.from < 1;
    if (head) { this.comes({ kind: HallWaves.heads[waves.now.faces[0]!], from: 'side' }, [at, sees],
      level + 3 * HallComes.heads.by); }
    for (const { kind, from, many } of waves.surges(tick, here)) {
      for (let n = 0; n < many; n++) { this.comes({ kind, from, n }, [at, sees], level); }
    }
    for (const { kind } of this.answers.come(tick, level, here)) {
      this.comes({ kind, from: 'about' }, [at, sees], level);
    }
    tide.strays(tick, foes, at, sees);
    const held = tide.meets(tick, foes, at, sees);
    if (held) { fight.climbs(held); }
    fight.bonds.waits(waves.now.from);
  }
  // One of them comes in, if there is room for one more.
  private comes({ kind, from, n = 0 }: { kind: FoeKind; from: From; n?: number }, [at, sees]: readonly [Place, Place],
    level: number): void {
    if (this.fight.foes.length >= HallComes.all) { return; }
    const { tide, waves: { now: { turn } } } = this, { round } = HallCast[kind];
    const by = from === 'sides' && n % 2 ? turn + Math.PI : turn, one = from === 'side' || from === 'sides';
    const { n: born, at: door } = tide.place(at, sees, { round, about: from !== 'doors',
      ...one && { side: [Math.cos(by), Math.sin(by)] } });
    const foe = HallCast.comes(kind, born, door,
      kind === 'captain' ? HallLevels.captain(level) : HallLevels.foes(level));
    this.enters(foe);
    if (from === 'gallery') { this.fight.climbs(foe); }
  }
  private enters(foe: Body): void { this.fight.enters(foe); }
  private here(kind: FoeKind): number { return this.fight.foes.filter(f => (f.kind ?? 'rat') === kind).length; }
  // The next wave is told, from where it will come; and whoever stands at a door for a moment calls it at once.
  private breathes(at: Place, sees: Place, tick: number): number {
    const { waves, waves: { now: { breath }, next: { faces, turn } } } = this, { near, long, late } = HallComes.knocks;
    if (tick - breath!.from === HallComes.tells * HallClock.ticks) {
      this.say({ kind: 'tells', faces, at: this.edge(at, sees, turn) });
    }
    const by = this.hall.doors.some(door => HallSpace.far(door, at) < near);
    this.stood = by ? this.stood + 1 : 0;
    if (this.stood < long * HallClock.ticks || breath!.until - tick < late * HallClock.ticks) { return 0; }
    this.stood = 0;
    return waves.called(tick);
  }
  // The wall that is that way from a place, or the edge of what is seen.
  private edge([x, y]: Place, [wide, tall]: Place, turn: number): Place {
    const [dx, dy] = [Math.cos(turn), Math.sin(turn)];
    let far = 1;
    while (Math.abs(dx * far) < wide - 1 && Math.abs(dy * far) < tall - 1
      && this.ground.clear([x, y], [x + dx * (far + 0.5), y + dy * (far + 0.5)])) { far += 0.5; }
    return [x + dx * far, y + dy * far];
  }
  // How whoever plays fights, which past the books' last level is answered.
  sees(receipts: readonly Receipt[], many: number): void { this.answers.sees(receipts, this.fight.player, many); }
  // At the last level all who come yet come at once, from every side, as fast as there is room for them; and whether
  // there are none of them any more.
  last(): void { this.due = HallAnswers.last.flatMap(([kind, many]) => Array.from({ length: many }, () => kind)); }
  ends(at: Place, sees: Place, level: number): void {
    this.tide.hastens(this.fight.tick, this.fight.foes);
    while (this.due.length && this.fight.foes.length < HallComes.all) {
      this.comes({ kind: this.due.shift()!, from: 'about' }, [at, sees], level);
    }
  }
  get done(): boolean { return !this.due.length && !this.fight.foes.length; }
}
