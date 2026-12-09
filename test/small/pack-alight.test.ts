import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ChoiceList } from '../../src/presentation/choice-list';

// The pack shows the light that burns and the oil kept for it (OR-6187, split from FH-14): a torch lit is spent from
// the pack and a lantern lit stood there as if cold, the light said only in the provisions.
const cellar = `
  Place shop "the shop" is room at 0, 0.
  Place cellar "the cellar" is room at 1, 0 underground.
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
    const t = await Tiny.start(cellar, { horizon: ['belongings', 'services'] });
    await t.perform('go(t__stair,t__cellar)');
    const torch = t.screen.items.find(i => i.kind === 'torch')!;
    await t.perform(`light_item(${torch.id})`);
    expect(t.screen.items.some(i => i.id === torch.id)).toBe(false);
    expect(pack(t)).toContain('A lit torch (alight · an hour left)');
  });
});
