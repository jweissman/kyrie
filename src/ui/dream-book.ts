import type { BattleState, DreamOpponent } from '../model';
import { Content } from '../content';
import { RehearsalRows as R, type DreamPage } from '../presentation/rehearsal-view';

export class DreamBook {
  static rank(xp: number) { return Math.floor((Math.sqrt(8 * xp + 1) - 1) / 2); }
  static study(xp: number) {
    const rank = this.rank(xp), next = (rank + 1) * (rank + 2) / 2;
    return `Oneiromancy ${rank} · ${xp} dream XP · next rank at ${next}`;
  }
  static foresight(b: BattleState, rank: number): string | undefined {
    if (b.outcome || !rank) { return; }
    const seen = new Set(b.order);
    const lines = [...seen].flatMap(id => {
      const intent = b.intents?.[id], actor = b.combatants.find(f => f.id === id);
      if (!intent || !actor || actor.hp <= 0 || actor.team === 'fighters') { return []; }
      const target = b.combatants.find(f => f.id === intent.target)?.name;
      const move = Content.ability(intent.ability)?.name ?? intent.ability;
      return [`${actor.name} intends ${move}${target && target !== actor.name ? ' against ' + target : ''}.`];
    });
    return lines.slice(0, rank).join(' ') || undefined;
  }
  static page(bout: number, foes: DreamOpponent[], learned: readonly string[], foe?: DreamOpponent): DreamPage {
    const study = this.study(learned.length);
    if (foe) {
      const first = !learned.includes(foe.id);
      return { kind: 'opponent', bout, revision: 0, title: foe.name, running: false,
        lines: [foe.source === 'Heard of' ? 'You piece this opponent together from the telling.' : foe.source,
          first ? 'Finish the bout, win or lose, to earn one dream XP.' : 'You have learned this opponent’s lesson.',
          study], rows: [...R.orders(true), R.row('memories', 'Choose another opponent')] };
    }
    return { kind: 'memories', bout, revision: 0, title: 'Remembered opponents', running: false,
      lines: [study, foes.length ? 'Choose an opponent and an opening order.'
        : 'The company has no opponent to call to mind yet. Ask after creatures in town, or meet one in a fight.'],
      rows: foes.map(f => R.row('foe:' + f.id, f.name, f.source)), list: foes.length };
  }
}
