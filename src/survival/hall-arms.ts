import { HallLeap } from './hall-leap';
import { HallParry } from './hall-parry';
import { HallSeizing } from './hall-seizing';
import { HallStance } from './hall-stance';
import type { Armed } from './hall-standing';
import { HallStrokes } from './hall-strokes';
import { HallSweep } from './hall-sweep';
import type { ArmId, Body, Place } from './hall-types';

// What one art of arms is called, and what it does, in nine words at the most; and what it does besides once it is
// learned again.
interface Art { name: string; says: string; again: string }

// What stands in the slots of one who fights with arms (DR-737, OR-14369): the stroke in the first, a leap for a
// signature, and between them what they have learned. Each goes off by itself, as a mage's spells do (HallSlots), and
// where they stand and how they go is what has it go off; but while somebody is held, or the blade goes round, no
// stroke is begun.
export class HallArms {
  static readonly all: Readonly<Record<ArmId, Art>> = {
    planted: { name: 'Planted', says: 'Stand still: strike quicker, all round, hurt less.',
      again: 'Planted, two strokes in three go all round.' },
    headlong: { name: 'Headlong', says: 'Run far, and the next stroke is a charge.',
      again: 'At a full run you throw them aside.' },
    seize: { name: 'Seize and throw', says: 'Stop by one, and throw them. Strokes are weaker.',
      again: 'A second is thrown after the first.' },
    sweep: { name: 'Sweep', says: 'Goes all round, once three stand near.', again: 'The sweep goes round twice.' },
    parry: { name: 'Parry', says: 'Turns a blow, and answers it at once.', again: 'Turns stones and arrows too.' } };
  static readonly ids = Object.keys(this.all) as ArmId[];
  // The ways to win (DR-737), of which one is taken, and shuts the others: by standing, by going, and by who is thrown.
  // Each is worth nothing to whoever does not do it.
  private static readonly ways: readonly ArmId[] = ['planted', 'headlong', 'seize'];
  static is(id: string): id is ArmId { return (this.ids as readonly string[]).includes(id); }
  // What is still to be learned by one who has these: a way first, and then what goes with each; and any of them again,
  // once.
  static lessons(had: readonly ArmId[]): readonly ArmId[] {
    if (!had.length) { return this.ways; }
    return this.ids.filter(id => had.filter(h => h === id).length < 2 && (had.includes(id) || !this.ways.includes(id)));
  }
  static told(id: ArmId, had: readonly string[] = []): { name: string; says: string } {
    const { name, says, again } = this.all[id];
    return { name, says: had.includes(id) ? again : says };
  }
  private readonly stance: HallStance;
  private readonly strokes: HallStrokes;
  private readonly leap: HallLeap;
  private sweep: HallSweep | undefined;
  private seizing: HallSeizing | undefined;
  private parry: HallParry | undefined;
  constructor(private readonly around: Armed) {
    this.stance = new HallStance(around);
    this.strokes = new HallStrokes(around, this.stance);
    this.leap = new HallLeap(around);
  }
  holds(arms: readonly ArmId[]): void {
    const { around, strokes, stance } = this;
    const [planted, headlong, seize, sweep, parry] = HallArms.ids.map(id => arms.filter(a => a === id).length);
    this.stance.has = { planted: planted!, headlong: headlong!, seize: seize! };
    Object.assign(strokes, { force: seize ? 0.5 : 1, wide: planted! });
    this.sweep = sweep ? this.sweep ?? new HallSweep(around, stance) : undefined;
    this.seizing = seize ? this.seizing ?? new HallSeizing(around, stance) : undefined;
    this.parry = parry ? this.parry ?? new HallParry(around, stance, strokes.answers.bind(strokes)) : undefined;
    if (this.sweep) { this.sweep.twice = sweep! > 1; }
    if (this.seizing) { this.seizing.twice = seize! > 1; }
    if (this.parry) { this.parry.shots = parry! > 1; }
  }
  get held(): Body | undefined { return this.seizing?.held; }
  // How much of a blow tells on them.
  get harm(): number { return this.stance.harm; }
  fallen(body: Body, tick: number): void { this.seizing?.fallen(body, tick); }
  signed(toward: Place, tick: number): void { this.leap.begins(toward, tick); }
  // Whether a blow that somebody strikes at them comes to nothing: they are in the air, or hold one before them who
  // takes it, or turn it.
  turns(by: Body): boolean { return this.leap.aloft || !!this.seizing?.takes(by) || !!this.parry?.turns(by); }
  on(tick: number): void {
    this.stance.on();
    this.parry?.on(tick);
    this.leap.on(tick);
    if (this.leap.aloft) { return; }
    if (!this.held) { this.sweep?.on(tick); }
    if (this.sweep?.busy) { return; }
    this.seizing?.on(tick);
    if (!this.held) { this.strokes.on(tick); }
  }
}
