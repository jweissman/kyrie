import { describe, expect, it } from 'bun:test';
import { AbilityUse } from '../src/ability-use';
import { Battle } from '../src/arena';
import { Canon } from '../src/canon/canon';
import { CombatProjection } from '../src/combat-projection';
import { Content } from '../src/content';
import { CreatureFidelity } from '../src/cli/srd-creature-fidelity';
import type { Creature } from '../src/creature';
import { Effects, type EffectContext } from '../src/effects';
import { ItemCatalog } from '../src/item-catalog';
import type { Fighter } from '../src/model';
import { Expressions } from '../src/rules/expressions';
import { Fighting } from '../src/rules/fighting';
import { Tactics } from '../src/tactics';

// The pit spider by the SRD Small monstrous spider's numbers (OR-10321): a breed of the spider, as big as a cat,
// alone in the props of the old workings' first level, and two at the barrow's portal stone. Four hit points at any
// rank; a bite of 1d4-2 at the SRD's +4; AC 14 as Westernesse 7; saves of +2, +3 and +0; its poison a save against
// 10 or 1d3 off Strength (venom_weak, for a day of the world's), and a watch later a second save or 1d3 more, which
// accrues.
const c = new Content('pit-spider');
const kinds = ['fortitude', 'reflex', 'will'];
const sheet = (k: Creature) => {
  const f = CombatProjection.fighter(ItemCatalog.canon, k, 'goblins'), scores = Effects.scores(f) as Record<string, number>;
  return { hp: k.base.maxHp, armour: Fighting.armorClass(Effects.combatant(f)), blow: f.equipment.weapon.damage,
    saves: kinds.map(s => Fighting.statMod(scores[Canon.rules.saveKinds[s]!]!) + f.level + Effects.saveModifier(f, s)),
    abilities: k.base.abilities };
};
// One bitten, hardy enough to take bites, and frail in the Constitution a poison is saved by.
const bitten = (): Fighter => ({ ...c.character('warrior', 'w', 'fighters'), hp: 400, maxHp: 400, constitution: 3 });
const field = (f: Fighter, seed: string): EffectContext => ({ fighters: [f], turn: 1, events: [],
  expressions: new Expressions(seed), lapse: AbilityUse.lapse.bind(AbilityUse), content: c, abilities: [],
  retreat: false, location: null });
// A fight until the spider's bite has laid its venom, and the one it bit as the fight leaves them.
const bite = (seed: string): Fighter | undefined => {
  const b = new Battle({ id: 'props', combatants: [bitten(), c.creature('spider/pit', 'g', 'goblins', 2)],
    abilities: Content.abilities }, seed, 200);
  for (let i = 0; i < 40; i++) {
    const w = b.state.combatants.find(f => f.id === 'w')!;
    if (w.statuses.some(s => s.id === 'spider_venom')) { return w; }
    if (b.state.actor === 'w') { b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen()); }
    else { b.step(b.chosen()); }
  }
  return undefined;
};
describe('the pit spider by the SRD\'s numbers', () => {
  it('is the same spider at every rank: 4, AC 7, a bite of 1d4, saves +2, +3, +0, its web kept, Orsino\'s venom gone', () => {
    const ranks = [1, 2, 5].map(level => sheet(c.createCreature(ItemCatalog.canon, `k${level}`, { raceId: 'spider/pit', level })));
    expect(ranks[1]).toEqual(ranks[0]!);
    expect(ranks[2]).toEqual(ranks[0]!);
    expect(ranks[0]).toMatchObject({ hp: 4, armour: 7, blow: '1d4', saves: [2, 3, 0] });
    expect(ranks[0]!.abilities).toContain('ensnare');
    expect(ranks[0]!.abilities).not.toContain('venomous_bite');
  });
  it('lays its venom where its bite lands: weak unless saved, and the venom working on', () => {
    const struck = 'abcdefgh'.split('').map(bite).filter((w): w is Fighter => !!w);
    expect(struck.length).toBeGreaterThan(0);
    for (const w of struck) {
      expect(w.statuses.find(s => s.id === 'spider_venom')).toMatchObject({ remaining: 1, clock: 'world-time' });
      const weakened = w.statuses.find(s => s.id === 'venom_weak');
      if (!weakened) { continue; }
      expect(weakened).toMatchObject({ remaining: 144, clock: 'world-time' });
      expect(Effects.scores(w).strength).toBe(Math.max(1, bitten().strength - weakened.amount!));
    }
    expect(struck.some(w => w.statuses.some(s => s.id === 'venom_weak'))).toBe(true);
  });
  it('works on a watch later, a second save or more off Strength, and all of it back in a day', () => {
    const w: Fighter = { ...bitten(), statuses: [{ id: 'venom_weak', remaining: 144, clock: 'world-time', amount: 2 },
      { id: 'spider_venom', remaining: 1, clock: 'world-time' }] };
    const ctx = field(w, 'watch');
    Effects.advance(w, 'world-time', ctx);
    const save = ctx.events.find(e => e.type === 'save');
    expect(save).toMatchObject({ kind: 'poison', difficulty: 10 });
    const weakened = w.statuses.filter(s => s.id === 'venom_weak');
    expect(weakened.length).toBe(1);
    const more = weakened[0]!.amount! - 2;
    expect(save!.success ? more === 0 : more >= 1 && more <= 3).toBe(true);
    expect(w.statuses.some(s => s.id === 'spider_venom')).toBe(false);
    for (let i = 0; i < 144; i++) { Effects.advance(w, 'world-time', ctx); }
    expect(w.statuses).toEqual([]);
    expect(Effects.scores(w).strength).toBe(bitten().strength);
  });
  it('costs a warrior something and is not the death of a thief who meets it alone, both of the first level', () => {
    const alone = (classId: string) => Array.from({ length: 100 }, (_, t) => {
      const made = (id: string, who: Record<string, unknown>, team: Fighter['team']) => CombatProjection.fighter(
        ItemCatalog.canon, c.createCreature(ItemCatalog.canon, id, { ...who, level: 1 } as never, `alone${t}:${id}`), team);
      const hero = made('hero', { classId, raceId: 'human' }, 'fighters');
      const b = new Battle({ id: 'alone', combatants: [hero, made('foe', { raceId: 'spider/pit' }, 'goblins')],
        abilities: Content.abilities }, `alone${t}`);
      for (let i = 0; !b.state.outcome && i < 600; i++) { b.step(Tactics.choose(b.state, b.plain(b.legalCommands()))); }
      return { won: b.state.outcome === 'fighters', hurt: b.state.combatants.find(f => f.id === 'hero')!.hp < hero.maxHp };
    });
    expect(alone('warrior').filter(f => f.hurt).length).toBeGreaterThan(33);
    expect(alone('thief').filter(f => f.won).length).toBeGreaterThan(60);
  });
  it('passes the census in structure and resolution, its poison and its web carried', () => {
    const row = CreatureFidelity.row('spider/pit');
    expect(row.grades).toEqual({ structural: 'pass', resolution: 'pass', identity: 'proved' });
    expect(row.specials.verdict).toBe('exact');
  });
});
