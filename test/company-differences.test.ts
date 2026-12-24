import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { PlaySession } from '../src/session/play-session';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { ScreenModel } from '../src/ui/screen-model';
import { ChoiceList, type Choice } from '../src/presentation/choice-list';
import companies from '../data/campaigns/companies.json';
import { Content, type CreatureGenerationContext } from '../src/content';
import { Played } from './support/played';

class Companies {
  static party(id: string): CreatureGenerationContext[] {
    return companies.companies.find(c => c.id === id)!.members as CreatureGenerationContext[];
  }
  static async at(id: string, ...commands: string[]) {
    const s = await PlaySession.start('test/fixtures/march/serewater-march.campaign.json', 'serewater', NodeBundleSource.shared,
      this.party(id));
    for (const c of commands) { await Played.leg(s, c); }
    return ChoiceList.all(ChoiceList.explore(ScreenModel.build(s.campaign)));
  }
  static find(choices: Choice[], label: string): Choice | undefined {
    return choices.find(c => c.label.startsWith(label));
  }
}

describe('different companies, different ways through', () => {
  // Bran was a locksmith before he was a warrior: quick fingers, and quiet feet (M17-54: a background's +4 dexterity is
  // +3 and stealth), so the fellowship slips past by him; the delvers see what woodcraft would have read.
  it('at the boar, a ranger reads its posture and a thief slips past; the delvers see what the ranger could do', async () => {
    const [fellowship, delvers] = await Promise.all([Companies.at('fellowship', 'go(march__causeway_path,march__causeway)'),
      Companies.at('delvers', 'go(march__causeway_path,march__causeway)')]);
    const read = "Read a reedbank boar's warning posture", slip = 'To Drain mouth — slip past';
    // Elen, who plays, is the one who reads it: her own row says nobody (OR-10997).
    expect(Companies.find(fellowship, read)).toBeDefined();
    expect(Companies.find(fellowship, read)?.disabled).toBeUndefined();
    expect(Companies.find(fellowship, slip)?.note).toContain('Bran');
    expect(Companies.find(delvers, read)?.disabled).toBe('Needs woodcraft: no one in the company can use it now.');
    // Nell is the delvers' own thief, and the one who plays.
    expect(Companies.find(delvers, slip)).toBeDefined();
    expect(Companies.find(delvers, slip)?.note).not.toContain('Nell');
    expect(Companies.find(delvers, slip)?.command).toBeDefined();
  }, 60000);
  it('at the stores door, lockwork or brawn opens it; pilgrims have neither and are told so', async () => {
    const way = ['go(march__causeway_path,march__causeway)', 'change_thing_paying(hill__boar_bait)',
      'go(hill__low_path,hill__drain_mouth)', 'go(hill__culvert,hill__workshop)'];
    const [fellowship, pilgrims] = await Promise.all([Companies.at('fellowship', ...way), Companies.at('pilgrims', ...way)]);
    const pick = 'To Dry stores — pick the stores padlock', wrench = 'To Dry stores — wrench the padlock';
    expect(Companies.find(fellowship, pick)?.note).toContain('Bran');
    expect(Companies.find(fellowship, wrench)?.note).toContain('Bran');
    expect(Companies.find(pilgrims, pick)?.disabled).toContain('Needs lockwork');
    expect(Companies.find(pilgrims, wrench)?.disabled).toContain('Needs brawn');
  }, 60000);
});

describe('every ready company', () => {
  it('can be made under any seed: what a background gives and what a calling draws never collide', () => {
    for (const company of companies.companies) {
      for (const seed of ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8']) {
        const drawn = new Content(seed);
        for (const m of company.members as CreatureGenerationContext[]) {
          const c = drawn.createCreature(ItemCatalog.canon, `${company.id}_${m.name!.toLowerCase()}`, m);
          expect(new Set(c.state.inventory!.map(i => i.id)).size).toBe(c.state.inventory!.length);
        }
      }
    }
  });
});
