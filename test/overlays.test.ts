import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { Content, type CreatureGenerationContext } from '../src/content';
import { Canon } from '../src/canon/canon';
import { Overlays } from '../src/overlays';
import { Cast } from '../src/campaign/cast';
import { PlaySession } from '../src/session/play-session';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlayerView } from '../src/presentation/player-view';
import { ScreenModel } from '../src/ui/screen-model';
import { ModuleParser, type Person } from 'kyr-lang';
import { Played } from './support/played';

class Party {
  static readonly river = 'test/fixtures/march/serewater-march.campaign.json';
  static readonly quarry = 'test/fixtures/march/skellfold.campaign.json';
  static start(manifest: string, party?: CreatureGenerationContext[]) {
    return PlaySession.start(manifest, 'overlays', NodeBundleSource.shared, party);
  }
  static legal(s: PlaySession) { return PlayerView.choices(s.campaign).map(c => c.choice.id); }
  static readonly plain = [{ name: 'Ada', raceId: 'human', classId: 'fighter' }, { name: 'Bo', raceId: 'human', classId: 'fighter' },
    { name: 'Cy', raceId: 'human', classId: 'fighter' }] as CreatureGenerationContext[];
}

describe('backgrounds and professions are typed overlays from Orsino', () => {
  it('compose onto one character: Orsino stats, scaled gold, catalog gear and a skill, each with its source', () => {
    const base = new Content('overlay-test').createCreature(ItemCatalog.canon, 'x', { raceId: 'elf', classId: 'ranger' });
    const hunter = new Content('overlay-test').createCreature(ItemCatalog.canon, 'x', { raceId: 'elf', classId: 'ranger', backgroundId: 'hunter' });
    expect(hunter.base.dexterity - base.base.dexterity).toBe(2);
    expect(hunter.base.wisdom - base.base.wisdom).toBe(1);
    expect(hunter.state.gold - base.state.gold).toBe(2);
    expect(hunter.state.inventory).toContainEqual({ id: 'x__rope', definition: 'rope' });
    expect(base.state.inventory!.some(i => i.definition === 'rope')).toBe(false);
    expect(Overlays.contributions(hunter).filter(c => c.kind === 'skill')).toEqual([{ kind: 'skill', value: 'woodcraft', source: 'hunter' }]);
    expect(Canon.backgrounds.hunter!.source.orsino).toBe('background:hunter');
  });
  it('rejects compositions Orsino forbids or the model cannot mean', () => {
    const c = new Content('overlay-test');
    expect(() => c.createCreature(ItemCatalog.canon, 'x', { raceId: 'human', classId: 'fighter', backgroundId: 'medic' })).toThrow('requires the cleric class');
    expect(() => c.createCreature(ItemCatalog.canon, 'x', { raceId: 'human', classId: 'fighter', backgroundId: 'innkeeper' })).toThrow('is a profession');
    expect(() => c.createCreature(ItemCatalog.canon, 'x', { raceId: 'human', classId: 'fighter', professionId: 'hunter' })).toThrow('is a background');
  });
  it('the same overlay means the same thing in both installations', async () => {
    for (const manifest of [Party.river, Party.quarry]) {
      const s = await Party.start(manifest);
      const elen = s.campaign.state.creatures.find(c => c.name === 'Elen')!;
      expect(elen.backgroundId).toBe('hunter');
      expect(elen.state.inventory?.map(i => i.definition)).toContain('rope');
      expect(s.campaign.world.test({ kind: 'call', name: 'capable', args: ['party', 'woodcraft'] })).toBe(true);
    }
  }, 60000);
  it('change what a company can do: lockwork opens the stores, mending sets a bone, woodcraft calms the hound', async () => {
    // Over the ridge and in by the vestibule: the boar on the low path needs woodcraft or a ration.
    const toWorkshop = ['go(march__causeway_path,march__causeway)', 'go(march__ridge_track,march__ridge)',
      'go(hill__yard_track,hill__yard)', 'go(hill__arch,hill__vestibule)', 'go(hill__workshop_door,hill__workshop)'];
    const trained = await Party.start(Party.river), plain = await Party.start(Party.river, Party.plain);
    for (const s of [trained, plain]) { for (const c of toWorkshop) { await Played.leg(s, c); } }
    expect(Party.legal(trained)).toContain('change_thing(hill__padlock_pick)');
    expect(Party.legal(plain)).not.toContain('change_thing(hill__padlock_pick)');
    for (const s of [trained, plain]) { await Played.leg(s, 'go(hill__gallery_steps,hill__gallery)'); }
    expect(Party.legal(trained)).toContain('change_thing(hill__hound_soothe)');
    expect(Party.legal(plain)).not.toContain('change_thing(hill__hound_soothe)');
    expect(Party.legal(plain)).toContain('change_thing_paying(hill__hound_feed)');
    await Played.perform(trained, 'change_thing(hill__hound_soothe)'); await Played.leg(trained, 'go(hill__hoist_passage,hill__hoist)');
    await Played.perform(trained, 'rescue__heave_free(march__member_party_2)');
    expect(Party.legal(trained)).toContain('rescue__set_leg(party,hill__hoist)');
  }, 90000);
  it('wayfinding puts the region\'s roads on the map before the company has walked them', async () => {
    const explorer = await Party.start(Party.river, [{ name: 'Elen', raceId: 'elf', classId: 'ranger', backgroundId: 'explorer' },
      ...Party.plain.slice(1)]);
    const walker = await Party.start(Party.river, Party.plain);
    const regions = (s: PlaySession) => ScreenModel.build(s.campaign).region?.areas.map(a => a.name) ?? [];
    expect(regions(explorer)).toContain('Censer Hill foundry');
    expect(regions(walker)).not.toContain('Censer Hill foundry');
  }, 60000);
  it('a profession gives a person offers and a routine; an authored offer of the same kind wins', async () => {
    const s = await Party.start(Party.river);
    await Played.leg(s, 'go(march__oar_door,march__taproom)');
    const maud = ScreenModel.build(s.campaign).people.find(p => p.id === 'march__maud')!;
    expect(maud.acts.map(a => a.label)).toContain('Take a bed and supper — 3 coin');
    expect(s.campaign.module.pursuits?.some(p => p.actor === 'march__maud' && p.label === 'keeping the inn')).toBe(true);
    const own = { id: 'm', name: 'M', place: 'p', raceId: 'human', classId: 'commoner', level: 1, actions: [],
      professionId: 'innkeeper', offers: [{ kind: 'lodging', text: 'a cot', fee: 1 }] } as Person;
    const module = ModuleParser.parse('Module t "T" { Relation offers(group, service). Goal false. }');
    Cast.professions(module, [own], ItemCatalog.canon);
    expect(module.entities.some(e => e.type === 'service')).toBe(false);
  }, 60000);
});

