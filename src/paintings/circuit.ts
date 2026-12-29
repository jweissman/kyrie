import { CompanySitters } from './company-sitters';
import { Likeness } from './likeness';

// A circuit of the owner's sitters (DR-537, OR-13383; the owner, 28 December: "left-to-right with their gazes going in
// a circle around the viewer ... classify the sittings by facing direction and randomly pick a circuit"): one or two
// who look to the left at the left, one or two who look at whoever is looking, one or two who look to the right at the
// right, each somebody who could be the hero of a life, no one twice, and never all men or all women. Drawn by a key:
// the same key, the same company.
export class Circuit {
  static readonly round = ['left', 'viewer', 'right'] as const;
  static gaze(id: string) { return Likeness.sittings[id]!.gaze; }
  static drawn(key: string): string[] {
    for (let n = 0; ; n++) {
      const company = this.once(`${key}:${n}`);
      if (new Set(company.map(id => Likeness.sitter(id)!.sex)).size > 1) { return company; }
    }
  }
  private static once(key: string): string[] {
    return this.round.flatMap(way => [...CompanySitters.heroes].filter(id => this.gaze(id) === way)
      .map(id => ({ id, at: Likeness.hash(`${key}:${id}`) })).sort((a, b) => a.at - b.at)
      .slice(0, Likeness.hash(`${key}:${way}`) < 2 ** 31 ? 1 : 2).map(d => d.id));
  }
}
