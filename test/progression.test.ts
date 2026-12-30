import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { Content } from '../src/content';
import { Advancement } from '../src/rules/advancement';
import { Spellcasting } from '../src/rules/spellcasting';
import { Progression } from '../src/handbook/progression';
import { CombatProjection } from '../src/combat-projection';
import { CreatureStore } from '../src/creature-store';
import { Arena, Battle } from '../src/arena';
import { Tactics } from '../src/tactics';
import { Canon } from '../src/canon/canon';
import type { Creature } from '../src/creature';

// Progression to twentieth level: a level brings something in kind (a technique, a calling trait, a new level of
// spells, a feat), a companion made at a level holds what one trained to it holds, and a company of fifteenth level
// does what one of first level cannot.
class Party {
  static readonly members = [['Bran', 'human', 'warrior'], ['Ivo', 'human', 'mage'], ['Dori', 'dwarf', 'cleric']] as const;
  static made(level: number, seed = 'party'): Creature[] {
    const content = new Content(seed);
    return this.members.map(([name, raceId, classId]) => content.createCreature(ItemCatalog.canon, `${name.toLowerCase()}-${level}`,
      { name, raceId, classId, level, ...classId === 'mage' ? { traits: ['evoker'] } : {},
        ...classId === 'cleric' ? { traits: ['vitalist'] } : {} }));
  }
  static fight(level: number, foe: string, seed: string) {
    const fighters = this.made(level, seed).map(c => CombatProjection.fighter(ItemCatalog.canon, c, 'fighters'));
    const content = new Content(`${seed}:foe`);
    const enemy = CombatProjection.fighter(ItemCatalog.canon, content.createCreature(ItemCatalog.canon, 'foe', { raceId: foe }), 'goblins');
    return Arena.simulate({ id: `level-${level}`, abilities: structuredClone(Content.abilities),
      combatants: [...fighters, enemy] }, seed, Tactics.choose).state.outcome;
  }
}

describe('progression to twentieth level', () => {
  it('brings every playable calling a new feature, spell tier or feat at every level', () => {
    expect(Progression.problems()).toEqual([]);
    for (const [id, c] of Object.entries(Canon.classes).filter(([, c]) => c.playable)) {
      const path = Progression.levels(id);
      expect(path, id).toHaveLength(20);
      for (const row of path.slice(1)) {
        expect(row.gains.length, id + row.level).toBeGreaterThan(0);
        expect(Advancement.next(id, row.level - 1).length, id + row.level).toBeGreaterThan(0);
      }
      expect(c.features?.at(-1)?.level, id).toBe(20);
      expect(Advancement.next(id, 20)).toEqual([]);
    }
    expect(Progression.levels('mage').at(16)!.gains).toEqual(['level 9 spells']);
  });
  it('gives a caster of seventeenth level ninth-level slots, and never offers a spell it has no slot for', () => {
    const [, ivo] = Party.made(17);
    expect(ivo!.base.maxSlots!.length).toBe(9);
    const bard = new Content('bard').createCreature(ItemCatalog.canon, 'wren', { raceId: 'human', classId: 'bard', level: 17,
      traits: ['rhythm_rhyme'] });
    expect(Spellcasting.table('bard', 17, bard.base).length).toBe(6);
    bard.state.advances = { qualities: 0, spells: 1 };
    const levels = Advancement.learnable(bard).map(id => Canon.abilities[id]!.spell!.level);
    expect(Math.max(...levels, 0)).toBeLessThanOrEqual(6);
  });
  it('makes a companion at a level with what one trained to that level holds', () => {
    for (const [name, raceId, classId] of [['Nell', 'human', 'thief'], ['Elen', 'elf', 'ranger'], ['Bran', 'human', 'warrior']] as const) {
      const made = new Content('same').createCreature(ItemCatalog.canon, name, { raceId, classId, level: 15 });
      const trained = new Content('same').createCreature(ItemCatalog.canon, name, { raceId, classId });
      trained.state.experience = Advancement.threshold(15);
      Advancement.train(trained, 'seed');
      expect(trained.base.level).toBe(15);
      expect([...trained.base.abilities].sort()).toEqual([...made.base.abilities].sort());
      expect([...trained.traits ?? []].sort()).toEqual([...made.traits ?? []].sort());
    }
  });
  it('lets the store keep what a level brings, and nothing else', () => {
    const store = new CreatureStore(ItemCatalog.canon, [new Content('store').createCreature(ItemCatalog.canon, 'bran', { raceId: 'human', classId: 'warrior' })]);
    const lease = store.acquire(['bran']);
    const next = lease.creatures[0]!;
    next.state.experience = Advancement.threshold(13);
    const events = Advancement.train(next, 'seed');
    expect(events.filter(e => e.type === 'learn').map(e => 'detail' in e && e.detail))
      .toEqual(['taunt', 'set_spear', 'dig_in', 'sweep', 'vigor_up', 'prepare_charge', 'charge', 'rapid_strike',
        'stand_between', 'Weapon master', 'take_high_ground', 'Hold the line', 'Veteran']);
    lease.commit([next], { advancement: true });
    lease.release();
    expect(store.get('bran').traits).toContain('veteran');
    const cheat = store.acquire(['bran']);
    cheat.creatures[0]!.traits = [...cheat.creatures[0]!.traits ?? [], 'unbroken'];
    expect(() => cheat.commit(cheat.creatures, { advancement: true })).toThrow();
    cheat.release();
  });
  it('gives a fifteenth-level company what a first-level company lacks against a red dragon', () => {
    const seeds = ['a', 'b', 'c', 'd', 'e', 'f'];
    const wins = (level: number) => seeds.filter(s => Party.fight(level, 'red_dragon', `dragon-${s}`) === 'fighters').length;
    expect(wins(1)).toBe(0);
    expect(wins(15)).toBeGreaterThanOrEqual(4);
  }, 60000);
});

