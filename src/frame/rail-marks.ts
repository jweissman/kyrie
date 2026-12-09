import type { Screen } from '../presentation/screen-types';
import type { Glance } from '../presentation/glance-types';
import type { Question } from './talk-question';
import type { Choice } from '../presentation/choice-list';
import type { Leaf } from '../presentation/fold';
import type { RailLens } from '../presentation/glance-types';
import { SceneModel } from '../presentation/scene';
import { Surfaces } from '../presentation/surfaces';
import { Typography } from '../presentation/typography';

// What a mark on the rail is: a lens (a way of looking at the scene: who is here, what is at hand, the time, a closer
// look, the company itself), a tool (the compass, the map, the book), or a way (the way back).
export type RailKind = 'lens' | 'tool' | 'way';
export type RailPart = 'back' | Exclude<RailLens, 'go'> | 'person' | 'compass' | 'map' | 'book' | 'keep';
// One mark: what it is and its words; its picture (a glyph's id); on: shown now (the person lens's page); act: the
// engine's act it takes, where it is one (the way back, the person lens); leaves: what its pip is the fold of, where
// the engine holds them (the act's marks); view: the page it opens (the book, the keep).
export interface RailMark { part: RailPart; kind: RailKind; label: string; glyph: string; on?: true; act?: Choice;
  leaves?: Leaf[]; view?: 'company' | 'journal' }
// The rail as every client draws it (OR-8296; the owner, 12 December: "the Rail is a _mess_ now … The 'inner sense'
// yin yang lens isn't treated like a lens. We seem to have lost the diamond that was supposed to gather up the
// lenses"): one list, in its order, the way back first, then the lenses, then the tools. gathered: the lenses folded
// behind the diamond (OR-1084), wherever two or more are offered; one lens stands alone, unfolded.
export interface RailList { marks: RailMark[]; gathered: boolean }
// A mark as a client given commands lists it (RailMarks.listed).
export interface Railed { part: RailPart; kind: RailKind; label: string; on?: true; command?: string }
// What a rail is read from: the screen, the glance, the question.
export interface Framed { screen: Screen; leaf: { glance?: Glance }; question?: Question }

export class RailMarks {
  // Each lens's mark: its picture and its words.
  private static readonly lensed: Record<Exclude<RailLens, 'go'>, { glyph: string; label: string }> = {
    talk: { glyph: 'someone', label: 'Talk: who is here' }, look: { glyph: 'look_about', label: 'Look' },
    wait: { glyph: 'wait', label: 'Wait' }, search: { glyph: 'search', label: 'Search: look closely' } };
  // The rail of a frame: from the engine's rail hint (Glance.rail), what the company has earned (Screen.surfaces) and
  // the place's question (its way back and its person lens). onMap: the map is open over the scene (the page's), its
  // mark then the way back to where the company is, and the place's own marks put away.
  static of(frame: Framed | undefined, at: { onMap?: boolean } = {}): RailList {
    if (!frame) { return { marks: [], gathered: false }; }
    const rail = frame.leaf.glance?.rail, place = at.onMap ? undefined : frame.question?.place;
    const marks: RailMark[] = [];
    const back = place?.back;
    if (back?.command) {
      marks.push({ part: 'back', kind: 'way', label: back.note ? `${back.label}: ${back.note}` : back.label,
        glyph: 'back', act: back, leaves: place!.marks[back.id] ?? [] });
    }
    if (!at.onMap) { marks.push(...RailMarks.lenses(frame)); }
    const self = place?.self;
    if (self) {
      marks.push({ part: 'person', kind: 'lens', label: self.on ? `${self.label}: back to the place` : self.label,
        glyph: self.emblem, act: self, leaves: self.on ? [] : place!.marks[self.id] ?? [],
        ...self.on ? { on: true } : {} });
    }
    if (!at.onMap && Surfaces.tool(rail, 'compass')) {
      marks.push({ part: 'compass', kind: 'tool', label: 'The compass', glyph: 'the_compass' });
    }
    if (at.onMap || (Surfaces.has(frame.screen, 'the_map') && !frame.leaf.glance?.enclosed)) {
      marks.push({ part: 'map', kind: 'tool', label: at.onMap ? 'The map: back to where you are' : 'The map',
        glyph: 'the_map', ...at.onMap ? { on: true } : {} });
    }
    if (Surfaces.tool(rail, 'book')) {
      const keep = rail?.keep ?? Surfaces.keep;
      marks.push(Surfaces.has(frame.screen, 'the_journal')
        ? { part: 'book', kind: 'tool', label: 'Your book', glyph: 'the_book', view: 'journal' }
        : { part: 'keep', kind: 'tool', label: keep.label, glyph: 'the_book', view: keep.view });
    }
    return { marks, gathered: marks.filter(m => m.kind === 'lens').length >= 2 };
  }
  // The lenses the rail offers here: each had (or every one, with no hint), talk only with someone here to see.
  private static lenses(frame: Framed): RailMark[] {
    const rail = frame.leaf.glance?.rail;
    const parts = (['talk', 'look', 'wait', 'search'] as const).filter(l => Surfaces.lens(rail, l));
    const present = parts.includes('talk') && SceneModel.build(frame.screen).subjects
      .some(x => ['companion', 'person', 'animal', 'creature'].includes(x.kind));
    return parts.filter(l => l !== 'talk' || present)
      .map(part => ({ part, kind: 'lens' as const, ...RailMarks.lensed[part] }));
  }
  // The lenses of a rail, in its order.
  static folded(list: RailList): RailMark[] { return list.marks.filter(m => m.kind === 'lens'); }
  // The rail as a client given commands lists it (the runner's turn), where it holds a mark: each by its part, kind
  // and words, whether it is on, and the command of the engine's act it takes (the way back, the person lens).
  static listed(frame: Framed): { rail?: Railed[] } {
    const rail = RailMarks.of(frame).marks.map(m => ({ part: m.part, kind: m.kind, label: Typography.plain(m.label),
      ...m.on ? { on: true as const } : {}, ...m.act?.command ? { command: m.act.command } : {} }));
    return rail.length ? { rail } : {};
  }
}
