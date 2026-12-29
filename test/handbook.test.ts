import { describe, expect, it } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Canon } from '../src/canon/canon';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { CatalogContext } from '../src/item-catalog';
import { Handbooks } from '../src/handbook/handbooks';
import { PlayChapters } from '../src/handbook/phb-play';
import { HandbookStatus } from '../src/handbook/model';
import { CapabilityAudit } from '../src/handbook/audit';
import { HandbookPublisher } from '../src/handbook/publish';

// The handbooks are views of the definitions the game plays from: every definition appears once with the status the
// catalog gives it, a spell nobody can cast says so, and nothing points at an entry that is in no book.
const handbooks = new Handbooks(resolve(import.meta.dir, '..'), CanonVocabulary.context(), CatalogContext.canon);
const index = handbooks.index();
const coverage = handbooks.coverage();

describe('the handbooks', () => {
  it('links an earth elemental to the version of Earthquake it casts', () => {
    const chapter = HandbookPublisher.book(handbooks).chapters.find(c => c.id === 'creatures')!;
    const table = chapter.sections.find(s => s.id === 'variations')!.table!;
    const earth = table.rows.find(r => r[0] === 'earth_element')!;
    expect(earth.join(' ')).toContain('[[Earthquake|ability:earthquake]]');
  });
  it('shows the attack and save of the selected branch of a spell', () => {
    const facts = (id: string) => Object.fromEntries(PlayChapters.spell(id, 9).facts!);
    expect(facts('arcane_eye')).toMatchObject({ Target: 'One mobile sensor', Duration: 'One minute per level' });
    expect(facts('phase_door').Duration).toBe('One use per 2 caster levels');
    expect(facts('image')['Saving throw']).toContain('Will to disbelieve');
    expect(facts('planar_binding')['Saving throw']).toContain('Will to resist');
    expect(facts('wall_of_fire').Duration).toContain('Concentration');
    expect(facts('energy_drain_spell')['Touch attack']).toBe('Ranged');
    expect(facts('prismatic_spray')['Saving throw']).toContain('Reflex');
    expect(facts('warp')['Saving throw']).toContain('Stun');
  });
  it('builds the handbook and coverage from the current definitions', async () => {
    const out = mkdtempSync(join(tmpdir(), 'kyrie-handbook-'));
    try {
      await HandbookPublisher.markdown(handbooks, out);
      expect(JSON.parse(readFileSync(join(out, 'coverage.json'), 'utf8'))).toEqual(coverage);
      expect(readFileSync(join(out, 'README.md'), 'utf8')).toContain('Handbook coverage');
    } finally { rmSync(out, { recursive: true }); }
  });
  it('list every playable definition the game has', () => {
    const expected = [
      ...Object.keys(Canon.ancestries).map(id => `ancestry:${id}`),
      ...Object.entries(Canon.classes).filter(([, c]) => c.playable).map(([id]) => `class:${id}`),
      ...Object.keys(Canon.backgrounds).map(id => `background:${id}`),
      // The catalog's kinds, not a module's installed beside them by a game played before in the same process.
      ...Canon.catalogued.map(id => `species:${id}`),
      ...Object.keys(Canon.conditions).map(id => `condition:${id}`),
      ...Object.keys(Canon.skills).map(id => `skill:${id}`),
      ...Object.keys(Canon.abilities).map(id => `ability:${id}`),
      ...Object.keys(Canon.items).filter(id => !Canon.items[id]!.weapon?.natural).map(id => `item:${id}`)];
    expect(expected.filter(id => !index.has(id))).toEqual([]);
  });
  it('give each catalog entry the status its definition records', () => {
    for (const [id, a] of Object.entries(Canon.abilities)) {
      const placed = index.get(`ability:${id}`)!;
      if (a.unsupported) { expect(placed.status).toBe('unsupported'); }
      else { expect(['faithful', 'adapted', 'kyr', 'unreachable']).toContain(placed.status); }
    }
    expect(index.get('species:wolf')!.status).toBe(HandbookStatus.of(Canon.species.wolf!));
  });
  it('reach ninth-level spells, and would mark a spell above every calling\'s slots unreachable', () => {
    expect(PlayChapters.reach()).toBe(9);
    expect(coverage.problems.filter(p => p.kind === 'unreachable' && p.entry.startsWith('ability:'))).toEqual([]);
    expect(PlayChapters.spell('death_wave', 8).status).toBe('unreachable');
    expect(PlayChapters.spell('weird', 8).status).toBe('unreachable');
    expect(PlayChapters.spell('image', 8).status).toBe('adapted');
    expect(PlayChapters.spell('ice_storm', 3).status).toBe('unreachable');
  });
  it('point only at entries some book has', () => {
    expect(coverage.problems.filter(p => p.kind === 'missing reference')).toEqual([]);
  });
  it('describe executable abilities from their mechanics', () => {
    const phb = Handbooks.all(handbooks.books.find(b => b.id === 'phb')!.sections);
    const fireball = phb.find(e => e.id === 'ability:fireball')!;
    expect(fireball.rules!.join(' ')).toContain('fire damage');
    expect(phb.filter(e => e.id.startsWith('ability:') && e.status === 'faithful' && !e.rules?.length)).toEqual([]);
  });
  // OR-8604: a creature's page says its kinds (a dragon's lineages, each its breath), the breath they share and the
  // variations of its own type it may be met with, and links each kind altered from it.
  it('say on a creature\'s page its kinds, their breath and its variants', () => {
    const mm = Handbooks.all(handbooks.books.find(b => b.id === 'mm')!.sections);
    const dragon = mm.find(e => e.id === 'species:dragon')!, parts = Object.fromEntries(dragon.parts ?? []);
    expect(parts.Kinds).toContain('A dragon is always of one lineage.');
    expect(parts.Kinds).toContain('Red: fire breath; resists fire.');
    expect(parts.Breath).toContain('everyone before the dragon');
    // What every kind may be met changed by is the bestiary's to say once, at its head, never each page's (OR-9871);
    // and no page lists what it could be met changed by (the owner, 25 December), its own type's or any.
    expect(parts.Variants).toBeUndefined();
    const listed = mm.filter(e => e.id.startsWith('species:') && (e.parts ?? []).some(([k]) => k === 'Variants'));
    expect(listed).toEqual([]);
    const head = handbooks.books.find(b => b.id === 'mm')!.sections.find(s => s.id === 'species')!.intro!.join(' ');
    expect(head).toMatch(/Any kind may be met changed by age, young or old;.*by undeath, skeletal/);
    // The materials that give a golem nothing are named first, beside those that say what they make it the worse for.
    const golem = Object.fromEntries(mm.find(e => e.id === 'species:golem')!.parts ?? []).Kinds!;
    expect(golem).toMatch(/one material: clay, .*, or one of these\. /);
    expect(golem).toContain('Iron: hurt by lightning.');
    expect(golem).toContain('Glass: hurt by sonic.');
    expect(mm.find(e => e.id === 'species:hound')!.refs).toContain('species:dog');
  });
  it('account for every definition of Orsino\'s creature families', () => {
    for (const family of ['monsterClass', 'monsterType', 'animal', 'elemental', 'plane', 'trap', 'wonder']) {
      const total = handbooks.registry.snapshot.entries.filter(e => e.family === family).length;
      expect(coverage.entries.filter(e => e.id.startsWith(`orsino:${family}:`)).length).toBe(total);
    }
    expect(index.get('orsino:animal:wolf')!.status).toBe('represented');
    expect(index.get('orsino:plane:arcadia')?.status ?? 'data-only').toBe('data-only');
  });
  it('say what each rules module declares, from its source', () => {
    const dmg = Handbooks.all(handbooks.books.find(b => b.id === 'dmg')!.sections);
    const seized = dmg.find(e => e.id === 'rule:dominion.seized')!;
    expect(seized.text!.join(' ')).toContain('vacant(?site)');
    expect(dmg.find(e => e.id === 'rule:dominion.tolls')!.rules!.join(' ')).toContain('toll');
  });
  it('count every entry in coverage.json once per book', () => {
    for (const book of handbooks.books) {
      const counts = coverage.books[book.id].counts;
      const placed = coverage.entries.filter(e => e.book === book.id).length;
      expect(Object.values(counts).reduce((a, n) => a + n, 0)).toBe(placed);
    }
  });
  it('ground every family of the capability audit in entries of the books', () => {
    const audit = CapabilityAudit.read(resolve(import.meta.dir, '..'));
    expect(audit.families.length).toBe(10);
    for (const f of audit.families) {
      const total = Object.values(CapabilityAudit.counts(f, coverage)).reduce((a, n) => a + n, 0);
      expect(`${f.id}: ${total > 0}`).toBe(`${f.id}: true`);
      expect((f.entries ?? []).filter(id => !index.has(id))).toEqual([]);
      for (const q of CapabilityAudit.questions) { expect((f[q[0]] as string).length).toBeGreaterThan(20); }
    }
  });
});
