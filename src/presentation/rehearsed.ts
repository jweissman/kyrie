import type { Battle } from '../battle';
import type { Creature } from '../creature';
import { Effects } from '../effects';
import type { CombatEvent } from '../model';
import { Muster } from '../muster';
import type { Spends } from './spared-reading';
import { Conditions as ConditionSense } from '../ports/conditions';

// What a fight played out to be reckoned came to (DangerSense's trials).
// A fight won is held when the foes lost more turns than they took, and by what was laid on them most (prone). The
// company's blows that landed on the foes, and how many of them the foes mostly shrugged off, and what the foes are
// hurt by, tell a fight that will be a grind before it is begun (PT-23).
// mended: how much of their strength the foes won back in it (a captain's Second Wind), of what they came in with.
// warned: one of the company the fight itself would have warned of (Warned). spent: what the one who plays spent of
// what an order leaves to a row of its own (SparedReading).
export interface Trial { won: boolean; fell: string[]; hurt: number; held?: string; blows: number; blunted: number;
  hurtBy: string[]; harmed?: boolean; lead: boolean; mended?: number; warned?: string | undefined;
  spent?: Spends | undefined }
export class Rehearsed {
  // Read as it ended, uncopied (view, record): each read a copy had been a tenth of a reckoning's fights.
  static read(battle: Battle, ours: Creature[], foes: Creature[]): Trial {
    const bite = this.blows(battle, new Set(ours.map(c => c.id)), new Set(foes.map(f => f.id)));
    const side = battle.view.combatants.filter(f => f.team === 'fighters');
    const lead = (side.find(f => f.id === ours[0]?.id)?.hp ?? 0) === 0, mended = this.mended(battle, foes);
    if (!Rehearsed.won(battle)) { return { won: false, fell: [], hurt: 1, lead, ...bite, ...mended }; }
    return { won: true, fell: side.filter(f => f.hp === 0).map(f => f.id), lead, ...mended,
      // Hurt past its end alone: what ends with the fight (a bite's bleeding) is no harm come out of it, nor what the
      // place laid on them as it began (Muster.held): in the dark, every fight had been "though not unhurt", a beetle's
      // that 38 warriors in 40 win unhurt among them (OR-13505).
      harmed: side.some(f => f.statuses.some(c => c.source !== Muster.held && Effects.lasting(c)
        && ConditionSense.tone(c.id) === 'hurt')),
      hurt: 1 - side.reduce((sum, f) => sum + f.hp, 0) / ours.reduce((sum, c) => sum + c.state.hp, 0),
      ...this.held(battle.record, new Set(foes.map(f => f.id))), ...bite };
  }
  // Whether the company won a fight ended: the foes beaten, or the last of them running off, which is the company's
  // fight won, not lost (three rats with a flee in them, beaten in play, had been reckoned "more than you can take":
  // a1's corn-store, 3 November). Read alike of a fight played out and of one fought (ForecastCalibration).
  static won(battle: Battle): boolean {
    const end = battle.record.findLast(e => e.type === 'end');
    return battle.view.outcome === 'fighters' || (battle.view.outcome === 'escaped' && end?.type === 'end'
      && !!end.fled && end.fled.team !== 'fighters');
  }
  // What the foes won back in a fight, of the strength they came in with (none: nothing kept).
  private static mended(battle: Battle, foes: Creature[]): Pick<Trial, 'mended'> {
    const ids = new Set(foes.map(f => f.id)), whole = foes.reduce((n, f) => n + f.state.hp, 0);
    const won = battle.record.reduce((n, e) => n + (e.type === 'heal' && ids.has(e.target) ? e.amount : 0), 0);
    return won && whole ? { mended: won / whole } : {};
  }
  // Whether the foes lost more turns than they took in a fight, and to what was laid on them most often.
  private static held(events: readonly CombatEvent[], foes: Set<string>): Pick<Trial, 'held'> {
    const lost = events.filter(e => e.type === 'skip' && foes.has(e.actor)).length;
    const taken = events.filter(e => e.type === 'action' && foes.has(e.command.actor)).length;
    if (lost <= taken) { return {}; }
    const laid = new Map<string, number>();
    for (const e of events) {
      if (e.type === 'status' && foes.has(e.target) && !foes.has(e.actor) && Effects.skips(e.detail)) {
        laid.set(e.detail, (laid.get(e.detail) ?? 0) + 1);
      }
    }
    return { held: [...laid].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'held' };
  }
  // The company's blows that landed on the foes in a fight, those half or more shrugged off, and the kinds of harm
  // any foe is the worse for.
  private static blows(battle: Battle, ours: Set<string>, foes: Set<string>): Pick<Trial, 'blows' | 'blunted' | 'hurtBy'> {
    const landed = battle.record.flatMap(e => e.type === 'damage' && ours.has(e.actor ?? '') && foes.has(e.target)
      ? [e.modifiers?.resistance ?? 0] : []);
    const hurtBy = new Set(battle.view.combatants.filter(f => foes.has(f.id))
      .flatMap(f => Object.entries(Effects.modifiers(f).resistances ?? {}).filter(([, v]) => v < 0).map(([k]) => k)));
    return { blows: landed.length, blunted: landed.filter(r => r >= 0.5).length, hurtBy: [...hurtBy].sort() };
  }
}
