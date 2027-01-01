import { HallQuiver } from './hall-quiver';
import type { ArmId, Calling } from './hall-types';

// What one art of arms is called, and what it does, in nine words at the most; and what it does besides once it is
// learned again, and after that.
export interface Art { name: string; says: string; again: readonly string[] }

// What can be learned by those who fight with arms (DR-737, DR-739), each by its calling.
export class HallArts {
  static readonly all: Readonly<Record<ArmId, Art>> = {
    planted: { name: 'Planted', says: 'Stand still: strike quicker, all round, hurt less.',
      again: ['Planted, two strokes in three go all round.'] },
    headlong: { name: 'Headlong', says: 'Run far, and the next stroke is a charge.',
      again: ['At a full run you throw them aside.'] },
    seize: { name: 'Seize and throw', says: 'Stop by one, and throw them. Strokes are weaker.',
      again: ['A second is thrown after the first.'] },
    sweep: { name: 'Sweep', says: 'Goes all round, once three stand near.', again: ['The sweep goes round twice.'] },
    parry: { name: 'Parry', says: 'Turns a blow, and answers it at once.', again: ['Turns stones and arrows too.'] },
    volley: { name: 'Volley', says: 'Three arrows go up, and fall on a crowd.',
      again: ['Five arrows go up.', 'Nine arrows go up.', 'Fifteen arrows go up.'] },
    ...HallQuiver.arts };
  private static readonly of: Readonly<Record<Calling, readonly ArmId[]>> = { mage: [],
    warrior: ['planted', 'headlong', 'seize', 'sweep', 'parry'], ranger: ['volley', ...HallQuiver.all] };
  // The ways to win (DR-737), of which one is taken, and shuts the others: by standing, by going, and by who is thrown.
  // Each is worth nothing to whoever does not do it.
  private static readonly ways: readonly ArmId[] = ['planted', 'headlong', 'seize'];
  static is(id: string): id is ArmId { return id in this.all; }
  // Whose it is.
  static calling(id: ArmId): Calling { return this.of.ranger.includes(id) ? 'ranger' : 'warrior'; }
  // What is still to be learned by one who has these: a way first, where there is one, and then what goes with each;
  // and any of them again, for as long as it then does something more.
  static lessons(had: readonly ArmId[], calling: Calling = 'warrior'): readonly ArmId[] {
    const all = this.of[calling], ways = this.ways.filter(w => all.includes(w));
    if (!had.length && ways.length) { return ways; }
    return all.filter(id => had.filter(h => h === id).length <= this.all[id].again.length
      && (had.includes(id) || !ways.includes(id)) && (!HallQuiver.is(id) || HallQuiver.open(id, had)));
  }
  static told(id: ArmId, had: readonly string[] = []): { name: string; says: string } {
    const { name, says, again } = this.all[id], many = had.filter(h => h === id).length;
    return { name, says: many ? again[many - 1] ?? says : says };
  }
}
