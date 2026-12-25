import { describe, expect, it } from 'bun:test';
import { CompanyChapters } from '../../src/handbook/phb-company';
import { StatBlock } from '../../src/handbook/stat-block';
import { PeopleFacts } from '../../src/handbook/phb-peoples';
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
      // (doc/design/direction-2026-11-28-peoples.md (archived: docs-prune-2026-12-28)).
      const unsettled = ['goblin', 'glimmerkin', 'gnoll', 'minotaur', 'ogre', 'merfolk', 'fishfolk', 'kobold', 'troll'];
      expect([e.id, facts.has('Folk of') || facts.has('Lives among others in')
        || unsettled.includes(e.id.replace('ancestry:', ''))]).toEqual([e.id, true]);
      // Its description, then one continuous account of how it looks, where and how it lives (OR-1801); a people a
      // life may begin as, how it is seen and what that means too (OR-1802), woven, never under heads (OR-8552); what
      // more its records tell after it under heads of their own (OR-9721), none for a people no record settles.
      // (Its description is what is seen of it, Entry.seen, set first; its account follows its figures.)
      expect([e.id, (e.seen?.length ?? 0) + (e.text?.length ?? 0) >= (e.kind === 'playable ancestry' ? 4 : 3),
        (e.parts ?? []).every(([h]) => (PeopleFacts.heads as readonly string[]).includes(h)),
        unsettled.includes(e.id.replace('ancestry:', '')) ? e.parts : 'settled']).toEqual([e.id, true, true,
        unsettled.includes(e.id.replace('ancestry:', '')) ? undefined : 'settled']);
    }
    const human = new Map(entries.find(e => e.id === 'ancestry:human')!.facts);
    expect(human.get('Tongue')).toMatch(/^Common/);
    expect(new Map(entries.find(e => e.id === 'ancestry:dwarf')!.facts).get('Tongue')).toBe('Khuzdul');
  });
  // Its definition and its place among folk in four paragraphs where its page is written (OR-2513), one account
  // never under heads (OR-8552), else its description and its life.
  it('give every calling its life in the world', () => {
    for (const e of CompanyChapters.callings(CatalogContext.canon).entries ?? []) {
      expect([e.id, e.parts, [2, 5].includes(e.text?.length ?? 0)]).toEqual([e.id, undefined, true]);
    }
  });
});
