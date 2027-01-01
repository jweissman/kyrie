import { HallLeap } from './hall-leap';
import { HallParry } from './hall-parry';
import { HallSeizing } from './hall-seizing';
import { HallStance } from './hall-stance';
import type { Armed, Arms } from './hall-standing';
import { HallStrokes } from './hall-strokes';
import { HallSweep } from './hall-sweep';
import type { ArmId, Body, Place } from './hall-types';

// What stands in the slots of one who fights with arms (DR-737, OR-14369): the stroke in the first, a leap for a
// signature, and between them what they have learned. Each goes off by itself, as a mage's spells do (HallSlots), and
// where they stand and how they go is what has it go off; but while somebody is held, or the blade goes round, no
// stroke is begun.
export class HallArms implements Arms {
  private static readonly ids = ['planted', 'headlong', 'seize', 'sweep', 'parry'] as const;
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
