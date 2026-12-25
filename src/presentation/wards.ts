import { Tending } from './tending'; import { RowPerson } from './row-person';
import { Marks } from './marks';
import type { Choice } from './choice-list';
import type { Act, ExitRow, Screen } from './screen-types';

// A lasting ward a member can raise between fights (OR-2662): a field spell that lays only a condition that lasts (as
// FieldUse.safe has it: persistent, on an ally, no save) and makes its bearer harder to hit (Tending.ward), whatever
// calling casts it: the mystic's Inertial Armour, a seer's Defensive Precognition. Marked as the screen is built, on a
// member's act whose recipient bears no ward yet (as Illumination marks a light), and offered among the company's own
// choices where the way on goes into a danger the company reckons, or down into a level it has not seen: a lone seer
// of seven hit points had walked down into the halls' restless dead with Inertial Armour offered from the start and
// never led, and died.
export class Wards {
  // The conditions any lasting ward lays: what a member already bears is ward enough.
  static laid(): ReadonlySet<string> { return Tending.wards(); }
  // Each member's act that raises a lasting ward on one who bears none (by their member id: bears).
  static mark(acts: Act[], bears: (member: string) => boolean): Act[] {
    return acts.map(a => {
      const [, technique, recipient] = this.parts(a);
      return technique && recipient && Tending.ward(technique) && !bears(recipient) ? { ...a, ward: true } : a;
    });
  }
  // The company's own choice to raise it, on the one who plays, where a way on goes into what a ward is for: said as
  // any spell's is ("Cast Light"), never by a verb of its own for the same act.
  static choices(screen: Screen): Choice[] {
    const you = screen.party[0];
    if (!you?.ref || !this.ahead(screen)) { return []; }
    return screen.party.flatMap(m => m.acts.filter(a => a.ward && !a.disabled).flatMap((a): Choice[] => {
      const [, technique, recipient] = this.parts(a), name = technique && Tending.ward(technique);
      if (recipient !== you.ref || !name || !a.command) { return []; }
      return [{ id: `ward:${m.id}:${a.key}`, label: RowPerson.does(screen, m, `cast ${name}${m.id === you.id ? '' : ' on you'}`),
        tone: 'spell', command: a.command, ...a.about ? { about: a.about } : {} }];
    })).filter((c, n, all) => all.findIndex(o => o.label === c.label) === n).slice(0, 1);
  }
  // A way on into a danger the company reckons (what is heard in there, drawn out or gone in to), or down into a
  // level not yet seen.
  static ahead(screen: Screen): boolean {
    return screen.exits.some(e => !e.blocked && (Marks.braced(e.acts) || this.unseen(e)));
  }
  private static unseen(e: ExitRow): boolean { return !e.visited && e.transition === 'descend'; }
  // A field spell's caster, technique and recipient (field_spell(caster, technique, recipient)).
  private static parts(a: Act): string[] {
    const b = a.binds ?? {};
    return a.does === 'field_spell' ? [b.caster!, b.technique!, b.recipient!] : [];
  }
}
