import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Withheld } from '../../src/ui/withheld';

// A refusal's reason said where the refusal is drawn (OR-9899, careful-reader v3-1, P81): Myriil would not deal with
// one who beat Morrow until the ride's loss was made good, and the journal said so, but the store said only "Myriil
// will not serve you". What set the refusal taught the reason (RefusalReasons: read from what the rule does, never
// from its words), and the company knowing it, the refused row says it; a refusal no one gave a reason for is said
// as it was.
const store = `
  Place shop "the store" is room at 0, 0.
  Company party "You" of 1 at shop.
  Person keeper "Myriil" at shop { Role "a storekeeper". Ancestry human. Peaceable. Pronouns she. }
  Person smith "Hob" at shop { Role "a smith". Ancestry human. Peaceable. Pronouns he. }
  Entity shut: fact "Myriil will not deal with you until the loss of Morrow's ride is made good.".
  Relation heard(group).
  Action buy_bread "Buy a loaf from Myriil" at shop with keeper { Requires not refusesService(keeper, actor). Time 1. }
  Action buy_nails "Buy nails from Hob" at shop with smith { Requires not refusesService(smith, actor). Time 1. }
  Rule word_comes when not heard(party) says "A rider has been to the store before you." teaches shut {
    Assert heard(party). Assert refusesService(keeper, party). }
  Rule smith_shuts when heard(party) and not refusesService(smith, party) { Assert refusesService(smith, party). }
  Goal false.`;
const wanting = (t: Tiny, label: RegExp) => Withheld.rows(t.campaign, []).find(r => label.test(r.choice.name))?.wanting;

describe('a refusal', () => {
  it('says its reason in the world\'s terms where the company knows it, and who refuses where none was given', async () => {
    const t = await Tiny.start(store, { horizon: [] });
    await t.play('Wait a while');
    expect(t.world.related('knows').some(f => f.args[1] === 't__shut')).toBe(true);
    expect(wanting(t, /loaf/)).toBe('Myriil will not deal with you until the loss of Morrow\'s ride is made good.');
    expect(wanting(t, /nails/)).toBe('Hob will not serve you.');
  });
});
