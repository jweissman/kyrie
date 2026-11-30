import type { Catalog, Member, Offers } from './protocol';

// What a setting offers a life to be made of (the owner, 28 November, "really dialing things back": a human, one of
// four callings, no perk; nail down the core of a playable experience). The catalog stays whole; a setting narrows what
// its making offers by id, and the steps ask only among those (CreationFlow): a step left with one card asks nothing
// and is not shown, its card simply taken. A setting that says nothing offers the whole catalog, as other worlds and
// specs do.
export class CreationOffers {
  static narrowed(catalog: Catalog, offers?: Offers): Catalog {
    // The black cards only where the setting names them (none, unsaid: CreationFlow.card).
    // So the standings (none, unsaid: CreationFlow.standing).
    if (!offers) { return { ...catalog, cards: [], standings: [] }; }
    // The callings offered, and those a standing offered takes in place of them (StandingCallings).
    const standings = (catalog.standings ?? []).filter(x => offers.standings?.includes(x.id));
    const own = standings.flatMap(x => x.calling ?? []);
    const callings = this.kept(catalog.callings, offers.callings && [...offers.callings, ...own]);
    const open = new Set(callings.map(x => x.id));
    const ancestries = this.kept(catalog.ancestries, offers.ancestries)
      .map(a => ({ ...a, callings: a.callings.filter(c => open.has(c)) }));
    return { ...catalog, ancestries, callings, perks: this.kept(catalog.perks ?? [], offers.perks),
      cards: (catalog.cards ?? []).filter(x => offers.cards?.includes(x.id)),
      standings };
  }
  // Those of a list offered by id: all, where none are named.
  private static kept<T extends { id: string }>(all: T[], ids?: string[]): T[] {
    return ids ? all.filter(x => ids.includes(x.id)) : all;
  }
  // The member as the offer allows: of a people offered (the first, where theirs is not), of a calling their people
  // may follow among those offered, and with no perk that is not offered. Says whether its people changed, and the
  // calling to take where theirs is not offered (taken by creation's rules: CreationFlow.changed).
  static held(m: Member, catalog: Catalog): { people: boolean; calling?: string } {
    const people = catalog.ancestries.some(a => a.id === m.raceId) ? false : !!catalog.ancestries[0];
    if (people) { m.raceId = catalog.ancestries[0]!.id as Member['raceId']; }
    const open = catalog.ancestries.find(a => a.id === m.raceId)?.callings ?? catalog.callings.map(c => c.id);
    if (m.perk && !(catalog.perks ?? []).some(p => p.id === m.perk)) { delete m.perk; }
    if (m.charm && !(catalog.cards ?? []).some(p => p.id === m.charm)) { delete m.charm; }
    return { people, ...open[0] && !open.includes(m.classId ?? '') ? { calling: open[0] } : {} };
  }
}