describe('the ten advancement paths', () => {
  const paths = Object.entries(Canon.classes).filter(([, c]) => c.playable);
  const make = (classId: string, level = 1) => new Content('school').createCreature(ItemCatalog.canon, classId,
    { raceId: 'human', classId, level });
  it('offers a real choice at all three milestones and keeps every automatic grant', () => {
    expect(paths).toHaveLength(10);
    for (const [id, c] of paths) {
      const pupil = make(id), master = make(id, 20);
      for (let level = 2; level <= 20; level++) {
        pupil.state.experience = Advancement.threshold(level);
        Advancement.train(pupil, 'school');
        const choices = Advancement.feats(pupil);
        if ([5, 10, 15].includes(level)) {
          expect(choices.length, id + level).toBeGreaterThanOrEqual(2);
          const pick = choices[0]!;
          Advancement.feat(pupil, pick);
          expect(pupil.traits).toContain(pick);
          expect(() => Advancement.feat(pupil, pick)).toThrow();
        } else { expect(choices, id + level).toEqual([]); }
        for (const f of c.features ?? []) {
          for (const a of f.abilities ?? []) {
            expect(master.base.abilities, id).toContain(a);
            expect(pupil.base.abilities.includes(a), id + a).toBe(level >= f.level);
          }
          for (const t of f.traits ?? []) {
            expect(master.traits, id).toContain(t);
            expect(pupil.traits?.includes(t) ?? false, id + t).toBe(level >= f.level);
          }
        }
      }
      expect(Advancement.train(pupil, 'school')).toEqual([]);
    }
  });
  it('keeps alternatives open after each possible pair of feat choices', () => {
    for (const [id] of paths) {
      const first = Advancement.options(id, 5);
      expect(first.length, id).toBeGreaterThanOrEqual(2);
      for (const one of first) {
        const second = Advancement.options(id, 10, [one]);
        expect(second.length, id).toBeGreaterThanOrEqual(2);
        for (const two of second) {
          const third = Advancement.options(id, 15, [one, two]);
          expect(third.length, id + one + two).toBeGreaterThanOrEqual(2);
          expect(third).not.toContain(one);
          expect(third).not.toContain(two);
        }
      }
    }
  });
  it('readies a bard’s new song when its spell tier opens', () => {
    const bard = make('bard');
    bard.state.experience = Advancement.threshold(20);
    Advancement.train(bard, 'school');
    for (const singer of [bard, make('bard', 20)]) {
      for (const [i, id] of ['invisibility', 'haste', 'confusion', 'persistent_image',
        'mass_suggestion', 'mass_invisibility'].entries()) {
        expect(singer.state.ready?.[i + 1], id).toContain(id);
      }
    }
  });
  it('grows the mystic pool through twenty and pays for the highest power in battle', () => {
    const mystic = make('mystic'), bonus = mystic.base.maxMana! - 2;
    for (const [level, points] of [[4, 17], [10, 88], [20, 343]] as const) {
      mystic.state.experience = Advancement.threshold(level);
      Advancement.train(mystic, 'school');
      expect(mystic.state.mana).toBe(points + bonus);
    }
    const actor = CombatProjection.fighter(ItemCatalog.canon, mystic, 'fighters');
    const foe = { ...new Content('defender').character('warrior', 'foe', 'goblins'), abilities: ['wait'] };
    const b = new Battle({ id: 'mind', combatants: [actor, foe], abilities: Content.abilities }, 'mind');
    if (b.state.actor !== actor.id) { b.step(b.legalCommands()[0]!); }
    const cast = b.legalCommands().find(c => c.ability === 'mind_rupture')!;
    expect(cast).toBeDefined();
    b.step(cast);
    expect(b.state.combatants.find(f => f.id === actor.id)?.mana).toBe(343 + bonus - 17);
    expect(b.events.some(e => e.type === 'save' && e.target === foe.id)).toBeTrue();
  });
});
