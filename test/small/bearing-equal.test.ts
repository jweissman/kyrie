import { describe, expect, it } from 'bun:test';
import { Canon } from '../../src/canon/canon';
import { CanonRuntime } from '../../src/canon/canon-runtime';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { PartyCapabilities, type Bearing } from '../../src/campaign/party-capabilities';
import { Callings } from '../../src/ports/callings';
import type { Creature } from '../../src/creature';

// What a companion brings, read once for every skill (PartyCapabilities.bearing, OR-5000), answers as asking each
// skill afresh does (has, brings): over every calling, signs that bring a skill, gear that lends or aids one, a light
// burning, a conjured light that outlasts its holder, and the fallen. A full projection of a country's creature facts
// asks it of a few hundred actors for each of its capabilities; the projection over three worlds onto a world without
// its facts was compared whole, before and after, by hand (scripts/performance/leg-profile.ts names the cost).
class Company {
  static readonly catalog = ItemCatalog.canon;
  // Every skill anything here could bring, and the keen eye.
  static skills(): string[] {
    const items = Object.keys(CanonRuntime.items()).map(id => this.catalog.find(id)).flatMap(k => k
      ? [...k.capability ? [k.capability] : [], ...k.aids ?? [], ...k.tool ?? []] : []);
    return [...new Set([...Object.values(Callings.table()).flatMap(k => k.skills ?? []),
      ...Object.values(Canon.traits).flatMap(t => t.skills ?? []),
      ...Object.values(Canon.conditions).flatMap(c => c.grants ?? []), ...items, PartyCapabilities.keen])].sort();
  }
  static members(): Creature[] {
    const content = new Content('bearing'), out: Creature[] = [];
    const callings = Object.keys(Callings.table()).filter(id => Callings.of(id)?.adventuring !== false);
    const signs = ['sign_fox', 'sign_ship', 'sign_bear', 'sign_sower'];
    const gear = [['ladder'], ['rope', 'torch'], ['thieves_tools'], []];
    for (const [i, classId] of callings.entries()) {
      const c = content.createCreature(this.catalog, `m${i}`, { raceId: 'human', classId, sign: signs[i % 4],
        gear: gear[i % 4]!.filter(g => this.catalog.find(g)) });
      if (i % 5 === 1) { c.state.conditions.push({ id: 'torchlit', remaining: 6 } as never); }
      if (i % 5 === 2) { c.state.conditions.push({ id: 'lit', remaining: 6 } as never); }
      if (i % 5 === 3) { c.state.hp = 0; }
      if (i % 5 === 4) { c.state.hp = 0; c.state.conditions.push({ id: 'lit', remaining: 6 } as never); }
      out.push(c);
    }
    return out;
  }
}

describe('what a companion brings, read once', () => {
  const skills = Company.skills(), members = Company.members(), catalog = Company.catalog;
  const bearings = members.map((c): [Creature, Bearing] => [c, PartyCapabilities.bearing(catalog, c)]);
  it('says who brings each skill as asking it afresh does', () => {
    const afresh = members.map(c => skills.filter(id => PartyCapabilities.brings(catalog, id, c)));
    const once = bearings.map(b => skills.filter(id => PartyCapabilities.bringsBy(catalog, id, b)));
    expect(once).toEqual(afresh);
    expect(afresh.flat().length).toBeGreaterThan(members.length);
  });
  it('says what a company can do as asking it afresh does, of each company of one, two and three', () => {
    for (let n = 0; n < members.length; n++) {
      for (const size of [1, 2, 3]) {
        const some = Array.from({ length: size }, (_, k) => (n + k * 7) % members.length);
        const afresh = skills.filter(id => PartyCapabilities.has(catalog, id, some.map(i => members[i]!)));
        const once = skills.filter(id => PartyCapabilities.hasBy(catalog, id, some.map(i => bearings[i]!)));
        expect([n, size, once]).toEqual([n, size, afresh]);
      }
    }
  });
});
