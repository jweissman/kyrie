import type { Frame } from '../src/creation/protocol';
import { Attending } from '../src/presentation/attending';
import type { Choice } from '../src/presentation/choice-list';
import { Attest, type Reach, type Witness } from '../src/presentation/attest';
import { Fold, type Leaf } from '../src/presentation/fold';
import type { Aspect, Promoted } from '../src/presentation/glance-types';
import { PlaceFacets } from '../src/presentation/place-facets';
import { MenuTree } from '../src/frame/menu-tree';
import { RailMarks } from '../src/frame/rail-marks';
import type { Pressed } from '../src/presentation/presses';

// Every surface of a frame that draws a mark, each marked row with the leaves its mark is the fold of (OR-10741): the
// place's rows on every page and its controls, the rows of each thing's and person's page, each lens's rows and the
// mark of the lens itself, the closed diamond, the ways, the places on the map, and each likeness. Read from the
// question the engine asks, as a client draws it, and nothing reckoned of a mark here.
export type Surface = 'page' | 'within' | 'lens row' | 'lens' | 'diamond' | 'way' | 'map' | 'likeness';
export interface Marked { surface: Surface; row: string; leaves: Leaf[] }
// One aspect a row is marked with: where the mark says it is kept, whether the company knows it or it is the Atlas's
// courtesy alone (GroundRules.courtesy, OR-10744), and the presses any one of which keeps it.
export interface Drawn { surface: Surface; row: string; aspect: Aspect; reach: Reach; by: 'known' | 'courtesy';
  presses: Pressed[] }
type Act = Pick<Promoted, 'choice' | 'command' | 'inside' | 'aspects' | 'subject'>;

