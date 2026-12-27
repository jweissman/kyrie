import { describe, expect, it } from 'bun:test';
import { Creation } from '../../web/engine/creation';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { CanonValidation } from '../../src/canon/canon-validation';
import { CreationFlow } from '../../src/creation/creation-flow';
import { CreationLots } from '../../src/creation/creation-lots';
import type { Setting } from '../../src/creation/protocol';
import { Tiny } from '../support/tiny';
import { Loadouts } from '../../src/rules/loadouts';
import { Creation as Rules } from '../../src/rules/creation';
import { Traits } from '../../src/ports/traits';

// The loadouts (the owner, 25 December; DR-419): a life's starting equipment as a perk, each named, one drawn for a
// life by lot; a calling that wears cloth alone always draws simple gear.
const catalog = ItemCatalog.canon, simple = ['conjurers_trunk', 'unseen_guest', 'diviners_ring', 'duellists_bequest',
  'long_stride', 'hedge_walker'];
const made = (classId: string, perk?: string) => new Content('lot').createCreature(catalog, `${classId}-${perk}`,
  { raceId: 'human', classId, ...perk ? { perk } : {} });
// What a life has taken up, and what it only carries.
const kit = (classId: string, perk?: string) => {
  const c = made(classId, perk), all = c.state.inventory ?? [];
  return { c, worn: all.filter(i => i.equipped).map(i => i.definition),
    packed: all.filter(i => !i.equipped).map(i => i.definition), ...catalog.equipment(c) };
};
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' },
  origins: [{ id: 'wanderer', title: 'Wandering', choice: 'You come with your trade', background: 'drifter' }], names,
  party: [Creation.protagonist('human', 'perk', names)] };

