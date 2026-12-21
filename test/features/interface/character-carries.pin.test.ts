import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../../support/tiny';
import { Canon } from '../../../src/canon/canon';
import { ItemCatalog } from '../../../src/item-catalog';
import { Burden } from '../../../src/rules/burden';
import { ChoiceList } from '../../../src/presentation/choice-list';
import { PackAlight } from '../../../src/presentation/pack-alight';
import type { CreatureStore } from '../../../src/creature-store';
import { CharacterCarries } from '../../../web/reader/character-carries';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › What they carry (the character page's
// section C, doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28), slice 4; OR-8008, OR-6300,
// OR-8178): every slot of the catalog
// has its cell in the body plan, in the body's order; a ring worn fills one of two ring cells, two fill both; the worn
// cells and the pack's things in use are the same set; how much is carried is what the rules read; and a torch put
// out in daylight is said as carried, with what is left of it, never as lit (OR-8008), lit again somewhere unlit.
const yard = 'Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.';
const life = () => Tiny.start(yard, { horizon: [], party: [{ name: 'Averil', raceId: 'human', classId: 'warrior',
  weapon: 'longsword', armor: 'leather', gear: ['ring_of_minor_protection', 'ring_of_minor_strength', 'torch', 'rope'] }] });
type Life = Awaited<ReturnType<typeof life>>;
// The member's record changed where the store keeps it (a ring put on, a torch's flame), and the page read again.
const change = (t: Life, work: (c: CreatureStore['live'][number]) => void) => {
  const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures, id = t.campaign.readout.partyIds[0]!;
  const lease = store.acquire([id]);
  work(lease.creatures[0]!);
  lease.commit(lease.creatures); lease.release();
  return t.look();
};
const rings = (t: Life, on: string[]) => change(t, c => {
  for (const i of c.state.inventory ?? []) { if (i.definition.startsWith('ring_')) { i.equipped = on.includes(i.definition); } }
});

// The section drawn as the page draws it, from the screen's own pack rows.
const drawn = (screen: Life['screen'], m: Life['screen']['party'][number]) => {
  const app = { state: { open: [] }, menu: { choices: [], sections: ChoiceList.pack(screen) } };
  return renderToStaticMarkup(createElement(CharacterCarries.View, { app: app as never, member: m, screen }));
};
describe('Interface › What they carry', () => {
  it('draws a cell for every slot the catalog wears a thing in, in the body\'s order, a ring to each hand', async () => {
    const t = await life(), worn = t.screen.party[0]!.sheet!.worn;
    const slots = new Set(Object.values(Canon.items).flatMap(i => i.slot ? [i.slot] : []));
    for (const slot of slots) {
      expect([slot, worn.filter(w => w.slot === slot).length]).toEqual([slot, ItemCatalog.holds(slot)]);
    }
    expect(worn.map(w => w.slot)).toEqual([...ItemCatalog.bodyPlan]);
    expect(new Set(worn.map(w => w.cell)).size).toBe(worn.length);
  });
  it('fills one ring cell with a ring worn and both with two, and holds as worn just what the pack has in use', async () => {
    const t = rings(await life(), []), first = t.screen.party[0]!.sheet!.worn;
    expect(first.filter(w => w.slot === 'ring' && w.item)).toHaveLength(0);
    expect(first.find(w => w.slot === 'weapon')!.item!.kind).toBe('longsword');
    const one = rings(t, ['ring_of_minor_strength']);
    expect(one.screen.party[0]!.sheet!.worn.filter(w => w.slot === 'ring').map(w => w.item?.kind))
      .toEqual(['ring_of_minor_strength', undefined]);
    const both = rings(t, ['ring_of_minor_strength', 'ring_of_minor_protection']), m = both.screen.party[0]!;
    const worn = m.sheet!.worn;
    expect(worn.filter(w => w.slot === 'ring' && w.item)).toHaveLength(2);
    const used = both.screen.items.filter(i => i.owner === m.id && i.equipped).map(i => i.id).sort();
    expect(worn.flatMap(w => w.item ? [w.item.id] : []).sort()).toEqual(used);
  });
  it('says what is carried against what can be, as the rules read it', async () => {
    const t = await life(), m = t.screen.party[0]!, c = t.campaign.readout.creatures.find(x => x.id === m.id)!;
    const b = m.sheet!.burden, catalog = t.campaign.catalog;
    expect([b.carried, b.most, b.laden]).toEqual([Burden.load(catalog, c), Burden.capacity(catalog, c),
      Burden.load(catalog, c) > Burden.capacity(catalog, c)]);
    expect(b.said).toBe(`Carrying ${b.carried} of ${b.most}, unburdened`);
  });
  it('says a torch put out in daylight as carried with what is left of it, never as lit; lit where it is dark', async () => {
    const t = change(await life(), c => { c.state.conditions.push({ id: 'torchlit', remaining: 3, clock: 'world-time' }); });
    const day = t.screen.party[0]!;
    expect(day.boons ?? []).not.toContainEqual(expect.stringMatching(/torchlit/i));
    expect(day.sheet!.worn.find(w => w.slot === 'light')!.flame)
      .toEqual({ kind: 'torchlit', name: 'Torch', lit: false, left: '30 minutes', said: 'ready for the dark, with 30 minutes left' });
    t.campaign.commitWorld(t.campaign.world.apply([{ kind: 'assert', call: ModuleWriter.call('unlit', 't__yard') }]));
    const dark = t.look().screen.party[0]!;
    expect(dark.boons).toContainEqual(expect.stringMatching(/^Torchlit · 30 min left$/));
    expect(dark.sheet!.worn.find(w => w.slot === 'light')!.flame!.said).toBe('lit, with 30 minutes left');
    // Lit, it is the light cell's alone: the pack under the body plan draws no row of it again (PackAlight's).
    const lit = t.look(), html = drawn(lit.screen, lit.screen.party[0]!);
    expect(html).toMatch(/data-cell="light"[\s\S]*?<span class="flame">Torch<small>lit, with 30 minutes left/);
    expect(PackAlight.rows(lit.screen, lit.screen.party[0]!.id)).toHaveLength(1);
    expect(html).not.toContain('A lit torch');
  });
  it('draws the body plan by the body, an empty slot by its name alone, the pack under it and the load, in ink', async () => {
    const t = rings(await life(), ['ring_of_minor_strength', 'ring_of_minor_protection']), m = t.screen.party[0]!;
    const html = drawn(t.screen, m);
    for (const w of m.sheet!.worn) {
      expect(html).toContain(`data-cell="${w.cell}"`);
      expect(html).toMatch(new RegExp(`data-cell="${w.cell}"[^>]*class="cell${w.item ? '"' : ' empty"'}`));
    }
    expect(html).toContain('<span class="worn-name">Ring of minor strength</span>');
    // What is worn is in the body plan; the pack under it draws the rest (the rope), each in the same frame.
    expect(html).not.toContain('data-stow="worn"');
    expect(html).toMatch(/data-stow="carried"[\s\S]*Coil of rope/i);
    expect(html).toContain(`<p class="burden">${m.sheet!.burden.said}</p>`);
    expect(html).not.toMatch(/style="[^"]*color/);
  });
});
