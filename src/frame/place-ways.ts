import type { Choice } from '../presentation/choice-list';
import type { ExitRow, Screen } from '../presentation/screen-types';
import type { Aspect, Glance } from '../presentation/glance-types';
import type { Frame } from '../creation/protocol';
import { Attest, type Projected } from '../presentation/attest';
import { Fold, type Leaf } from '../presentation/fold';
import { Indicator } from '../presentation/indicator';
import { Signs } from '../presentation/signs';
import { MenuModel, type Menu } from './menu-model';

// A way: what goes by it (c), and the way's own choice where that is a group of its acts (a door to listen at); whether
// it goes where the aim followed names, or another aim held, and its place among the ways the aims name (see
// Glance.aimed: the aim followed's first).
export interface Way {
  c: Choice; way: Choice; exit?: ExitRow; whither: string; name: string; aim?: 'followed' | 'held'; rank?: number;
  group: string;
  // A quarter of the town as one way: what is in it (its places' names, and their ids), gone to by its heart.
  quarter?: string[]; holds?: string[];
}
// A way as the frame holds it (TB-09, the sixth review's first step: the engine's complete question): where it goes,
// whether that is somewhere with nothing new for now, the rows that go by it (its own going, or each of the company
// going first where it asks who does) and the rows that open it where it is shut, what is perceived off along it, and
// its marks: whether the aim's gold is on it, the leaves its row is the fold of (bears: its own step, with the aim's
// gold and whoever is perceived along it, and what it is led with), what it is led with alone (led), and what is
// perceived along it alone (perceived). Each client draws these and joins nothing: the page's Go…, its ways lens, its
// rail and its arrival notes had each worked them out from the glance (scripts/frame-marks.ts).
export interface WayNode extends Way {
  to: string; idle: boolean; goes: Choice[]; opens: Choice[];
  // What is perceived off along it, and its words where they are said unasked (Indicator.tells: a danger, someone).
  sensed?: { aspect: Aspect; far: number; said?: string };
  marks: { aimed: boolean; bears: Leaf[]; led: Leaf[]; perceived: Leaf[] };
}

