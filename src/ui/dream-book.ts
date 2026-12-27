import type { CombatEvent, DreamOpponent } from '../model';
import type { Choice } from '../presentation/choice-list';
import { FightFates } from '../presentation/fight-fates';
import { Words } from '../presentation/words';
import { RehearsalRows as R, type DreamPage } from '../presentation/rehearsal-view';

// What a rehearsal says of itself: whom the company can bring to mind, how the fight opens, and what its end leaves.
export class DreamBook {
  // Where a rehearsal is fought, said where a fight says its place.
  static readonly place = 'A rehearsal';
  static rank(xp: number) { return Math.floor((Math.sqrt(8 * xp + 1) - 1) / 2); }
  static study(xp: number) {
    const rank = this.rank(xp), next = (rank + 1) * (rank + 2) / 2;
    return `Oneiromancy ${rank} · ${xp} dream XP · next rank at ${next}`;
  }
  static page(foes: readonly DreamOpponent[], learned: readonly string[]): DreamPage {
    return { title: 'Remembered opponents', list: foes.length,
      lines: [this.study(learned.length), foes.length
        ? 'Choose an opponent. The first bout with each, won or lost, earns one dream XP.'
        : 'The company has no opponent to call to mind yet. Ask after creatures in town, or meet one in a fight.'],
      rows: foes.map(f => R.row('foe:' + f.id, Words.upper(f.name), learned.includes(f.id) ? f.source + ' · lesson learned' : f.source)) };
  }
  static opening(foe: DreamOpponent): string {
    return foe.source === 'Heard of' ? `You piece ${foe.said} together from the telling.` : `You bring ${foe.said} to mind.`;
  }
  // The lesson a bout that is over leaves, once, won or lost; none where the company withdrew from it. learn: the
  // lesson kept, true where it is a new one; learned: how many there are after it.
  static lesson(events: readonly CombatEvent[], learn: () => boolean, learned: () => number): string[] {
    const ran = FightFates.ran(events), first = !ran && learn(), xp = learned();
    return [`${first ? 'Earned 1 dream XP.' : ran ? 'The company withdrew before the lesson was complete.'
      : 'Lesson already learned.'} ${this.study(xp)}.`,
    ...first && xp === 3 ? ['A standing glass you have beaten can teach one of you Whim.'] : []];
  }
  // The ways on from a bout that is over.
  static onward(foe: DreamOpponent): Choice[] {
    return [R.row('foe:' + foe.id, 'Rehearse it again'), R.row('memories', 'Choose another opponent'),
      R.back('Back to the company')];
  }
}
