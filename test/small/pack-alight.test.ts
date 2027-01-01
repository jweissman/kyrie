import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ChoiceList } from '../../src/presentation/choice-list';
import { Doable } from '../../src/presentation/doable';
import { SheetMenu } from '../../src/frame/sheet-menu';
import { SheetTree } from '../../src/frame/sheet-tree';

// The pack shows the light that burns and the oil kept for it (OR-6187, split from FH-14): a torch lit is spent from
// the pack and a lantern lit stood there as if cold, the light said only in the provisions.
const cellar = `
  Place shop "the shop" is room.
  Place cellar "the cellar" is room underground.
  Passage stair "the stair" is passage between shop and cellar.
  Initially Assert unlit(cellar).
  Person mabel "Mabel" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she.
    Sells lantern for 7 coin from 2. Sells lamp_oil for 1 coin from 6. }
  Company party "You" of 1 at shop.
  Goal false.`;
const pack = (t: Tiny) => ChoiceList.pack(t.screen).flatMap(s => s.choices).map(c => `${c.label}${c.note ? ` (${c.note})` : ''}`);

describe('the pack in the dark', () => {
  it('shows a lantern lit with what it has left, and the oil to spare', async () => {
    const t = await Tiny.start(cellar, { horizon: ['belongings', 'services'] });
    t.journey.coin(20); t.look();
    await t.play('Buy › A flask of lamp oil', 'Buy › A flask of lamp oil', 'Buy › A lantern');
    await t.perform('go(t__stair,t__cellar)');
    expect(pack(t)).toContain('A lantern');
    await t.perform(t.journey.choices().find(c => /^Fill a lantern\b/.test(c.label))!.command);
    expect(pack(t)).toContain('A lantern (alight · 5 hours and 50 minutes left)');
    expect(pack(t)).toContain('A flask of lamp oil');
  });
  it('shows a torch lit, though lighting it spent it from the pack', async () => {
    const t = await Tiny.start(cellar, { horizon: ['belongings', 'services'], unread: true });
    await t.perform('go(t__stair,t__cellar)');
    const torch = t.screen.items.find(i => i.kind === 'torch')!;
    await t.perform(`light_item(${torch.id})`);
    expect(t.screen.items.some(i => i.id === torch.id)).toBe(false);
    expect(pack(t)).toContain('A lit torch (alight · an hour left)');
  });
  // Put out for good where it is carried, by day as in the dark (OR-12932): the act had been a row of the company's own
  // on two pages of three, by day beside a stall's goods, and the pack had not shown a light borne by day at all.
  it('puts it out there, by day as in the dark, and never among the place\'s own', async () => {
    const t = await Tiny.start(cellar, { horizon: ['belongings', 'services'] }), who = t.screen.party[0]!.id;
    const words = (ids: string) => {
      const row = ChoiceList.pack(t.screen).flatMap(s => s.choices).find(c => c.id.startsWith(ids))!;
      const page = SheetMenu.character(t.screen, SheetTree.books(t.screen).company[who]!.sections, { member: who, page: `carries>${row.id}` })!;
      return [row.label, row.note, page.rows[0]!.label, page.rows[0]!.command,
        ChoiceList.explore(t.screen).flatMap(s => s.choices).filter(c => c.does === 'douse_light').length,
        // The terminal's pack lens (Row.pack), which draws the same.
        Doable.of(t.glance, t.screen).filter(r => r.pack).map(r => r.label).includes('Put out your light for good')];
    };
    const out = ['Put out your light for good', 'douse_light(t__member_party_1)', 0, true];
    await t.perform('go(t__stair,t__cellar)');
    await t.perform(`light_item(${t.screen.items.find(i => i.kind === 'torch')!.id})`);
    expect(words('alight:')).toEqual(['A lit torch', 'alight · an hour left', ...out]);
    await t.perform('go(t__stair,t__shop)');
    expect(words('alight:')).toEqual(['A torch kept for the dark', 'an hour left', ...out]);
    await t.play('Put out your light for good');
    expect(pack(t).filter(l => /lit|kept for the dark/.test(l))).toEqual([]);
  });
  it('puts out a lantern lit under the lantern itself', async () => {
    const t = await Tiny.start(cellar, { horizon: ['belongings', 'services'] });
    t.journey.coin(20); t.look();
    await t.play('Buy › A flask of lamp oil', 'Buy › A lantern', 'Fill a lantern');
    const row = ChoiceList.pack(t.screen).flatMap(s => s.choices).find(c => /lantern/.test(c.label))!;
    expect([row.note, row.children?.some(c => c.does === 'douse_light')]).toEqual(['ready for the dark · 6 hours left', true]);
  });
});
