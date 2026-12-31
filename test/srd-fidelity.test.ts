import { armedAndRisen, fireElementals, summonedBreeds, provedEnhancementsAndRestoration, provedVersions,
  venomousBreeds } from './support/srd-proofs';
import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Canon } from '../src/canon/canon';
import { CreatureFidelity } from '../src/cli/srd-creature-fidelity';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import { SrdFidelityReport } from '../src/cli/srd-fidelity-report';
import { Content } from '../src/content'; import { GenerationRecords } from '../src/canon/generation-records';
import concordance from '../data/sources/srd35/concordance.json';
import type { Encounters } from '../src/cli/srd-encounters';
import { AtomicFile } from '../src/cli/atomic-file';
import { SrdManifest } from '../scripts/srd-manifest';
import { SrdCreatureManifest } from '../scripts/srd-creature-manifest';
import { SrdFeatManifest } from '../scripts/srd-feat-manifest';
import { SrdFirstLevel } from '../scripts/srd-first-level';
import { SrdSchool } from '../scripts/srd-school';

// The SRD fidelity census (doc/architecture/mission-21/rules/srd-fidelity.md) read from the catalog alone: the page is
// what scripts/srd-fidelity.ts writes from it (regenerate it after a catalog edit), its verdicts are the catalog's,
// and the concordance names only what there is. The encounters are kept (scripts/srd-fidelity.ts --encounters).
const kept = JSON.parse(readFileSync('data/sources/srd35/encounters.json', 'utf8')) as Encounters;
it('distinguishes held patterns from independent recovery rolls in the manifest', () => {
  const records = SrdManifest.entries();
  for (const id of ['hypnotic-pattern', 'rainbow-pattern']) {
    const pattern = records.find(r => r.id === id)!;
    expect(pattern.grade).toBe('E3');
    expect(pattern.missing).not.toContain('duration.concentration');
  }
  expect(records.find(r => r.id === 'scintillating-pattern')!.missing).toContain('duration.concentration');
});

it('counts both wizard-only titles in the appropriate book and task totals', () => {
  const book = SrdManifest.wizard();
  for (const [id, level] of [['mnemonic-enhancer', 4], ['mages-lucubration', 6]] as const) {
    expect(book[level]!.mapped).toContain(id);
    expect(SpellFidelity.listed(SrdManifest.spells[id]!, 'divine')).toBeUndefined();
  }
  expect(book.reduce((sum, row) => sum + row.total, 0)).toBe(377);
});

it('tracks every mapped version that still needs a correction, conversion or proof', () => {
  const entries = SrdManifest.entries(), rows = SpellFidelity.rows();
  expect(entries).toHaveLength(605);
  const strictTitles = entries.filter(e => e.grade === 'E3' && !e.differences?.length && !e.converted?.length);
  expect(strictTitles.length).toBeGreaterThanOrEqual(269);
  expect(strictTitles.filter(e => !e.pendingVariants?.length).length).toBeGreaterThanOrEqual(238);
  for (const e of entries.filter(e => e.mapped)) {
    const versions = rows.filter(r => r.srd === e.id);
    const strict = versions.filter(r => r.grades.identity === 'proved'
      && [...SpellFidelity.structural, ...SpellFidelity.resolution].every(k =>
        r[k].verdict === 'exact' || r[k].verdict === 'n/a'));
    expect(e.pendingVariants).toEqual(versions.filter(r => !strict.includes(r)).map(r => r.id));
    if (strict.length) { expect(strict.map(r => r.id)).toContain(e.mapped!); }
  }
});

