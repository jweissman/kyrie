import { writeFileSync } from 'node:fs';
import { AbilityUse } from '../src/ability-use';
import { Content } from '../src/content';
import { Expressions } from '../src/rules/expressions';
import type { EffectContext } from '../src/effect-context';
import type { ArenaAbility } from 'kyr-lang';
import type { CombatEvent, Fighter } from '../src/model';
import { LootTables } from '../src/canon/loot-tables';

export interface ValueRow {
  id: string; name: string; tradition?: string; level?: number; school?: string; domain?: string; subschool?: string;
  components: string[]; oneShot: number; manyShot: number; lootTier: string;
}
export interface SynergyRow { ids: string[]; score: number; baseline: number; synergy: number }
export interface SequenceRequest { uses: number; seed: string; seedCount: number }
export interface ValueReport {
  seed: string; mote: string; singleUseCount: number; manyShotUses: number;
  ranked: ValueRow[]; pairs: SynergyRow[];
  triples: SynergyRow[];
  schools: Record<string, number>; domains: Record<string, number>;
  components: Record<string, number>; subschools: string[];
}

export class SrdValueSim {
  static mote(content: Content, id: string, team: Fighter['team'] = 'fighters'): Fighter {
    const mote = content.character('commoner', id, team, 'human');
    mote.level = 1; mote.hp = 1; mote.maxHp = 1;
    mote.strength = 1; mote.dexterity = 1; mote.intelligence = 1;
    mote.wisdom = 1; mote.constitution = 1; mote.charisma = 1;
    mote.speed = 1; mote.abilities = []; mote.statuses = [];
    mote.cooldowns = {};
    return mote;
  }
  static target(content: Content, id: string): Fighter {
    const target = content.character('commoner', id, 'goblins', 'human');
    target.level = 1; target.hp = 1; target.maxHp = 1;
    target.strength = 1; target.dexterity = 1; target.intelligence = 1;
    target.wisdom = 1; target.constitution = 1; target.charisma = 1;
    target.speed = 1; target.abilities = []; target.statuses = [];
    target.cooldowns = {};
    return target;
  }
  static reset(caster: Fighter, target: Fighter) {
    caster.hp = caster.maxHp = 1; caster.statuses = [];
    target.hp = target.maxHp = 1; target.statuses = [];
  }
  static chosenId(ability: ArenaAbility, caster: Fighter, target: Fighter): string {
    const targets = ability.effects.map(effect => effect.target);
    return targets.some(target => ['ally', 'self', 'allies', 'party', 'dead ally'].includes(target))
      ? caster.id : target.id;
  }
  static score(events: CombatEvent[]): number {
    let score = 0;
    for (const event of events) {
      if (event.type === 'damage') {
        score += event.rolled;
      } else if (event.type === 'heal') { score += event.amount; }
      else if (['status', 'remove', 'revive', 'gain', 'learn', 'summon', 'travel'].includes(event.type)) { score += 1; }
      else if (event.type === 'death') { score += 1; }
    }
    return score;
  }
  static runOne(content: Content, ability: ArenaAbility, uses: number, seed: string): number {
    if ('unsupported' in ability && !!ability.unsupported) { return 0; }
    const caster = SrdValueSim.mote(content, 'mote-caster');
    const target = SrdValueSim.target(content, 'mote-target');
    SrdValueSim.reset(caster, target);
    const fighters = [caster, target];
    const expressions = new Expressions(`${seed}:${ability.id}:${uses}`);
    const events: CombatEvent[] = [];
    let score = 0;
    for (let use = 0; use < uses; use++) {
      if (target.hp <= 0
        && ability.effects.some(effect => effect.target === 'enemy' || effect.target === 'enemies')) {
        break;
      }
      const chosen = SrdValueSim.chosenId(ability, caster, target);
      const context: EffectContext = { actor: caster, fighters, turn: use + 1, events,
        content, abilities: [...Content.abilities.map(a => a.id)], retreat: false, location: null,
        expressions, free: true, resisting: new Map(), castingLevel: 1 };
      const from = events.length;
      try { AbilityUse.perform(ability, chosen, expressions, context); }
      catch { break; }
      score += SrdValueSim.score(events.slice(from));
    }
    return score;
  }
  static runSequence(content: Content, abilities: readonly ArenaAbility[], uses: number, seed: string): number {
    const caster = SrdValueSim.mote(content, 'mote-combo-caster');
    const target = SrdValueSim.target(content, 'mote-combo-target');
    SrdValueSim.reset(caster, target);
    const fighters = [caster, target], expressions = new Expressions(`${seed}:combo:${uses}:${abilities.map(a => a.id).join('+')}`);
    const events: CombatEvent[] = [];
    let score = 0;
    for (let use = 0; use < uses; use++) {
      for (const ability of abilities) {
        if (target.hp <= 0
          && ability.effects.some(effect => effect.target === 'enemy' || effect.target === 'enemies')) {
          break;
        }
        const chosen = SrdValueSim.chosenId(ability, caster, target);
        const context: EffectContext = { actor: caster, fighters, turn: use + 1, events,
          content, abilities: [...Content.abilities.map(a => a.id)], retreat: false, location: null,
          expressions, free: true, resisting: new Map(), castingLevel: 1 };
        const from = events.length;
        try { AbilityUse.perform(ability, chosen, expressions, context); }
        catch { continue; }
        score += SrdValueSim.score(events.slice(from));
      }
    }
    return score;
  }
  static tier(score: number): string {
    return LootTables.bands.find(([, most]) => score <= most)?.[0] ?? 'legendary';
  }
  static components(ability: ArenaAbility): string[] {
    const kinds = [...new Set(ability.effects.map(effect => effect.kind))].sort();
    return [...ability.spell?.domain ? [`domain:${ability.spell.domain}`] : [],
      ...ability.spell?.school ? [`school:${ability.spell.school}`] : [],
      ...ability.spell?.subschool ? [`subschool:${ability.spell.subschool}`] : [],
      ...kinds.map(kind => `effect:${kind}`)];
  }
  static mean(values: readonly number[]): number {
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }
  static sequenceMean(content: Content, abilities: readonly ArenaAbility[], request: SequenceRequest): number {
    const scores = Array.from({ length: request.seedCount }, (_, i) =>
      SrdValueSim.runSequence(content, abilities, request.uses, `${request.seed}:${i}`));
    return SrdValueSim.mean(scores);
  }
  static pairRows(content: Content, pool: readonly ArenaAbility[], seed: string,
    seedCount: number): SynergyRow[] {
    const out: SynergyRow[] = [];
    for (let i = 0; i < pool.length; i++) {
      for (let j = i + 1; j < pool.length; j++) {
        const ids = [pool[i]!.id, pool[j]!.id];
        const request: SequenceRequest = { uses: 1, seed: `${seed}:pair`, seedCount };
        const score = SrdValueSim.sequenceMean(content, [pool[i]!, pool[j]!], request);
        const baseline = SrdValueSim.sequenceMean(content, [pool[i]!], request)
          + SrdValueSim.sequenceMean(content, [pool[j]!], request);
        out.push({ ids, score, baseline, synergy: score - baseline });
      }
    }
    return out.sort((a, b) => b.synergy - a.synergy).slice(0, 20);
  }
  static tripleRows(content: Content, pool: readonly ArenaAbility[], request: SequenceRequest): SynergyRow[] {
    const out: SynergyRow[] = [];
    for (let i = 0; i < pool.length; i++) {
      for (let j = i + 1; j < pool.length; j++) {
        for (let k = j + 1; k < pool.length; k++) {
          const abilities = [pool[i]!, pool[j]!, pool[k]!];
          const ids = abilities.map(ability => ability.id);
          const score = SrdValueSim.sequenceMean(content, abilities, request);
          const baseline = abilities.reduce((sum, ability) => sum
            + SrdValueSim.sequenceMean(content, [ability], request), 0);
          out.push({ ids, score, baseline, synergy: score - baseline });
        }
      }
    }
    return out.sort((a, b) => b.synergy - a.synergy).slice(0, 20);
  }
  static report(seed = 'mote', manyShotUses = 10, seedCount = 5, poolSize = 24): ValueReport {
    const content = new Content(`srd-value:${seed}`);
    const meaningful = ['damage', 'heal', 'drain', 'apply', 'remove', 'revive', 'summon', 'gain', 'kill', 'enervate'];
    const playable = Content.abilities.filter(ability => !('unsupported' in ability && ability.unsupported)
      && ability.id !== 'melee' && ability.id !== 'ranged'
      && ability.effects.some(effect => meaningful.includes(effect.kind)));
    const rows = playable.map(ability => {
      const oneScores = Array.from({ length: seedCount }, (_, i) => SrdValueSim.runOne(content, ability, 1, `${seed}:${i}`));
      const manyScores = Array.from({ length: seedCount }, (_, i) => SrdValueSim.runOne(content, ability, manyShotUses, `${seed}:many:${i}`));
      const oneShot = SrdValueSim.mean(oneScores), manyShot = SrdValueSim.mean(manyScores);
      return { id: ability.id, name: ability.name, ...ability.spell ? {
        tradition: ability.spell.tradition, level: ability.spell.level,
        school: ability.spell.school, domain: ability.spell.domain, subschool: ability.spell.subschool,
      } : {}, components: SrdValueSim.components(ability), oneShot, manyShot,
      lootTier: SrdValueSim.tier(oneShot) } as ValueRow;
    }).sort((a, b) => b.manyShot - a.manyShot || b.oneShot - a.oneShot);
    const pool = rows.slice(0, Math.min(poolSize, rows.length));
    const poolAbilities = pool.map(row => playable.find(ability => ability.id === row.id)!);
    const pairs = SrdValueSim.pairRows(content, poolAbilities, seed, seedCount);
    const triplePool = poolAbilities.slice(0, 10);
    const tripleRequest: SequenceRequest = { uses: manyShotUses, seed: `${seed}:triple`, seedCount };
    const triples = SrdValueSim.tripleRows(content, triplePool, tripleRequest);
    const schools: Record<string, number> = {}, domains: Record<string, number> = {};
    const components: Record<string, number> = {};
    for (const row of rows) {
      if (row.school) {
        schools[row.school] = (schools[row.school] ?? 0) + row.manyShot;
      }
      if (row.domain) {
        domains[row.domain] = (domains[row.domain] ?? 0) + row.manyShot;
      }
      for (const component of row.components.filter(value => value.startsWith('effect:'))) {
        components[component] = (components[component] ?? 0) + row.manyShot;
      }
    }
    const subschoolNames = [...new Set(rows.map(row => row.subschool)
      .filter((value): value is string => !!value))];
    return { seed, mote: 'one in every basic numeric attribute, 1 HP, 1 level', singleUseCount: rows.length,
      manyShotUses, ranked: rows, pairs: pairs.slice(0, 20), triples: triples.slice(0, 20),
      schools, domains, components,
      subschools: subschoolNames.length ? subschoolNames
        : ['all:subschool absent in catalog; effect components are used instead'] };
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const seed = args.find(a => a.startsWith('--seed='))?.slice(7) ?? 'srd-motes';
  const many = Number(args.find(a => a.startsWith('--many='))?.slice(7) ?? 10);
  const count = Number(args.find(a => a.startsWith('--seeds='))?.slice(8) ?? 5);
  const pool = Number(args.find(a => a.startsWith('--pool='))?.slice(7) ?? 24);
  const report = SrdValueSim.report(seed, many, count, pool);
  const json = JSON.stringify(report, null, 2);
  const out = args.find(a => a.startsWith('--json='))?.slice(7);
  if (out) {
    writeFileSync(out, `${json}\n`);
  }
  console.log(json);
}
