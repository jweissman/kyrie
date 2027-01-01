import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';
import { WaysShown } from '../support/ways-shown';
import { FirstSpells } from '../../src/creation/first-spells';
import { Canon } from '../../src/canon/canon';
import { Spellcasting } from '../../src/rules/spellcasting';
import { MenuTree } from '../../src/frame/menu-tree';
import { PlaceQuestion } from '../../src/frame/place-question';
import type { Frame } from '../../src/creation/protocol';
import { Doable, type Row } from '../../src/presentation/doable';

// What a caster of the first level knows answers what a first hour asks (OR-11120, DR-395): twelve lives of a mage, a
// cleric and a bard, as they are made, were led sixty moves each, and not one was offered a spell for an act they met.
// Each asks here what those lives met: letters nobody reads, a watcher to be gone by, a thing too heavy, a catch made
// not to look like one, and the dark way down. The spell is the calling's own or one of the first three it is given;
// no place names it.
const hour = (of: number) => `
  Place hall "the hall" is room underground 1 down.
  Place foot "the foot of the stair" is room underground 2 down.
  Passage stair "the stair" is stair between hall and foot.
  Company party "You" of ${of} at hall.
  Thing stone "a standing stone" at hall { State standing "A standing stone, letters cut across it.". }
  Thing casket "a stone casket" at hall { State sealed "A casket, its lid one piece with it.". State open "It is open.". }
  Relation read(). Relation gone(). Relation moved(). Relation felt().
  Action read_stone "Read the letters on the stone" at hall { Requires capable(actor, lore) and not read().
    On success { Assert read(). } Result "The letters say who lies here.". }
  Action steal_out "Steal by the sleeper" at hall { Requires capable(actor, stealth) and not gone().
    On success { Assert gone(). } Result "Nothing turns to look.". }
  Action heave_block "Heave the block aside" at hall { Requires capable(actor, brawn) and not moved().
    On success { Assert moved(). } Result "It grates over the flags.". }
  Action feel_casket "Feel along the lid for the catch" at hall {
    Requires state(casket, sealed) and (capable(actor, lockwork) or capable(actor, catches)) and not felt().
    Resolve check(actor, lockwork, dc_formidable).
    On success { Assert felt(). Retract state(casket, sealed). Assert state(casket, open). } On failure { Assert felt(). }
    Result "The catch turns over.". Otherwise "The catch will not turn.". }
  Goal false.`;
const as = async (classId: string, way?: string, beside?: string, world = hour) => {
  const spells = way ? FirstSpells.picks(way, FirstSpells.own(classId)) : undefined;
  const party = [{ name: 'Aud', raceId: 'human', classId, traits: way ? [way] : [], ...spells ? { spells } : {} },
    ...beside ? [{ name: 'Edric', raceId: 'human', classId: beside }] : []] as never[];
  const t = await Tiny.start(world(party.length), { horizon: ['care', 'elements', 'probing'], party, unread: true });
  await t.perform('wait');
  return t;
};
const rows = (t: Tiny, words: RegExp): Row[] => Doable.flat(Doable.of(t.glance, t.screen))
  .filter(r => words.test(r.label) && !r.opens);
const live = (t: Tiny, words: RegExp) => rows(t, words).filter(r => r.does).map(r => r.note);