describe('the SRD fidelity census', () => {
  it('counts travellers together and reads a limit on object size as one target', () => {
    for (const [id, key] of [['word_of_recall', 'word-of-recall'], ['greater_teleport', 'teleport-greater']] as const) {
      expect(SpellFidelity.row(id, key).target).toEqual({ verdict: 'exact', ours: 'several', theirs: 'several' });
    }
    for (const [id, key] of [['mend_object', 'mending'], ['make_whole', 'make-whole']] as const) {
      expect(SpellFidelity.row(id, key).target).toEqual({ verdict: 'exact', ours: 'one', theirs: 'one' });
      expect(SpellFidelity.row(id, key).save.verdict).toBe('differs');
    }
  });
  it('reports all evocations with every mapped variant and its unresolved fidelity fields', () => {
    const report = SrdSchool.report('evocation');
    expect(report.total).toBe(81);
    expect(Object.values(report.counts).reduce((sum, count) => sum + count, 0)).toBe(report.total);
    expect(report.entries.find(entry => entry.id === 'sound-burst')).toMatchObject({ grade: 'E3' });
    expect(report.entries.find(entry => entry.id === 'scorching-ray')).toMatchObject({ grade: 'E3',
      variants: [{ id: 'scorching_ray', executable: true, differences: [] }] });
    expect(report.entries.find(entry => entry.id === 'wall-of-force')?.missing).toContain('effect.create');
    expect(() => SrdSchool.report('not-a-school')).toThrow('Unknown or empty SRD school');
  });
  it('separates first-level source schools and domains from their executable local variants', () => {
    const report = SrdFirstLevel.report();
    const illusion = report.schools.find(school => school.name === 'illusion')!;
    expect(illusion.entries.find(entry => entry.id === 'color-spray')?.variants)
      .toContainEqual({ id: 'color_spray', tradition: 'arcane', school: 'illusion' });
    const divination = report.schools.find(school => school.name === 'divination')!;
    expect(divination.entries.find(entry => entry.id === 'true-strike')?.variants)
      .toContainEqual({ id: 'true_strike', tradition: 'arcane', school: 'divination' });
    const law = report.domains.find(domain => domain.name === 'Law')!;
    expect(law.localDomain).toBe('law');
    expect(law.domainVariants).toContain('protection_from_chaos');
    expect(law.entries[0]!.variants).toContainEqual({ id: 'protection_from_chaos', tradition: 'divine',
      school: 'abjuration', domain: 'law' });
    expect(report.domains.find(domain => domain.name === 'Luck')?.localDomain).toBeUndefined();
    expect(report.domains.find(domain => domain.name === 'Luck')?.domainVariants).toEqual([]);
    expect(report.domains.find(domain => domain.name === 'Luck')!.entries[0]!.variants)
      .toContainEqual({ id: 'entropic_shield', tradition: 'divine', school: 'abjuration' });
  });
  it('keeps every extracted SRD creature visible, mapped or not', () => {
    expect(SrdCreatureManifest.main([])).toBe(0);
    const records = JSON.parse(readFileSync('doc/architecture/mission-21/rules/srd-creature-manifest.json', 'utf8')) as
      { id: string; grade: string; mapped: { id: string }[]; capabilities: string[] }[];
    expect(records).toHaveLength(Object.keys(CreatureFidelity.monsters).length);
    expect(records.find(r => r.id === 'rat')?.mapped.map(m => m.id)).toEqual(['rat', 'rat/cellar']);
    expect(records.find(r => r.id === 'monstrous-spider-small')?.mapped).toMatchObject([
      { id: 'spider', seen: true, resolution: false }, { id: 'spider/pit', seen: false, resolution: true }
    ]);
    expect(records.find(r => r.id === 'snake-medium-viper')?.mapped).toMatchObject([
      { id: 'snake/medium_viper', seen: false, calls: ['summon_monster_ii', 'summon_monster_ii_divine'] }
    ]);
    const review = SrdCreatureManifest.placementReview(SrdCreatureManifest.entries());
    expect(review.find(r => r.form === 'spider/great/cave')).toMatchObject({
      alternatives: ['spider/medium_spider'], openings: 3, dens: 35 });
    expect(review.some(r => r.form === 'spider/medium_spider')).toBe(false);
    expect(records.find(r => r.id === 'badger')?.capabilities).toContain('special.attack.rage');
    expect(readFileSync('doc/architecture/mission-21/rules/srd-creature-manifest.md', 'utf8'))
      .toContain('# The SRD creature manifest');
  });
  it('builds the SRD spell manifest from the current catalog', () => {
    expect(SrdManifest.main([])).toBe(0);
    const records = JSON.parse(readFileSync('doc/architecture/mission-21/rules/srd-manifest.json', 'utf8')) as {
      id: string; grade: string; missing: string[]; mapped?: string }[];
    expect(records.length).toBeGreaterThan(0);
    expect(readFileSync('doc/architecture/mission-21/rules/srd-manifest.md', 'utf8')).toContain('# The SRD spell manifest');
    expect(records.find(r => r.id === 'power-word-kill')).toMatchObject({ mapped: 'power_word_kill', differences: [] });
    expect(records.find(r => r.id === 'aid')).toMatchObject({ grade: 'E3', differences: [] });
    expect(records.find(r => r.id === 'barkskin')).toMatchObject({ grade: 'E3', differences: ['level'] });
    expect(records.find(r => r.id === 'bears-endurance')).toMatchObject({ grade: 'E3', differences: [] });
    expect(records.find(r => r.id === 'bears-endurance-mass')).toMatchObject({
      grade: 'E3', differences: [] });
    expect(records.find(r => r.id === 'dispel-magic'))
      .toMatchObject({ grade: 'E3', mapped: 'dispel_magic', missing: [] });
    expect(records.find(r => r.id === 'protection-from-evil'))
      .toMatchObject({ grade: 'E3', mapped: 'protection_from_evil' });
    expect(records.find(r => r.id === 'color-spray'))
      .toMatchObject({ grade: 'E3', mapped: 'color_spray', missing: [] });
    expect(records.find(r => r.id === 'scorching-ray')).toMatchObject({ grade: 'E3', mapped: 'scorching_ray' });
    expect(records.find(r => r.id === 'sound-burst')).toMatchObject({ grade: 'E3', mapped: 'sound_burst' });
    expect(records.find(r => r.id === 'dispel-magic-greater')?.missing).toEqual([]);
    expect(records.find(r => r.id === 'antimagic-field')?.missing).toContain('effect.suppress');
    expect(records.find(r => r.id === 'mages-disjunction')?.missing).toContain('effect.dispel.item');
    expect(records.find(r => r.id === 'true-resurrection')).toMatchObject({ grade: 'E3', mapped: 'true_resurrection', missing: [] });
    expect(records.find(r => r.id === 'heal-mass')).toMatchObject({ grade: 'E3', mapped: 'mass_heal', missing: [] });
    const made = GenerationRecords.within(() => ['srd', 'local'].map(of => new Content(`spell:${of}`)
      .generate(`${of}_spell_record`, { id: 'fireball' })));
    expect(made).toMatchObject([{ id: 'fireball', family: 'damage', mapped: 'fireball', grade: 'E3' },
      { id: 'fireball', localId: 'fireball', tradition: 'arcane', srd: 'fireball' }]);
  });
  it('distinguishes a missing cleric lesson from a missing spell', () => {
    const prayers = SrdManifest.book('divine');
    expect(prayers.flatMap(r => r.strict).length).toBeGreaterThanOrEqual(103);
    expect(prayers[3]!.mapped).toEqual(expect.arrayContaining(['contagion', 'glyph-of-warding']));
    expect(prayers[5]!.mapped).toContain('plane-shift');
    expect(prayers.flatMap(r => r.mapped).length).toBeGreaterThanOrEqual(161);
    expect(prayers[9]).toMatchObject({ mapped: expect.arrayContaining(['miracle']), gaps: [] });
    expect(prayers.flatMap(r => r.elsewhere)).toEqual([]);
    expect(SrdManifest.wizard()[9]!.mapped).not.toContain('miracle');
  });
  it('gives each unmapped SRD title one primary task and counts each list overlap once', () => {
    const entries = SrdManifest.entries(), work = SrdManifest.work(entries);
    const byLevel = SrdManifest.wizard();
    expect(byLevel.map(r => r.total)).toEqual([19, 42, 50, 45, 41, 43, 43, 35, 35, 24]);
    expect(byLevel.flatMap(r => r.mapped).length).toBeGreaterThanOrEqual(305);
    expect(byLevel.flatMap(r => r.strict).length).toBeGreaterThanOrEqual(219);
    for (const row of byLevel) {
      expect([...row.strict, ...row.review].sort()).toEqual([...row.mapped].sort());
    }
    expect(byLevel[0]!.strict).toContain('arcane-mark');
    expect(byLevel[0]!.review).toContain('detect-magic');
    expect(byLevel[4]!.strict).toContain('mnemonic-enhancer');
    expect(byLevel[6]!.strict).toContain('mages-lucubration');

    expect(byLevel[3]!.mapped).toContain('vampiric-touch');
    expect(SpellFidelity.row('scare', 'scare').target).toMatchObject({ ours: 'several', theirs: 'several' });
    expect(byLevel.flatMap(r => r.gaps).every(k => !byLevel.some(r => r.mapped.includes(k)))).toBe(true);
    const gaps = entries.filter(r => r.grade === 'E0').map(r => r.id);
    expect(work.flatMap(r => r.spells).sort()).toEqual(gaps.sort());
    const wizard = gaps.filter(id => ['Sor/Wiz', 'Wiz'].some(k => k in SrdManifest.spells[id]!.levels));
    const cleric = gaps.filter(id => 'Clr' in SrdManifest.spells[id]!.levels);
    expect(work.reduce((n, r) => n + r.core, 0)).toBe(new Set([...wizard, ...cleric]).size);
    expect(work.reduce((n, r) => n + r.high, 0)).toBe(gaps.filter(id => Object.entries(SrdManifest.spells[id]!.levels)
      .some(([list, level]) => ['Sor/Wiz', 'Wiz', 'Clr'].includes(list) && level >= 7)).length);
    expect(entries.filter(r => r.grade !== 'E0' && r.path)).toEqual([]);
    expect(entries.find(r => r.id === 'acid-fog')).toMatchObject({ grade: 'E3', missing: [] });
    expect(entries.find(r => r.id === 'stinking-cloud')?.missing).not.toContain('area.exposure');
    expect(entries.find(r => r.id === 'mind-fog')?.missing).toContain('save.oncePerArea');
    const next = entries.find(e => e.grade === 'E0')!;
    expect(SrdManifest.work(entries.map(e => e === next ? { ...e, grade: 'E1' } : e))
      .flatMap(r => r.spells)).not.toContain(next.id);
  });
});

