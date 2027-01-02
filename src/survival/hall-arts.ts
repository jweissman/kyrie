import type { ArmId } from './hall-types';

// What one art of arms is called, and what it does, in nine words at the most; and what it does besides once it is
// learned again.
interface Art { name: string; says: string; again: string }

// What can be learned by those who fight with arms (DR-737), by its words alone: the page tells them, and has none of
// the rules that do it (HallArms).
export class HallArts {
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
}
