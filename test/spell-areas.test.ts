import { Images } from '../src/rules/images';
import { Expressions } from '../src/rules/expressions';
import { SpellModes } from '../src/rules/spell-modes';
import { describe, expect, it } from 'bun:test';
import { Battle, type Fighter } from '../src/arena';
import { Canon } from '../src/canon/canon';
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
    const b = fight('incendiary_cloud', [ally(), { ...foe(), level: 20, dexterity: 48 }]);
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
  it('rejects ambiguous clocks, shared saves, and effects that would cast again', () => {
    const fog = lookup('acid_fog');
    for (const change of [{ area: 'line' }, { spell: { ...fog.spell, zoneDuration: 0 } },
      { resist: { kind: 'will' } }, { effects: [{ kind: 'cast', ability: 'acid_fog', target: 'enemy' }] }]) {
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

describe('ending a magical area', () => {
  it('disjoins every kind of Symbol before another arrival without erasing another rank', () => {
    for (const name of ['death', 'fear', 'insanity', 'pain', 'persuasion', 'sleep', 'stunning', 'weakness']) {
      const id = 'symbol_of_' + name, mage = adept([id, 'mages_disjunction', 'fog_cloud']);
      mage.wisdom = 22;
      const first = { ...foe('foe', 90, 90), hp: 100 }, later = bow(), back = { ...bow(), id: 'back' };
      const { context, cast } = trial(mage, [first, later, back]);
      const areas = context.areas = new SpellAreas();
      const draws = new BattleDraws(context.fighters.map(f => f.id));
      cast('fog_cloud', back.id);
      cast(id, first.id);
      expect(areas.read().map(a => a.spell), name).toEqual(['fog_cloud', id]);
      cast('mages_disjunction', first.id);
      expect(areas.read().map(a => a.spell), name).toEqual(['fog_cloud']);
      later.equipment.weapon = ItemCatalog.canon.weapon('longsword');
      areas.advance(context, 2, draws, AbilityUse.effectOn);
      expect(context.events.some(e => e.type === 'save' && e.target === later.id)).toBeFalse();
    }
  });
  it('keeps an injury after disjunction and stops a fresh exposure on return', () => {
    const mage = adept(['symbol_of_weakness', 'mages_disjunction']), victim = foe();
    const { context, cast } = trial(mage, [victim]);
    const areas = context.areas = new SpellAreas(), draws = new BattleDraws([mage.id, victim.id]);
    cast('symbol_of_weakness', victim.id);
    const injury = victim.statuses.find(s => s.id === 'symbol_weakness');
    expect(injury).toBeDefined();
    cast('mages_disjunction', victim.id);
    expect(areas.any).toBeFalse();
    expect(victim.statuses).toContain(injury!);
    victim.statuses.push({ id: 'rearward', remaining: 2 });
    areas.advance(context, 2, draws, AbilityUse.effectOn);
    victim.statuses.pop();
    areas.advance(context, 3, draws, AbilityUse.effectOn);
    expect(context.events.filter(e => e.type === 'save')).toHaveLength(1);
  });
  it('holds one recovery clock in overlapping stinking clouds', () => {
    const mage = adept(['stinking_cloud', 'mages_disjunction']), victim = foe();
    const { context, cast } = trial(mage, [victim]);
    const areas = context.areas = new SpellAreas();
    cast('stinking_cloud', victim.id);
    cast('stinking_cloud', victim.id);
    const illness = victim.statuses.find(s => s.id === 'sick_from_cloud')!;
    const remaining = illness.remaining;
    areas.renew([victim]);
    expect(illness.remaining).toBe(remaining + 1);
    cast('mages_disjunction', victim.id);
    expect(areas.any).toBeFalse();
    expect(victim.statuses.map(s => s.id)).toEqual(['sick_from_cloud']);
  });
});

describe('area dispelling', () => {
  it('uses the prepared spell in both books and ends only the strongest successful casting per creature', () => {
    for (const id of ['dispel_magic', 'dispel_magic_divine', 'greater_dispel_magic', 'greater_dispel_magic_divine']) {
      const mage = adept([id]), victim = foe(), tier = lookup(id).spell!.level - 1;
      if (id.endsWith('_divine')) { mage.classId = 'cleric'; mage.wisdom = 22; }
      for (const [status, level] of [['blessed', 1], ['shielded', 8], ['concealed', 8]] as const) {
        victim.statuses.push({ id: status, by: mage.id, dispelGroup: 'cast' + level, casterLevel: level,
          dispellable: true, remaining: 9 });
      }
      const b = new Battle({ id, combatants: [mage, victim], abilities: Content.abilities }, 'swamp', 80);
      const commands = b.legalCommands().filter(c => c.target === victim.id);
      expect(commands.some(c => c.ability === id), id).toBeTrue();
      b.step(commands.find(c => c.ability === id + '__area')!);
      expect(b.state.combatants.find(f => f.id === victim.id)!.statuses.map(s => s.id)).toEqual(['blessed']);
      expect(b.state.combatants.find(f => f.id === mage.id)!.slots![tier]).toBe(1);
    }
  });
  it('checks an enemy area against the original caster level even after the caster falls', () => {
    const mage = adept(['fog_cloud']);
    const enemy = { ...adept(['dispel_magic', 'fog_cloud']), id: 'enemy', team: 'goblins' as const };
    const friend = ally(), { context, cast } = trial(mage, [enemy, friend]);
    const areas = context.areas = new SpellAreas();
    context.castingLevel = 30;
    cast('fog_cloud', friend.id);
    mage.hp = 0;
    context.actor = enemy;
    context.castingLevel = 25;
    cast('fog_cloud', friend.id);
    expect(areas.read()).toHaveLength(2);
    const area = SpellModes.find(Content.abilities, 'dispel_magic__area')!;
    context.abilities.push(area.id);
    AbilityUse.perform(area, friend.id, context.expressions!, context);
    expect(areas.read()).toHaveLength(1);
    expect(Effects.modifiers(friend).concealment).toBeTruthy();
  });
  it('leaves a trigger after targeted removal and checks the mark separately on an area cast', () => {
    const mage = adept(['symbol_of_pain', 'dispel_magic']), victim = foe();
    const { context, cast } = trial(mage, [victim]);
    const areas = context.areas = new SpellAreas();
    cast('symbol_of_pain', victim.id);
    expect(victim.statuses.map(s => s.id)).toContain('symbol_pain');
    cast('dispel_magic', victim.id);
    expect(victim.statuses).toHaveLength(0);
    expect(areas.any).toBeTrue();
    const area = SpellModes.find(Content.abilities, 'dispel_magic__area')!;
    context.abilities.push(area.id);
    AbilityUse.perform(area, victim.id, context.expressions!, context);
    expect(areas.any).toBeFalse();
  });
});

describe('wizard terrain', () => {
  it('lays each hazard in one rank and leaves the other clear', () => {
    for (const [id, status, per] of [['grease', 'slipped', 1], ['web', 'entangled', 100],
      ['wind_wall', 'wind_shelter', 1], ['sleet_storm', 'in_sleet', 1]] as const) {
      const b = fight(id, [foe(), bow()]);
      expect(b.state.areas![0]).toMatchObject({ spell: id, remaining: 17 * per });
      const covered = () => b.state.combatants.filter(f => f.statuses.some(s => s.id === status)).map(f => f.id);
      expect(covered(), id).toEqual(['foe']);
      advance(b);
      if (id !== 'grease') { expect(covered(), id).toEqual(['foe']); }
      b.close();
    }
  });
});

it('burns a web once and keeps unrelated entanglements in the other rank', () => {
  const mage = adept(['web', 'jet_of_steam']), victim = foe(), archer = bow();
  const { cast, context } = trial(mage, [victim, archer]);
  const areas = context.areas = new SpellAreas();
  archer.statuses.push({ id: 'entangled', remaining: 4 });
  cast('web', victim.id);
  expect(victim.statuses.some(s => s.id === 'entangled')).toBeTrue();
  const strike = (type: string) => Effects.damage(victim, { amount: 1, type }, context);
  strike('cold');
  cast('jet_of_steam', victim.id);
  const scalded = victim.hp;
  expect(areas.any).toBeTrue();
  strike('fire');
  expect(areas.any).toBeFalse();
  expect(victim.statuses.some(s => s.id === 'entangled')).toBeFalse();
  expect(archer.statuses.some(s => s.id === 'entangled')).toBeTrue();
  expect(scalded - victim.hp - 1).toBeWithin(2, 9);
  const before = victim.hp;
  strike('fire');
  expect(victim.hp).toBe(before - 1);
});

describe('magic of sound, force and flame', () => {
  it('rolls spell resistance once across repeated heat and burns the exposed foe each round', () => {
    const safe = foe('safe');
    safe.statuses.push({ id: 'resistant_to_spells', amount: 80, remaining: 6 });
    const b = fight('wall_of_fire', [foe(), safe, bow()]);
    advance(b);
    expect(hits(b)).toEqual(['foe', 'foe']);
    expect(b.record.filter(e => e.type === 'resist')).toHaveLength(1);
  });
  it('clears the selected fog alone and knocks down the exposed foe', () => {
    const victim = foe(), back = bow();
    const { context, cast } = trial(adept(['fog_cloud', 'gust_of_wind']), [victim, back]);
    const areas = context.areas = new SpellAreas();
    cast('fog_cloud', back.id);
    cast('fog_cloud', victim.id);
    cast('gust_of_wind', victim.id);
    expect(areas.read()).toHaveLength(1);
    expect(victim.statuses.map(s => s.id)).toEqual(['prone']);
    expect(back.statuses.map(s => s.id)).toContain('fogged');
  });
  it('grapples with level plus eight and crushes the held target', () => {
    const b = fight('black_tentacles', [foe(), bow()]);
    expect(b.record.find(e => e.type === 'check' && e.skill === 'grapple')).toMatchObject({ modifier: 25 });
    advance(b);
    expect(hits(b)).toContain('foe');
  });
  it('frightens undead with Chill Touch instead of draining them', () => {
    const b = fight('chill_touch', [{ ...foe(), traits: ['undead'] }]);
    expect(hits(b)).toEqual([]);
    expect(b.state.combatants.find(f => f.id === 'foe')!.statuses.map(s => s.id)).toContain('fear');
  });
  it('sustains against the same target for one slot', () => {
    for (const id of ['flaming_sphere', 'chill_touch', 'telekinesis']) {
      const mage = adept([id]), victim = foe();
      mage.strength = 90;
      const { context, cast } = trial(mage, [victim]);
      cast(id, victim.id);
      context.turn++;
      cast(id, victim.id);
      expect(mage.slots![lookup(id).spell!.level - 1], id).toBe(1);
      if (id === 'telekinesis') {
        expect(context.events.filter(e => e.type === 'check' && e.modifier === 23)).toHaveLength(2);
        expect(victim.statuses.map(s => s.id)).toContain('prone');
      } else { expect(context.events.filter(e => e.type === 'damage'), id).toHaveLength(2); }
    }
  });
  it('distracts and binds a foe and disguises only the company', () => {
    const mage = adept(['ghost_sound', 'animate_rope', 'ventriloquism', 'veil']), friend = ally(), victim = foe();
    const { cast } = trial(mage, [victim, friend]);
    cast('ghost_sound', victim.id);
    cast('animate_rope', victim.id);
    cast('ventriloquism');
    cast('veil', friend.id);
    expect(victim.statuses.map(s => s.id)).toEqual(['distracted', 'entangled']);
    expect(mage.statuses.map(s => s.id)).toEqual(['thrown_voice', 'veiled_face']);
    expect(friend.statuses.map(s => s.id)).toEqual(['veiled_face']);
  });
});

describe('concentration and disbelief', () => {
  it('holds the wall in place without paying again and starts its tail on release', () => {
    const b = fight('wall_of_fire', [foe()]);
    const left = () => b.state.areas?.[0]?.remaining;
    advance(b);
    expect(left()).toBe(17);
    b.step(b.legalCommands().find(c => c.ability === 'maintain_concentration')!);
    advance(b);
    expect(left()).toBe(17);
    expect(b.state.combatants.find(f => f.id === 'mage')!.slots![3]).toBe(1);
    advance(b);
    expect(left()).toBe(16);
    expect(hits(b)).toHaveLength(4);
  });
  it('remembers each witness separately and resets disbelief on a fresh casting', () => {
    for (const id of ['minor_image', 'image', 'persistent_image', 'permanent_image', 'project_image']) {
      const mage = adept([id]), first = foe('first', 90), second = foe('second', 90);
      const { cast, context } = trial(mage, [first, second]);
      const strike = (actor: Fighter) => Images.intercepted(actor, mage,
        { ...context, actor, expressions: new Expressions('witness') }, true);
      cast(id);
      const dc = 16 + lookup(id).spell!.level;
      mage.intelligence = 12;
      expect(strike(first)).toBeFalse();
      expect(Images.share(first, mage)).toBe(1);
      expect(Images.share(second, mage)).toBeLessThan(1);
      strike(first);
      strike(second);
      cast(id);
      expect(Images.share(first, mage)).toBeLessThan(1);
      strike(first);
      const saves = context.events.flatMap(e => e.type === 'save' ? [[e.target, e.difficulty]] : []);
      expect(saves, id).toEqual([['first', dc], ['second', dc], ['first', dc - 5]]);
    }
  });
});

describe('auditing field spells and delayed saves', () => {
  it('rejects a changed delivery or lifetime even with a valid identity proof', () => {
    const eye = structuredClone(Canon.abilities.arcane_eye!);
    const audit = () => SpellFidelity.row('arcane_eye', 'arcane-eye', eye);
    expect(audit().target).toMatchObject({ ours: 'one', verdict: 'exact' });
    expect(audit().duration).toMatchObject({ ours: '10/50/100/200 rounds', verdict: 'exact' });
    eye.spell!.field!.delivery = 'auraVision';
    eye.spell!.field!.duration = { roundsPerLevel: 100 };
    expect(audit().target.verdict).toBe('differs');
    expect(audit().duration.verdict).toBe('differs');
    expect(SpellFidelity.row('dimensional_lock', 'dimensional-lock').target)
      .toMatchObject({ ours: 'site', theirs: 'burst', verdict: 'differs' });
    const door = structuredClone(Canon.abilities.phase_door!);
    door.spell!.field!.duration = { levelsPerUse: 3 };
    expect(SpellFidelity.row('phase_door', 'phase-door', door).duration.verdict).toBe('differs');
  });
  it('requires the actual figment, save and concentration for Major Image', () => {
    const illusion = structuredClone(Canon.abilities.image!);
    const audit = () => SpellFidelity.row('image', 'major-image', illusion);
    expect(audit().grades.resolution).toBe('pass');
    delete illusion.spell!.concentrate;
    expect(audit().duration.verdict).toBe('differs');
    const effect = illusion.effects![0]!;
    if (effect.kind !== 'apply') { throw new Error('Missing figment'); }
    effect.status = 'prone';
    expect(audit().save.verdict).toBe('differs');
    expect(audit().dc.verdict).toBe('differs');
    effect.status = 'major_figment';
    delete illusion.spell!.disbelief;
    expect(audit().save.verdict).toBe('differs');
  });
});

describe('wizard supplements', () => {
  it('offers repairs only for damaged constructs and restores hit points at each grade', () => {
    for (const [level, grade] of ['minor', 'light', 'moderate', 'serious', 'critical'].entries()) {
      const id = 'repair_' + grade + '_damage', mage = adept([id], 20);
      const iron = { ...ally(), hp: 100, traits: ['construct'] };
      const whole = { ...foe('whole'), traits: ['construct'] };
      const b = new Battle({ id, combatants: [mage, iron, whole, { ...foe(), hp: 10 }],
        abilities: Content.abilities }, 'repair', 80);
      const options = b.legalCommands().filter(c => c.ability === id);
      expect(options.map(c => c.target), id).toEqual(['ally']);
      b.step(options[0]!);
      const gain = b.state.combatants.find(f => f.id === 'ally')!.hp - 100;
      expect(gain).toBeGreaterThanOrEqual(level ? level * 6 : 1);
      expect(gain).toBeLessThanOrEqual(level ? level * 13 : 1);
    }
  });
  it('scalds a line, sweeps cones and spares the caster at the heart of a burst', () => {
    for (const id of ['jet_of_steam', 'blast_of_flame', 'blast_of_sand', 'fireburst', 'greater_fireburst']) {
      const centered = id.includes('fireburst');
      const alone = new Battle({ id, combatants: [adept([id]), ally(), foe()], abilities: Content.abilities }, 'swamp', 80);
      expect(alone.legalCommands().some(c => c.ability === id)).toBe(!centered);
      const b = fight(id, centered ? [foe(), bow()] : [ally(), foe(), bow()]);
      const expected = centered ? ['foe'] : id === 'jet_of_steam' ? ['foe', 'archer'] : ['ally', 'foe'];
      expect(hits(b), id).toEqual(expected);
      expect(b.record.filter(e => e.type === 'save')).toHaveLength(expected.length);
    }
  });
  it('burns the chosen rank three times with a fresh save on each exposure', () => {
    const b = fight('lingering_flames', [foe()]);
    expect(b.state.areas?.[0]?.remaining).toBe(3);
    advance(b);
    advance(b);
    advance(b);
    expect(b.state.areas).toBeUndefined();
    expect(hits(b)).toEqual(['foe', 'foe', 'foe']);
    expect(b.record.filter(e => e.type === 'save')).toHaveLength(3);
  });
});