describe('SRD fidelity reports', () => {
  it('grades all four mapped mass cures through existing effects', () => {
    expect(SrdManifest.main([])).toBe(0);
    const records = JSON.parse(readFileSync('doc/architecture/mission-21/rules/srd-manifest.json', 'utf8')) as {
      id: string; grade: string; missing: string[]; mapped?: string }[];
    for (const [id, mapped] of Object.entries({ 'cure-light-wounds-mass': 'cure_light_mass',
      'cure-moderate-wounds-mass': 'cure_moderate_mass', 'cure-serious-wounds-mass': 'cure_serious_mass',
      'cure-critical-wounds-mass': 'cure_critical_mass' })) {
      expect(records.find(r => r.id === id)).toMatchObject({ id, grade: 'E3', mapped, missing: [] });
    }
  });
  it('keeps every core feat and every local feat or perk visible and selectable through Deem', () => {
    expect(SrdFeatManifest.main([])).toBe(0);
    const manifest = JSON.parse(readFileSync('doc/architecture/mission-21/rules/srd-feat-manifest.json', 'utf8')) as {
      entries: { id: string; grade: string; mapped: { source: string; id: string; fidelity: string }[] }[];
      locals: { source: string; id: string; srd: string[] }[] };
    expect(manifest.entries).toHaveLength(110);
    const perks = [...readFileSync('data/rules/perks.mercy', 'utf8').matchAll(/^Perk (\S+)/gm)].map(m => m[1]!).sort();
    expect(manifest.locals.filter(local => local.source === 'mercy').map(local => local.id).sort()).toEqual(perks);
    expect(manifest.locals.filter(local => local.source === 'orsino')).toHaveLength(10);
    for (const [id, local] of Object.entries({ 'great-fortitude': 'great_fortitude', 'iron-will': 'iron_will',
      'lightning-reflexes': 'lightning_reflexes', 'greater-weapon-focus': 'greater_focus_?w' })) {
      expect(manifest.entries.find(entry => entry.id === id)).toMatchObject({
        id, grade: 'E1', mapped: [{ source: 'mercy', id: local, fidelity: 'adapted' }]
      });
    }
    const made = GenerationRecords.within(() => [['srd', 'weapon-focus'], ['local', 'mercy:focus_?w']].map(([of, id]) =>
      new Content(`feat:${of}`).generate(`${of}_feat_record`, { id: id! })));
    expect(made).toMatchObject([{ id: 'weapon-focus', family: 'combat', grade: 'E1' },
      { id: 'mercy:focus_?w', localId: 'focus_?w', source: 'mercy', srd: ['weapon-focus'] }]);
    expect(manifest.locals.find(local => local.source === 'mercy' && local.id === 'greater_focus_?w')?.srd)
      .toEqual(['greater-weapon-focus']);
  });
  it('builds the census page from the catalog and kept encounters', async () => {
    const file = 'doc/architecture/mission-21/rules/srd-fidelity.md';
    await AtomicFile.write(file, SrdFidelityReport.markdown(kept));
    expect(readFileSync(file, 'utf8')).toContain('# SRD fidelity');
  });
});

