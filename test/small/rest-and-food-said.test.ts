import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// What resting and eating do is said on their rows (OR-6189, split from FH-14: rest's words stood in care.kyr with
// nothing holding them, and what eating did was said nowhere): a rest mends strength, mana and bleeding and not poison,
// and food eaten is the day's meal, mending no wound.
const shrine = `
  Place vale "the vale" is settlement.
  Place shrine "the shrine" is room within vale at 0, 0 outdoors.
  Initially Assert restful(shrine).
  Company party "You" of 1 at shrine.
  Kind loaf "bread and cheese" like ale worth 0 described "A heel of loaf and a piece of hard white cheese." using { Heal (1d4) health to ally. }.
  Initially Assert food(loaf).
  Item bread "your bread and cheese" is loaf at shrine.
  Initially Set quantity(party, rations) to 2.
  Goal false.`;
const about = (t: Tiny, label: RegExp): string | undefined => {
  const all = (acts: { label: string; about?: string; children?: unknown[] }[]): { label: string; about?: string }[] =>
    acts.flatMap(a => [a, ...all((a.children ?? []) as typeof acts)]);
  return all([...t.screen.camp, ...t.screen.items.flatMap(i => i.acts)]).find(a => label.test(a.label))?.about;
};

describe('a rest and a meal', () => {
  it('say what each mends, and what it does not', async () => {
    const t = await Tiny.start(shrine, { horizon: ['care', 'needs', 'belongings'] });
    expect(about(t, /^Rest/)).toContain('strength and mana back, and bleeding is stopped; poison is not mended');
    await t.play('^Take');
    expect(about(t, /^Eat/)).toBe('Eaten now, it is the company\'s meal: hunger lifts, and no ration is eaten for a day. It mends no wound.');
  });
});
