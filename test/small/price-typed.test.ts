import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ScreenModel } from '../../src/ui/screen-model';
import { ChoiceList, type Choice } from '../../src/presentation/choice-list';
import { ChoicePrice } from '../../src/presentation/choice-price';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// AR-05's prices: what a row costs (or a sale fetches) is the engine's number on the act (Act.price, set by the rule
// that says it last: ChoiceGrouping.price) and on the choice (Choice.priced), read by every client from there, never
// out of its words: ChoiceList had parsed " — N coin" off the label, ChoicePrice "N coin" off the note. What is too
// dear for the purse is the trade's own field (priced.dear: TradeQuestion), as before.
const inn = (fee: number) => `
  Place taproom "the taproom" is room at 0, 0.
  Company party "You" of 1 at taproom.
  Person cyril "Cyril" at taproom { Role "a scholar for hire". Ancestry human. Calling cleric. Peaceable. Pronouns she. }
  Initially Assert willing(cyril, party). Initially Set hire(cyril) to ${fee}.`;
const recruit = async (fee: number) => {
  const t = await Tiny.start(inn(fee), { horizon: [] });
  t.journey.coin(10);
  return ScreenModel.build(t.campaign).people.flatMap(p => p.acts).find(a => a.does === 'recruit')!;
};
describe('a row\'s price, typed', () => {
  it('is the act\'s own number where its rule says it, and none where it is free', async () => {
    const paid = await recruit(6), free = await recruit(0);
    expect(paid.price).toBe(6);
    expect(free.price).toBeUndefined();
    const c = ChoiceList.choice(paid, 'cyril', 'person');
    expect([c.label, c.note?.split(' · ')[0], c.priced?.coin]).toEqual(['Ask Cyril to join the company', '6 coin', 6]);
    expect(ChoicePrice.fee(c)).toBe(', 6 coin');
  });
  it('reads no price out of words: a label or note saying one, with no number beside it, has none (mutation-checked)',
    () => {
      const said = ChoiceList.choice({ key: 'sell', label: 'Sell a ring — 5 coin', command: 'sell' }, 'x', 'person');
      expect(said.label).toBe('Sell a ring — 5 coin');
      expect(said.priced).toBeUndefined();
      const noted: Choice = { id: 'x', label: 'Take a bed', tone: 'person', command: 'bed', note: '4 coin' };
      expect(ChoicePrice.fee(noted)).toBe('');
      expect(ChoicePrice.priced(noted)).toBe('take a bed');
      expect(ChoicePrice.priced({ ...noted, priced: { coin: 4 } })).toBe('take a bed, 4 coin');
      expect(ChoicePrice.fee({ ...noted, priced: { coin: 4 }, disabled: 'It costs 4 coin, and you have 1.' })).toBe('');
    });
  it('is parsed out of no words in the choice\'s own code', () => {
    const read = ['choice-list.ts', 'choice-price.ts']
      .map(f => readFileSync(join(import.meta.dir, '../../src/presentation', f), 'utf8')).join('\n');
    for (const gone of ['(\\d+ coin)$/', '/coin$/']) { expect(read).not.toContain(gone); }
  });
});
