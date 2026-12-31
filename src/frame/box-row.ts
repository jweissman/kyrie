import type { Choice } from '../presentation/choice-list';
import type { Frame } from '../creation/protocol';
import { Attending } from '../presentation/attending';
import type { MenuNode } from './menu-tree';
import { PlaceMarks } from './place-marks';
import { ThingAsked } from './thing-asked';

type At = Pick<Frame, 'screen' | 'leaf'>;
// A box of a room, open (a pack, a casket, a shelf: whatever can have something put in or on it), is one row of it, its
// look, which asks in place of the four to give and take (OR-13261): each thing to be taken out of it, whatever else is
// done to it, and by one row more, where there are several, each thing carried that could be left there. A rotted pack
// had been eight rows of its room, five of them "Put a shovel in a rotted pack" and the like, and the room nine pages.
// Only a find in it with a mark of its own, or one the place leads with, has its row in the room (OR-11202), and that
// one alone: never behind the box as well.
export class BoxRow {
  static readonly leave = '#put';
  // What asks by this id: a box's look, or what to leave in it; nothing for any other thing.
  static opener(frame: At, menu: MenuNode, id: string): Choice | undefined {
    const from = this.within(id), look = ThingAsked.opener(menu, from ?? id), acts = this.acts(look);
    if (!look || !ThingAsked.box(acts)) { return undefined; }
    const puts = acts.filter(k => k.does === 'put_in').map(k => (k.alone ? { ...k, label: k.alone } : k));
    if (from) { return { ...this.asks(from), focus: 'What do you leave here?', children: puts }; }
    return { ...look, children: [...this.takes(frame, menu, id), ...acts.filter(k => k.does !== 'put_in'),
      ...puts.length < 2 ? puts : [this.asks(id)]] };
  }
  // All that a box's look comes to, what may be left in it too; none for any other thing.
  static all(frame: At, menu: MenuNode, look: string): Choice[] | undefined {
    const [box, put] = [look, look.replace(ThingAsked.look, this.leave)].map(id => this.opener(frame, menu, id));
    return box && [...box.children ?? [], ...put?.children ?? []];
  }
  // The look that a box's leaving is asked from, and goes back to.
  static within(id: string): string | undefined {
    return id.endsWith(this.leave) ? `${id.slice(0, -this.leave.length)}#look` : undefined;
  }
  // The looks of the things in a box here that have no row of their own in the room: they are behind the box's.
  static stowed(frame: At, menu: MenuNode): Set<string> {
    const { subjects } = menu.scene, primary = frame.leaf.glance?.offer?.primary ?? [];
    const boxes = new Set(subjects.filter(x => ThingAsked.box(this.acts(x))).map(x => x.id));
    const led = new Set(primary.flatMap(o => [o.choice, o.command ?? '']));
    return new Set(subjects.flatMap(x => {
      const acts = this.acts(x), look: Choice = { id: `${x.id}#look`, label: x.name, tone: 'thing' };
      const own = led.has(look.id) || acts.some(k => led.has(k.id) || led.has(k.command!))
        || (PlaceMarks.of(menu, [look])[look.id] ?? []).some(l => l.witnesses.some(w => w.aspects.length > 0));
      return !own && acts.some(k => k.does === 'take_out' && boxes.has(k.binds?.box ?? '')) ? [look.id] : [];
    }));
  }
  private static takes(frame: At, menu: MenuNode, box: string): Choice[] {
    const stowed = this.stowed(frame, menu);
    return menu.scene.subjects.filter(x => stowed.has(`${x.id}#look`)
      && this.acts(x).some(k => k.does === 'take_out' && `${k.binds?.box}#look` === box))
      .flatMap(x => x.choices).flatMap(c => ThingAsked.rows(frame, menu, c));
  }
  private static asks(look: string): Choice {
    const id = look.replace(ThingAsked.look, this.leave);
    return { id, label: 'Leave something here…', tone: 'thing', command: `focus:ask:${id}` };
  }
  private static acts(of: { choices?: Choice[]; children?: Choice[] } | undefined): Choice[] {
    return Attending.all(of?.children ?? of?.choices ?? []).filter(k => k.command && !k.children?.length);
  }
}