export class AtlasSurfaces {
  private readonly commands = new Map<string, string>();
  private readonly acts: Act[];
  private constructor(private readonly frame: Frame) {
    const g = frame.leaf.glance;
    this.acts = [...g?.acts ?? [], ...Object.values(g?.lenses ?? {}).flatMap(l => l.promoted),
      ...g?.offer?.primary ?? [], ...g?.offer?.rest ?? []];
    const rows = Object.values(g?.lenses ?? {}).flatMap(l => [...l.rest, ...Object.values(l.leaves ?? {}).flat()]);
    for (const a of [...this.choices(), ...[...this.acts, ...rows].map(x => ({ id: x.choice, command: x.command }))]) {
      if (a.command && !this.commands.has(a.id)) { this.commands.set(a.id, a.command); }
    }
  }
  static of(frame: Frame): Drawn[] {
    const at = new AtlasSurfaces(frame);
    return at.marked().flatMap(m => at.drawn(m));
  }
  private choices(): Choice[] {
    const scene = this.frame.question?.resting?.scene;
    return scene ? Attending.all([...[...scene.subjects, ...scene.still ?? []].flatMap(s => s.choices), ...scene.near,
      ...scene.far, ...scene.you, ...this.frame.question?.resting?.around ?? []]) : [];
  }
  private marked(): Marked[] {
    const q = this.frame.question, marks = q?.marks, g = this.frame.leaf.glance;
    if (!q || !marks) { return []; }
    const lens = RailMarks.drawn(this.frame, 'things') ?? [], place = q.place?.marks ?? {};
    const rows = AtlasSurfaces.rows;
    return [...Array.from({ length: q.place?.page.of ?? 0 }, (_, page) =>
      rows('page', page ? MenuTree.question(this.frame, { kind: 'place', page }).place?.marks : place)).flat(),
    ...rows('within', marks.replies), ...Object.values(marks.lensed).flatMap(by => rows('lens row', by)),
    { surface: 'lens', row: 'things', leaves: lens },
    { surface: 'diamond', row: 'diamond', leaves: RailMarks.folded(RailMarks.of(this.frame))
      .flatMap(m => m.part === 'look' ? lens : m.leaves ?? []) },
    ...(q.ways ?? []).map(w => ({ surface: 'way' as const, row: w.c.id, leaves: w.marks.bears })),
    ...[...PlaceFacets.of(this.frame.screen, g)].map(([row, leaves]) => ({ surface: 'map' as const, row, leaves })),
    ...Object.keys(g?.likenesses ?? {}).map(who => ({ surface: 'likeness' as const, row: who,
      leaves: Fold.subject(g, who) }))];
  }
  private static rows(this: void, surface: Surface, by: Record<string, Leaf[]> | undefined): Marked[] {
    return Object.entries(by ?? {}).map(([row, leaves]) => ({ surface, row, leaves }));
  }
  private drawn({ surface, row, leaves }: Marked): Drawn[] {
    const aspects = [...new Set(leaves.flatMap(l => l.witnesses.flatMap(w => w.aspects)))];
    return aspects.flatMap(aspect => {
      const reach = Fold.reach(row, leaves, aspect);
      const bears = leaves.flatMap(l => l.witnesses).filter(w => w.aspects.includes(aspect));
      const presses = bears.flatMap(w => this.pressed(w, aspect));
      return reach ? [{ surface, row, aspect, reach, by: this.by(bears, aspect, presses),
        presses: [...new Map(presses.map(p => [p.leaf ?? p.command, p])).values()] }] : [];
    });
  }
  // By courtesy, where every ground of it is: its witnesses' own, and (a likeness's, a place's on the map) the acts'
  // they stand for.
  private by(bears: readonly Witness[], aspect: Aspect, presses: readonly Pressed[]): Drawn['by'] {
    const held = this.frame.leaf.glance?.grounds ?? {};
    const grounds = [...bears.flatMap(w => w.grounds ?? []), ...presses.flatMap(p => [p.label, p.command, p.leaf]
      .flatMap(id => (id && held[id]) || []))].filter(g => g.aspect === aspect);
    return grounds.length && grounds.every(g => g.courtesy) ? 'courtesy' : 'known';
  }
  // The acts a witness of an aspect stands for: an opener's, each act within it that bears it; a likeness's, each of
  // the acts with them that does; what is perceived along a way, the way's.
  private pressed(w: Witness, aspect: Aspect): Pressed[] {
    const reach = w.reach[aspect] ?? 'now', act = this.acts.find(a => a.choice === w.id);
    const at = { label: w.id, aspect, reach, ...w.legs ? { legs: w.legs } : {},
      ...act?.subject ? { subject: act.subject } : {} };
    if (w.id.startsWith('subject:')) { return this.about(w.id.slice('subject:'.length), aspect); }
    if (w.id.startsWith('sensed:')) {
      const to = w.id.slice('sensed:'.length), go = this.frame.question?.ways?.find(x => x.to === to)?.c.command;
      return go ? [{ ...at, command: go }] : [];
    }
    const inside = act?.inside?.filter(i => i.aspects.includes(aspect)) ?? [];
    if (inside.length) { return inside.map(i => ({ ...at, command: act!.command ?? i.command, leaf: i.command })); }
    // A way's id is a row's, and no command: one the page gives no command for (a door shut, the dark past it) cannot
    // be gone by now, and what is marked by it alone is unpressed (OR-10747).
    const named = /^travel:|\(/.test(w.id) || (w.id.includes('__') && !w.id.startsWith('exit:'));
    const command = this.commands.get(w.id) ?? (named ? w.id : undefined);
    return command ? [{ ...at, command }] : [];
  }
  private about(who: string, aspect: Aspect): Pressed[] {
    const g = this.frame.leaf.glance, replies = this.frame.question?.marks?.replies ?? {};
    const own = this.frame.question?.resting?.scene.subjects.find(s => s.id === who)?.choices ?? [];
    const said = Attending.all(own).flatMap(c => replies[c.id] ?? []).flatMap(l => l.witnesses);
    return [...this.acts.filter(a => a.subject === who).flatMap(a => Attest.witness(g, a.choice) ?? []), ...said]
      .filter(w => w.aspects.includes(aspect) && !w.id.startsWith('subject:')).flatMap(w => this.pressed(w, aspect));
  }
}
