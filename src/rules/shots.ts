import type { ArenaAbility, Effect } from 'kyr-lang';
import type { Creature } from '../creature';
import type { EffectContext } from '../effect-context';
import type { Fighter } from '../model';
import type { ItemCatalog } from '../item-catalog';
import { Amounts } from './amounts';
import type { Charmed } from './charms';
import { Masteries } from './masteries';
import { Metamagic } from './metamagic';
import { Positions } from './positions';
import { Targeting } from './targeting';

// What a charm does to the spell in whose socket it is set (DR-710, OR-14297), each a whole number written in the
// catalogue (ItemKind.socket):
// - back: whoever it harms is thrown back, so many squares where there are squares;
// - through: it goes on, whole, to so many of those who stand behind whoever it harmed;
// - springs: it leaps from whoever it harmed to so many others, wherever they stand, each leap with half the harm (the
//   SRD's chain: Chain).
export interface Shot { back?: number; through?: number; springs?: number }
// A place for a spell, the spell that stands there, and the charm in its socket, by its id in the inventory; or a thing
// that stands there and no spell, by its id too (DR-759).
export interface Socket { spell?: string; charm?: string; thing?: string }
type Strike = (effect: Effect, target: Fighter) => boolean;
interface Lands { actor: Fighter; shot: Shot; context: EffectContext; strike: Strike }

// The one rule for every charm. A fight by turns has three places in a line and no squares (Positions), and there:
// thrown back is out of the press and into the rear, and a blow that one had gathered is lost (HeavyBlow.broken);
// behind somebody is the first who stands in the next place beyond theirs. Wherever a hall says who stands where
// (EffectContext.placed), it moves the shot and the struck by itself, and the rules add nothing.
export class Shots {
  static readonly most = 4;
  static readonly keys: readonly (keyof Shot)[] = ['back', 'through', 'springs'];
  static valid(shot: Shot): boolean {
    const all = Object.entries(shot);
    return all.length > 0 && all.every(([k, n]) => (Shots.keys as readonly string[]).includes(k)
      && Number.isSafeInteger(n) && n > 0);
  }
  // Whether the places can be: no more than there are, and in each a spell they know, which stands in no other.
  static stand(places: readonly Socket[] = [], known: readonly string[], charms?: Charmed): boolean {
    const spells = Array.isArray(places) ? places.flatMap(s => (s as Socket).spell ?? []) : undefined;
    return !!spells && places.length <= Masteries.spells(charms, Shots.most) && new Set(spells).size === spells.length
      && spells.every(id => known.includes(id));
  }
  static charm(catalog: ItemCatalog, creature: Creature, { charm }: Socket): Shot | undefined {
    const item = charm && creature.state.inventory?.find(i => i.id === charm);
    return item ? catalog.get(item.definition).socket : undefined;
  }
  // What each spell of a creature's has of the charm in its socket, by the spell: what a fight and the hall read
  // (Fighter.shots).
  static of(catalog: ItemCatalog, creature: Creature): { shots?: Record<string, Shot> } {
    const all = (creature.state.sockets ?? []).flatMap(at => {
      const shot = at.spell && this.charm(catalog, creature, at);
      return shot ? [[at.spell!, shot] as const] : [];
    });
    return all.length ? { shots: Object.fromEntries(all) } : {};
  }
  private static harms(e: Effect): boolean { return e.kind === 'damage' || e.kind === 'drain'; }
  // Whether it is a shot, which has one to strike and can go on from them.
  private static flies(e: Effect): boolean { return e.target === 'enemy' && !e.group && !e.chain; }
  // Why a charm can do nothing for a spell, if it cannot.
  static cannot(name: string, shot: Shot, { name: spell, effects, area }: ArenaAbility): string | undefined {
    if (!effects.some(e => this.harms(e) && e.target !== 'self')) {
      return `${spell} harms nobody, and there is nothing for the ${name} to change`;
    }
    return !shot.back && (area || !effects.some(e => this.harms(e) && this.flies(e)))
      ? `${spell} falls on all it reaches at once, and there is no one shot for the ${name} to send on` : undefined;
  }
  // A spell's strike as the charm in its socket has it: each that lands goes on as the charm says.
  static striking(ability: ArenaAbility, context: EffectContext, strike: Strike): Strike {
    const { actor } = context, shot = actor?.shots?.[Metamagic.original(ability.id)];
    if (!actor || !shot || context.placed || !ability.spell) { return strike; }
    return this.lands.bind(this, { actor, shot, context, strike });
  }
  private static lands({ actor, shot, context, strike }: Lands, effect: Effect, target: Fighter): boolean {
    const on = !context.aim && this.flies(effect);
    const behind = on && shot.through ? Positions.behind(actor, target, context.fighters) : [];
    if (!strike(effect, target)) { return false; }
    for (const next of behind.slice(0, shot.through)) { if (next.hp > 0) { strike(effect, next); } }
    if (on && shot.springs) {
      const others = this.others(actor, target, context).slice(0, shot.springs);
      for (const next of others) { strike(this.half(effect), next); }
    }
    if (shot.back && this.harms(effect)) { this.throws(actor, target, context); }
    return true;
  }
  // The others it can leap to, from the one struck on in the order of the fight, and round to the first.
  private static others(actor: Fighter, struck: Fighter, { fighters }: EffectContext): Fighter[] {
    const at = fighters.indexOf(struck), foes = new Set(Targeting.candidates('enemies', actor, fighters));
    return [...fighters.slice(at + 1), ...fighters.slice(0, Math.max(0, at))]
      .filter(f => f.hp > 0 && foes.has(f) && Targeting.reaches(actor, f));
  }
  static half(effect: Effect): Effect { return this.part(effect, 2); }
  // What does so many times less harm, and the same else. least: that it does some, however small it is.
  static part(effect: Effect, less: number, least = 0): Effect {
    if (effect.kind !== 'damage' && effect.kind !== 'drain') { return effect; }
    const some = `floor((${Amounts.text(effect.amount)}) / ${less})`;
    return { ...effect, amount: { kind: 'deem', expression: least ? `max(${least}, ${some})` : some } };
  }
  private static readonly thrown = { kind: 'shift', destination: 'rear', target: 'creature', group: { limit: 1 } } as const;
  private static throws(actor: Fighter, target: Fighter, context: EffectContext): void {
    if (target.hp > 0 && target.team !== actor.team
      && Positions.canShift(this.thrown, actor, target, context.fighters)) {
      Positions.shift(this.thrown, target, context);
    }
  }
}
