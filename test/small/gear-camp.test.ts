import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { FieldResolver } from '../../src/campaign/field-resolver';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { Exposure } from '../../src/ui/exposure';
import { KyrTemplates } from '../../src/world/kyr-template';
import { Tiny } from '../support/tiny';

// A camp is the better for what a company carries (the owner, 29 December: the gear "should each have some use in the
// game"; OR-13536): slept in a bedroll or a blanket, or under a tent, it mends more than bare ground does and less than
// a bed; a whetstone puts an edge on what cuts; and a tent or a bundle of firewood keeps off the cold of a pass.
const rested = (call: 'rough' | 'recover', kinds: string[], arms = ['longsword', 'longsword'], nights = 1) => {
  const content = new Content('camp');
  const company = ['worse', 'better'].map((id, i) => {
    const c = content.createCreature(ItemCatalog.canon, id, { raceId: 'human', classId: 'warrior', level: 9 });
    c.state.inventory = [{ id: `${id}_arm`, definition: arms[i]!, equipped: true }];
    c.state.hp = 1 + i;
    return c;
  });
  company[1]!.state.inventory!.push(...kinds.map((definition, i) => ({ id: `t${i}`, definition })));
  const creatures = new CreatureStore(ItemCatalog.canon, company), world = { number: () => 150, relates: () => false };
  for (let n = 0; n < nights; n++) {
    FieldResolver.resolve({ id: 'camp', resolve: { kind: 'call', name: call, args: ['party'] } } as never, { module:
      { entities: [] }, creatures, world, seed: 's', actors: [{ id: 'party', members: ['worse', 'better'] }] } as never);
  }
  return ['worse', 'better'].map(id => creatures.get(id).state);
};
const mended = (...kinds: string[]) => rested('rough', kinds).map(s => s.hp);

describe('a night in the open', () => {
  const bare = mended();
  it('mends more of whoever has bedding, one to a sleeper and the worst hurt first', () => {
    const [worse, better] = mended('bedroll');
    expect([worse! > bare[0]!, better]).toEqual([true, bare[1]!]);
    expect(mended('bedroll', 'blanket').every((hp, i) => hp > bare[i]!)).toBe(true);
  });
  it('mends more of all the company under a tent, once, and less than a bed does', () => {
    const tented = mended('tent');
    expect(tented.every((hp, i) => hp > bare[i]!)).toBe(true);
    expect(mended('tent', 'bedroll', 'blanket')).toEqual(tented);
    expect(rested('recover', []).every((s, i) => s.hp > tented[i]!)).toBe(true);
  });
  // A company beaten twice in a day was led to camp three times running, and had one hit point apiece before and after
  // (OR-11329): a sleep slept through mends whoever is hurt, however many there have been that day.
  it('mends again the same day, slept a second time and a third', () => {
    const [once, twice, thrice] = [1, 2, 3].map(nights => rested('rough', [], undefined, nights).map(s => s.hp));
    expect(once!.every((hp, i) => hp < twice![i]! && twice![i]! < thrice![i]!)).toBe(true);
  });
  it('is time to whet what cuts or stabs, and no club, nor anything without a stone', () => {
    const keen = (...a: Parameters<typeof rested>) => rested(...a).map(s => s.conditions.some(c => c.id === 'whetted'));
    expect(keen('rough', ['whetstone'], ['longsword', 'club'])).toEqual([true, false]);
    expect(keen('recover', ['whetstone'])).toEqual([true, true]);
    expect(keen('rough', [])).toEqual([false, false]);
  });
});

// The pass's own rules, as the country writes them (data/generation/wild/roads.kyrt).
const written = KyrTemplates.parse(readFileSync('data/generation/wild/roads.kyrt', 'utf8')).sections.find(s => s.group === 'pass')!;
const pass = `
  Place gap "the gap" is wilderness.
  ${KyrTemplates.fill(written.lines, { w: 'gap', pass: 'gap' }).join('\n')}
  Company party "You" of 1 at gap.
  Goal false.`;
const upThere = async (...gear: string[]) => Tiny.start(pass, { horizon: ['services', 'needs', 'belongings'],
  party: [{ name: 'Ilse', raceId: 'human', classId: 'warrior', gear }] });
const warned = (t: Tiny) => Exposure.risked(Exposure.of(t.world), true, 't__gap', '');
const has = (t: Tiny, kind: string) => t.world.test(ModuleWriter.call('holding', 'party', kind));

describe('a camp on a cold pass', () => {
  it('is warned of, but not to a company with a tent or something to burn', async () => {
    const [bare, tented] = [await upThere(), await upThere('tent')];
    expect(warned(bare)).toContain('no shelter here');
    expect(warned(tented)).toBeUndefined();
  });
  it('burns the firewood carried up, once, and the cold does not come', async () => {
    const t = await upThere('firewood');
    expect([warned(t), has(t, 'firewood')]).toEqual([undefined, true]);
    for (let i = 0; i < 2; i++) { await t.perform('wait_watch(party)'); }
    await t.perform('camp(party,t__gap)');
    expect(has(t, 'firewood')).toBe(false);
    expect(JSON.stringify(t.leaf)).toContain('You burn the firewood you carried up');
    expect(JSON.stringify(t.leaf)).not.toContain('cold damage');
  });
});
