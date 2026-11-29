import { describe, expect, it } from 'bun:test';
import { CompanyChapters } from '../../src/handbook/phb-company';
import { StatBlock } from '../../src/handbook/stat-block';
import { CatalogContext } from '../../src/item-catalog';

// An ancestry's entry is a stat block (the owner, 18 November, OR-83: "Ancestries especially seem like they need a SRD
// style stat block"): its qualities, build, ages, where it lives, its tongue and its names, beside how it looks; and a
// calling's entry says what the calling is in the world, beside what it does in a fight.
describe('the encyclopedia\'s peoples and callings', () => {
  it('give every ancestry its build, ages, look and country, and the human tongue as Common', () => {
    const entries = CompanyChapters.ancestries().entries ?? [];
    for (const e of entries) {
      const facts = new Map(e.facts);
      expect([e.id, ['Build', 'Ages'].filter(f => !facts.has(f))]).toEqual([e.id, []]);
      // Its qualities as the six, drawn as the stat block's row (StatBlock).
      expect(e.abilities).toBeDefined();
      expect(StatBlock.html(e, x => x)).toContain('<b>STR</b>');
      // These peoples can appear in the deeper world without being settled in the towns' regional mix; the ogre,
      // merfolk, fishfolk, kobold and troll are catalogued before they are placed
      // (doc/design/direction-2026-11-28-peoples.md).
      const unsettled = ['goblin', 'glimmerkin', 'gnoll', 'minotaur', 'ogre', 'merfolk', 'fishfolk', 'kobold', 'troll'];
      expect([e.id, facts.has('Folk of') || facts.has('Lives among others in')
        || unsettled.includes(e.id.replace('ancestry:', ''))]).toEqual([e.id, true]);
      // Its description, and under their heads how it looks, where it lives and how it lives together (OR-1801); a
      // people a life may begin as, how it is seen and what that means too (OR-1802).
      const heads = ['How they look', 'Where they live', 'How they live',
        ...e.kind === 'playable ancestry' ? ['How they are seen', 'A life begun as one'] : []];
      expect([e.id, e.text?.length, e.parts?.map(([h]) => h)]).toEqual([e.id, 1, heads]);
    }
    const human = new Map(entries.find(e => e.id === 'ancestry:human')!.facts);
    expect(human.get('Tongue')).toMatch(/^Common/);
    expect(new Map(entries.find(e => e.id === 'ancestry:dwarf')!.facts).get('Tongue')).toBe('Khuzdul');
  });
  // Its definition and its place among folk under four heads where its page is written (OR-2513), else its
  // description and its life.
  it('give every calling its life in the world', () => {
    for (const e of CompanyChapters.callings(CatalogContext.canon).entries ?? []) {
      expect([e.id, (e.text?.length ?? 0) + (e.parts?.length ?? 0)]).toEqual([e.id, e.parts?.length ? 5 : 2]);
    }
  });
});
