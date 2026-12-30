import type { ArenaAbility } from 'kyr-lang';
import { Content } from './content';
import { ItemCatalog } from './item-catalog';
import type { Command, Fighter } from './model';

// What the company carries into a fight to use up, as the game's own tactics read it.
export class CarriedUses {
  // What using it does: a wand's or a scroll's is the spell it casts, at no cost of its own. The casting itself had
  // scored nothing, so that a wand stood below digging in among a fight's moves (Tactics.score; OR-13804).
  static use(actor: Fighter, ability: string): ArenaAbility | undefined {
    const use = ItemCatalog.fought(actor, ability), [only] = use?.effects ?? [];
    const spell = only?.kind === 'cast' ? Content.ability(only.ability) : undefined;
    return spell ? { ...spell, cost: 0 } : use;
  }
  // A potion, by its kind's own id (item-minor_healing_potion).
  private static readonly potion = /_potion$/;
  // Whether a turn fought for the company may use it (Battle.plain). Everything carried is left to the player's own
  // call but a potion that heals, for one of them at a third of their strength or less. A fight pressed on has been
  // handed back by then with it on the page (PressOn), so whoever presses on again has seen it, and left the turn to
  // the company. Herbs and linen are kept: they may be carried for somebody who asked. None had been drunk in any
  // fight pressed on, nor in any a reckoning played: a warrior fell with the forty-coin potion in his pack, and was
  // told the same of every fight with it as without (OR-13803).
  static needed(actor: Fighter | undefined, command: Command, fighters: readonly Fighter[]): boolean {
    if (!actor || !this.potion.test(command.ability)) { return false; }
    const hurt = fighters.find(f => f.id === command.target);
    return !!hurt && hurt.team === actor.team && hurt.hp > 0 && hurt.hp <= hurt.maxHp / 3
      && !!this.use(actor, command.ability)?.effects.some(e => e.kind === 'heal');
  }
}