// Every way from here, worked out once a frame by the engine (MenuTree.of) over the resting menu the page draws.
export class PlaceWays {
  static of(frame: Pick<Frame, 'screen' | 'leaf'>, menu: Menu): WayNode[] {
    const g = frame.leaf.glance, all = this.choices(menu), chosen = MenuModel.lead.bind(MenuModel, menu);
    const next = g?.acts.find(x => x.continues), step = next && (chosen(next.choice)?.id ?? next.choice);
    const idle = new Set(g?.idle ?? []);
    return this.ways(frame.screen, g, all).map(w => {
      const to = this.to(w), sensed = g?.sensed?.find(x => x.to === to || w.holds?.includes(x.to));
      return { ...w, to, idle: idle.has(to), goes: this.goings(w, all), opens: this.opens(w, all),
        ...sensed ? { sensed: { aspect: sensed.aspect, far: sensed.far,
          ...Indicator.tells(sensed.aspect) ? { said: Signs.sensed(sensed.aspect, sensed.far) } : {} } } : {},
        marks: this.marks(g, w, { step, chosen }) };
    });
  }
  // The choices that take the company somewhere from here: its ways, and the walks about its town.
  static choices(menu: Pick<Menu, 'scene' | 'around'>): Choice[] {
    const scene = menu.scene;
    return scene ? [...scene.near, ...scene.far, ...menu.around ?? []] : [];
  }
  // What a way bears, as witnesses the glance gave (Attest): the aim followed's way, gold (where it is the aim's next
  // step, or none is known: never on a way on while the step is here, nor while it is the way back, a row of its own);
  // else what it is led with, its gold the next step's alone; and whoever is perceived along it. As leaves (Fold): the
  // way's own step, with the aim's gold and whoever is perceived along it (kept toward it, Fold.step), and the leaves
  // of what it is led with.
  private static marks(g: Projected | undefined, w: Way,
    { step, chosen }: { step?: string; chosen: (id: string) => Choice | undefined }): WayNode['marks'] {
    const to = this.to(w), aimed = w.aim === 'followed' && (!step || step === w.c.id || step === w.way.id);
    const toward = aimed ? Attest.witness(g, w.c.id) ?? Attest.witness(g, w.way.id) : undefined;
    const ids = new Set([w.c.id, w.way.id]);
    const a = g?.acts?.find(x => ids.has(x.choice) || ids.has(chosen(x.choice)?.id ?? ''));
    const led = a ? Fold.of(g, chosen(a.choice), a.choice, false) : [];
    const own = Fold.step(toward?.id ?? w.c.id, [toward, Attest.sensed(g, to)]);
    return { aimed: !!toward, bears: [own, ...aimed ? [] : led], led,
      perceived: [Fold.step(w.c.id, [Attest.sensed(g, to)])] };
  }
  // How a way is gone by: by its own going; or, where it asks first who of the company goes first (the black water in
  // the drift to the garrison strongroom), by each of those, one row each, said whole by the engine ("… — risk the
  // black water — Wenna goes first": PB-29). Its one Go had opened them out of sight (the fresh playtest, 7 November).
  static goings(w: Pick<Way, 'c' | 'exit'>, all: readonly Choice[] = []): Choice[] {
    const c = w.c, to = this.to(w);
    if (!c.command && !c.disabled && c.children?.length) { return c.children; }
    const each = c.risk && c.does && !c.disabled
      ? all.filter(k => k.does === c.does && k.command && !k.disabled && k.targets?.includes(to)) : [];
    return each.length > 1 ? each : [c];
  }
  // A way shut that can be opened (a stone door's lock to set a shoulder to) goes with what opens it: the crypt's way
  // up had been greyed in Go… with its opening only under Look… (Mission 20's fourth round, F 115–118).
  static opens(w: Pick<Way, 'c' | 'exit'>, ways: readonly Choice[]): Choice[] {
    const commands = new Set((w.c.disabled ? w.exit?.acts ?? [] : []).map(a => a.command).filter(Boolean));
    if (!commands.size) { return []; }
    return this.every(ways).filter(c => !c.disabled && c.command && commands.has(c.command))
      .filter((c, i, cs) => cs.findIndex(x => x.command === c.command) === i);
  }
  private static every(cs: readonly Choice[]): Choice[] {
    return cs.flatMap(c => [c, ...this.every(c.children ?? [])]);
  }
  // Where a way goes: its exit's place, or the place a walk about the town goes to.
  static to(w: Pick<Way, 'c' | 'exit'>): string { return w.exit?.destination.id ?? w.c.id.replace(/^travel:/, ''); }
  static town(screen: Screen): string | undefined {
    return screen.path.find(p => ['settlement', 'site'].includes(p.kind))?.name;
  }
  // Every way from here: the doors and lanes off this place, the town's further places, and the ways out of it; never
  // a way to where the company stands (Go… had marked the place the player stood in as the one place to go).
  private static ways(screen: Screen, g: Glance | undefined, all: Choice[]): Way[] {
    const aimed = g?.aimed ?? [];
    const town = this.town(screen), ranked = g ? [...g.acts.map(a => a.choice), ...g.ways] : [];
    const near = town ? 'Close by' : 'From here', about = town ? `About ${town}` : 'Further';
    const out = town ? `Out of ${town}` : 'Out';
    const ways = this.open(screen, all, ranked).map(({ c: way, exit }) => {
      // A way with acts of its own (a door to listen at) is gone by the one of them that moves the company.
      const c = !way.command && !way.disabled ? way.children?.find(k => k.moves) ?? way : way;
      const whither = this.whither(exit);
      const group = ['Out', 'Away'].includes(whither) && !exit?.local ? out : exit ? near : about;
      const rank = aimed.findIndex(id => id === c.id || id === exit?.id || id.startsWith(`${exit?.id}/`));
      // Gold for the aim followed's ways alone: with none of its own from here (an aim out of the country, gone to by
      // the map), every way of every other aim held had been gilded as followed (the owner, 7 November).
      const aim = rank < 0 ? undefined : g?.following?.includes(aimed[rank]!) ? 'followed' as const : 'held' as const;
      return { c, way, exit, whither, group, name: exit?.destination.name ?? c.label.replace(/^To /, ''),
        ...aim ? { aim, rank } : {} };
    }).filter(w => this.to(w) !== screen.place.id);
    // By how they lie, and by name within each, to be found as in a gazetteer; a town with quarters by its parts.
    const parted = this.quartered(screen, this.distinct(ways), { near, about });
    const order = [near, ...parted.groups, about, out];
    return parted.ways.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group)
      || this.key(a).localeCompare(this.key(b)));
  }
  private static key(w: Way): string { return w.name.replace(/^(the|a|an) /i, '').toLowerCase(); }
  // The ways from here, each its way's own choice (not an act on it): every one, at once (the owner, 4 November
  // evening: no way a sheet away), those the glance ranks first leading.
  static open(screen: Screen, ways: Choice[], ranked: string[]): { c: Choice; exit?: ExitRow }[] {
    const rank = this.rank.bind(this, ranked);
    // Each way's own going: its choice, or the first of its acts where it has several (a locked door's "Go").
    const byExit = screen.exits.flatMap(exit => {
      const c = this.going(ways, exit.id);
      return c ? [{ c, exit }] : [];
    });
    const walks = ways.filter(c => c.id.startsWith('travel:')).map(c => ({ c, exit: undefined }));
    return [...byExit, ...walks].map((x, i) => ({ ...x, i })).sort((a, b) => rank(a.c) - rank(b.c) || a.i - b.i);
  }
  private static rank(ranked: string[], c: Choice): number {
    const i = ranked.findIndex(r => r === c.id || r.startsWith(`${c.id}/`));
    return i < 0 ? 99 : i;
  }
  static going(ways: Choice[], exit: string): Choice | undefined {
    return ways.find(w => w.id === exit || w.id.startsWith(`${exit}/`));
  }
  // Which way it goes, from here, by what the world says of it (its transition), never by its words.
  static whither(exit?: ExitRow): string {
    const t = exit?.transition;
    return t === 'ascend' ? 'Up' : t === 'descend' ? 'Down' : t === 'enter' ? 'Into' : t === 'leave' ? 'Out'
      : t === 'travel' ? 'Away' : t === 'level' ? 'On' : 'To';
  }
  // Ways of one name told apart by which way each goes (three ways out to the Woods of Draugtaure, from a bridge in the
  // open country, had been three rows alike: the evidence sessions of 7 November), else by the way each is.
  static distinct<W extends Way>(ways: W[]): W[] {
    const count = new Map<string, number>();
    for (const w of ways) { count.set(w.name, (count.get(w.name) ?? 0) + 1); }
    return ways.map(w => {
      if ((count.get(w.name) ?? 0) < 2) { return w; }
      const by = w.exit?.bearing ?? (w.exit?.way ? `by ${w.exit.way}` : undefined);
      return by ? { ...w, name: `${w.name}, ${by}` } : w;
    });
  }
  // The quarter of the town a way about it goes into, where it is one.
  private static quarter(quarters: NonNullable<Screen['quarters']>, at: { near: string; about: string }, w: Way) {
    return [at.near, at.about].includes(w.group) ? quarters.find(q => q.places.includes(this.to(w))) : undefined;
  }
  // A town set out by its quarters (the owner, 6 November: a town a player can learn, not a directory of its places):
  // the places of the quarter you are in, each; every other quarter as one way, to its heart, saying what is there.
  // Its places are close by when you are there.
  private static quartered(screen: Screen, ways: Way[], at: { near: string; about: string }):
    { ways: Way[]; groups: string[] } {
    const quarters = screen.quarters ?? [], mine = quarters.find(q => q.here);
    if (!quarters.length) { return { ways, groups: [] }; }
    const to = this.to.bind(this), of = this.quarter.bind(this, quarters, at);
    const own = mine ? `In ${mine.name}` : at.about, out: Way[] = [];
    // A place an aim names in another quarter is listed by its own name as well, among the town's further places: the
    // churchyard, in Karir's waterside, had been folded into the quarter's one row, gone by to the waterside, and
    // nowhere on the sheet named or marked (the fresh playtest of 7 November).
    // So is one any aim held names, led to or not: the old quarry pit, given with its key and its job, had been folded
    // into the edge of town until its aim was followed from the Notes (Mission 20's fourth round, F 43).
    const aimed = new Set((screen.aims ?? []).flatMap(a => a.places ?? []));
    const named = new Set(ways.filter(w => (w.aim || aimed.has(to(w))) && of(w) && !of(w)!.here
      && to(w) !== of(w)!.heart).map(w => w.c.id));
    const done = new Set<string>();
    for (const w of ways) {
      const q = of(w);
      if (!q || q.here) { out.push(q ? { ...w, group: own } : w); continue; }
      if (named.has(w.c.id)) { out.push({ ...w, group: at.about }); }
      if (done.has(q.id)) { continue; }
      done.add(q.id);
      // The quarter is gone to by the way to its heart, its own open place, and by nothing else (the owner's play of 7
      // November: "the market" had been gone to by the first of its places, a shop's door). Where no way here goes to
      // its heart, its places are listed by their own names. A way that is an aimed place's is not drawn again under
      // the quarter's name (the trapdoor up from the corn-store cellar had been two rows, one way drawn twice).
      const held = ways.filter(x => of(x) === q), heart = held.find(x => to(x) === q.heart);
      if (!heart) { out.push(...held.filter(x => !named.has(x.c.id)).map(x => ({ ...x, group: at.about }))); continue; }
      out.push({ ...heart, name: q.name, group: at.about, quarter: held.map(x => x.name), holds: held.map(to) });
    }
    return { ways: out, groups: mine ? [own] : [] };
  }
}
