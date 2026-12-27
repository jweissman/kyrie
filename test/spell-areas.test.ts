import { describe, expect, it } from 'bun:test';
import { Battle, type Fighter } from '../src/arena';
import { Content } from '../src/content';
import { Effects } from '../src/effects';
import { ItemCatalog } from '../src/item-catalog';
import { CombatModel } from '../src/ui/combat-model';
import { SpellAreas } from '../src/spell-areas';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import { PlayChapters } from '../src/handbook/phb-play';
import { BattleDraws } from '../src/battle-draws';
import { AbilityUse } from '../src/ability-use';
import { adept, foe, lookup, trial } from './support/spell-trial';
import type { ArenaAbility } from 'kyr-lang';

const ally = () => ({ ...foe('ally'), team: 'fighters' as const });
const bow = () => {
  const f = foe('archer');
  f.equipment.weapon = ItemCatalog.canon.weapon('shortbow');
  return f;
};
const fight = (id: string, others: Fighter[], level?: number) => {
  const mage = adept([id]);
  if (id.endsWith('_ocean')) { mage.classId = 'cleric'; mage.wisdom = 22; }
  const scroll: ArenaAbility = { id: 'scroll', name: 'Scroll', effects: [
    { kind: 'cast', target: 'enemy', ability: id, castingLevel: level! }] };
  if (level) { mage.abilities = [scroll.id]; }
  const b = new Battle({ id: 'clouds', combatants: [mage, ...others],
    abilities: level ? [...Content.abilities, scroll] : Content.abilities }, 'swamp', 80);
  expect(b.acting).toBe('mage');
  const aim = lookup(id).spell?.centered ? 'mage' : 'foe';
  const command = b.legalCommands().find(c => c.ability === (level ? scroll.id : id) && c.target === aim);
  expect(command, id).toBeDefined();
  b.step(command!);
  return b;
};
const rounds = (b: Battle) => b.record.filter(e => e.type === 'initiative').length;
const advance = (b: Battle) => {
  const start = rounds(b);
  for (let i = 0; i < 12 && rounds(b) === start && !b.state.outcome; i++) {
    b.step(b.legalCommands().find(c => c.ability === 'wait')!);
  }
  expect(rounds(b)).toBe(start + 1);
};
const hits = (b: Battle) => b.record.flatMap(e => e.type === 'damage' ? [e.target] : []);
const covered = (b: Battle) => b.state.combatants.filter(f => f.hp && Effects.modifiers(f).concealment).map(f => f.id);

