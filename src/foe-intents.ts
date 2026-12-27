import type { Battle } from './battle';
import type { Fighter } from './model';
import { Peril } from './peril';
import { Telegraph } from './telegraph';
import type { ItemCatalog } from './item-catalog';
import { AlikeLines } from './alike-lines';
import { Counted } from './counted';
import { HeavyBlow } from './heavy-blow';
import { SecondPerson } from 'kyr-lang';

type ArenaAbility = Battle['repertoire'][number];

// What the other side means to do before the company's turn comes round again, in words, for every client: who is
// going for whom, with what, and whether that could bring them down. Each foe declares as the round begins
// (Battle.declare), and the page's cards had shown it only as a label ("Bite → Wenna") while the terminal and the
// runner showed nothing, so that a player answered the hit points and not the blow coming (the cold play of 25
// November: the one fight rated best was the she-bear's, which said it was rearing up to strike). How each looks is
// its kind's and its blow's (Telegraph): a wolf slinks round, an archer draws, a mage's hands kindle.
export class FoeIntents {
  // called: what the company calls each in the fight (BandNames), where a client knows it.
  static lines(battle: Battle, called?: ReadonlyMap<string, string>): string[] {
    const state = battle.view, pending = new Set(state.order ?? []);
    const name = FoeIntents.name.bind(undefined, called, state.you), out: string[] = [];
    const plain = new Map<string, Readonly<Fighter>[]>();
    for (const foe of state.combatants.filter(f => f.team !== 'fighters' && f.hp > 0)) {
      const meant = foe.windup ?? (pending.has(foe.id) ? state.intents?.[foe.id] : undefined);
      const ability = meant && battle.repertoire.find(a => a.id === meant.ability);
      const target = meant && state.combatants.find(f => f.id === meant.target);
      if (!meant || !ability || !target) { continue; }
      const whom = name(target), mine = target.team !== 'fighters';
      // Said only where it is a chance worth weighing (Peril), not wherever the dice at their worst would reach.
      const felled = !mine && Peril.material(battle, target, [foe]);
      // Plain blows at one of the company, none of them a killing blow, are said together.
      if (!foe.windup && !felled && !mine && ['melee', 'ranged'].includes(ability.id)) {
        plain.set(target.id, [...plain.get(target.id) ?? [], foe]); continue;
      }
      const line = foe.windup ? Telegraph.gathered(foe, ability, target, name)
        : FoeIntents.one(foe, ability, target, { catalog: battle.catalog, name });
      // And how much more breaks what it gathers, by one blow of the company's or several (HeavyBlow.need).
      out.push([line, felled ? `That could bring ${whom} down.` : '', foe.windup
        ? `Hurt ${name(foe)} for ${HeavyBlow.need(foe)} or more, and it comes to nothing.` : ''].filter(Boolean).join(' '));
    }
    for (const [id, foes] of plain) {
      const target = state.combatants.find(f => f.id === id)!, whom = name(target), [one] = foes;
      const ability = battle.repertoire.find(a => a.id === state.intents?.[one!.id]?.ability)!;
      const line = foes.length === 1 ? FoeIntents.one(one!, ability, target, { catalog: battle.catalog, name })
        : Telegraph.together(foes, target, { who: FoeIntents.joined(foes.map(name)), whom });
      const together = foes.length > 1 && Peril.material(battle, target, foes);
      out.push(together ? `${line} Together they could bring ${whom} down.` : line);
    }
    // Several of one kind meaning the same, said once (they are each "the banshee": OR-7456).
    return AlikeLines.said(out.map(l => SecondPerson.worded(l)));
  }
  private static one(foe: Readonly<Fighter>, ability: ArenaAbility, target: Readonly<Fighter>,
    at: { catalog: ItemCatalog; name: (f: { id: string; name: string }) => string }): string {
    return Telegraph.of(at.catalog, foe, ability, { target, called: at.name }).line;
  }
  // Those called alike named once ("the banshees", where "the banshee" had been said four times over).
  private static joined(each: string[]): string {
    const names = [...new Set(each)].map(n => each.filter(e => e === n).length > 1 ? Counted.plural(n) : n);
    return names.length < 2 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} and ${names.at(-1)!}`;
  }
  // The one who plays is "you" (BattleState.you, SecondPerson).
  private static name(called: ReadonlyMap<string, string> | undefined, you: string | undefined,
    f: { id: string; name: string }): string {
    return SecondPerson.called(called?.get(f.id) ?? f.name, f.id === you);
  }
}
