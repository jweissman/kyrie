import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Tiny } from '../support/tiny';
import { SheetTold } from '../../src/frame/sheet-told';

// What was done is told with the act's own name (the exchange's act), and the sheet tells what is done from it by
// that name: it had read the act's words ("Have …", "Raise …", "Take up …"): AR-05. Each name the sheet keeps is an
// action of the rules.
describe('the act an exchange tells', () => {
  it('is named, and the sheet\'s are actions of the rules', async () => {
    const t = await Tiny.start(`
      Place adit "the old adit" is room underground.
      Company party "You" of 1 at adit.
      Initially Assert unlit(adit).
      Goal false.`, { horizon: ['belongings'], unread: true });
    await t.perform('light_item(t__party_1__torch)');
    expect(t.leaf.exchange?.act).toBe('light_item');
    const care = readFileSync('data/rules/care.kyr', 'utf8');
    const things = readFileSync('data/rules/belongings.kyr', 'utf8');
    expect([...SheetTold.things].filter(a => !new RegExp(`Action ${a}\\(`).test(things))).toEqual([]);
    expect(SheetTold.grows.size).toBeGreaterThan(0);
    expect([...SheetTold.grows].filter(a => !new RegExp(`Action ${a}\\(`).test(care))).toEqual([]);
  });
  // "Use on yourself" pressed twice on a wand's own page, and the page came back word for word (OR-11887).
  it('is told on the page of whoever carries the thing, in lines, and an act of the place is not', () => {
    const exchange = (act: string) => ({ exchange: { act, tone: 'act', notes: [],
      lines: [{ text: 'You recover 1 HP (7 HP).', kind: 'event' }] } }) as unknown as Parameters<typeof SheetTold.lines>[0];
    const [pack, sheet] = [{ pack: true }, { pack: false }];
    expect([pack, sheet].map(p => SheetTold.lines(exchange('use_item'), p))).toEqual([['You recover 1 HP (7 HP).'],
      ['You recover 1 HP (7 HP).']]);
    expect([SheetTold.lines(exchange('go'), pack), SheetTold.lines({}, pack)]).toEqual([[], []]);
    // What a letter says, where it is read alone (OR-13437).
    expect([pack, sheet].map(p => SheetTold.lines(exchange('read_item'), p).length)).toEqual([1, 0]);
  });
});