describe('spells that stay in a battle zone', () => {
  it('keeps the symbol over a fallen foe and spends only its remaining hit points on new arrivals', () => {
    const b = fight('symbol_of_death', [{ ...foe(), hp: 100 }, { ...bow(), hp: 50 }, { ...bow(), id: 'other' }]);
    expect(b.state.areas?.[0]?.remaining).toBe(1700);
    const saves = () => b.record.flatMap(e => e.type === 'save' ? [[e.target, e.difficulty]] : []);
    expect(saves()).toEqual([['foe', 24]]);
    advance(b);
    expect(saves()).toEqual([['foe', 24], ['archer', 24]]);
    expect(b.state.areas).toBeUndefined();
  });
  it('takes just one save during an uninterrupted stay inside a symbol', () => {
    const b = fight('symbol_of_weakness', [foe()]);
    advance(b);
    advance(b);
    expect(b.record.filter(e => e.type === 'save')).toHaveLength(1);
    expect(b.state.areas?.[0]?.remaining).toBe(1698);
  });
  it('holds the press after the original target falls and catches the next occupant', () => {
    const b = fight('acid_fog', [ally(), { ...foe(), hp: 1 }, bow()], 2);
    expect(hits(b)).toEqual(['ally', 'foe']);
    expect(covered(b)).toEqual(['ally']);
    expect(b.state.areas).toEqual([{ spell: 'acid_fog', name: 'Acid Fog', zone: 'press', remaining: 2 }]);
    expect(CombatModel.build(b, undefined, undefined, { quick: true }).laws)
      .toContainEqual({ name: 'Acid Fog in the press', text: '2 rounds left.' });
    advance(b);
    expect(hits(b)).toEqual(['ally', 'foe', 'ally', 'archer']);
    expect(covered(b)).toEqual(['ally', 'archer']);
    expect(b.state.areas![0]!.remaining).toBe(1);
    advance(b);
    expect(b.state.areas).toBeUndefined();
    expect(covered(b)).toEqual([]);
    expect(hits(b)).toHaveLength(4);
    expect(b.record.filter(e => e.type === 'action' && e.command.ability === 'acid_fog')).toHaveLength(1);
  });
  it('rolls a fresh Reflex save for each exposure and spends a single slot', () => {
    const run = () => {
      const b = fight('incendiary_cloud', [ally(), foe(), bow()]);
      advance(b);
      advance(b);
      const saves = b.record.flatMap(e => e.type === 'save' ? [[e.target, e.kind, e.difficulty]] : []);
      expect(saves).toEqual(Array(3).fill([['ally', 'reflex', 24], ['foe', 'reflex', 24]]).flat());
      expect(b.state.combatants[0]!.slots![7]).toBe(1);
      expect(b.state.areas![0]!.remaining).toBe(15);
      expect(hits(b)).toEqual(['ally', 'foe', 'ally', 'foe', 'ally', 'foe']);
      return b.record;
    };
    expect(run()).toEqual(run());
  });
  it('halves only the successful defender’s fire damage on the cast and the following round', () => {
    const b = fight('incendiary_cloud', [ally(), { ...foe(), level: 20, dexterity: 20 }]);
    advance(b);
    const fire = b.record.flatMap(e => e.type === 'damage' && e.damageType === 'fire' ? [e] : []);
    expect(fire.map(e => [e.target, !!e.modifiers?.halfSave])).toEqual([
      ['ally', false], ['foe', true], ['ally', false], ['foe', true]
    ]);
    for (const hit of fire) {
      expect(hit.rolled).toBeGreaterThanOrEqual(4);
      expect(hit.rolled).toBeLessThanOrEqual(24);
      expect(hit.amount).toBe(hit.target === 'foe' ? Math.floor(hit.rolled / 2) : hit.rolled);
    }
  });
  it('gives both traditions the same cloud with their own slot and clock', () => {
    for (const id of ['fog_cloud', 'fog_cloud_ocean', 'acid_fog', 'acid_fog_ocean']) {
      const b = fight(id, [foe(), bow()]);
      const acid = id.startsWith('acid');
      const slot = acid ? id.endsWith('_ocean') ? 7 : 6 : 2;
      expect(b.state.combatants[0]!.slots![slot - 1]).toBe(1);
      expect(b.state.areas![0]!.remaining).toBe(acid ? 17 : 1700);
      advance(b);
      expect(covered(b)).toEqual(['foe']);
      expect(hits(b)).toHaveLength(acid ? 2 : 0);
      expect(b.record.filter(e => e.type === 'status' && e.detail === 'fogged')).toHaveLength(1);
      expect(SpellFidelity.row(id, SpellFidelity.map[id]!).duration.verdict).toBe('exact');
      expect(Object.fromEntries(PlayChapters.spell(id, 9).facts!).Duration).toContain('level');
      b.close();
      expect(b.state.areas).toBeUndefined();
    }
  });
  it('can conceal the friendly rear without also protecting a foe', () => {
    const b = new Battle({ id: 'cover', combatants: [adept(['fog_cloud', 'acid_fog']), ally(),
      { ...bow(), team: 'fighters' }, foe()], abilities: Content.abilities }, 'cover', 80);
    const cover = b.legalCommands().filter(c => c.target === 'archer');
    expect(cover.map(c => c.ability)).toEqual(['fog_cloud']);
    b.step(cover[0]!);
    expect(covered(b)).toEqual(['archer']);
    expect(b.state.areas?.[0]?.zone).toBe('fighters');
  });
  it('ends combat once when a later pulse kills the last foe', () => {
    const b = fight('acid_fog', [{ ...foe(), hp: 13 }], 8);
    for (let i = 0; i < 7 && !b.state.outcome; i++) { advance(b); }
    expect(b.state.outcome).toBe('fighters');
    expect(b.record.filter(e => e.type === 'end')).toHaveLength(1);
    expect(b.record.at(-1)?.type).toBe('end');
  });
  it('rejects ambiguous clocks, resistance, and effects that would cast again', () => {
    const fog = lookup('acid_fog');
    for (const change of [{ area: 'line' }, { spell: { ...fog.spell, zoneDuration: 0 } },
      { spell: { ...fog.spell, resistance: true } }, { effects: [{ kind: 'cast', ability: 'acid_fog', target: 'enemy' }] }]) {
      expect(() => SpellAreas.validate({ ...fog, ...change } as ArenaAbility)).toThrow('lingering burst');
    }
  });
});

describe('crossing a magical barrier', () => {
  it('passes all seven colours in order with separate saves and a single resistance check', () => {
    for (const id of ['prismatic_wall', 'prismatic_sphere']) {
      const target = foe('foe', 100, 100);
      target.dexterity = 70;
      target.statuses.push({ id: 'resistant_to_spells', amount: 1, remaining: 6 });
      const b = fight(id, [target]);
      expect(b.record.filter(e => e.type === 'resist')).toHaveLength(1);
      expect(b.record.filter(e => e.type === 'save')).toHaveLength(7);
      expect(b.record.flatMap(e => e.type === 'damage' ? [e.amount] : [])).toEqual([10, 20, 40]);
    }
  });
});

it('remembers resistance across departures and returns until a new fog is cast', () => {
  const mage = adept(['mind_fog']), victim = foe(), areas = new SpellAreas();
  const { context, cast } = trial(mage, [victim]), draws = new BattleDraws([mage.id, victim.id]);
  context.areas = areas;
  victim.statuses.push({ id: 'resistant_to_spells', remaining: 20, amount: 80 });
  cast('mind_fog', victim.id);
  victim.statuses.push({ id: 'rearward', remaining: 10 });
  areas.advance(context, 2, draws, AbilityUse.effectOn);
  victim.statuses.pop();
  areas.advance(context, 3, draws, AbilityUse.effectOn);
  expect(context.events.filter(e => e.type === 'resist')).toHaveLength(1);
  cast('mind_fog', victim.id);
  expect(context.events.filter(e => e.type === 'resist')).toHaveLength(2);
});

it('renews a lingering effect only once in overlapping fogs from the same caster', () => {
  const mage = adept(['mind_fog']), victim = foe(), areas = new SpellAreas();
  const { context, cast } = trial(mage, [victim]);
  context.areas = areas;
  cast('mind_fog', victim.id);
  cast('mind_fog', victim.id);
  const exposure = victim.statuses.find(s => s.id === 'weakened_will')!;
  const remaining = exposure.remaining;
  areas.renew([victim]);
  expect(exposure.remaining).toBe(remaining + 1);
});
