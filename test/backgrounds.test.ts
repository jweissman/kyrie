import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { Canon } from '../src/canon/canon';
import { BackgroundCatalog, type BackgroundTables, type OrsinoBackground } from '../src/rules/background-catalog';
import { Overlays } from '../src/overlays';
import { Content } from '../src/content';
import { buildSetting, Template } from 'deem';
import { GenerationSetting } from '../src/canon/generation-setting';

// Orsino's 215 backgrounds, composed from its own rows and Kyr's kind tables: none written out by hand.
describe('backgrounds compiled from Orsino\'s rows and Kyr\'s kinds', () => {
  it('has every one of Orsino\'s, each with Orsino\'s scores, at most 3 to one, its gold and class', () => {
    // Orsino's 215, and the portraits' professions beside them (data/catalog/professions.json), each of a kind.
    const orsino = Object.values(Canon.backgrounds).filter(b => b.source.orsino);
    expect(orsino).toHaveLength(215);
    expect(Object.keys(Canon.backgrounds).length).toBeGreaterThan(500);
    expect(Canon.backgrounds.aphorist).toMatchObject({ name: 'Aphorist', kind: 'stage', painting: 'aphorist' });
    expect(Canon.backgrounds.champion).toMatchObject({ name: 'Champion', kind: 'arms', gold: 50, requiredClass: 'warrior',
      attributes: { strength: 3, constitution: 3, dexterity: 2, wisdom: 1, charisma: 2 }, skills: ['brawn', 'intimidation'] });
  });
  // M17-54: a trader's +4 charisma beside a bard's own made a first-level bard +6 to talk anyone round. No cap on a
  // quality, but less in raw numbers and more in what one knows: no background adds more than three to a score, and
  // one that would brings that score's skill (a trader's charisma, persuasion).
  it('gives a skill where a background\'s number was more than three', () => {
    expect(Canon.backgrounds.trader).toMatchObject({ attributes: { wisdom: 2, charisma: 3, intelligence: 3 } });
    expect(Canon.backgrounds.trader!.skills).toContain('persuasion');
    const all = Object.values(Canon.backgrounds);
    expect(Math.max(...all.flatMap(b => Object.values(b.attributes)))).toBe(3);
    expect(BackgroundCatalog.toned({ charisma: 5, wisdom: 4, strength: 1, intelligence: -2 }))
      .toEqual({ attributes: { charisma: 3, wisdom: 3, strength: 1, intelligence: -2 }, skilled: ['persuasion', 'insight'] });
  });
  it('gives a background what its kind means in Kyr, unless an overlay says otherwise', () => {
    // A woodcutter is of the wild kind, and nothing more is said of it.
    expect(Canon.backgrounds.woodcutter).toMatchObject({ kind: 'wild', skills: ['woodcraft'], contact: { channel: 'road' } });
    // A tracker reads country and moves quietly; an innkeeper keeps an inn and offers a bed.
    expect(Canon.backgrounds.tracker!.skills).toEqual(['woodcraft', 'stealth', 'insight']);
    expect(Canon.backgrounds.innkeeper).toMatchObject({ use: 'profession', routine: 'keeping the inn',
      offers: [{ kind: 'lodging', fee: 3 }] });
    expect(Canon.backgrounds.innkeeper!.contact).toBeUndefined();
  });
  it('carries Orsino\'s starting gear where Kyr has the item, and records what it lacks', () => {
    expect(Canon.backgrounds.medic!.gear).toEqual(['bandages', 'herbs']);
    expect(Canon.backgrounds.plague_doctor!.gear).toEqual(['herbs']);
    expect(Canon.backgrounds.plague_doctor!.omits).toEqual({ 'gear:mask': 'Kyr has no such item.' });
  });
  it('refuses a background of no kind, of two kinds, or an overlay for one that does not exist', () => {
    const orsino: Record<string, OrsinoBackground> = { a: { attributes: {}, gold: 0, source: { orsino: 'background:a' } },
      b: { attributes: {}, gold: 0, source: { orsino: 'background:b' } } };
    const tables = (kinds: Record<string, string[]>, overlay = {}): BackgroundTables => ({
      backgroundKind: { discriminator: 'kind', groups: kinds },
      backgroundKindMeaning: { discriminator: 'kind', groups: { x: { name: 'X' }, y: { name: 'Y' } } },
      backgroundOverlay: { discriminator: 'background', groups: overlay } });
    const has = () => true;
    expect(() => BackgroundCatalog.compile(orsino, tables({ x: ['a'] }), has)).toThrow('of no kind: b');
    expect(() => BackgroundCatalog.compile(orsino, tables({ x: ['a', 'b'], y: ['b'] }), has)).toThrow('two kinds');
    expect(() => BackgroundCatalog.compile(orsino, tables({ x: ['a', 'b'] }, { c: {} }), has)).toThrow('unknown background c');
  });
  it('makes characters as before: a hunter brings woodcraft and a rope, and Orsino\'s scores', () => {
    const elen = new Content('bg').createCreature(ItemCatalog.canon, 'elen', { raceId: 'elf', classId: 'ranger', backgroundId: 'hunter' });
    expect(Overlays.skills(elen)).toContain('woodcraft');
    expect(elen.state.inventory!.map(i => i.definition)).toContain('rope');
  });
  it('lets a Deem template draw a background of a kind from the same tables', () => {
    const deem = Template.bootstrapDeem({ seed: 7 }, buildSetting(GenerationSetting.tables as never,
      GenerationSetting.templates as never));
    const drawn = deem.evaluate('lookup(backgroundKind, "wild")') as string;
    expect(Canon.backgrounds[drawn]?.kind).toBe('wild');
    expect(deem.evaluate('findGroup(backgroundKind, "smith")')).toBe('arms');
  });
});
