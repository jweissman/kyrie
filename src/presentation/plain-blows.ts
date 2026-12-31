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
// One who casts plays plainly as an order fights them: by what can be used again and again, a cantrip and not a
// staff (a sixteenth-level mage striking with one had made the Eye's dragon lost: test/the-eye). No one who plays
// plainly guards against a heavy blow, casting or not: a lone cleric had been told of a ghoul as a fight she should
// win, on fights that turned every blow it gathered (28 December: 57 of 60, and 27 before it gathered any).
export class PlainBlows {
  static readonly kinds: ReadonlySet<string> = new Set(['melee', 'ranged', 'attack']);
  static of(legal: readonly Command[]): Command | undefined {
    return legal.find(c => PlainBlows.kinds.has(c.ability));
  }
  // The plain blow of whoever acts now, where they strike plainly; of one who casts, the turn an order fights for them
  // (SparedUses), with no guard raised against a blow gathered. A forecast had spent their spells and once-a-day powers
  // in every fight it played, which "Fight on" leaves to their own rows since OR-14105: of 90 fights told of, an order
  // won 11 less often than was said, and 4 now (OR-14025). The other half are still fought with all they have, as they
  // may be by those rows. rows: see SparedUses.
  static turn(battle: Battle, legal: readonly Command[], rows = true): Command | undefined {
    const view = battle.view, f = view.combatants.find(c => c.id === view.actor);
    if (!f || !PlainBlows.casts(f)) { return PlainBlows.of(legal); }
    const met = HeavyBlow.gathering(view.combatants, f.team).length ? PlainBlows.unguarded(legal) : legal;
    return met.length ? Tactics.choose(view, SparedUses.of(met, view.combatants, rows)) : undefined;
  }
  private static unguarded(legal: readonly Command[]): Command[] {
    return legal.filter(c => { const a = Content.ability(c.ability); return !a || !HeavyBlow.guards(a); });
  }
  static casts(f: { maxMana?: number; maxSlots?: number[] }): boolean {
    return (f.maxMana ?? 0) > 0 || (f.maxSlots ?? []).some(n => n > 0);
  }
  // A fight played out until nothing is left to do: the company's every turn its plain blow (plain), else as the game's
  // tactics choose; the foes each by the blow it has shown it means (Battle.chosen). One the page still offers to
  // engage in active time (Battle.offerTime) is engaged, as its first row does. There the one who plays (the first of
  // the company) fights so, as "Fight on" fights their turns (Pressing), or plainly; the rest fight by the company's
  // order, as they do in it (CompanyFight; OR-13041).
  // warned: looks on before each turn of theirs, at the fight as it stands.
  static fight(battle: Battle, company: ReadonlySet<string>, plain?: boolean,
    { order, warned }: { order?: CompanyOrder | undefined; warned?: Warned | undefined } = {}): void {
    const [lead] = company;
    for (let actor = battle.acting; actor; actor = battle.acting) {
      // A foe's blow is the one it means, most turns: what else it could do is not worked out to strike it.
      if (!company.has(actor)) { battle.act(); continue; }
      warned?.look(battle);
      // Whoever is not their own to command (a mind gone astray on its first turn) has no engaging to choose.
      if (battle.offerTime && battle.playerControls(actor)) { battle.step(ReadyClock.engaging(actor)); continue; }
      const own = !battle.activeTime || actor === lead, legal = battle.offered;
      const blow = plain && own ? PlainBlows.turn(battle, legal, actor === lead) : undefined;
      battle.step(blow ?? (own ? Tactics.choose(battle.view, battle.plain(legal)) : battle.chosen(order ?? 'strike')));
    }
  }
}
