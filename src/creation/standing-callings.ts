import type { Catalog, Member } from './protocol';

// The calling a standing takes in place of the heroic ones (the owner, 30 November: "An aristocrat has no heroic
// callings, but a different starting situation"): a house's heir is a noble, not a warrior or a mage, and hires those
// who are. A standing that names a calling (data/standing/standings.json) is offered that one alone, so the calling's
// step, a single card, is not asked; every other standing is offered the heroic callings, never one a standing keeps.
export class StandingCallings {
  // The calling the standing takes, where it names one.
  static own(catalog: Catalog, standing?: string): string | undefined {
    return catalog.standings?.find(x => x.id === standing)?.calling;
  }
  // Whether a calling is offered a life of this standing.
  static offered(catalog: Catalog, standing: string | undefined, calling: string): boolean {
    const own = this.own(catalog, standing);
    return own ? calling === own : !(catalog.standings ?? []).some(x => x.calling === calling);
  }
  // The calling a life takes on choosing its standing, where the one it has is not offered it: the standing's own, or
  // (leaving one that names a calling) the first heroic calling its people may follow.
  static after(catalog: Catalog, m: Member): string | undefined {
    if (this.offered(catalog, m.standing, m.classId ?? '')) { return undefined; }
    const own = this.own(catalog, m.standing);
    if (own) { return own; }
    const people = catalog.ancestries.find(a => a.id === m.raceId)?.callings;
    return catalog.callings.map(c => c.id)
      .find(id => (!people || people.includes(id)) && this.offered(catalog, m.standing, id));
  }
}
