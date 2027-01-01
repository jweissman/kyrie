import type { Battle } from '../battle';
import { Content } from '../content';
import { Leanings } from '../leanings';
import type { Command } from '../model';
import type { Leaning } from '../rules/catalog-schema';
import { Virtues } from '../virtues/virtues';
import type { Turn } from './dive-told';

// When it is a stone that moves somebody, in one fight: that what they choose is an act the stone gave them, or is
// other than they would have chosen on the same turn with the stone as it is and its leanings gone (Virtues.within,
// deaf). It is said so seldom that it is seen, and each such act of each of them once.
export class DiveMoved {
  private static readonly most = 2;
  private readonly said = new Set<string>();
  constructor(private readonly bears: ReadonlyMap<string, readonly string[]>) {}
  // What is said of it, before it is done; or nothing.
  of(battle: Battle, command: Command): Turn['stone'] {
    const has = this.bears.get(command.actor) ?? [], [virtue] = has;
    if (!virtue || this.said.size >= DiveMoved.most) { return undefined; }
    const given = Virtues.gifts(has).some(g => g.abilities?.includes(command.ability));
    const does = DiveMoved.kind(command), once = `${command.actor}:${does}`;
    if (!does || this.said.has(once)) { return undefined; }
    if (!given) {
      const { ability, target } = Virtues.within(() => battle.chosen(), true);
      if (ability === command.ability && target === command.target) { return undefined; }
    }
    this.said.add(once);
    return { of: virtue, says: `The ${virtue}: ${DiveMoved.why(battle, command, does)}` };
  }
  private static kind({ ability, actor, target }: Command): Leaning['to'] | undefined {
    const act = Content.ability(ability), alone = actor === target;
    if (ability === 'melee' || ability === 'ranged') { return 'harm'; }
    return (['shield', 'mend', 'hinder', 'harm', 'brace'] as const).find(to => act && Leanings.does(act, to, alone));
  }
  private static why(battle: Battle, { actor, target }: Command, does: Leaning['to']): string {
    const { combatants } = battle.view, by = combatants.find(f => f.id === actor)!.name;
    const { name, hp, maxHp } = combatants.find(f => f.id === target)!;
    switch (does) {
      case 'shield': return `${by} goes to stand before ${name}, who is pressed.`;
      case 'mend': return actor === target ? `${by} sees to wounds first.`
        : `${by} goes where the light is needed. ${name} has ${hp} of ${maxHp} left.`;
      case 'harm': return `${by} goes for whoever is nearest falling.`;
      case 'hinder': return `${by} goes for whoever does most harm.`;
      case 'brace': return `${by} stands fast.`;
    }
  }
}