describe('the loadouts', () => {
  it('are nineteen perks, each named and offered by lot, each thing it carries one of the catalog', () => {
    const all = Loadouts.all(), said = all.map(id => Traits.of(id)!.name);
    expect([all.length, new Set(said).size]).toEqual([19, 19]);
    expect(all.flatMap(id => Loadouts.of(id).filter(kind => !catalog.has(kind)).map(kind => `${id}: ${kind}`))).toEqual([]);
    expect(all.filter(id => !Loadouts.of(id).length || !Traits.of(id)!.description)).toEqual([]);
    expect(CanonValidation.problems()).toEqual([]);
  });
  it('are drawn among the simple alone by a calling that wears cloth and nothing else: a mage, a monk', () => {
    expect(Loadouts.all().filter(id => Loadouts.simple(catalog, id))).toEqual(simple);
    expect(['mage', 'monk', 'mystic'].map(c => Loadouts.table(catalog, c))).toEqual([simple, simple, simple]);
    expect(['warrior', 'cleric', 'thief', 'ranger'].map(c => Loadouts.table(catalog, c).length)).toEqual([19, 19, 19, 19]);
    const keys = Array.from({ length: 40 }, (_, i) => `life ${i}`);
    expect(new Set(keys.map(k => Loadouts.drawn(Loadouts.table(catalog, 'warrior'), k))).size).toBeGreaterThan(10);
    expect(keys.map(k => Loadouts.drawn(simple, k))).toEqual(keys.map(k => Loadouts.drawn(simple, k)));
  });
  it('are taken up from the start: the armour worn, the shield borne, the first weapon in hand', () => {
    const plain = kit('warrior'), bishop = kit('warrior', 'bishops_panoply');
    expect(bishop.worn).toEqual(['heavy_mace/plus3', 'plate/plus3', 'round_shield/plus3']);
    expect([bishop.armorAc, bishop.shield, bishop.weapon.damage, bishop.modifiers.toHit])
      .toEqual([10, 4, catalog.get('heavy_mace/plus3').weapon!.damage, 3]);
    expect([plain.shield, plain.worn.length]).toEqual([undefined, 2]);
    expect(kit('mage', 'conjurers_trunk')).toMatchObject({ modifiers: { evasion: 20, ac: -1, toHit: 2 },
      packed: expect.arrayContaining(['wand_of_magic_missile']) as string[] });
  });
  // Of nineteen a cleric could use two whole, and a thief five; one dealt a harness and a sword of flames went into her
  // first fight in neither, told nothing of why (OR-11500).
  it('are the life\'s to use, whatever its calling: each thing carried is worn, in hand, or can be taken up', () => {
    const callings = Creation.catalog().callings.map(c => c.id), refused: string[] = [];
    for (const calling of callings) {
      for (const perk of Loadouts.table(catalog, calling)) {
        const { c } = kit(calling, perk);
        refused.push(...Loadouts.of(perk).filter(k => catalog.has(k) && !Rules.canEquip(catalog, c, k))
          .map(k => `${calling}, ${perk}: ${k}`));
      }
    }
    expect(callings.length).toBeGreaterThan(8);
    expect(refused).toEqual([]);
    expect(Rules.canEquip(catalog, { classId: 'cleric' }, 'plate/plus1')).toBe(false);
  });
  it('are put on again once taken off, as what a calling starts with is, enchanted or plain', () => {
    const cleric = { classId: 'cleric' };
    expect(['splint', 'chainmail', 'light_warhammer', 'splint/plus2'].map(k => Rules.canEquip(catalog, cleric, k)))
      .toEqual([true, true, true, true]);
  });
  // Creation names the calling's best weapon for every life: with it, a warrior given a sword of flames had set out
  // with a battleaxe in hand, and looked fifteen pages for a way to draw the sword (returner-v3-2, OR-12494).
  it('put their own weapon in hand whatever weapon the calling is made with', () => {
    const held = (perk: string) => (new Content('lot').createCreature(catalog, `w-${perk}`, { raceId: 'human',
      classId: 'warrior', perk, weapon: 'battleaxe' }).state.inventory ?? []).filter(i => i.equipped)
      .map(i => i.definition).find(kind => catalog.get(kind).slot === 'weapon');
    const own = (perk: string) => Loadouts.of(perk).find(kind => catalog.get(kind).slot === 'weapon') ?? 'battleaxe';
    const all = Loadouts.table(catalog, 'warrior');
    expect(all.map(perk => [perk, held(perk)])).toEqual(all.map(perk => [perk, own(perk)]));
  });
  it('are things of the world: each can be put off, taken up again, and handed on', async () => {
    const t = await Tiny.start('Place green "the green" is room outdoors. Company party "You" of 1 at green. Goal false.',
      { horizon: ['belongings'], party: [{ name: 'Sabine', raceId: 'human', classId: 'warrior',
        perk: 'flamebearers_harness', weapon: 'battleaxe' }] });
    const may = () => t.campaign.offered().map(o => o.id);
    const act = (verb: string, kind: string) => may().find(id => id.startsWith(`${verb}(`) && id.includes(`__${kind},`));
    for (const kind of Loadouts.of('flamebearers_harness').map(k => k.replace('/', '_'))) {
      expect([kind, !!act('unequip_item', kind), !!act('put_item', kind)]).toEqual([kind, true, true]);
    }
    await t.perform(act('unequip_item', 'longsword_of_flames_plus1')!);
    await t.perform(act('equip_item', 'longsword_of_flames_plus1')!);
    expect(act('unequip_item', 'longsword_of_flames_plus1')).toBeDefined();
  });
  it('leave in the pack the weapons of one who fights with bare hands: a monk keeps their hands free', () => {
    const monk = kit('monk', 'long_stride'), thief = kit('thief', 'flamebearers_harness');
    expect(monk.packed).toEqual(expect.arrayContaining(['battleaxe/plus1', 'dagger/plus1']));
    expect([monk.armorAc, monk.weapon.damage, monk.modifiers.initiative]).toEqual([7, kit('monk').weapon.damage, 2]);
    expect(thief.worn).toEqual(expect.arrayContaining(['plate/plus1', 'longsword_of_flames/plus1', 'round_shield/plus2',
      'ring_of_fire_resistance']));
    expect(thief.modifiers.resist).toEqual({ fire: 10 });
  });
});

