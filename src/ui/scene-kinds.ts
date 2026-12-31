import { PresentationResources, type SceneryTable } from '../ports/presentation-resources';
import type { PlaceRef, Screen } from '../presentation/screen-types';
import { Commissioned } from './commissioned';

// What kind of place a scene is, for its painting: a taproom, a crypt, a market, a road (data/paintings/scenery.json,
// kinds). Every room under a roof had been one of four interiors and every site one of four paintings, whatever it
// was: a taproom and a spider nest shown as a vaulted cathedral library, a tower as a log cabin, the rat-runs as a
// tropical palm grotto, a necromancer's study as figures at a well, a market as woodland, a town gate as a mountain
// range, every room of a barrow alike, and one lane of sheep for the road, the bridge-foot and the forge (the owner and
// two fresh playtests, 7 November). A place is known by the words of its own name and its id (the generators write
// what a room is into both: region__s1_taproom, "the taproom of the Ancient Lantern"), the name before the id (a
// settlement's heart is its "green" by id whatever it is called: "the camp at Millholm"); failing those, by its level's
// or its site's ("the cross-chamber" of "the passage-grave" is a room of the dead, not any hall), and a room's own
// plain kind (a hall, a passage, a shop) gives way to its level's or site's where that has one.
// owner: a kind its words name by whose room it is ("the necromancer's study"), not lowered as a possessor.
// parts: how its own rooms of a kind are painted (a barrow's chamber, its passage, its stair), not as any hall's.
// with: a word its id must hold besides (a gate that is a shop is a village's, where its trader's cart stands: a gap in
// a paling had been a castle's broken arch, OR-13430). lands: its ground in some terrains, where that is its own.
// covered: seen from within though it is said to be under the open sky (a road that runs under tree roots).
export interface SceneKind {
  kind: string; words: string[]; ground?: string[]; room?: string[]; plain?: boolean; owner?: boolean;
  parts?: Record<string, string[]>; with?: string; lands?: Record<string, string[]>; covered?: true;
  // Its ground was painted only by old masters (Commissioned): not painted from the open by its kind, but by what it
  // lies in (its site, its land).
  unpainted?: boolean;
}
// A kind, the word of the place's own that named it (none where it is its level's or site's), and the part of it the
// place is, where the kind paints that part its own way.
export interface Named { kind: SceneKind; word?: string; part?: string }
export class SceneKinds {
  // The setting's scenery (src/ports/presentation-resources.ts), read when asked, made once for each.
  private static made?: { of: SceneryTable; kinds: SceneKind[]; generic: Set<string> };
  private static read(): { kinds: SceneKind[]; generic: Set<string> } {
    const of = PresentationResources.scenery();
    if (this.made?.of !== of) {
      this.made = { of, kinds: (of.kinds as SceneKind[]).map(k => SceneKinds.commissioned(k)),
        generic: new Set<string>(of.generic) };
    }
    return this.made;
  }
  static get kinds(): SceneKind[] { return this.read().kinds; }
  static get generic(): Set<string> { return this.read().generic; }
  // The kind a place is, by its own words (and which word said it), or by those of what it lies within, the nearest
  // first; its own where that is shown there at all (fits: "the crossing" deep in a mine is no ford, but the mine's).
  static of(screen: Screen, fits?: (kind: SceneKind) => boolean): Named | undefined {
    const parent = screen.path.filter(p => p.id !== screen.place.id).at(-1);
    const own = this.named(screen.place, parent?.id);
    const inner = [...screen.path].reverse().filter(p => p.id !== screen.place.id);
    const kins = this.kins(screen, inner.filter(p => ['level', 'site'].includes(p.kind)));
    // A part of the nearest that paints it its own way: a barrow's chamber is its chamber, not a cathedral's hall; and
    // a building's before its site's (a nave is as great as the church or the chapel it is the nave of: OR-14052).
    const house = this.kins(screen, inner.filter(p => p.kind === 'building'));
    const whole = own && [house[0], kins[0]].find(k => k?.parts?.[own.kind.kind]);
    if (own?.part) { return own; }
    if (whole) { return { kind: whole, part: own.kind.kind }; }
    if (own && !this.generic.has(own.kind.kind) && (!fits || fits(own.kind))) { return own; }
    const kin = kins.find(k => k.room || k.plain);
    return kin ? { kind: kin } : own;
  }
  private static kins(screen: Screen, within: PlaceRef[]): SceneKind[] {
    return within.map(p => this.named(p)?.kind ?? (p.kind === 'site' ? this.marked(screen) : undefined))
      .filter((k): k is SceneKind => !!k && !this.generic.has(k.kind));
  }
  // A site named by a name and no kind (Dolorechies) is what the map marks the ground it opens from for (a barrow):
  // its chambers had been a cathedral's and a scholar's room (Mission 20's third cold round, D 114, 124).
  private static marked(screen: Screen): SceneKind | undefined {
    const land = screen.region?.land, mark = land?.marks.find(m => m.id === land.ground);
    return mark && this.kinds.find(k => k.kind === mark.kind);
  }
  // How a place of the kind is painted where it is: as its part, where the kind paints that part, else as the kind.
  static views(named: Named, at: { roofed: boolean; underground: boolean }): string[] | undefined {
    return (named.part && named.kind.parts?.[named.part]) || this.painted(named.kind, at);
  }
  // The kind the place's name says, else its id. Its head is the last word naming a kind before the name's first
  // preposition ("Green Cave" is a cave, "the tower roof" a roof), else the first after it ("the shrine of Lugh",
  // "the hall of the bones" a room of the dead); a possessor only where nothing else names one ("the Exchange's
  // cellar" is a cellar), but an owner kind before any other (whose it is is what it is: "the necromancer's study");
  // and a plain kind (a hall, a passage) only before the preposition, and only where nothing else is said ("the way
  // into Tolleth and the Skerrow passage" is no passage).
  static named(place: PlaceRef, parent?: string): Named | undefined {
    // A name that says only a plain kind gives way to an id that says more ("Thornhaven Hall", s1_manor, is a manor).
    let plain: Named | undefined;
    // Where a structure is laid by rule, an id is the way its room was come to (works_bailey_ward_board_hall): its last
    // word alone is the room's own (a castle's great hall had been its bailey, an abbey's frater a road: OR-14052).
    const own = this.ownId(place.id, parent).slice(place.planned ? -1 : 0);
    for (const words of [this.words(place.name), own]) {
      const cut = words.findIndex(w => this.prepositions.has(w)), at = cut < 0 ? words.length : cut;
      const said = words.flatMap((w, i) => {
        const kind = this.kinds.find(k => k.words.includes(w) && (!k.with || own.includes(k.with)));
        const plain = !!kind && this.generic.has(kind.kind);
        if (!kind || (plain && i > at)) { return []; }
        // Before the preposition the later word ranks first; after it, the earlier.
        const order = i < at ? at - i : i;
        const possessor = words[i + 1] === 's' && !kind.owner, first = kind.owner ? -500 : 0;
        const rank = first + (plain ? 4000 : 0) + (possessor ? 2000 : 0) + (i > at ? 1000 : 0) + order;
        return [{ kind, word: w, rank, plain }];
      });
      const best = said.reduce<typeof said[number] | undefined>((a, b) => !a || b.rank < a.rank ? b : a, undefined);
      if (best && !this.generic.has(best.kind.kind)) {
        return { kind: best.kind, word: best.word, ...place.open ? {} : this.said(best, said) };
      }
      plain ??= best && { kind: best.kind, word: best.word };
    }
    return plain;
  }
  // The part of a kind said in the same words, where it is said to be its: "the keep's great hall", "the hall of the
  // Palazzo Tarn"; not a gate-hall, which is the gate. In the open it is the whole that is seen.
  private static said(best: { kind: SceneKind; rank: number }, said: { kind: SceneKind; plain: boolean }[]):
    { part?: string } {
    const part = said.find(s => s.plain && best.kind.parts?.[s.kind.kind])?.kind.kind;
    return part && best.rank >= 1000 ? { part } : {};
  }
  static readonly prepositions = new Set(['of', 'at', 'by', 'behind', 'below', 'under', 'over', 'above', 'into', 'in',
    'on', 'past', 'between', 'through', 'beyond', 'to', 'from', 'with', 'near', 'across', 'along']);
  // The words of a place's id that are its own, not those of what it lies within (region__s1_ud_barrow_recess, in
  // region__s1_ud_barrow, is a recess, not a barrow).
  static ownId(id: string, parent?: string): string[] {
    const own = parent && id.startsWith(`${parent}_`) ? id.slice(parent.length + 1) : id.split('__').pop()!;
    return own.split('_');
  }
  // A name's words, and its hyphened ones whole besides ("the corn-store cellar": corn, store, corn-store, cellar): the
  // whole after its parts, so that where it names a kind it is that kind ("the drying-frames" a fur post's, not the
  // drying-ground's; "the bee-garden" bees, not a garden).
  static words(text: string): string[] {
    return text.toLowerCase().split(/[^a-z-]+/).filter(Boolean)
      .flatMap(w => w.includes('-') ? [...w.split('-').filter(Boolean), w] : [w]);
  }
  // How a kind is painted where the place is: under the ground, only from within (never a country underground: "the
  // landing" of a cistern is not a quay); under a roof, from within, or a kind seen only from the open where it is high
  // in a building (a tower's roof); in the open, from the open, or a kind seen only from within where no roof is
  // written round it (a shop off a market-place, an authored cellar). An empty list is a plain dim ground (plain); none
  // at all is no kind for the place.
  static painted(kind: SceneKind, at: { roofed: boolean; underground: boolean }): string[] | undefined {
    const within = kind.room ?? (kind.plain ? [] : undefined);
    if (at.underground) { return within; }
    if (kind.unpainted) { return at.roofed ? within : undefined; }
    return at.roofed ? within ?? kind.ground : kind.ground ?? within;
  }
  // A kind as the commissioned paintings show it: its old masters taken out of its ground, rooms and parts; a list
  // that held only old masters is no list, and a ground so emptied is said (unpainted), so that the place gives way.
  private static commissioned(k: SceneKind): SceneKind {
    const parts = k.parts && Object.fromEntries(Object.entries(k.parts).map(([p, l]) => [p, Commissioned.kept(l)])
      .filter(([, l]) => l)) as Record<string, string[]>;
    const lost = !!k.ground?.length && !Commissioned.only(k.ground).length;
    return { ...k, ground: Commissioned.kept(k.ground), room: Commissioned.kept(k.room), ...parts ? { parts } : {},
      ...k.lands ? { lands: Commissioned.lists(k.lands) } : {}, ...lost ? { unpainted: true } : {} };
  }
}
