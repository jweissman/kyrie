import type { DeepContent, DeepDwellers } from './deep-pacing';
import type { DeepLayout, DeepLevel, DeepRoom } from './deep-layout';

// Where a site's first level puts who lives in it, once the pacing has drawn them (the sites commission, item 4;
// register SI-01): on the way a company first comes in by, the spine, nothing that lies in wait; and the level's
// worst, an elite, only at the end of a branch, where going to it is a choice. Nothing is weakened or taken away:
// what was drawn changes rooms with what a branch room held (the owner's ruling 6). Deeper levels are as drawn.
export class DeepPlacement {
  static settled(contents: DeepContent[], layout: DeepLayout, level: DeepLevel): DeepContent[] {
    if (level.index !== 0) { return contents; }
    for (const c of contents.filter(x => this.misplaced(layout, x.dwellers, x.room))) {
      // Near where the level is entered, a band the company can meet takes its place, so that the way in still meets
      // one (the owner: one fight an ordinary expedition reliably meets); further on, an empty room.
      const early = contents.indexOf(c) <= 2, fitting = contents.filter(t => this.fits(layout, c, t));
      const target = fitting.find(t => !!t.dwellers === early) ?? fitting[0];
      if (target) { this.swap(c, target); }
    }
    return contents;
  }
  // A room at the end of a branch: off the spine, one way in.
  private static end(layout: DeepLayout, r: DeepRoom): boolean {
    return r.y !== 1 && layout.links.filter(l => !l.between && (l.a === r.id || l.b === r.id)).length === 1;
  }
  private static misplaced(layout: DeepLayout, d: DeepDwellers | undefined, r: DeepRoom): boolean {
    return !!d && (d.elite ? !this.end(layout, r) : d.group.temperament === 'ambush' && r.y === 1);
  }
  // Where a misplaced band may go: a branch end for an elite, any branch room for what lies in wait; and whatever
  // stands there now must be at home where the band was.
  static fits(layout: DeepLayout, c: DeepContent, t: DeepContent): boolean {
    const room = c.dwellers!.elite ? this.end(layout, t.room) : t.room.y !== 1;
    return t !== c && room && !this.misplaced(layout, t.dwellers, c.room) && !t.dwellers?.elite;
  }
  // A room its makers kept things of worth in holds what the level has most of (OR-11173): what was drawn for it
  // changes rooms with the level's fullest, the coin with the rest, so that the level holds what it held. Never a
  // camp's: what the earlier party had with them is theirs.
  static hoarded(contents: DeepContent[], hoards: ReadonlySet<string>): DeepContent[] {
    for (const c of contents.filter(x => hoards.has(x.room.role) && !x.special)) {
      const full = contents.filter(x => !hoards.has(x.room.role) && !x.special)
        .reduce<DeepContent | undefined>((best, x) => this.held(x) > this.held(best) ? x : best, undefined);
      if (!full || this.held(full) <= this.held(c)) { continue; }
      [c.guide, full.guide, c.treasure, full.treasure] = [full.guide, c.guide, full.treasure, c.treasure];
      // What came with its coin from a room somebody lives in has it still where nobody does.
      if (!this.coin(c)) { c.guide = 'treasure'; }
    }
    return contents;
  }
  // How much lies in a room: its things, then its coin where its guide lays any.
  private static held(c: DeepContent | undefined): number {
    if (!c?.treasure) { return 0; }
    return 100 * (c.treasure.items.length + (c.treasure.stones?.length ?? 0))
      + this.coin(c);
  }
  // The coin that lies in a room: where its guide lays any, and where anyone lives, whatever the guide: a fight won
  // pays what was drawn for its room. Four of the six bands of a first level had stood over nothing, theirs being
  // rooms drawn for a trap, a riddle or no one (OR-13666).
  static coin(c: DeepContent): number {
    return this.coined.has(c.guide) || c.dwellers ? c.treasure?.coin ?? 0 : 0;
  }
  // The guides whose rooms have coin lying in them.
  static readonly coined: ReadonlySet<string> = new Set(['treasure', 'elite', 'special', 'mob']);
  // Two rooms change who lives in them; each band is named for the room it is now in.
  static swap(a: DeepContent, b: DeepContent) {
    const [da, db] = [a.dwellers, b.dwellers];
    this.put(a, db);
    this.put(b, da);
  }
  private static put(c: DeepContent, d: DeepDwellers | undefined) {
    if (!d) { delete c.dwellers; return; }
    const id = `${c.room.id}_dwellers`;
    c.dwellers = { ...d, id, ...d.beside ? { beside: { ...d.beside, id: `${id}_beside` } } : {} };
  }
}
