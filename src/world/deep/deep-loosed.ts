import { KyrTemplates } from '../kyr-template';
import { DeepKnown } from './deep-known';
import { DeepMechanisms } from './deep-mechanisms';
import type { DeepLayout } from './deep-layout';
import type { DeepContent } from './deep-pacing';
import type { MechanismWords } from './deep-purposes';

// A seal's answers read later (OR-1392, the maintained mechanism's grammar): the king's door read (operated: what is
// behind it told), broken (sabotaged: the way down open) or set back (repaired). While it stands broken, those who kept
// the far side come up through it at the first dawn the company is off that level, and are met at its upper side;
// set back across the door before then, it keeps them where they were.
export class DeepLoosed {
  static readonly q = JSON.stringify;
  static lines(layout: DeepLayout, content: DeepContent[], seal?: MechanismWords['seal']): string[] {
    const loosed = seal?.loosed, door = layout.links.find(l => l.mechanism === 'seal');
    if (!loosed || !door) { return []; }
    const below = content.find(c => c.room.role === loosed.role && c.dwellers
      && layout.levels.some(l => l.rooms.includes(c.room) && l.rooms.some(r => r.id === door.b)));
    const upper = layout.levels.find(l => l.rooms.some(r => r.id === door.a));
    if (!below?.dwellers || !upper) { return []; }
    const q = this.q, band = below.dwellers.id, wall = `${door.id}_wall`, level = upper.id;
    // Each dawn after, while the door stands broken, a room further up the level toward its way in (OR-1460: the
    // longer it is left, the more of the level is theirs).
    const through = DeepKnown.through(layout, upper), up = through?.rooms.at(-1)?.id === door.a
      ? [...through.rooms].reverse() : [];
    const entry = DeepKnown.entry(layout, upper)?.id, at = { door: door.id, wall, band, level };
    return [...this.kyr('loosed', { ...at, from: below.room.id, to: door.a,
      held: loosed.held ? ` and not ${layout.site}_held()` : '' }),
      ...up.slice(1).flatMap((r, i) => this.kyr('spread', { ...at, i: `${i}`, from: up[i]!.id, to: r.id })),
      ...this.kyr('loosedseen', { ...at, to: door.a, scene: q(loosed.scene) }),
      ...entry && loosed.sign ? this.kyr('loosedsign', { ...at, entry, sign: q(loosed.sign) }) : []];
  }
  // A group of the mechanisms' template (data/generation/deep/mechanisms.kyrt), declared.
  private static kyr(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(DeepMechanisms.template, group, values, 'deep loosed');
  }
}