// One hurt on the road and whoever is with him, as data/origins/prologue.kyrt has the woodcutter and her brother; and a
// boat, whose seams want the same skill and no healing.
const road = () => `
  Place road "the road in" is room outdoors.
  Company party "You" of 1 at road.
  Person sister "the woodcutter" at road { Role "a woodcutter". Peaceable. }
  Person brother "her brother" at road { Role "a man on a door". Peaceable.
    State hurt "His leg is tied up in a shirt.". State bandaged "His leg is bandaged.". }
  Initially Assert suits(brother, treating).
  Relation answered(). Relation paid().
  Action see_leg(actor: group, site: place) "Tend his leg first" { Speaker sister.
    Requires at(actor, site) and at(sister, site) and not answered(). Resolve check(actor, mending, dc_formidable).
    On success { Assert answered(). Assert paid(). Assert state(brother, bandaged). Retract suits(brother, treating). }
    On failure { Assert answered(). }
    Result "'He won't be wanting this again,' says the woodcutter.". Otherwise "It is still bleeding.". }
  Thing boat "a boat" at road { State leaking "Its seam is open.". State sound "It is sound.". }
  Action caulk "Pay the open seam" at road { Requires state(boat, leaking). Resolve check(actor, mending, dc_formidable).
    On success { Retract state(boat, leaking). Assert state(boat, sound). } Result "It holds.". Otherwise "It opens again.". }
  Goal false.`;