describe('SRD fidelity rows', () => {
  it('holds the six animal routines, armour and saves across encounter ranks', () => {
    const content = new Content('animal-sweep');
    for (const [id, name] of Object.entries({ 'monkey/ape': 'Ape', 'monkey/baboon': 'Baboon',
      'lizard/monitor': 'Monitor lizard', 'dolphin/porpoise': 'Porpoise', 'pony/mule': 'Mule', 'pony/donkey': 'Donkey' })) {
      expect(Canon.creature(id).name).toBe(name);
      for (const rank of [1, 17]) {
        const row = CreatureFidelity.row(id, content.creature(id, 'foe', 'goblins', rank));
        expect(row.grades.structural, id).toBe('pass');
        expect(row.armour.verdict, id).toBe('exact');
        expect(row.hp.verdict, id).toBe('exact');
        expect(row.grades.resolution, id).toBe('pass');
      }
    }
  });
  it('keeps the newly measured breeds fixed when encountered above their usual rank', () => {
    const forms = Object.keys(CreatureFidelity.map).filter(k => k.split('/')[1]?.endsWith('_' + k.split('/')[0]));
    expect(forms.length).toBeGreaterThanOrEqual(84);
    const content = new Content('fixed-breeds');
    for (const id of [...forms, 'golem/flesh']) {
      const f = content.creature(id, 'foe', 'goblins', 17);
      const row = CreatureFidelity.row(id, f);
      if (id.startsWith('mephit/')) {
        expect(row.defences.theirs).toContain('fast healing 2');
        expect(row.defences.ours).not.toContain('fast healing');
        expect(row.energy.verdict).not.toBe('differs');
      } else { expect(row.grades.resolution, id).toBe('pass'); }
      expect(row.hp.verdict, id).toBe('exact');
      expect(row.scores.verdict, id).toBe('exact');
      expect(row.hitDice.verdict, id).toBe('exact');
      expect(row.armour.verdict, id).toBe('exact');
    }
  });
  it('distinguishes bonuses above the hit chance ceiling', () => {
    const id = 'golem/bound_iron_golem';
    const foe = new Content('ceiling').creature(id, 'foe', 'goblins', 18);
    foe.equipment.routine![1]!.attackBonus = 22;
    const row = CreatureFidelity.row(id, foe);
    expect(row.hit.verdict).toBe('exact');
    expect(row.bonus).toMatchObject({ verdict: 'differs', ours: '23 / 22', theirs: '23 / 23' });
    expect(row.grades.resolution).toBe('fail');
  });
  it('shows local weaknesses, those the game gives an SRD breed said to be its own', () => {
    expect(CreatureFidelity.row('rat').defences.verdict).toBe('differs');
    for (const id of ['rat/cellar', 'rat/midden', 'rat/great']) {
      expect(CreatureFidelity.row(id).defences, id)
        .toEqual({ verdict: 'converted', ours: 'vulnerability to poison', theirs: '' });
    }
    for (const id of ['beetle/fire', 'bat/dire_bat']) { expect(CreatureFidelity.row(id).defences.verdict, id).toBe('n/a'); }
  });
  it('names only creatures, spells and SRD entries there are', () => {
    const monsters = CreatureFidelity.monsters, spells = SpellFidelity.spells;
    expect(Object.entries(concordance.creatures).filter(([id, e]) => !Canon.isBody(id) || !monsters[e.srd]))
      .toEqual([]);
    expect(Object.entries(concordance.spells).filter(([id, s]) => !Canon.abilities[id]?.spell || !spells[s]))
      .toEqual([]);
  });
  it('reads a stat block as the SRD gives it: the barrow ghoul\'s Hit Dice and claws exact, Orsino\'s ghoul\'s not', () => {
    const ghoul = CreatureFidelity.row('ghoul/barrow');
    expect(ghoul.hitDice).toEqual({ verdict: 'exact', ours: '2d12', theirs: '2d12' });
    expect(ghoul.attacks).toEqual({ verdict: 'exact', ours: '1d3 1d3 1d6', theirs: '1d3 1d3 1d6' });
    expect(CreatureFidelity.row('ghoul').attacks).toEqual({ verdict: 'differs', ours: '1d4', theirs: '1d3 1d3 1d6' });
    const rat = CreatureFidelity.row('rat');
    expect(rat.hitDice).toEqual({ verdict: 'exact', ours: '1d8/4', theirs: '1d8/4' });
    expect(rat.attacks).toEqual({ verdict: 'exact', ours: '1d3', theirs: '1d3' });
    expect(rat.hit).toEqual({ verdict: 'exact', ours: '50%', theirs: '50%' });
    expect(rat.damage).toEqual({ verdict: 'exact', ours: '1d3-4', theirs: '1d3-4' });
    expect(CreatureFidelity.row('golem/flesh').defences.verdict).toBe('exact');
  });
  it('reads a spell field by field, and a fault put back is seen', () => {
    const fireball = Canon.abilities.fireball!, row = SpellFidelity.row('fireball', 'fireball');
    expect(row.school.verdict).toBe('exact');
    expect(row.type).toEqual({ verdict: 'exact', ours: fireball.effects![0]!.kind === 'damage' ? 'fire' : '', theirs: 'fire' });
    expect(SpellFidelity.srdMean({ dice: '1d6', per: 'level', max: '10d6' }, 14)).toBe('35');
    const listed = { ...fireball, spell: { ...fireball.spell!, level: SpellFidelity.listed(SpellFidelity.spells.fireball!, 'arcane')! } };
    expect(SpellFidelity.row('fireball', 'fireball', listed).level.verdict).toBe('exact');
    const off = { ...listed, spell: { ...listed.spell, level: listed.spell.level + 1 } };
    expect(SpellFidelity.row('fireball', 'fireball', off).level.verdict).toBe('differs');
  });
});

