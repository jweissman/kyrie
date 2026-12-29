import type { CombatantRow, CombatScreen } from './screen-types';
import { Hurt } from './hurt';

type Target = CombatScreen['abilities'][number]['targets'][number];
interface Alike { t: Target; foe?: CombatantRow; kin: string }
// tells: what tells this one from the others called alike, in words that follow its name; alike: those of its kind the
// choice says the same of, asked for no row of their own.
export interface Apart { t: Target; tells: string; alike: Target[] }
// Whom a blow is asked between, of several called alike (OR-12810). A blow at one of four bats had asked which, "Bat
// 1", "Bat 2", "Bat 3" and More…, each as likely to be hit and to be hurt as the next, and had not said that the
// second of them acts next. One row stands for all that are the same, and one that is not says how: it acts next, it is
// hurt, or what it is under, or whom it goes for where they go for more than one. All the same, nothing is asked.
// What differs in how the blow would find them (its chance, its harm, what it breaks) is on the row already.
export class BlowAsked {
  static of(c: CombatScreen, targets: readonly Target[]): Apart[] {
    const all = targets.map(t => this.alike(c, t)), next = this.next(c), rows: Apart[] = [];
    const seen = new Map<string, Apart>();
    for (const a of all) {
      const kin = all.filter(x => x.foe && x.kin === a.kin);
      const tells = a.foe && kin.length > 1 ? this.tells(a.foe, kin, next) : [];
      const same = a.foe ? JSON.stringify([a.kin, tells, a.foe.statuses.map(s => s.name), { ...a.t, id: '', name: '' }])
        : a.t.id;
      const stands = seen.get(same);
      if (stands) { stands.alike.push(a.t); continue; }
      const row = { t: a.t, tells: tells.join(', '), alike: [] };
      seen.set(same, row); rows.push(row);
    }
    return rows;
  }
  // A foe told apart from others of its name (told is given to no other), and the name they share; anyone else is of
  // no kind but their own.
  private static alike(c: CombatScreen, t: Target): Alike {
    const foe = c.foes.find(f => f.id === t.id && f.told !== undefined && f.told === t.name);
    return foe ? { t, foe, kin: foe.name.toLowerCase() } : { t, kin: t.id };
  }
  // The first of the other side to act of those still to act this round.
  private static next(c: CombatScreen): string | undefined {
    const order = c.order.map(name => c.foes.find(f => (f.told ?? f.name) === name));
    return order.find(f => f)?.id;
  }
  private static tells(foe: CombatantRow, kin: Alike[], next: string | undefined): string[] {
    const foes = kin.map(k => k.foe!), goes = new Set(foes.flatMap(f => this.goes(f) ?? []));
    const under = foe.statuses.filter(s => !s.helps && foes.some(f => !f.statuses.some(x => x.name === s.name)));
    const at = goes.size > 1 ? this.goes(foe) : undefined;
    return [...foe.id === next ? ['acting next'] : [], ...this.health(foe, foes),
      ...under.map(s => s.name.toLowerCase()), ...at ? [`going for ${at}`] : []];
  }
  // How hurt it is, in the word its card has (OR-13517), where not all of them are so; and the worst of those one word
  // is said of, so that whoever is nearest falling is never one of several alike. Of those unhurt, one there is more of
  // than of another is "a stout one".
  private static health(foe: CombatantRow, foes: readonly CombatantRow[]): string[] {
    const word = Hurt.word(foe), alike = foes.filter(f => Hurt.word(f) === word);
    if (!word) { return alike.some(f => f.maxHp < foe.maxHp) ? ['a stout one'] : []; }
    const worst = alike.some(f => f.hp > foe.hp) && !alike.some(f => f.hp < foe.hp);
    return worst ? [word, 'the worst of them'] : alike.length < foes.length || alike.some(f => f.hp < foe.hp) ? [word] : [];
  }
  private static goes(f: CombatantRow): string | undefined { return f.intent?.split(' → ')[1]; }
}
