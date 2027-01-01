import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Withheld } from '../../src/ui/withheld';

// A refusal's reason said where the refusal is drawn (OR-9899, careful-reader v3-1, P81): Myriil would not deal with
// one who beat Morrow until the ride's loss was made good, and the journal said so, but the store said only "Myriil
// will not serve you". What set the refusal taught the reason (RefusalReasons: read from what the rule does, never
// from its words), and the company knowing it, the refused row says it; a refusal no one gave a reason for is said
// as it was.
const store = `
  Place shop "the store" is room.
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
    const t = await Tiny.start(store, { horizon: [], unread: true });
    await t.play('Wait a while');
    expect(t.world.related('knows').some(f => f.args[1] === 't__shut')).toBe(true);
    expect(wanting(t, /loaf/)).toBe('Myriil will not deal with you until the loss of Morrow\'s ride is made good.');
    expect(wanting(t, /nails/)).toBe('Hob will not serve you.');
  });
  it('says that they refuse before what they have against the company, where the reason does not (OR-14240)', async () => {
    const t = await Tiny.start(store.replace('Myriil will not deal with you until the loss of Morrow\'s ride is made good.',
      'Myriil keeps a drawer of unpaid notes, and every one has a crest on it.')
      .replace('Assert refusesService(keeper, party). }', 'Assert refusesService(keeper, party). Assert soured(keeper, party). }'), { horizon: [], unread: true });
    await t.play('Wait a while');
    expect(wanting(t, /loaf/)).toBe('Myriil will not serve you. Myriil keeps a drawer of unpaid notes, and every one has a crest on it.');
  });
  // Sent with the founder's things to Myriil, a mage had read at her counter that what her aim waited on was still to
  // be found, and been led off to a mill (OR-13665).
  it('is the aim\'s next step to lift, its reason beside it, where the one refusing is whom the aim goes to', async () => {
    const t = await Tiny.start(store.replace('  Goal false.', `
      Action make_good "Make good the loss of the ride" at shop with keeper {
        Requires refusesService(keeper, actor). Time 1. On success { Retract refusesService(keeper, actor). } }
      Objective sell when not cleared(party) toward keeper "Sell the ring to {keeper}.".
      Relation cleared(group).
      Goal false.`), { horizon: [], unread: true });
    await t.play('Wait a while');
    t.follow('sell');
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/^Make good the loss of the ride/)]);
    expect(t.glance.continuance?.said).toBe('Myriil will not deal with you until the loss of Morrow\'s ride is made good.');
  });
});