describe('authored identity is never overwritten by generation', () => {
  it('keeps authored fields, fills open ones, records provenance and reports conflicts', () => {
    const p = { id: 'nera', name: 'Nera', place: 'shop', raceId: 'human', classId: 'commoner', level: 2, actions: [],
      authored: ['raceId', 'level'] } as Person;
    const conflicts: string[] = [];
    const cast = Cast.person(ItemCatalog.canon, p, { name: 'Nerys', raceId: 'dwarf', classId: 'fighter' }, conflicts);
    expect(cast.context).toMatchObject({ name: 'Nerys', raceId: 'human', classId: 'fighter', level: 2 });
    expect(cast.provenance).toMatchObject({ name: 'generated', raceId: 'authored', classId: 'generated', level: 'authored' });
    expect(conflicts).toEqual(['nera.raceId: generated dwarf ignored; authored human kept']);
    expect(() => Cast.person(ItemCatalog.canon, p, { hitPoints: 4 })).toThrow('not a field of a person');
  });
  it('gives way to an authored calling a generated people cannot follow', () => {
    const curate = { id: 'wenna', name: 'Someone', place: 'green', classId: 'cleric', level: 1, actions: [],
      authored: ['classId', 'level'] } as unknown as Person;
    const cast = Cast.person(ItemCatalog.canon, curate, { raceId: 'elf' });
    expect(cast.context).toMatchObject({ raceId: 'human', classId: 'cleric' });
    expect(cast.provenance?.raceId).toBe('default');
    expect(Cast.person(ItemCatalog.canon, curate, { raceId: 'dwarf' }).context.raceId).toBe('dwarf');
  });
});