describe('a first-level caster\'s own spells, in a first hour', () => {
  it('a cleric reads the letters by one prayer, and goes by a watcher in the fog of another', async () => {
    const t = await as('cleric', 'oceanist');
    expect(live(t, /^Read the letters/)).toEqual(['you cast Comprehend Languages · 1st-level slot']);
    expect(live(t, /^Steal by/)).toEqual(['you cast Obscuring Mist · 1st-level slot']);
    // In a lens too, where the act is drawn by the row made for it (Doable.choice).
    const led = Object.values(t.glance.lenses).flatMap(l => [...l.promoted, ...l.rest])
      .find(l => /Read the letters|standing stone/i.test(l.label))!;
    expect(Doable.choice(t.glance, t.screen, led.choice, led)).toMatchObject({ cast: { brief: 'Comprehend Languages' } });
    expect(live(t, /^Heave the block/)).toEqual([]);
    expect(live(t, /feel along the lid/i)).toEqual([]);
    await t.perform(rows(t, /^Steal by/).find(r => r.does)!.does!);
    expect(t.world.related('t__gone')).toHaveLength(1);
  });
  it('a cleric of Knowledge finds the catch with a domain prayer', async () => {
    const t = await as('cleric', 'temple_scribe');
    expect(live(t, /feel along the lid/i)).toEqual(['you cast Detect Secret Doors · 1st-level slot']);
    await t.perform(rows(t, /feel along the lid/i).find(r => r.does)!.does!);
    expect(t.world.one('state', 't__casket')).toBe('t__open');
  });
  it('a cleric\'s slots are named for the prayers that are hers before the two that every cleric has', async () => {
    const t = await as('cleric', 'oceanist');
    const her = (t.campaign as unknown as { creatures: CreatureStore }).creatures.get('t__party_1');
    const shared = ['comprehend_languages_divine', 'obscuring_mist_divine'];
    const own = Spellcasting.known(her).filter(id => !shared.includes(id)), first = her.state.prepared![0]!;
    expect(shared.every(id => her.base.abilities.includes(id))).toBe(true);
    expect(first.slice(0, own.length).every(id => own.includes(id))).toBe(true);
  });
  it('a bard goes by behind an image, and finds a hidden catch, sure, with no hand for locks', async () => {
    const t = await as('bard');
    expect(live(t, /^Steal by/)).toEqual(['you cast Silent Image · 1st-level slot']);
    const felt = rows(t, /feel along the lid/i).find(r => r.does)!;
    expect(felt.note).toContain('you cast Detect Secret Doors · 1st-level slot');
    await t.perform(felt.does!);
    expect(t.world.one('state', 't__casket')).toBe('t__open');
  });
  it('a hand for locks may try the catch, and the spell is offered beside it where the hand may well fail', async () => {
    const t = await as('bard', undefined, 'thief'), felt = live(t, /feel along the lid/i);
    expect([...new Set(felt)]).toEqual(['Edric', 'you cast Detect Secret Doors · 1st-level slot']);
    // Side by side, on the first page of what the casket asks, the try that may fail and the spell that does not.
    const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const asked = PlaceQuestion.asking({ ...frame, menu: MenuTree.kept(frame) }, 't__casket#look')!.rows.slice(0, 2);
    expect(asked.map(r => [/^Feel along/.test(r.label), r.cast?.said.split(' · ')[0]]))
      .toEqual([[true, undefined], [true, 'you cast Detect Secret Doors']]);
    // Told apart on a phone too, where neither has room for who does it: the spell's name alone, and its emblem.
    expect(asked[1]).toMatchObject({ cast: { brief: 'Detect Secret Doors' }, emblem: expect.any(String) });
    expect(asked[0]!.emblem).toBeUndefined();
  });
  it('a transmuter stands tall enough for what is too heavy', async () => {
    const t = await as('mage', 'transmuter');
    expect(live(t, /^Heave the block/)).toEqual(['you cast Enlarge Person · 1st-level slot']);
  });
  it('a mage raises Mage Armor before the way down, and is led on with it standing', async () => {
    const t = await as('mage', 'abjurer');
    t.look();
    expect(t.glance.acts[0]!.label).toBe('Cast Mage Armor');
    await t.perform(t.glance.acts[0]!.command!);
    t.look();
    expect(t.glance.acts.some(a => /Mage Armor/.test(a.label))).toBe(false);
    // An hour, which outlasts whatever is met in it.
    expect(t.campaign.creatureStore.peek('t__party_1').state.conditions)
      .toContainEqual(expect.objectContaining({ id: 'mage_armored', clock: 'world-time' }));
  });
  it('the ward led first stands on the page itself, though every other row of it is a way on', async () => {
    const t = await as('mage', 'abjurer', undefined, of => `
      Place fell "the fell" is room outdoors. Place works "the old works" is site.
      Place hall "the hall" is room within works underground 1 down.
      Place race "the race" is room within works underground.
      Place stope "the old stope" is room within works underground.
      Place foot "the foot of the stair" is room within works underground 2 down.
      Passage mouth "the mouth" is path between fell and hall. Passage cutting "the cutting" is path between hall and race.
      Passage level "the level" is path between hall and stope. Passage stair "the stair" is stair between hall and foot.
      Company party "You" of ${of} at fell. Goal false.`);
    await t.perform('go(t__mouth,t__hall)');
    expect([t.glance.acts[0]!.label, t.glance.onward!.length]).toEqual(['Cast Mage Armor', 3]);
    const page = WaysShown.page(t)!;
    expect([page.rows[0]!.label, page.rows.at(-1)!.label]).toEqual(['Cast Mage Armor', 'Back to the fell']);
    expect([page.rows.length, WaysShown.lost(t)]).toEqual([PlaceQuestion.room, []]);
  });
  it('no mage is given for a first spell what a mage can do already', () => {
    const first = Canon.classes.mage!.specializations!.map(way => FirstSpells.picks(way, FirstSpells.own('mage')).slice(0, 3));
    expect(first.filter(hand => hand.includes('comprehend_languages'))).toEqual([]);
    // The abjurer has a ranged attack, a ward and an illusion.
    expect(FirstSpells.picks('abjurer', FirstSpells.own('mage')).slice(0, 3))
      .toEqual(['orb_of_sound_lesser', 'armor', 'silent_image']);
  });
  it('a cure does outright for one hurt by the road what a hand may well fail at, and she says the same for it', async () => {
    const t = await as('bard', undefined, undefined, road), leg = rows(t, /his leg/), cure = leg.find(r => /cast Cure/.test(r.note ?? ''))!;
    expect(cure.note).toContain('you cast Cure Light Wounds · 1st-level slot');
    // Not for the boat beside him, which a mender mends.
    expect(rows(t, /seam/).filter(r => /Cure/.test(r.note ?? ''))).toEqual([]);
    await t.perform(cure.does!);
    expect(t.world.related('t__paid')).toHaveLength(1);
    const told = t.campaign.history.at(-1)!.response ?? '';
    expect(told).toContain('You cast Cure Light Wounds.');
    expect(told).toContain('He won\'t be wanting this again');
  });
});
