import { describe, expect, it } from 'bun:test';
import { Creation } from '../../../web/engine/creation';
import { CreationFlow } from '../../../src/creation/creation-flow';
import { ComposedOptions } from '../../../web/reader/creation/composed-options';
import type { Setting } from '../../../src/creation/protocol';
import { Tiny } from '../../support/tiny';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › A card to begin with (the owner, 29
// November, late: "Maybe you have to choose one to start and they offer two negatives along with an unusual perk";
// register OR-2580; doc/design/arcana-2026-11-29.md). Where the setting offers the black cards (data/origins/
// making.json's cards: every drawn country), creation asks which came into the life's hands before all this: each card
// drawn as its face (a cell of assets/cards.png), its gift, its price and its perk said plainly, taken by a hold; and
// None of them, which a life set out at once is given. The card chosen is carried from the first, and worn.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const core: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', pronouns: 'she' }],
  offers: { ancestries: making.ancestries, callings: making.callings, perks: making.perks, cards: making.cards,
    unasked: making.unasked as Setting['offers'] extends { unasked?: infer U } ? U : never } };
describe('Character › A card to begin with', () => {
  it('asks which black card came into the life\'s hands, each its face, its price and its gift said plainly', () => {
    const step = new CreationFlow(core, Creation.catalog()).steps().find(s => s.id === 'card')!;
    expect(step.ask).toBe('Before all this, a card came into your hands. Which?');
    // Five cards and none (the owner's Aphrodite and Winter, 29 November, night, each a sheet of its own).
    expect(step.cards.map(c => c.id)).toEqual(['masked_heart', 'horned_bride', 'bonfire', 'aphrodite', 'winter', 'none']);
    expect(step.cards.slice(0, 3).map(c => c.figure)).toEqual([0, 1, 2].map(at => ({ sheet: 'cards', at, of: 3, w: 128,
      h: 200 })));
    expect(step.cards.slice(3, 5).map(c => c.figure)).toEqual(['aphrodite', 'winter'].map(sheet => ({ sheet, at: 0,
      of: 1, w: 128, h: 200 })));
    const bride = step.cards[1]!;
    expect(bride.say).toContain('Its price: you eat twice as often. No one who sees her yields to you');
    expect(bride.say).toContain('Its gift: she keeps the watch');
    expect(bride.entry?.facts.map(([k]) => k)).toEqual(['Carried', 'In a fight', 'Its price', 'Its gift']);
    expect(step.press).toEqual({ kind: 'hold', take: 'Keep this card', ms: expect.any(Number) });
    expect(ComposedOptions.of(step).figures).toBe(true);
    // Unchosen, a life sets out with none.
    expect(step.drawn).toBe('none');
  });
  it('is not asked where the setting offers no card', () => {
    const plain = { ...core, offers: { ...core.offers, cards: undefined } };
    expect(new CreationFlow(plain, Creation.catalog()).steps().some(s => s.id === 'card')).toBe(false);
  });
  it('takes a card, or none, and the card taken is carried from the first', () => {
    const flow = new CreationFlow(core, Creation.catalog());
    flow.choose('to', 'card');
    flow.choose('card', 'bonfire');
    expect(flow.member.charm).toBe('bonfire');
    expect(flow.review().find(r => r.step === 'card')).toEqual({ step: 'card', head: 'Carries', name: 'The Bonfire' });
    flow.choose('to', 'card');
    flow.choose('card', 'none');
    expect(flow.member.charm).toBeUndefined();
  });
  it('sets out carrying the card chosen, worn', async () => {
    const t = await Tiny.start('Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard. Goal false.',
      { horizon: ['arcana'], party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', charm: 'horned_bride' }] });
    const card = t.campaign.readout.creatures[0]!.state.inventory!.find(i => i.definition === 'horned_bride');
    expect(card?.equipped).toBe(true);
  });
});
