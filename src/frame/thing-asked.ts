import type { Choice } from '../presentation/choice-list';
import type { Frame } from '../creation/protocol';
import { Attending } from '../presentation/attending';
import { Doable } from '../presentation/doable';
import { ThingTitle } from '../presentation/thing-title';
import type { MenuNode } from './menu-tree';

type At = Pick<Frame, 'screen'> & { leaf: Pick<Frame['leaf'], 'glance'> };
type Scened = Pick<MenuNode, 'scene'>;
// A thing at hand as a row of any menu: the one act it holds, done at one press; or, where it holds more, the
// engine's focus on it (focus:ask, the session's own, no time), which asks its acts in place of the four in the one
// frame (OR-8669). Worked out once here for the place's question, on whichever of its pages the thing stands, and for
// the lenses', so that no client opens a page of its own for one (OR-8049, DR-389; the owner, 28 December: "certainly
// collecting coins shouldn't require a separate investigation page").
export class ThingAsked {
  // A thing's look (Attending's opener).
  static readonly look = /#look$/;
  // Whether a row asks a focus in place of the four (focus:ask: a riddle's words, a thing's acts), which a client
  // performs as the engine's, never a page of its own (the engine reads its own ids: OR-5200).
  static asks(c: Choice): boolean { return !!c.command?.startsWith('focus:ask:'); }
  // Whether these are the acts of a box: something can be put in it, or on it (BoxRow).
  static box(acts: readonly Choice[]): boolean { return acts.some(k => k.does === 'put_in'); }
  // The row that asks a thing's acts.
  static looked(c: Choice): Choice {
    const row = { ...c, command: `focus:ask:${c.id}` };
    delete row.children;
    return row;
  }
  // What asks by this id: a thing's look, a way's riddle; and an animal's or a creature's, whose acts are rows of the
  // scene and which only its likeness looks at.
  static opener(menu: Scened, id: string): Choice | undefined {
    const scene = menu.scene, x = scene.subjects.find(s => `${s.id}#look` === id);
    if (x?.choices.length && ['animal', 'creature'].includes(x.kind)) {
      return { id, label: `Look at ${x.name}`, tone: 'thing', children: x.choices };
    }
    const tops = [...scene.subjects.flatMap(x => x.choices), ...scene.near, ...scene.far, ...scene.you];
    return Attending.all(tops)
      .find(c => c.id === id && (c.focus || this.look.test(c.id)) && c.children?.length);
  }
  // A choice of a client's own menu as it is done: a thing's look drawn there with no command (a row of the resting
  // menu pressed by its keys: the hole's standard on its contact sheet, OR-8669) is the question's row for it.
  static pressed(frame: At & { question?: { resting?: Scened } }, c: Choice): Choice {
    const menu = frame.question?.resting;
    return menu && !c.command && this.look.test(c.id) ? this.row(frame, menu, c) : c;
  }
  // What is done to a thing of several acts, each act a row of the scene in its words standing alone (OR-11130; the
  // owner, 24 December: "it should all just be options on the one screen"), the one it is led for first, then the
  // scene's order, a bare closer look last. None for what holds one act (row), a riddle, whose words are asked under
  // what it reads out (Choice.focus), or anything but a thing's look. Of a box, only the act it is led for, the others
  // behind its look; and that no putting of a thing in it, but for the aim's gold.
  static acts(frame: At, menu: Scened, c: Choice, command?: string): Choice[] {
    const g = frame.leaf.glance;
    if (c.command || c.focus || !g || !this.look.test(c.id)) { return []; }
    const kids = c.children ?? this.opener(menu, c.id)?.children ?? [];
    const all = Attending.all(kids).filter(k => k.command && !k.children?.length);
    const row = Doable.one(g, frame.screen, c.id, command), box = this.box(all);
    if (row.only && !box) { return []; }
    const thing = menu.scene.subjects.find(x => x.choices.some(k => k.id === c.id))?.name;
    const led = [row.for, command].find(x => all.some(k => k.command === x));
    const first = all.filter(k => k.command === led && (!box || k.does !== 'put_in' || this.aimed(g, k)));
    const others = box ? [] : all.filter(k => k.command !== led);
    return [...first, ...others.filter(k => k.does !== 'look_closely'), ...others.filter(k => k.does === 'look_closely')]
      .map(k => ({ ...k, label: thing ? ThingTitle.of(thing, k.alone ?? k.label) : k.alone ?? k.label }));
  }
  // Whether the aim goes on by an act of a thing here.
  private static aimed(g: NonNullable<At['leaf']['glance']>, k: Choice): boolean {
    return g.acts.some(a => a.aspects.includes('undertaking')
      && [a.command, a.for, ...(a.inside ?? []).map(i => i.command)].includes(k.command));
  }
  // What the scene draws for a row of it: each act of a thing of several, else the one row (row); a box's look, after
  // the act the place leads it for, where it leads it for one.
  static rows(frame: At, menu: Scened, c: Choice, command?: string): Choice[] {
    const row = this.row(frame, menu, c, command);
    if (this.asks(row) && this.box(Attending.all(c.children ?? this.opener(menu, c.id)?.children ?? []))) {
      return [...command ? this.acts(frame, menu, c, command) : [], row];
    }
    const acts = this.acts(frame, menu, c, command);
    return acts.length ? acts : [row];
  }
  // A row of the scene as it is offered (command: the act the glance leads it for, where it leads it). A thing at hand
  // that holds one act is that act, in its words and by its command, as the page draws it (Doable's only: "Lead the
  // horse while he heaves", never "the cart" with the act a press under it), so that every client reading the question
  // says and does it alike (OR-2080). It keeps the thing's id, which its marks and depths are by.
  static row(frame: At, menu: Scened, c: Choice, command?: string): Choice {
    const g = frame.leaf.glance, kids = c.children ?? Attending.all(menu.scene.subjects.flatMap(s => s.choices))
      .find(k => k.id === c.id)?.children;
    if (c.command || c.focus || !kids?.length || !g) { return c; }
    if (this.look.test(c.id) && this.box(Attending.all(kids))) { return this.looked(c); }
    const row = Doable.one(g, frame.screen, c.id, command);
    const kid = row.only && row.does ? Attending.all(kids).find(k => k.command === row.does && !k.children?.length)
      : undefined;
    if (!kid) { return this.look.test(c.id) ? this.looked(c) : c; }
    // And what that act asks before it is done (Grave.asks), so that the question finds it armed when chosen once
    // (ArmedRow) and no client does it at one press (OR-8715: the statue's Break, pressed in the lens, armed again and
    // again, never said nor done).
    // And the spell cast for it, said beside it (Choice.cast).
    const { grave, risk, about, marks, cast, note, emblem } = kid;
    // In the engine's words for it standing alone (Doable's: "Collect a silver penny for Sibyl", as the page says it),
    // never the act's bare word under its thing ("Take": the census's rest phantoms, OR-8098).
    const thing = { ...c, drawnAs: kid.id, label: row.called ?? row.label ?? kid.label, command: kid.command!,
      ...cast ? { cast, ...note ? { note } : {}, ...emblem ? { emblem } : {} } : {},
      ...grave ? { grave } : {}, ...risk ? { risk } : {}, ...about ? { about } : {},
      ...marks?.length ? { marks } : {} };
    delete thing.children;
    return thing;
  }
}