describe('multi-part SRD spell resolution', () => {
  it('counts each source title once across lessons and versions', () => {
    const entries = SrdManifest.entries(), schools = SrdManifest.schools(entries, 'school');
    expect(schools.reduce((n, r) => n + r.total, 0)).toBe(entries.length);
    for (const row of schools) {
      expect(row.missing + row.repair + row.proof + row.proved).toBe(row.total);
      expect(row.aligned).toBeLessThanOrEqual(row.proved);
    }
    const travel = SrdManifest.schools(entries, 'subschool').find(r => r.name === 'teleportation')!;
    expect(travel.total).toBe(11);
    expect(travel.proved).toBeGreaterThanOrEqual(4);
  });
  it('separates an instantaneous cast from the lasting condition it leaves', () => {
    for (const id of ['insanity', 'feeblemind', 'waves_of_fatigue', 'holy', 'greater_shout']) {
      const a = Canon.abilities[id]!, key = SpellFidelity.map[id]!;
      expect(SpellFidelity.row(id, key).duration).toEqual({ verdict: 'exact', ours: 'instant', theirs: 'instant' });
      const lasting = { ...a, spell: { ...a.spell!, instantaneous: undefined } };
      expect(SpellFidelity.row(id, key, lasting).duration.verdict).toBe('differs');
    }
  });
  it('rejects a lost meteor, a weaker explosion and a gap in the power word table', () => {
    const swarm = structuredClone(Canon.abilities.meteor_swarm!);
    const read = () => SpellFidelity.row('meteor_swarm', 'meteor-swarm', swarm);
    expect(read().grades.resolution).toBe('pass');
    expect(read().target.verdict).toBe('converted');
    swarm.effects![0]!.count = { kind: 'literal', value: 3 };
    expect(read().dice.verdict).toBe('differs');
    swarm.effects![0]!.count = { kind: 'literal', value: 4 };
    const fire = swarm.effects![1]!;
    if (fire.kind !== 'damage') { throw new Error('Missing fire'); }
    fire.amount = { kind: 'deem', expression: '5d6' };
    expect(read().dice.verdict).toBe('differs');
    for (const id of ['power_word_blind', 'power_word_stun']) {
      const word = structuredClone(Canon.abilities[id]!);
      const duration = () => SpellFidelity.row(id, SpellFidelity.map[id]!, word).duration;
      expect(duration().verdict).toBe('exact');
      word.effects![1]!.targetHp!.min = 52;
      expect(duration().verdict).toBe('differs');
    }
  });
});