describe('the things the loadouts carry', () => {
  it('a shield is a base the enchantments are laid over, each a point more', () => {
    expect(['round_shield', 'round_shield/plus1', 'round_shield/plus3'].map(k => [catalog.get(k).name, catalog.get(k).modifiers?.ac]))
      .toEqual([['Round shield', -1], ['+1 round shield', -2], ['+3 round shield', -4]]);
    expect(catalog.get('round_shield/plus2').value).toBeGreaterThan(catalog.get('round_shield').value!);
  });
  it('bracers guard as a coat does and do not add to one: of two armours worn, the better counts', () => {
    expect(kit('warrior', 'storm_walker')).toMatchObject({ armorAc: catalog.get('chainmail/plus2').armor!.ac,
      worn: expect.arrayContaining(['chainmail/plus2', 'bracers_of_defense']) as string[] });
    expect(kit('mage', 'long_stride').armorAc).toBe(catalog.get('plate').armor!.ac);
  });
  it('boots of speed quicken and a ring of invisibility hides whoever wears them as a fight begins', () => {
    const [quick, unseen, foe] = [made('thief', 'quick_hand'), made('thief', 'unseen_guest'), made('warrior')];
    const b = Battle.encounter(new CreatureStore(catalog, [quick, unseen, foe]), [
      { creatureId: quick.id, team: 'fighters' as const }, { creatureId: unseen.id, team: 'fighters' as const },
      { creatureId: foe.id, team: 'goblins' as const }], { seed: 'lot' });
    const laid = b.events.flatMap(e => (e.type === 'status' ? [`${e.detail} on ${e.target}`] : []));
    expect(laid).toEqual(expect.arrayContaining([`srd_hastened on ${quick.id}`, `invisible on ${unseen.id}`]));
  });
  it('a rope of climbing is a rope wherever a way asks for one, and the staff of striking strikes twice', () => {
    expect(catalog.get('rope_of_climbing')).toMatchObject({ serves: ['rope'] });
    expect(catalog.equipment(made('cleric', 'last_rites')).hooks.onAttackHit).toMatchObject([{ kind: 'damage',
      damageType: 'force' }]);
  });
});

describe('a loadout at creation', () => {
  const lots = Creation.catalog().perks.filter(p => p.lot).map(p => p.id);
  const perkStep = (flow: CreationFlow) => flow.steps().find(s => s.id === 'perk')!;
  it('is one row of the perk step beside the gifts, on its first page, the same for the same life', () => {
    const flow = new CreationFlow(setting, Creation.catalog()), cards = perkStep(flow).cards.map(c => c.id);
    const drawn = cards.filter(id => lots.includes(id));
    expect([lots.length, drawn.length, cards.indexOf(drawn[0]!)]).toEqual([19, 1, CreationLots.after]);
    expect(perkStep(new CreationFlow(setting, Creation.catalog())).cards.map(c => c.id)).toEqual(cards);
    const row = perkStep(flow).cards.find(c => c.id === drawn[0])!;
    expect([row.name, !!row.aside, (row.say ?? '').includes('You begin with')]).toEqual([Traits.of(drawn[0]!)!.name, true, true]);
    expect(lots).not.toContain(flow.member.perk ?? '');
  });
  // "A battleaxe in hand", of somebody who had just taken a bishop's +3 mace and set out holding it (a blind player,
  // 27 December).
  it('is what creation says is in hand, where it puts a weapon there', () => {
    const c = Creation.catalog(), said: string[] = [];
    for (const { id: calling } of c.callings) {
      for (const perk of Loadouts.table(catalog, calling)) {
        const flow = new CreationFlow(setting, c), held = kit(calling, perk).worn.map(k => catalog.get(k))
          .find(thing => thing.slot === 'weapon');
        if (!held || !Loadouts.of(perk).some(k => catalog.get(k) === held)) { continue; }
        Object.assign(flow.member, { classId: calling, perk });
        if (!flow.life().at(-1)!.includes(`${held.name} in hand`)) { said.push(`${calling}, ${perk}: ${flow.life().at(-1)!}`); }
      }
    }
    const flow = new CreationFlow(setting, c);
    Object.assign(flow.member, { classId: 'warrior', perk: 'bishops_panoply' });
    expect([flow.life().at(-1), said]).toEqual(['A +3 heavy mace in hand.', []]);
    Object.assign(flow.member, { classId: 'monk', perk: 'long_stride' });
    expect(flow.life().at(-1)).toBe('Bare hands.');
  });
  it('is the life\'s own: another name draws again, and a mage who took one holds a simple one', () => {
    const flow = new CreationFlow(setting, Creation.catalog()), c = Creation.catalog();
    const draws = ['Wenna', 'Odo', 'Wren', 'Aldith', 'Bram', 'Cuthwin'].map(name => CreationLots.drawn(c,
      { ...flow.member, name, classId: 'warrior' }, setting.title)!.id);
    expect(new Set(draws).size).toBeGreaterThan(2);
    flow.member.classId = 'warrior';
    const lot = CreationLots.drawn(c, flow.member, setting.title)!.id;
    flow.choose('perk', lot);
    expect(flow.member.perk).toBe(lot);
    flow.member.classId = 'mage';
    CreationLots.kept(c, flow.member, setting.title);
    expect(simple).toContain(flow.member.perk ?? '');
    expect(simple).toContain(CreationLots.drawn(c, { ...flow.member, classId: 'monk' }, setting.title)!.id);
  });
});
