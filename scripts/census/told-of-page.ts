import type { Frame } from '../../src/creation/protocol';
import { JustTold } from '../../src/frame/just-told';
import { MenuTree } from '../../src/frame/menu-tree';
import { PlaceQuestion } from '../../src/frame/place-question';
import { NamedIn } from '../../src/presentation/named-in';
import { Sentences } from '../../src/presentation/sentences';
import { SceneModel, type SceneSubject } from '../../src/presentation/scene';
import { Typography } from '../../src/presentation/typography';

// Whom one page says is here, by where the row that reaches them is (DR-500), for the census (told-of) and for a spec
// of a page of its own, which plays no kept game:
//   four    their row is on the page;            named   it is behind the turn, which is called by their name;
//   behind  it is behind the turn, unnamed;      none    no page has one.
// presses: how many presses reach a row behind the turn, the row's own counted.
export interface ToldOf { four: string[]; named: string[]; behind: string[]; none: string[]; presses: number[] }
export class ToldOfPage {
  private static readonly here = /\b(?:is|are) here\b|^So (?:is|are) /;
  // One page of the place at rest: whoever it says is here, by where their row is.
  static read(frame: Frame): ToldOf | undefined {
    const place = frame.question?.place, told = frame.question?.told, out = { four: [], named: [], behind: [], none: [],
      presses: [] } as ToldOf;
    if (!place || place.page.at || !told) { return undefined; }
    const said = Sentences.split(JustTold.words(told)).filter(x => this.here.test(x)).join(' ');
    const turn = Typography.curl(PlaceQuestion.drawn(place).find(r => r.id === PlaceQuestion.more)?.label ?? '');
    for (const s of SceneModel.build(frame.screen).subjects.filter(x => x.kind === 'person' && !x.state)) {
      const name = NamedIn.of(s.name);
      if (!name.test(said)) { continue; }
      const page = this.page(frame, s);
      const at = page < 0 ? 'none' : !page ? 'four' : name.test(turn) ? 'named' : 'behind';
      out[at].push(s.name);
      if (page > 0) { out.presses.push(page + 1); }
    }
    return out;
  }
  // The first page with a row of theirs, turned to from the first; -1 where none has one.
  private static page(frame: Frame, s: SceneSubject): number {
    const place = frame.question!.place!, on = Array.from({ length: place.page.own ?? place.page.of }, (_, n) => n);
    return on.findIndex(n => (n ? MenuTree.question(frame, { kind: 'place', page: n }).place : place)?.rows
      .some(r => this.reaches(s, r)));
  }
  // A row that does something to them, or says their name.
  private static reaches(s: SceneSubject, row: { label: string; command?: string }): boolean {
    return new RegExp(`\\b${s.id}\\b`).test(row.command ?? '') || NamedIn.of(s.name).test(Typography.curl(row.label));
  }
}
