import type { Screen } from '../presentation/screen-types';
import type { Glance } from '../presentation/glance-types';
import type { Question } from './talk-question';
import type { Choice } from '../presentation/choice-list';
import type { Leaf } from '../presentation/fold';
import type { Lens, RailLens } from '../presentation/glance-types';
import { Fold } from '../presentation/fold';
import { LensDrawn } from './lens-drawn';
import { MenuTree } from './menu-tree';
import { SceneModel } from '../presentation/scene';
import { Surfaces } from '../presentation/surfaces';
import { Typography } from '../presentation/typography';
import { PlaceQuestion } from './place-question';

// What a mark on the rail is: a lens (a way of looking at the scene: who is here, what is at hand, the time, a closer
// look), or a tool (the compass, the map). The book and Yourself are the party's aside's (RailMarks.asided; OR-9217,
// DR-382: "which leaves only diamond for lenses and nav utils"). Never a way: the way back is the last of the
// menu's rows (OR-8724; the owner, 18 December: "There should be no 'back' icon in the rail").
export type RailKind = 'lens' | 'tool';
export type RailPart = Exclude<RailLens, 'go'> | 'person' | 'compass' | 'map' | 'book' | 'keep';
// One mark: what it is and its words; its picture (a glyph's id); on: shown now (the person lens's page); act: the
// engine's act it takes, where it is one (the person lens); leaves: what its pip is the fold of, where
// the engine holds them (the act's marks); view: the page it opens (the book, the keep). covers: the kind of thing it
// marks, in a word or two ("people", "places"), said on a hover and beside its key (OR-8537; the owner, 13 December).
export interface RailMark { part: RailPart; kind: RailKind; label: string; glyph: string; covers: string; on?: true;
  act?: Choice; leaves?: Leaf[]; view?: 'hero' | 'journal' }
// A mark before its kind is said (RailMarks.covered).
type Bare = Omit<RailMark, 'covers'>;
// The rail as every client draws it (OR-8296; the owner, 12 December: "the Rail is a _mess_ now … We seem to have lost
// the diamond that was supposed to gather up the lenses"): one list, in its order, the lenses, then the tools.
// gathered: the lenses folded behind the diamond (OR-1084), wherever two or more are offered; one lens stands alone,
// unfolded.
export interface RailList { marks: RailMark[]; gathered: boolean }
// A mark as a client given commands lists it (RailMarks.listed).
export interface Railed { part: RailPart; kind: RailKind; label: string; covers: string; on?: true; command?: string }
// What a rail is read from: the screen, the glance, the question.
export interface Framed { screen: Screen; leaf: { glance?: Glance }; question?: Question }

