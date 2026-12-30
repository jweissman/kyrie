import text from '../../../data/generation/deep/known.kyrt' with { type: 'text' };
import { KyrTemplates } from '../kyr-template';
import { DeepGates } from './deep-gates';
import type { DeepLayout, DeepLevel, MeantLevel } from './deep-layout';
import type { DeepPlan } from './deep-plan';

// Each level says what it is (OR-11171; the owner, 24 December: "it doesn't seem to really have clear levels or some
// internal topology that's comprehensible"), from the level's own record (MeantLevel). On first coming to it the
// company is told what it was for and the one thing to be seen there, which the Book keeps; and where the ways part on
// a level the makers laid out, their people's sign (`deeper`, with {to}) shows which way goes deeper (OR-11172). The
// levels drawn as shapes tell theirs by what is heard down each way (DeepForks). Who leads on it, where its cache is
// and its way down are said as the company comes to them (Floors).
export class DeepTold {
  static readonly template = KyrTemplates.parse(text);
  static lines(plan: DeepPlan): string[] {
    const { layout, purpose } = plan;
    return layout.levels.flatMap(level =>
      [...this.level(layout, level), ...level.shape ? [] : this.signs(layout, level, purpose.deeper)]);
  }
  private static level(layout: DeepLayout, level: MeantLevel): string[] {
    const said = `${level.purpose} ${level.landmark.seen}`;
    return [...this.kyr('known', { level: level.id, n: String(level.index + 1), name: level.name, said }),
      ...this.arrivals(layout, level).flatMap(at => this.kyr('told', { level: level.id, at, said }))];
  }
  // Where a company first stands on a level: at the foot of each way down to it, and at each way in from outside.
  static arrivals(layout: DeepLayout, level: DeepLevel): string[] {
    const ids = new Set(level.rooms.map(r => r.id));
    const outside = level.index === 0 ? [level.rooms[0]!, ...level.rooms.filter(r => r.role === 'vent')] : [];
    return [...new Set([...outside.map(r => r.id),
      ...layout.links.filter(l => l.between && ids.has(l.b) && !ids.has(l.a)).map(l => l.b)])];
  }
  // Each room where the ways of a level part, coming from any way in to it, and the room beside it that is next on the
  // way down; not the room the way down itself leaves from.
  static partings(layout: DeepLayout, level: DeepLevel): Map<string, string> {
    const nearer = this.nearer(layout, level), part = new Set<string>();
    for (const from of this.arrivals(layout, level)) {
      const came = new Map([[from, '']]);
      for (const queue = [from]; queue.length;) {
        const here = queue.shift()!, on = this.beside(layout, level, here).filter(r => r !== came.get(here));
        if (on.length > 1 && nearer.has(here)) { part.add(here); }
        for (const r of on.filter(x => !came.has(x))) { came.set(r, here); queue.push(r); }
      }
    }
    return new Map([...part].map(r => [r, nearer.get(r)!]));
  }
  // Each room's next on the way down, by the fewest rooms between and the level's plain ways (nothing to be worked, no
  // gear wanted, never the longer way round), from the way down outward; none for the room it leaves from.
  static nearer(layout: DeepLayout, level: DeepLevel): Map<string, string> {
    const next = new Map<string, string>(), exit = DeepGates.gate(layout, level), queue = exit ? [exit] : [];
    for (let here = queue.shift(); here; here = queue.shift()) {
      for (const { id } of level.rooms) {
        if (id === exit || next.has(id) || !this.beside(layout, level, id, true).includes(here)) { continue; }
        next.set(id, here); queue.push(id);
      }
    }
    return next;
  }
  // The rooms of a level that a room's ways lead to, by any that can be gone by from it; plain, by those alone.
  private static beside(layout: DeepLayout, level: DeepLevel, at: string, plain = false): string[] {
    const ids = new Set(level.rooms.map(r => r.id));
    return [...new Set(layout.links.filter(l => ids.has(l.a) && ids.has(l.b)
      && !(plain && (l.needs ?? l.mechanism ?? l.round)))
      .flatMap(l => l.a === at ? [l.b] : l.b === at && !l.oneWay ? [l.a] : []))];
  }
  private static signs(layout: DeepLayout, level: MeantLevel, deeper: string): string[] {
    const exit = DeepGates.gate(layout, level);
    return [...this.partings(layout, level)].flatMap(([at, next]) => {
      const to = next === exit ? `{${next}} and the way down` : `{${next}}, the way to ${level.gate}`;
      return this.kyr('deeper', { at, next, sign: JSON.stringify(deeper.replace('{to}', to)) });
    });
  }
  private static kyr(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'deep told');
  }
}
