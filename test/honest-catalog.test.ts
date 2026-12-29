import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import monsters from '../data/catalog/monsters.json';
import { Canon } from '../src/canon/canon';
import { CanonRuntime } from '../src/canon/canon-runtime';
import { CanonValidation } from '../src/canon/canon-validation';
import { CatalogFields } from '../src/canon/catalog-fields';
import { Content } from '../src/content';
import { Creation } from '../src/rules/creation';
import type { Species } from '../src/rules/catalog-schema';

// The honest catalog (the SRD adaptation briefing, increment A, §14): what a record says is what Kyr does with it.
describe('a field nothing reads', () => {
  it('is in no record of the catalogs', () => {
    expect(CatalogFields.problems()).toEqual([]);
  });
  it('fails the canon\'s load: the unicorn as it was written, with its inert dr and resist', () => {
    const written = structuredClone(monsters.species.unicorn) as unknown as Record<string, unknown>;
    delete written.defenses;
    Object.assign(written, { dr: { magic: 10 }, resist: { acid: 10, cold: 10, electricity: 10 } });
    const species = Canon.species as Record<string, Species>;
    species.t_old_unicorn = written as unknown as Species;
    try {
      expect(CanonValidation.problems().filter(p => p.startsWith('species t_old_unicorn'))).toEqual([
        'species t_old_unicorn: unknown field dr', 'species t_old_unicorn: unknown field resist']);
    } finally { delete species.t_old_unicorn; }
  });
  it('fails in what a record holds too: a weapon\'s stats, a body\'s statistics, a source', () => {
    const species = Canon.species as Record<string, Species>, wolf = Canon.creature('wolf');
    species.t_wolf = { ...wolf, statistics: { ...wolf.statistics!, hp: 9 } as never,
      source: { ...wolf.source, srd: 'wolf' } as never };
    try {
      expect(CatalogFields.problems()).toEqual(['species t_wolf statistics: unknown field hp',
        'species t_wolf source: unknown field srd']);
    } finally { delete species.t_wolf; }
  });
  it('and a defense of the wrong shape fails, rather than lying inert', () => {
    const species = Canon.species as Record<string, Species>;
    species.t_wolf = { ...Canon.creature('wolf'), defenses: [{ kind: 'reduction', amount: 5, unless: ['silvery'] },
      { kind: 'resistance', to: ['fire'], amount: 5, mode: 'flat', bypass: true } as never] };
    try {
      expect(CanonValidation.problems().filter(p => p.startsWith('species t_wolf'))
        .map(p => p.replace(/defense \{.*\}/, 'defense'))).toEqual([
        'species t_wolf: defense: unknown attack tag silvery', 'species t_wolf: defense: unknown field bypass']);
    } finally { delete species.t_wolf; }
  });
});

describe('the last Orsino spells', () => {
  it('leaves no inert abilities or unplayable spells in the merged catalog', () => {
    expect(Object.keys(Canon.abilities).filter(id => CanonRuntime.referenceOnly(id))).toEqual([]);
    const spells = Object.keys(Canon.abilities).filter(id => Canon.abilities[id]!.spell);
    expect(spells.filter(id => !Creation.executable(id))).toEqual([]);
    const taught = new Content('the school').createCreature(ItemCatalog.canon, 'm', { raceId: 'human', classId: 'mage',
      abilities: ['minor_image', 'goodberry'] });
    expect(taught.base.abilities).toEqual(expect.arrayContaining(['minor_image', 'goodberry']));
  });
});

// The ratchet (§14): no playable ability does nothing (a power whose doing is the world's, Empathy, does it through the
// Kyr act that invokes it: Ability.world), and what the catalogs record they cannot run may not grow
// without this number, and the briefing, being changed with it. Counted after Orsino's generated records and Kyr's
// hand-written ones are merged, as the canon reads them: the keys of every `unsupported` record.
const UNSUPPORTED_LEDGER = 96;
describe('the ratchet', () => {
  it('has no playable ability that does nothing', () => {
    expect(Content.abilities.filter(a => !a.effects.length && a.id !== 'wait' && !a.world).map(a => a.id)).toEqual([]);
    // Each has a field act in the shared rules, including loose_at for object spells (field-magic.test.ts).
    expect(Content.abilities.filter(a => a.world).map(a => a.id).sort())
      .toEqual(['create_poison', 'detect_thoughts_divine', 'dimensional_lock', 'dimensional_lock_divine',
        'hold_portal', 'arcane_lock', 'wall_of_ice', 'wall_of_force',
        'wall_of_stone', 'wall_of_iron', 'passwall', 'stone_shape',
        'phase_door', 'locate_creature', 'stone_shape_divine', 'wall_of_stone_divine',
        'phase_door_travel',
        'empathy', 'goodberry', 'greater_teleport',
        'arcane_eye', 'arcane_mark', 'clairaudience_clairvoyance', 'detect_magic', 'detect_magic_divine',
        'detect_scrying', 'erase', 'false_vision', 'read_magic', 'read_magic_divine', 'augury_divine',
        'astral_projection_divine', 'clairaudience_clairvoyance_divine', 'false_vision_divine',
        'refuge_token_divine', 'screen_divine', 'scrying_divine', 'teleport_travel',
        'greater_teleport_travel', 'make_whole', 'mend_object', 'mend_object_divine', 'mind_reading',
        'planar_gate', 'planar_gate_divine', 'word_of_recall', 'teleport', 'shadow_walk',
        'discern_location', 'discern_location_arcane', 'greater_scrying', 'greater_scrying_arcane', 'heroes_feast',
        'mages_private_sanctum', 'refuge_token', 'screen', 'scrying', 'teleportation_circle', 'astral_projection',
        'arcane_sight', 'greater_arcane_sight', 'prying_eyes', 'greater_prying_eyes'].sort());
  });
  it('has no more unsupported mechanics than it had', () => {
    const families = [Canon.abilities, Canon.conditions, Canon.traits, Canon.items] as Record<string,
      { unsupported?: object }>[];
    const count = families.reduce((n, f) => n + Object.values(f)
      .reduce((m, e) => m + Object.keys(e.unsupported ?? {}).length, 0), 0)
      + Object.values(Canon.domains).reduce((n, d) => n + Object.keys(d.blessing?.unsupported ?? {}).length, 0);
    expect(count).toBeLessThanOrEqual(UNSUPPORTED_LEDGER);
  });
});