export class RailMarks {
  // Each lens's mark: its picture and its words.
  private static readonly lensed: Record<Exclude<RailLens, 'go'>, { glyph: string; label: string }> = {
    talk: { glyph: 'someone', label: 'Talk: who is here' }, look: { glyph: 'look_about', label: 'Look' },
    wait: { glyph: 'wait', label: 'Wait' }, search: { glyph: 'search', label: 'Search: look closely' } };
  // The kind of thing each mark marks, one table for every client (OR-8537).
  private static readonly covered: Record<RailPart, string> = { talk: 'people here', look: 'things here',
    wait: 'time and rest', search: 'a closer look', person: 'your own acts', compass: 'places and the ways to them',
    map: 'the country', book: 'your notes and the story so far', keep: 'what you carry, your aims and a save' };
  // The rail of a frame: from the engine's rail hint (Glance.rail) and what the company has earned (Screen.surfaces).
  // onMap: the map is open over the
  // scene (the page's), its mark then the way back to where the company is, and the place's own marks put away.
  // open: the lens a client holds open over the scene (the page's Talk, Look, Wait or the compass's places), which
  // takes no time and changes no world: one lens is on at a time (OR-9216; the owner, 21 December: "multiple lenses
  // can be selected at once"), the one open over the scene, said by the client that draws it, else the one the session
  // holds (OR-8539).
  static of(frame: Framed | undefined, at: { onMap?: boolean; open?: RailLens } = {}): RailList {
    if (!frame) { return { marks: [], gathered: false }; }
    const marks = RailMarks.standing(frame, at).map(RailMarks.covering);
    return { marks, gathered: marks.filter(m => m.kind === 'lens').length >= 2 };
  }
  private static covering(this: void, m: Bare): RailMark { return { ...m, covers: RailMarks.covered[m.part] }; }
  // Its marks as they stand here, in order.
  private static standing(frame: Framed, at: { onMap?: boolean; open?: RailLens }): Bare[] {
    const rail = frame.leaf.glance?.rail, chosen = 'open' in at ? at.open : RailMarks.held(frame);
    const marks: Bare[] = [], open = at.onMap ? undefined : chosen;
    if (!at.onMap) {
      marks.push(...RailMarks.lenses(frame).map(m => m.part === open ? { ...m, on: true as const } : m));
    }
    if (!at.onMap && Surfaces.tool(rail, 'compass')) {
      marks.push({ part: 'compass', kind: 'tool', label: 'The compass', glyph: 'the_compass',
        ...open === 'go' ? { on: true as const } : {} });
    }
    if (at.onMap || (Surfaces.has(frame.screen, 'the_map') && !frame.leaf.glance?.enclosed)) {
      marks.push({ part: 'map', kind: 'tool', label: at.onMap ? 'The map: back to where you are' : 'The map',
        glyph: 'the_map', ...at.onMap ? { on: true } : {} });
    }
    return marks;
  }
  // The lens the session holds, where the place offers it.
  private static held(frame: Framed): RailLens | undefined {
    const held = frame.question?.lens;
    return held && frame.leaf.glance?.lenses?.[held] ? Surfaces.railed[held] : undefined;
  }
  // What was a misfit on the rail and stands in the party's aside instead (OR-9217; the owner, 21 December: the book
  // and Yourself): the person lens where the place's question gives one, by its own constant glyph (OR-8724), and the
  // book, at the notes where the journal is earned, else at the character's own page (Rail.keep, OR-1685). open: the
  // lens a client holds open over the scene, or the session's, under which the person lens is not the one on.
  static asided(frame: Framed | undefined, open?: RailLens): RailMark[] {
    if (!frame) { return []; }
    const rail = frame.leaf.glance?.rail, place = frame.question?.place, self = place?.self;
    const on = !!self?.on && !(open ?? RailMarks.held(frame));
    const keep = rail?.keep ?? Surfaces.keep;
    const held: Bare[] = [...!Surfaces.tool(rail, 'book') ? [] : [Surfaces.has(frame.screen, 'the_journal')
      ? { part: 'book', kind: 'tool', label: 'Your book', glyph: 'the_book', view: 'journal' } as const
      : { part: 'keep', kind: 'tool', label: keep.label, glyph: 'the_book', view: keep.view } as const],
    ...self ? [{ part: 'person', kind: 'lens', label: on ? `${self.label}: back to the place` : self.label,
      glyph: PlaceQuestion.glyph, act: self, leaves: self.on ? [] : place!.marks[self.id] ?? [],
      ...on ? { on: true as const } : {} } as const] : []];
    return held.map(RailMarks.covering);
  }
  // The lenses the rail offers here: each had (or every one, with no hint), talk only with someone here to see.
  private static lenses(frame: Framed): Bare[] {
    const rail = frame.leaf.glance?.rail;
    const parts = (['talk', 'look', 'wait', 'search'] as const).filter(l => Surfaces.lens(rail, l));
    const present = parts.includes('talk') && SceneModel.build(frame.screen).subjects
      .some(x => ['companion', 'person', 'animal', 'creature'].includes(x.kind));
    return parts.filter(l => l !== 'talk' || present)
      .map(part => ({ part, kind: 'lens' as const, ...RailMarks.lensed[part] }));
  }
  // The witnesses of a lens's rows as it draws them over the resting menu, every opener open (LensRows.marks), but
  // those the place's question draws already: a lens's mark says what opening it shows, never a row in view (the
  // careful reader's seventh run, P35: Look was gold for "Bank the fire", the first of the four over it, and opened on
  // nothing new; OR-10305).
  static drawn(frame: Framed, lens: Lens): Leaf[] | undefined {
    const lensed = frame.leaf.glance?.lenses?.[lens], resting = frame.question?.resting;
    const marks = frame.question?.marks?.lensed[lens];
    if (!lensed || !resting || !marks) { return undefined; }
    const at = { ...frame.leaf.glance ? { glance: frame.leaf.glance } : {}, screen: frame.screen,
      menu: MenuTree.opened(resting, []) };
    const shown = RailMarks.shown(frame);
    return LensDrawn.of(at, lens, lensed).all.filter(a => !shown.has(a.choice)).flatMap(a => marks[a.choice] ?? []);
  }
  // The rows the place's question draws now: the four on its first page, every row on a page after it.
  static shown(frame: Framed): Set<string> {
    const place = frame.question?.place;
    if (!place) { return new Set(); }
    return new Set((place.page.at > 0 ? place.rows : place.rows.slice(0, place.promoted)).map(r => r.id));
  }
  // The diamond as every client draws it (OR-1084's ruling; OR-9215, the owner, 21 December: "Diamond doesn't inherit
  // the colors of the lens pips it encloses"): filled with the pips of the lenses folded behind it, each lens's pip as
  // its own mark draws it, in the one precedence, and nothing else; someone who might join an icon among them, never a
  // colour. Look's pip is the fold of the witnesses of the rows the things lens draws (drawn); no other lens bears one
  // (Talk's none: CN-07; Wait and the glass none). Worked out only where a client draws the diamond, never in listing
  // the rail. The aim's gold only where the way is shown (gilded).
  static diamond(frame: Framed, list: RailList, gilded: boolean):
    { tones: string[]; words: string[]; companion: boolean } {
    const pips = RailMarks.folded(list).flatMap(m => Fold.mark((m.part === 'look' ? RailMarks.drawn(frame, 'things')
      : m.leaves) ?? [], gilded) ?? []);
    return { tones: [...new Set(pips.flatMap(p => p.tone ?? []))],
      words: [...new Set(pips.flatMap(p => p.words || []))], companion: pips.some(p => !!p.companion) };
  }
  // What a hover over a mark says: its name, and the kind of thing it marks (OR-8537).
  static hover(m: RailMark): string { return `${m.label.split(':')[0]}: ${m.covers}`; }
  // The lenses of a rail, in its order.
  static folded(list: RailList): RailMark[] { return list.marks.filter(m => m.kind === 'lens'); }
  // The one mark on, of the lenses and the compass that opens the places lens (the map's own is the way back from it).
  static on(list: RailList): RailPart | undefined { return list.marks.find(m => m.on && m.part !== 'map')?.part; }
  // The rail as a client given commands lists it (the runner's turn), where it holds a mark: each by its part, kind
  // and words, whether it is on, and the command of the engine's act it takes; and so what the aside holds.
  static listed(frame: Framed): { rail?: Railed[]; aside?: Railed[] } {
    const rail = RailMarks.of(frame).marks.map(RailMarks.said), aside = RailMarks.asided(frame).map(RailMarks.said);
    return { ...rail.length ? { rail } : {}, ...aside.length ? { aside } : {} };
  }
  private static said(this: void, m: RailMark): Railed {
    return { part: m.part, kind: m.kind, label: Typography.plain(m.label), covers: m.covers,
      ...m.on ? { on: true as const } : {}, ...m.act?.command ? { command: m.act.command } : {} };
  }
}
