import { SecondPerson } from 'kyr-lang';
import { CombatPresenter } from './combat-presenter';
import type { PartyMember, PlayerSnapshot } from './player-view';
import { WornSlots } from './worn-slots';

// The flame the company goes by come to its last minutes, somewhere dark, as an act ends: said then, a page before it
// goes out, in the condition's own words (data/voice/conditions.json). An hour's torch, lit at the mouth of the crypt,
// had gone out as the first prize was taken up, in three first hours of four, and nothing before had said that it
// would (OR-12255). Said once, and of none while another burns that has longer (Kindling.failing, the same for the
// rows): that one is seen by.
export class LightWaning {
  // unlit: whether the place it stands in after the act has no light of its own.
  static told(before: PlayerSnapshot, after: PlayerSnapshot, unlit: boolean): string[] {
    if (!unlit) { return []; }
    const burning = after.party.flatMap(m => this.flames(m).map(f => ({ ...f, m })));
    if (burning.some(b => b.left > 1)) { return []; }
    return burning.filter(({ m, status }) => (before.party.find(p => p.id === m.id)?.lasting?.[status] ?? 0) > 1)
      .flatMap(({ m, status }) => {
        const words = CombatPresenter.told(status, 'wanes');
        return words ? [SecondPerson.worded(SecondPerson.of(words, '{target}', SecondPerson.called(m.name, m === after.party[0])))] : [];
      });
  }
  private static flames(m: PartyMember): { status: string; left: number }[] {
    return m.hp <= 0 ? [] : m.conditions.filter(c => c in WornSlots.flames)
      .map(status => ({ status, left: m.lasting?.[status] ?? Infinity }));
  }
}
