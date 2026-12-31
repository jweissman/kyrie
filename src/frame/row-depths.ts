import type { Frame } from '../creation/protocol';
import type { Choice } from '../presentation/choice-list';
import type { Leaf } from '../presentation/fold';
import { FourAsks } from '../presentation/four-asks';
import { Hand } from '../presentation/hand';
import { Acting } from '../narrative/acting';
import { FourWords } from './four-words';
import type { Menu } from './menu-model';
import type { PlaceAsked } from './place-question';
import type { Question, TalkAsked } from './talk-question';
import { RowDepth, type Depth } from './row-depth';
import { RowStakes } from './row-stakes';
import { RowsApart } from './rows-apart';

// The three depths of every row a question asks (OR-2223, RowDepth), by the row's id: worked out here once a question
// for every client, the page drawing a row's intent where it has no room for its title, the terminal printing it,
// and both saying its title and its why on asking. The four's titles are the engine's words for them (FourWords), each
// also by the act the glance leads with (its choice), as the page draws them; every other row's is its own label, in
// the words it stands alone in where it has them (Choice.alone), for no row of the place stands under what it is done
// to: "Make much of", and "Up to the pit — look at the padlock on the gate — Listen at it", had been drawn (OR-12911).
// A row of the place or a talk is taken at a press (OR-185), so each that has more says it is reached beside it
// (Depth.more: 'beside'), but for one its act says is held (Press hold.: the oubliette's matches), read at a press.
export class RowDepths {
  static placed(frame: Pick<Frame, 'screen' | 'leaf'>, place: PlaceAsked, menu: Menu): PlaceAsked {
    // On a page past the four, whoever is led for a question and gave the turn their place is asked it there still
    // (OR-2324): the hired man of a town's green had been "Talk to Piers Tolley", a press further from his question.
    const g = frame.leaf.glance, first = !place.page.at, all = g?.offer?.primary ?? [];
    const primary = first ? all : all.filter(p => place.rows.some(r => r.id === p.choice));
    const titles = primary.length ? FourWords.titles({ ...g ? { glance: g } : {}, screen: frame.screen, menu })
      : new Map<string, string>();
    const depths: Record<string, Depth> = {}, stakes = new RowStakes(menu);
    const party = frame.screen.party, by = Acting.of(party), rows = Hand.rows(place.rows, party);
    const bound = rows.map((r, i) => {
      // One of the four put after a row of its own (a perk asked between: DR-346) is that one still, in its words.
      const lead = primary.find(p => p.choice === r.id);
      const led = (lead ?? (first && i < place.promoted ? primary[i] : undefined))?.choice;
      // What it asks at its press is bound here, with its title, and is the row's from then on (FourAsks).
      const said = lead && g ? FourAsks.bound(g, frame.screen, r, menu.scene) : undefined;
      const title = led && !r.titled && (first || said) ? titles.get(led) : undefined;
      const words = title ? Hand.led(r, title, by) : r.alone ?? r.label;
      const depth = this.told(RowDepth.of(words, place.marks[r.id], r.press, stakes.of(r, said?.word)), r);
      depths[r.id] = depth;
      if (led && led !== r.id) { depths[led] = depth; }
      return said ? { ...r, asks: said.asks } : r;
    });
    return { ...place, rows: bound, depths: RowsApart.told(depths, bound) };
  }
  // Each row's depths a question holds, by the row's id and by the command it does (a client that lists acts by their
  // commands finds them so: the terminal); a lens's acts' after the place's and a talk's (OR-8558), never over them.
  static of(question: Question | undefined): Map<string, Depth> {
    const out = new Map<string, Depth>();
    for (const q of [question?.place, question?.talk]) {
      for (const [id, d] of Object.entries(q?.depths ?? {})) { out.set(id, d); }
      this.commanded(out, q?.rows ?? [], q?.depths);
    }
    for (const l of Object.values(question?.lenses ?? {})) {
      for (const [id, d] of Object.entries(l.depths ?? {})) { if (!out.has(id)) { out.set(id, d); } }
      this.commanded(out, Object.values(l.levels).flatMap(v => v.rows), l.depths);
    }
    return out;
  }
  private static commanded(out: Map<string, Depth>, rows: readonly Choice[], depths?: Record<string, Depth>): void {
    for (const r of rows) {
      const d = depths?.[r.id];
      if (d && r.command && !out.has(r.command)) { out.set(r.command, d); }
    }
  }
  static talked(talk: TalkAsked, frame: Pick<Frame, 'screen'>): TalkAsked {
    const rows = Hand.rows(talk.rows, frame.screen.party);
    return { ...talk, rows, depths: this.each(rows, talk.marks) };
  }
  private static each(rows: Choice[], marks: Record<string, Leaf[]>): Record<string, Depth> {
    return RowsApart.told(Object.fromEntries(rows
      .map(r => [r.id, this.told(RowDepth.of(r.label, marks[r.id], undefined, r), r)])), rows);
  }
  // Whatever coin changes hands for says on a second look the words it is told of by: of one sale of several things,
  // each and the coin it brings, so that none is sold unseen (OR-13283).
  private static told(depth: Depth, r: Choice): Depth {
    return r.about && r.priced ? { ...depth, says: r.about, more: depth.more ?? 'beside' } : depth;
  }
}
