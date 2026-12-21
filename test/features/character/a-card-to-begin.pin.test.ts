import { describe, expect, it } from 'bun:test';
import { Creation } from '../../../web/engine/creation';
import { CreationFlow } from '../../../src/creation/creation-flow';
import { CardDraw } from '../../../src/creation/card-draw';
import type { Member, Setting } from '../../../src/creation/protocol';
import { Tiny } from '../../support/tiny';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › A card to begin with (the owner, 29
// November, late, OR-2580; and 1 December, late: "Tarot cards are not for every character … a mystical background
// may draw an ordinary Major Arcana card if they want one … a forbidden card only after a 'difficult' choice";
// doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28), the Major Arcana; register OR-6087).
// Where the setting deals cards (data/
// origins/making.json's cards: every drawn country), a card is drawn at the making only by a life that asks it: a
// mystical life (an arcane caster's calling, a magical trade, by the catalog's flag) among the Major Arcana, and a
// life with a difficult choice in it (the catalog's explicit list: necromancy, the dark domains, a people, the
// commoner's standing, the margins) a darker card besides, said by the choice that drew it. Any other is not asked.
// Setting the cards aside is a choice, and what a life set out at once is given.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const core: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', pronouns: 'she' }],
  offers: { ancestries: making.ancestries, callings: making.callings, perks: making.perks, cards: making.cards,
    standings: making.standings, unasked: making.unasked as NonNullable<Setting['offers']>['unasked'] } };
const catalog = Creation.catalog();
const life = (m: Partial<Member>, setting = core) => new CreationFlow({ ...setting,
  party: [{ ...setting.party[0]!, ...m }] }, catalog);
const card = (flow: CreationFlow) => flow.steps().find(s => s.id === 'card');
const black = new Set(['masked_heart', 'horned_bride', 'bonfire', 'aphrodite', 'winter']);
describe('Character › A card to begin with', () => {
  it('is not offered to a warrior with no mystical life and no difficult choice', () => {
    expect(card(life({ classId: 'warrior' }))).toBeUndefined();
    expect(card(life({ classId: 'thief' }))).toBeUndefined();
  });
  it('deals a mage three of the Major Arcana, face down, and Set the cards aside', () => {
    const step = card(life({ classId: 'mage', traits: ['evoker'] }))!;
    expect(step.ask).toBe('You draw a card.');
    expect(step.present).toBe('draw');
    expect(step.cards).toHaveLength(4);
    const dealt = step.cards.slice(0, 3);
    expect(dealt.every(c => c.face?.down && !black.has(c.id) && c.face.lines.length === 0)).toBe(true);
    expect(dealt.map(c => c.name)).toEqual(['The first card', 'The second card', 'The third card']);
    expect(step.cards[3]).toMatchObject({ id: 'none', name: 'Set the cards aside' });
    expect(step.press).toEqual({ kind: 'hold', take: 'Keep this card', ms: expect.any(Number) });
    expect(step.how).toBe(CardDraw.how);
    // Only a card whose gift and drawback both hold is dealt (the rest wait on their rows).
    const offered = catalog.cards!.filter(c => c.arcanum?.dealt).map(c => c.id);
    expect(dealt.every(c => offered.includes(c.id))).toBe(true);
    expect(offered).toEqual(['the_fool', 'arcanum_hierophant', 'arcanum_strength', 'arcanum_hermit', 'arcanum_sun']);
    // Unchosen, a life sets out with none.
    expect(step.drawn).toBe('none');
  });
  it('deals the same life the same three', () => {
    const ids = (f: CreationFlow) => card(f)!.cards.map(c => c.id);
    expect(ids(life({ classId: 'mage' }))).toEqual(ids(life({ classId: 'mage' })));
  });
  it('turns a card over at a press: its numeral, its painting and its gift and drawback, plainly', () => {
    const flow = life({ classId: 'mage' }), id = card(flow)!.cards[0]!.id;
    flow.choose('face', id);
    const up = card(flow)!.cards[0]!;
    expect(up.face?.down).toBe(false);
    expect(up.face?.lines.map(([k]) => k)).toEqual(['Gift', 'Bound']);
    expect(up.face?.numeral).toMatch(/^(0|[IVX]+)$/);
    expect(up.face?.painting).toBeTruthy();
    expect(up.name).not.toMatch(/card$/);
  });
  it('deals a necromancer a darker card besides, and says which choice drew it', () => {
    const step = card(life({ classId: 'mage', traits: ['necromancer'] }))!;
    expect(step.ask).toBe('Your necromancy has drawn a darker card.');
    expect(step.cards.slice(0, 3).filter(c => black.has(c.id))).toHaveLength(1);
    // A commoner who is no caster draws only from the dark suit, its price said beside its gift.
    const low = life({ classId: 'warrior', standing: 'commoner' }), dark = card(low)!;
    expect(dark.ask).toBe('Your low birth has drawn a darker card.');
    expect(dark.cards.slice(0, 3).every(c => black.has(c.id))).toBe(true);
    low.choose('face', dark.cards[0]!.id);
    expect(card(low)!.cards[0]!.face?.lines.map(([k]) => k)).toEqual(['Gift', 'Price']);
  });
  it('says a difficult choice on its entry before it is chosen', () => {
    const flow = life({ classId: 'mage' }), way = flow.steps().find(s => s.id === 'specialty')!;
    expect(way.cards.find(c => c.id === 'necromancer')?.entry?.facts.at(-1))
      .toEqual(['Difficult', 'Necromancy: a darker card is drawn at the end of the making.']);
    expect(way.cards.find(c => c.id === 'evoker')?.entry?.facts.some(([k]) => k === 'Difficult')).toBe(false);
  });
  it('takes a card by its hold, or sets them aside; and a card no longer dealt is let go', () => {
    const flow = life({ classId: 'mage' }), id = card(flow)!.cards[1]!.id;
    flow.choose('to', 'card');
    flow.choose('card', id);
    expect(flow.member.charm).toBe(id);
    expect(card(flow)!.cards[1]!.face?.down).toBe(false);
    flow.choose('to', 'card');
    flow.choose('card', 'none');
    expect(flow.member.charm).toBeUndefined();
    flow.choose('card', id);
    flow.choose('calling', 'warrior');
    expect([flow.member.charm, card(flow)]).toEqual([undefined, undefined]);
  });
  it('reads a magical trade where the life before is asked', () => {
    const asked: Setting = { ...core, offers: { ...core.offers, unasked: [] } };
    expect(card(life({ classId: 'warrior', backgroundId: 'astrologer' }, asked))?.ask).toBe('You draw a card.');
    expect(card(life({ classId: 'warrior', backgroundId: 'astrologer' }))).toBeUndefined();
  });
  it('is not asked where the setting deals no card', () => {
    const plain = { ...core, offers: { ...core.offers, cards: undefined } };
    expect(card(life({ classId: 'mage' }, plain))).toBeUndefined();
  });
  it('sets out carrying the card chosen, worn', async () => {
    const t = await Tiny.start('Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard. Goal false.',
      { horizon: ['arcana'], party: [{ name: 'Wenna', raceId: 'human', classId: 'mage', charm: 'arcanum_sun' }] });
    const held = t.campaign.readout.creatures[0]!.state.inventory!.find(i => i.definition === 'arcanum_sun');
    expect(held?.equipped).toBe(true);
  });
});
