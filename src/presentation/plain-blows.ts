import type { Command, CompanyOrder } from '../model';
import type { Battle } from '../battle';
import { Content } from '../content';
import { HeavyBlow } from '../heavy-blow';
import { ReadyClock } from '../ready-clock';
import { SparedUses } from '../spared-uses';
import { Tactics } from '../tactics';
import type { Warned } from './warned';

// The blow a player who only ever presses Attack strikes: the first of the company's own weapon attacks the fight
// offers (melee or ranged, as its arms have it), never an ability. The careful readers fought Morrow's yard so, and
// lost it four runs in five under "you would likely beat Captain Morrow" (careful-reader-v3-7, P57-P88): the game's
// own tactics ("Whole fight") won it eight fights in ten from where they stood, plain blows not seven, and the yard's
// dice, keyed by the fight's identity, are the same in every run, so a plain player lost it every time. A reckoning
// plays its fights both ways by turns (DangerSense), and a calibration holds its words to each (ForecastCalibration).
// One who casts plays as the game's tactics do, plainly or not: the obvious row of a calling of spells is a spell, and
// a sixteenth-level mage striking with a staff had made the Eye's dragon lost where the party wins it eight fights in
// ten (test/the-eye). But no one who plays plainly guards against a heavy blow, casting or not: a lone cleric had been
// told of a ghoul as a fight she should win, on fights that turned every blow it gathered (28 December: 57 of 60, and
// 27 before it gathered any).
export class PlainBlows {
  static readonly kinds: ReadonlySet<string> = new Set(['melee', 'ranged', 'attack']);
  static of(legal: readonly Command[]): Command | undefined {
    return legal.find(c => PlainBlows.kinds.has(c.ability));
  }
  // The plain blow of whoever acts now, where they strike plainly (none for one who casts: the tactics' turn, but with
  // no guard raised against a blow gathered).
  static turn(battle: Battle, legal: readonly Command[]): Command | undefined {
    const view = battle.view, f = view.combatants.find(c => c.id === view.actor);
    if (!f || !PlainBlows.casts(f)) { return PlainBlows.of(legal); }
    return HeavyBlow.gathering(view.combatants, f.team).length ? PlainBlows.unguarded(battle, legal) : undefined;
  }
  private static unguarded(battle: Battle, legal: readonly Command[]): Command | undefined {
    const rest = legal.filter(c => { const a = Content.ability(c.ability); return !a || !HeavyBlow.guards(a); });
    return rest.length ? Tactics.choose(battle.view, battle.plain(rest)) : undefined;
  }
  static casts(f: { maxMana?: number; maxSlots?: number[] }): boolean {
    return (f.maxMana ?? 0) > 0 || (f.maxSlots ?? []).some(n => n > 0);
  }
  // A fight played out until nothing is left to do: the company's every turn its plain blow (plain), else as the game's
  // tactics choose; the foes each by the blow it has shown it means (Battle.chosen). One the page still offers to
  // engage in active time (Battle.offerTime) is engaged, as its first row does. There the one who plays (the first of
  // the company) fights so, as "Fight on" fights their turns (Pressing), or plainly; the rest fight by the company's
  // order, as they do in it (CompanyFight; OR-13041).
  // warned: looks on before each turn of theirs, at the fight as it stands. spared: every turn as an order fights it,
  // spending nothing it leaves to a row of its own (SparedUses).
  static fight(battle: Battle, company: ReadonlySet<string>, plain?: boolean,
    { order, warned, spared }: { order?: CompanyOrder | undefined; warned?: Warned | undefined;
      spared?: boolean | undefined } = {}): void {
    const [lead] = company;
    for (let actor = battle.acting; actor; actor = battle.acting) {
      // A foe's blow is the one it means, most turns: what else it could do is not worked out to strike it.
      if (!company.has(actor)) { battle.act(); continue; }
      warned?.look(battle);
      // Whoever is not their own to command (a mind gone astray on its first turn) has no engaging to choose.
      if (battle.offerTime && battle.playerControls(actor)) { battle.step(ReadyClock.engaging(actor)); continue; }
      const own = !battle.activeTime || actor === lead, legal = battle.offered;
      const blow = plain && own ? PlainBlows.turn(battle, legal) : undefined;
      battle.step(blow ?? (own ? Tactics.choose(battle.view, spared
        ? SparedUses.of(legal, battle.view.combatants, actor === lead) : battle.plain(legal))
        : battle.chosen(order ?? 'strike')));
    }
  }
}
