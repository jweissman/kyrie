import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// Who came at the company in the midst of something done at once is told between it and the fight, as the last words of
// what was done, and once: on the mage's first hour "Wenna Hale lights a torch. The corpse-lights come at you." was
// told again under "The fight is won.", and "The mouther comes at you without a sound." under "The fight is lost."
// (the engagement had left the onslaught among what the act was told to have set off, compared with the whole of its
// response). The barrow-king's chamber in miniature (test/small/barrow-king-told), his warning spent as a light is lit.
const howe = `
  Place flutes "the fluted hall" is room underground.
  Place throne "the high chamber" is room underground.
  Passage high "the steps up" is steps between flutes and throne.
  Company party "You" of 1 at flutes.
  Person king "the barrow-king" at throne {
    Role "the last king of the Barrow-Kin". Species revenant. Level 1. Temperament territorial. Lair throne.
    Warns "The king on the seat lifts his skull from his chest.".
  }
  Action pry(actor: group, site: place) "Lever the small stones out of the wall" {
    Time 1 hour. Requires at(actor, site). Result "It takes the best part of an hour.".
  }
  Goal false.`;
describe('who comes at the company as something is done', () => {
  it('is told once, between what was done and the fight', async () => {
    const t = await Tiny.start(howe, { horizon: ['inhabitants', 'belongings'],
      party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }], unread: true });
    await t.perform('light_item(t__party_1__torch)');
    await t.perform('go(t__high,t__throne)');
    // The time he gave is up.
    t.campaign.commitWorld(t.world.apply([{ kind: 'set', call: ModuleWriter.call('patience', 't__king'),
      value: ModuleWriter.number(0) }]));
    await t.perform('light_item(t__party_1__candle)');
    const said = (t.leaf.exchange?.lines ?? []).map(l => l.text);
    expect(t.campaign.history.at(-1)!.prelude?.response).toBe('You light a candle. The barrow-king comes at you.');
    const perceived = t.campaign.history.at(-1)!.prelude?.perceptions;
    expect(perceived?.find(p => p.assailants?.includes('t__king'))?.text).toBe('The barrow-king comes at you.');
    expect(said[0]).toBe('You light a candle. The barrow-king comes at you.');
    expect(said.filter(l => l.includes('comes at you'))).toHaveLength(1);
    expect(said.some(l => /^The fight is won\b/.test(l))).toBe(true);
  });
  // So with a warning that stops something done: told after it, among what happened, not also as its last words (the
  // bone hall's wall levered out had told "The corpse-lights stand their ground and watch you." under it, and again).
  it('a warning that stops something done is told once, after it', async () => {
    const t = await Tiny.start(howe, { horizon: ['inhabitants', 'belongings'],
      party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }], unread: true });
    await t.perform('light_item(t__party_1__torch)');
    await t.perform('go(t__high,t__throne)');
    // As if he had lost sight of the company: he warns it again as it works, in other words than at first (OR-11699).
    t.campaign.commitWorld(t.world.apply([{ kind: 'retract', call: ModuleWriter.call('warned', 't__king', 'party') }]));
    await t.perform('t__pry(party,t__throne)');
    expect(t.campaign.history.at(-1)!.response).toBe('It takes the best part of an hour. The barrow-king would '
      + 'still have you gone.');
    const said = (t.leaf.exchange?.lines ?? []).map(l => l.text);
    // How long he will wait is said with it (WarningWait).
    expect(said.slice(0, 2)).toEqual(['It takes the best part of an hour.',
      expect.stringMatching(/^The barrow-king would still have you gone. Stay, and in \d+ minutes it will be on you\.$/)
    ]);
    expect(said.filter(l => l.includes('have you gone'))).toHaveLength(1);
  });
});