describe('SRD durations and resolution grades', () => {
  it('measures the instant drain separately from the hour of temporary hit points', () => {
    for (const id of ['energy_drain_spell', 'energy_drain_divine']) {
      const row = SpellFidelity.row(id, 'energy-drain');
      expect(row.duration.verdict).toBe('exact');
      expect(row.save.verdict).toBe('differs');
    }
  });
  it('compares durations at four casting levels instead of calling every long duration equal', () => {
    expect(SpellFidelity.row('sleep', 'sleep').duration)
      .toEqual({ verdict: 'exact', ours: '10/50/100/200 rounds', theirs: '10/50/100/200 rounds' });
    expect(SpellFidelity.row('hold_person', 'hold-person').duration)
      .toEqual({ verdict: 'exact', ours: '1/5/10/20 rounds', theirs: '1/5/10/20 rounds' });
    expect(SpellFidelity.row('resist_fire', 'resist-energy').duration)
      .toEqual({ verdict: 'exact', ours: '100/500/1000/2000 rounds', theirs: '100/500/1000/2000 rounds' });
    // An hour a level on the world's clock, whose turn is a watch of ten minutes.
    expect(SpellFidelity.row('armor', 'mage-armor').duration)
      .toEqual({ verdict: 'exact', ours: '600/3000/6000/12000 rounds', theirs: '600/3000/6000/12000 rounds' });
    expect(SpellFidelity.row('calm_emotions', 'calm-emotions').duration.verdict).toBe('converted');
  });
  it('does not borrow a level or save difficulty from an unrelated class or domain', () => {
    const cloudkill = SpellFidelity.row('cloudkill', 'cloudkill');
    expect(cloudkill.level).toEqual({ verdict: 'differs', ours: '5', theirs: 'not on Clr list' });
    expect(cloudkill.dc).toEqual({ verdict: 'differs', ours: '18', theirs: 'not on Clr list' });
    expect(SpellFidelity.row('augury', 'augury').level)
      .toEqual({ verdict: 'differs', ours: '2', theirs: 'not on wizard list' });
    expect(SpellFidelity.row('life_drain', 'vampiric-touch').level)
      .toEqual({ verdict: 'differs', ours: '3', theirs: 'not on Clr list' });
    expect(SpellFidelity.row('barkskin', 'barkskin').level)
      .toEqual({ verdict: 'differs', ours: '2', theirs: 'not on Clr list' });
    const sleep = SpellFidelity.spells.sleep!;
    expect(SpellFidelity.listed(sleep, 'arcane')).toBe(sleep.levels['Sor/Wiz']);
  });
  // A page that says its spell "functions like" another names no range, target, duration or save of its own: it takes
  // the other's (SrdPages.inherit), so Cure Moderate Wounds is instantaneous and saved against as Cure Light Wounds.
  it('reads a spell that functions like another by the other\'s header, where its own names none', () => {
    const moderate = SpellFidelity.spells['cure-moderate-wounds']!, light = SpellFidelity.spells['cure-light-wounds']!;
    expect([moderate.range, moderate.duration, moderate.save]).toEqual([light.range, light.duration, light.save]);
    expect(SpellFidelity.spells['hold-monster']!.targets).toBe('One living creature');
  });
  // What the census had not measured (proof-slices.md, step 1): a save's difficulty, how a spell is aimed, what it
  // falls on, a blow's chance to hit, and three grades a row passes or fails.
  it('measures a save\'s difficulty, how a spell is aimed and what it falls on, at the census\'s caster', () => {
    // Cloudkill is divine in Kyr, but the SRD lists it for Sor/Wiz, so no divine DC is asserted.
    const cloudkill = SpellFidelity.row('cloudkill', 'cloudkill');
    expect(cloudkill.dc).toEqual({ verdict: 'differs', ours: '18', theirs: 'not on Clr list' });
    expect(cloudkill.target).toEqual({ verdict: 'exact', ours: 'burst', theirs: 'burst' });
    // Shocking Grasp touches since case 35, Ray of Frost by a ranged touch since case 45; Orsino's Weakness rolls none.
    expect(SpellFidelity.row('irresistible_dance', 'irresistible-dance').attack)
      .toEqual({ verdict: 'exact', ours: 'melee touch', theirs: 'melee touch' });
    expect(SpellFidelity.row('shocking_grasp', 'shocking-grasp').attack)
      .toEqual({ verdict: 'exact', ours: 'melee touch', theirs: 'melee touch' });
    expect(SpellFidelity.row('ray_of_frost', 'ray-of-frost').attack)
      .toEqual({ verdict: 'exact', ours: 'ranged touch', theirs: 'ranged touch' });
    expect(SpellFidelity.row('weakness', 'ray-of-enfeeblement').attack)
      .toEqual({ verdict: 'exact', ours: 'ranged touch', theirs: 'ranged touch' });
    expect(SpellFidelity.row('magic_missile', 'magic-missile').dc.verdict).toBe('n/a');
    // A burst made a cone is seen.
    const coned = { ...Canon.abilities.cloudkill!, area: 'cone' as const };
    expect(SpellFidelity.row('cloudkill', 'cloudkill', coned).target.verdict).toBe('differs');
  });
  it('measures a blow\'s chance to hit SRD AC 15, and grades a row in structure, resolution and play identity', () => {
    // The base rat's fixed attack bonus now matches the SRD's 50% chance against AC 15.
    expect(CreatureFidelity.row('rat').hit).toEqual({ verdict: 'exact', ours: '50%', theirs: '50%' });
    const rows = [...SpellFidelity.rows(), ...CreatureFidelity.rows()];
    // Proved only where the concordance names a focused test: the SRD rat's, the long centipede's, the pit spider's and
    // the midden rat's (cases 63, 64), and the spells moved by cases 7, 9, 12, 14 to 24, 31 to 33, 35, 36, 38 to 40,
    // 42, 44, 45, 48 to 50, 52, 55 and 58, and the Inflict Wounds family.
    expect(rows.filter(r => r.grades.identity === 'proved').map(r => r.id).sort()).toEqual(['acid_arrow', 'acid_splash', 'armor', 'barkskin', 'bless', 'blur',
      ...['five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'].map(n => 'chimera/' + n + '_headed_hydra'),
      ...provedVersions, 'charm', 'charm_monster', 'dominate_person', 'daze_monster', 'fear_cone', 'silence_divine',
      ...provedEnhancementsAndRestoration, ...venomousBreeds, ...armedAndRisen, ...summonedBreeds, ...fireElementals, 'monkey/ape', 'monkey/baboon', 'lizard/monitor',
      'lesser_planar_binding', 'planar_binding', 'greater_planar_binding', 'prying_eyes',
      'greater_prying_eyes', 'arcane_sight', 'greater_arcane_sight', 'astral_projection',
      'soul_bind', 'trap_the_soul', 'statue', 'reverse_gravity',
      'repulsion', 'antipathy', 'sympathy', 'sequester',
      'shadow_conjuration', 'greater_shadow_conjuration', 'shades', 'shadow_evocation',
      'greater_shadow_evocation', 'prismatic_wall', 'prismatic_sphere', 'imprisonment',
      'temporal_stasis', 'binding', 'forcecage', 'resilient_sphere',
      'telekinetic_sphere', 'symbol_of_sleep', 'symbol_of_pain', 'mind_fog',
      'eyebite', 'suggestion', 'mass_suggestion', 'baleful_polymorph',
      'polymorph_any_object', 'mislead', 'project_image', 'persistent_image',
      'permanent_image', 'enervation', 'dismissal', 'refuge_token',
      'teleportation_circle', 'screen', 'mages_private_sanctum', 'scrying',
      'teleport', 'shadow_walk',
      'burning_hands', 'holy_aura', 'unholy_aura', 'shield_of_law', 'cloak_of_chaos', 'heroes_feast',
      'symbol_of_fear', 'symbol_of_persuasion', 'symbol_of_fear_arcane', 'symbol_of_persuasion_arcane',
      'spell_immunity', 'greater_spell_immunity', 'greater_scrying', 'greater_scrying_arcane',
      'storm_of_vengeance', 'discern_location', 'discern_location_arcane',
      'calm_emotions', 'centipede/long', 'chain_lightning', 'color_spray', 'command', 'comprehend_languages', 'comprehend_languages_divine', 'cone_of_cold', 'cure', 'cure_critical', 'cure_disease', 'cure_moderate', 'cure_serious', 'daze', 'deep_slumber', 'delayed_blast_fireball', 'detect_secret_doors', 'displacement', 'disrupt_undead', 'divine_favor', 'doom',
      'enlarge_person', 'entangle', 'entropic_shield', 'fireball', 'flesh_to_stone', 'haste', 'hold_animal', 'hold_person', 'horrid_wilting',
      'horrid_wilting_ocean', 'inflict_critical_wounds', 'inflict_critical_wounds_mass', 'inflict_light_wounds',
      'inflict_light_wounds_mass', 'inflict_minor_wounds', 'inflict_moderate_wounds', 'inflict_moderate_wounds_mass',
      'inflict_serious_wounds', 'inflict_serious_wounds_mass', 'invisibility', 'invisibility_divine', 'invisibility_greater', 'life_drain', 'lightning_bolt', 'magic_circle_chaos', 'magic_missile', 'mass_curse', 'mirror_image', 'obscuring_mist_divine', 'paralyzing_touch', 'polar_ray', 'protection_from_chaos', 'protection_from_chaos_arcane', 'protection_from_evil', 'protection_from_evil_arcane', 'protection_from_good', 'protection_from_good_arcane', 'protection_from_law', 'protection_from_law_arcane', 'rat/cellar', 'rat/great', 'rat/midden', 'ray_of_frost', 'remove_blindness_deafness', 'remove_fear', 'resist_fire',
      'scorching_ray', 'shield', 'shocking_grasp', 'silent_image', 'sleep', 'sound_burst', 'terror', 'true_resurrection', 'true_strike', 'wail_of_the_banshee',
      'wail_of_the_banshee_death', 'weakness',
      'hold_monster', 'hold_monster_law', 'hold_monster_mass', 'hold_person_arcane',
      'daylight_arcane', 'dimension_door', 'greater_shout', 'shout',
      'harm', 'heal', 'mass_heal', 'create_darkness', 'daylight', 'holy_wrath', 'sunburst',
      'bulls_strength_mass', 'owls_wisdom_mass', 'eagles_splendor_mass',
      'dancing_lights', 'disintegrate',
      'confusion', 'contagion', 'glyph_of_warding', 'dominate_monster', 'foresight', 'meteor_swarm', 'prismatic_spray', 'flare', 'finger_of_death', 'ice_storm', 'maze', 'slow', 'mass_charm', 'control_undead',
      'minor_image', 'image', 'polymorph', 'spell_resistance',
      'power_word_blind', 'power_word_stun', 'power_word_blind_divine', 'power_word_stun_divine',
      'power_word_kill', 'death', 'goodberry', 'mind_reading',
      'detect_thoughts_divine',
      'hold_person_mass', 'implosion', 'phantasmal_killer', 'shapechange', 'spellturning', 'spider/pit', 'stoneskin',
      'summon_monster', 'summon_monster_divine', 'summon_monster_ii', 'summon_monster_ii_divine',
      'summon_monster_iii', 'summon_monster_iii_divine', 'summon_monster_iv', 'summon_monster_iv_divine',
      'summon_monster_ix', 'summon_monster_ix_divine', 'summon_monster_v', 'summon_monster_v_divine',
      'summon_monster_vi', 'summon_monster_vi_divine', 'summon_monster_vii', 'summon_monster_vii_divine',
      'blasphemy', 'dictum', 'holy', 'word_of_chaos',
      'energy_drain_spell', 'energy_drain_divine', 'destruction', 'greater_dispel_magic',
      'freezing_sphere', 'nightmare_arcane', 'bears_endurance', 'bears_endurance_arcane', 'bears_endurance_mass_arcane', 'iron_body',
      'irresistible_dance', 'freedom', 'waves_of_fatigue', 'waves_of_exhaustion',
      'regenerate', 'death_ward', 'heroism', 'greater_heroism', 'protection_from_fire', 'resistance',
      'earthquake', 'earthquake_divine', 'sunburst_arcane', 'fire_shield', 'interposing_hand', 'crushing_hand',
      'shatter', 'conjure_light', 'create_darkness_arcane',
      'blink', 'bulls_strength_arcane', 'circle_of_death',
      'clenched_fist', 'command_undead', 'crushing_despair', 'curse_arcane',
      'eagles_splendor_arcane', 'enlarge_person_mass', 'feeblemind', 'force_shield',
      'forceful_hand', 'glitterdust', 'globe_of_invulnerability_lesser', 'grasping_hand',
      'halt_undead', 'hideous_laughter', 'invisibility_sphere', 'invulnerability',
      'life_drain_arcane', 'mages_disjunction', 'mages_sword', 'magic_circle_chaos_arcane',
      'magic_circle_evil', 'magic_circle_good', 'magic_circle_law', 'overland_flight',
      'owls_wisdom_arcane', 'protection_from_arrows', 'protection_from_spells', 'ray_of_exhaustion',
      'reduce_person', 'reduce_person_mass', 'remove_curse', 'resist_fire_arcane',
      'darkvision', 'scare', 'see_invisibility', 'touch_of_fatigue', 'touch_of_idiocy',
      'transformation', 'undeath_to_death',
      'insanity', 'symbol_of_insanity', 'symbol_of_insanity_divine', 'mind_blank', 'mind_blank_divine',
      'symbol_of_death', 'symbol_of_death_divine', 'symbol_of_stunning', 'symbol_of_stunning_divine', 'symbol_of_weakness', 'symbol_of_weakness_divine', 'limited_wish', 'wish',
      'ethereal_jaunt', 'ethereal_jaunt_divine', 'etherealness', 'etherealness_divine',
      'cause_blindness_divine', 'contagion_divine', 'magic_circle_evil_divine', 'magic_circle_good_divine',
      'magic_circle_law_divine', 'remove_curse_divine', 'undeath_to_death_divine', 'plane_shift_divine', 'miracle',
      'dimensional_lock', 'dimensional_lock_divine',
      'banishment', 'banishment_divine', 'planar_gate', 'planar_gate_divine', 'mass_invisibility', 'plane_shift',
      'scintillating_pattern', 'moment_of_prescience', 'animal_growth', 'rage', 'hypnotic_pattern', 'rainbow_pattern', 'solid_fog', 'stinking_cloud',
      'greater_magic_weapon', 'greater_magic_weapon_divine', 'greater_teleport', 'greater_teleport_travel',
      'magic_weapon', 'magic_weapon_divine', 'make_whole', 'mend_object', 'mend_object_divine', 'word_of_recall',
      'acid_fog', 'fog_cloud', 'incendiary_cloud', 'acid_fog_ocean', 'fog_cloud_ocean',
      'summon_monster_viii', 'summon_monster_viii_divine', 'time_stop', 'weird'].sort());
    expect(SpellFidelity.row('cloudkill', 'cloudkill').grades).toEqual({ structural: 'fail', resolution: 'fail',
      identity: 'unassessed' });
    expect(SpellFidelity.row('fireball', 'fireball').grades).toEqual({ structural: 'pass', resolution: 'pass',
      identity: 'proved' });
    expect(SpellFidelity.row('magic_missile', 'magic-missile').grades.structural).toBe('pass');
  });
  it('does not certify a routine when a secondary strike has the wrong bonus', () => {
    const creature = new Content('srd-secondary').creature('owlbear/fell', 'owl', 'goblins', 5);
    const source = CreatureFidelity.monsters.owlbear!;
    expect(CreatureFidelity.hit(creature, source)).toEqual({ verdict: 'exact',
      ours: '75% / 75% / 50%', theirs: '75% / 75% / 50%' });
    const routine = creature.equipment.routine!.map(w => ({ ...w }));
    routine[2]!.attackBonus = 9;
    const wrong = { ...creature, equipment: { ...creature.equipment, routine } };
    expect(CreatureFidelity.hit(wrong, source)).toEqual({ verdict: 'differs',
      ours: '75% / 75% / 75%', theirs: '75% / 75% / 50%' });
    expect(CreatureFidelity.damage(creature, source)).toEqual({ verdict: 'exact',
      ours: '1d6+5 / 1d6+5 / 1d8+2', theirs: '1d6+5 / 1d6+5 / 1d8+2' });
    routine[2]!.damageBonus = 5;
    expect(CreatureFidelity.damage(wrong, source)).toEqual({ verdict: 'differs',
      ours: '1d6+5 / 1d6+5 / 1d8+5', theirs: '1d6+5 / 1d6+5 / 1d8+2' });
  });
  it('distinguishes a signed die without the minimum-one rule from a fixed strike', () => {
    const rat = new Content('srd-minimum').creature('rat/cellar', 'rat', 'goblins', 1);
    const weapon = { ...rat.equipment.weapon, damage: '1d3-4', damageBonus: undefined };
    const missingMinimum = { ...rat, equipment: { ...rat.equipment, weapon, routine: [weapon] } };
    expect(CreatureFidelity.damage(missingMinimum, CreatureFidelity.monsters.rat!)).toEqual({
      verdict: 'differs', ours: '1d3-4 (no minimum)', theirs: '1d3-4',
    });
  });
});
