import text from '../../../data/generation/deep/shortcuts.kyrt' with { type: 'text' };
import type { DeepLayout, DeepLevel, DeepLink, DeepRoom } from './deep-layout';
import type { DeepShortcut } from './deep-purposes';
import { KyrTemplates } from '../kyr-template';

type ShortWay = Pick<DeepLink, 'id' | 'a' | 'b' | 'kind' | 'minutes'>;
// A delver's way down to a depth already reached (the cold play of 25 November, D1: out of a deep site was one move
// from anywhere, and in was every cleared room again, eight to eleven moves a trip, so that a fifth expedition was
// mostly walking). Each level below the first has one, made by the company from below, where it first comes down to
// that level: a rope left hanging in an old shaft, a cage hooked to a winding wheel set working, a bar drawn from a
// door on its far side. Until it is made it is a thing there to be worked, at what it costs (a rope bought in town,
// oil for the gear); once made it stays made, and from then on the way in offers it as a way of its own, straight
// down to that level in one act. A place in the world and an act in the menu, within the site: no map click.
export class DeepShortcuts {
  static readonly q = JSON.stringify;
  static readonly template = KyrTemplates.parse(text);
  static lines(layout: DeepLayout, shortcuts: readonly DeepShortcut[]): string[] {
    return shortcuts.flatMap(s => this.one(layout, s, shortcuts));
  }
  // The ways the shortcuts make, each from where it is gone down from to the room it serves (test/small/depth-steps).
  static ways(layout: DeepLayout, shortcuts: readonly DeepShortcut[]): ShortWay[] {
    return shortcuts.flatMap(s => this.way(layout, s, shortcuts) ?? []);
  }
  // Down one level at a time, as every way below ground goes (OR-9201; the owner, 21 December: "we shouldn't be able
  // to jump from level 1 to level 4"): from the room the level above's own shortcut serves, where it has one, else from
  // where a way between the two goes down, else where that level is first come to; never from the way in straight down
  // past the levels between. The way from the
  // top to a level made sure is walked in one act all the same, by its legs (Descents).
  private static way(layout: DeepLayout, s: DeepShortcut, all: readonly DeepShortcut[]):
    ShortWay | undefined {
    const room = this.room(layout, s), level = room && layout.levels.find(l => l.rooms.includes(room));
    const above = level && layout.levels.find(l => l.index === level.index - 1);
    const chained = above && all.map(o => this.room(layout, o)).find(r => !!r && above.rooms.includes(r));
    const from = chained ?? (above && level && this.head(layout, above, level)) ?? above?.rooms[0];
    return room && from ? { id: `${room.id}_short_way`, a: from.id, b: room.id, kind: s.kind, minutes: s.minutes }
      : undefined;
  }
  // The room of the level above that a way between the two goes down from (the mine's shaft head): the shortcut hangs
  // beside it, so that the level above is crossed as before to come to it.
  private static head(layout: DeepLayout, above: DeepLevel, level: DeepLevel): DeepRoom | undefined {
    const ids = new Set(level.rooms.map(r => r.id));
    const link = layout.links.find(l => l.between && ((ids.has(l.b) && above.rooms.some(r => r.id === l.a))
      || (ids.has(l.a) && above.rooms.some(r => r.id === l.b))));
    return link && above.rooms.find(r => r.id === link.a || r.id === link.b);
  }
  private static room(layout: DeepLayout, s: DeepShortcut): DeepRoom | undefined {
    const level = layout.levels.find(l => l.id === `${layout.site}_${s.level}`);
    return level?.index ? level.rooms.find(r => r.role === s.at) : undefined;
  }
  // The room it serves (the level's room of that role), and the gear that must be working first, if any: the way
  // into that room worked by a winch (the mine's cage on its winding wheel).
  private static one(layout: DeepLayout, s: DeepShortcut, all: readonly DeepShortcut[]): string[] {
    const way = this.way(layout, s, all), room = way && layout.levels.flatMap(l => l.rooms).find(r => r.id === way.b);
    if (!way || !room) { return []; }
    const q = this.q, id = `${room.id}_short`, known = `${id}_known`;
    const gear = s.geared ? layout.links.find(l => l.between && l.b === room.id && l.mechanism === 'winch') : undefined;
    const needs = [s.needs ? ` needing ${s.needs}` : '', s.consumes ? ` consuming ${s.consumes}` : '',
      gear ? ` when state(${gear.id}_wheel, turning)${s.geared ? ` ${q(s.geared)}` : ''}` : ''].join('');
    return KyrTemplates.group(this.template, 'shortcut', { id, known, room: room.id, site: layout.site, told: s.told,
      thing: s.thing, unmade: s.unmade, made: s.made, make: s.make, way: s.way, kind: s.kind, from: way.a,
      minutes: String(s.minutes), needs }, 'deep shortcuts');
  }
}
