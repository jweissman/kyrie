import type { ArenaAbility } from 'kyr-lang';
import type { Battle } from './battle';
import { CarriedUses } from './carried-uses';
import { Content } from './content';
import type { Command, Fighter } from './model';
import { Tactics } from './tactics';

// What a turn fought for the company leaves to the player's own call (OR-14105). "Company, strike" had the player's own
// character spend The Bride's Due on a bat: a power had once a day, which wounded them and tore their armour, and which
// no row they pressed had named. A turn told by an order ("Company, strike"), left to its fighter ("Fight this turn",
// "Let … fight this turn") or fought on ("Fight on until something changes", "Press on to the end") uses only what can
// be used again and again: a blow, a cantrip, a stance. What costs is spent by its own row alone:
// - a power with uses that are counted (once a day, a night or a rest), and anything that wounds its user;
// - a spell of a slot, or one of a kind's own castings, by whoever has rows of their own. A hireling, who fights by the
//   order and is never given a row, casts as they judge best, or nobody could have them cast at all;
// - what is carried, but for the potion somebody badly hurt needs (CarriedUses.needed).
// For somebody of theirs at a third of their strength or less, a cure is given all the same, whatever it is spent from,
// as the potion is: "Tend only the gravest wounds", the order says of itself.
export class SparedUses {
  // rows: whether whoever acts has a row for each of their moves. The commands less those that cost, or, where every
  // one of them does (a mind compelled to one act), all of them.
  static of(legal: readonly Command[], fighters: readonly Fighter[], rows = true): readonly Command[] {
    const actor = fighters.find(f => f.id === legal[0]?.actor);
    if (!actor) { return legal; }
    const own = legal.filter(c => {
      if (actor.stock?.[c.ability]) { return CarriedUses.needed(actor, c, fighters); }
      const a = Content.ability(c.ability), whom = fighters.find(f => f.id === c.target);
      return !a || !this.wounds(a) && (!this.costs(actor, a, rows) || this.mends(actor, a, whom));
    });
    return own.length ? own : legal;
  }
  // The same of the fight as it stands: whoever of the company fights by the order has no rows (CompanyFight.direct).
  // One rehearsed has no company of its own, and asks only for those who fight by the order.
  static by({ view, company, rehearsed }: Pick<Battle, 'view' | 'company' | 'rehearsed'>, legal: readonly Command[]):
    readonly Command[] {
    return this.of(legal, view.combatants, company ? company.direct : !rehearsed);
  }
  // A turn nobody chose for: the one answer of every client, the page's, the terminal's and the runner's, so that the
  // same fight left to itself comes to the same world (DR-005). The terminal's own had gone on spending a once-a-day
  // second wind, which the page's spared (test/client-parity-fight).
  static turn(battle: Battle): Command {
    return Tactics.choose(battle.view, this.by(battle, battle.legalCommands()));
  }
  // What a move costs whoever makes it by a row of their own, by what it is; nothing carried, nor what costs nothing.
  static spends(actor: Fighter, id: string): 'spells' | 'powers' | undefined {
    const a = actor.stock?.[id] ? undefined : Content.ability(id);
    return a && (this.wounds(a) || this.costs(actor, a, true))
      ? a.spell ? 'spells' : 'powers' : undefined;
  }
  private static costs(actor: Fighter, a: ArenaAbility, rows: boolean): boolean {
    if (a.uses !== undefined || actor.innateSpells?.[a.id]) { return true; }
    // A spell already begun and paid for goes on.
    if (!rows || actor.channel?.spell === a.id) { return false; }
    return a.spell ? a.spell.level > 0 || !!actor.innate?.includes(a.id) : (a.cost ?? 0) > 0;
  }
  private static wounds(a: ArenaAbility): boolean {
    return a.effects.some(e => e.target === 'self' && ['damage', 'drain'].includes(e.kind));
  }
  private static mends(actor: Fighter, a: ArenaAbility, hurt?: Fighter): boolean {
    return !!hurt && hurt.team === actor.team && hurt.hp > 0 && hurt.hp <= hurt.maxHp / 3
      && a.effects.some(e => e.kind === 'heal');
  }
}
