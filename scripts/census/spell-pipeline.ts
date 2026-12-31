// The spells of the catalog through their pipeline (the owner, 17 December: "a content pipeline … for spells,
// monsters, gear etc"; OR-9865), as the things are read (item-pipeline): each spell of the merged catalog read stage
// by stage, without a world.
//   defined    in the catalog, a spell of a tradition and a level;
//   usable     Kyr can play it: nothing recorded it cannot run, and an effect the engine executes (CanonRuntime);
//   aligned    usable, and its level, school and resolution do not differ from the SRD entry the concordance names for
//              it (SpellFidelity.faithful). A spell with no entry named (Kyr's own, Orsino's own) cannot be read: the
//              promise of its words is not read against its effects, so it is never counted aligned;
//   reachable  usable, and somebody has it (the spells' "placed"), each way a column:
//                first    a new life's first hand can hold it (SpellSelection.plan of some way);
//                learned  it is learned at a level after (SpellSelection.grown, Advancement.learnable);
//                given    a calling or a trait gives it;
//                thing    a placed thing casts or grants it (a wand, a scroll, a draught);
//                taught   the world's code names a teacher of it (teaches, canTrain);
//                foe      a placed kind of creature has it, and casts it at the company;
//   useful     reachable, and somewhere it does a thing a plain blow does not, each reading a column:
//                weak     its harm is of a kind some placed creature is weak to;
//                field    it can be cast outside a fight (a healing, a lasting ward, a sleep laid on a band, a
//                         journey, an element let loose at a thing: OutsideFight, FieldUse);
//                asked    the world's code asks for it: by name (canCast, learned, treatable), by a capability a
//                         condition it lays grants (capable(party, light)), or by a try it looses (tried(webs,
//                         burning));
//   integrated useful, and named as an ability by three or more files of callings, kinds, things, stories or places.
// Not read: a placed creature's lack of the save it targets (every save is some placed kind's poor one, so the column
// would be every saving spell), and a led life's coming to know or cast it (the night's met: met-night).
// Each count is held by a ratchet that only rises (ratchets.json's spell-pipeline.<stage>; test/small/spell-pipeline).
//   bun scripts/census/spell-pipeline.ts [--spells] [--stuck <stage>]
import '../../src/boot/preload';
import type { ArenaAbility } from 'kyr-lang';
import { Canon } from '../../src/canon/canon';
import { CanonRuntime } from '../../src/canon/canon-runtime';
import { SpellFidelity, spellFields } from '../../src/cli/srd-spell-fidelity';
import { OutsideFight } from '../../src/rules/outside-fight';
import { FieldUse } from '../../src/campaign/field-use';
import { ItemPipeline } from './item-pipeline';
import { Pipeline, type Flow, type Staged } from './pipeline';
import { SpellWays } from './spell-ways';

export type SpellStage = 'defined' | 'usable' | 'aligned' | 'reachable' | 'useful' | 'integrated';
export interface SpellReading extends Staged<SpellStage> {
  tradition: string; level: number; ways: string[]; named: string[]; srd?: string;
}
export class SpellPipeline {
  static readonly stages: SpellStage[] = ['defined', 'usable', 'aligned', 'reachable', 'useful', 'integrated'];
  static readonly flow: Flow<SpellStage> = { stages: SpellPipeline.stages,
    after: { aligned: 'usable', reachable: 'usable', useful: 'reachable', integrated: 'useful' } };
  static readonly reach = ['first', 'learned', 'given', 'thing', 'taught', 'foe'];
  static readonly use = ['weak', 'field', 'asked'];
  static read(things = ItemPipeline.read()): SpellReading[] {
    const ways = SpellWays.read(things), fidelity = new Map(SpellFidelity.rows().map(r => [r.id, r]));
    const played = new Map(CanonRuntime.abilities().map(a => [a.id, a]));
    const spells = Canon.allAbilities().filter(([, a]) => a.spell).sort(([a, x], [b, y]) =>
      x.spell!.level - y.spell!.level || x.spell!.tradition.localeCompare(y.spell!.tradition) || a.localeCompare(b));
    return spells.map(([id, a]) => {
      const usable = CanonRuntime.playable(id), row = fidelity.get(id), ability = played.get(id);
      const held = usable && ability ? [...ways.reach(id, ability), ...this.uses(id, ability, ways)] : [];
      const reachable = this.reach.some(w => held.includes(w)), named = ways.named(id);
      const useful = reachable && this.use.some(w => held.includes(w));
      const flags = { usable, aligned: usable && !!row && SpellFidelity.faithful(row), reachable, useful,
        integrated: useful && named.length >= 3 };
      const differs = row ? spellFields.filter(f => row[f].verdict === 'differs') : [];
      return { id, name: a.name, group: `${a.spell!.tradition} ${a.spell!.level}`, tradition: a.spell!.tradition,
        level: a.spell!.level, ways: held, named, ...row ? { srd: row.srd } : {},
        stages: this.stages.filter(s => s === 'defined' || flags[s]),
        why: { usable: Object.values(a.unsupported ?? {})[0] ?? 'No effect Kyr can execute.',
          ...row ? { aligned: `differs from the SRD's ${row.srd} in ${differs.join(', ')}` } : {},
          reachable: 'no hand is offered it, and no calling, thing, teacher or foe has it', useful: this.idle(ability),
          integrated: `named as an ability in ${named.length} file${named.length === 1 ? '' : 's'}, not three` } };
    });
  }
  // The readings of use a spell holds.
  private static uses(id: string, ability: ArenaAbility, ways: SpellWays): string[] {
    const field = OutsideFight.safe(id) || OutsideFight.hostile(id) || FieldUse.carries(id)
      || ways.loosed(ability).length > 0;
    return [...ways.weak(ability) ? ['weak'] : [], ...field ? ['field'] : [], ...ways.asked(id, ability) ? ['asked'] : []];
  }
  // The reason a held spell does nothing a plain blow does not, by its harm.
  private static idle(ability: ArenaAbility | undefined): string {
    const harm = ability ? SpellWays.harm(ability) : [];
    return `${harm.length ? `no placed kind is weak to ${harm.join(' or ')}` : 'it does no harm of a kind'}`
      + ', it is not cast outside a fight, and nothing written asks for it';
  }
  static counts(readings = this.read()): Record<SpellStage, number> { return Pipeline.counts(this.stages, readings); }
  // Each stage's count, as ratchets that only rise (ratchets.json's spell-pipeline.<stage>).
  static rising(): Record<string, { direction: 'max'; value: number }> {
    return Pipeline.rising('spell-pipeline', this.counts());
  }
  // By tradition and level, then each tradition's whole, then all.
  static table(readings: SpellReading[]): string {
    const sorted = [...readings].sort((a, b) => a.tradition.localeCompare(b.tradition) || a.level - b.level);
    const [head, ...rows] = this.counted(sorted).split('\n');
    const whole = this.counted(sorted.map(r => ({ ...r, group: r.tradition }))).split('\n').slice(1, -1);
    const mapped = readings.filter(r => r.srd).length;
    return [head, ...rows.slice(0, -1), ...whole, rows.at(-1)!,
      `${mapped} of ${readings.length} have an SRD entry named in the concordance; aligned is read for those alone.`]
      .join('\n');
  }
  private static counted(readings: SpellReading[]): string {
    return Pipeline.table(readings, this.stages, [...this.reach, ...this.use],
      (r, c) => r.stages.includes(c as SpellStage) || r.ways.includes(c));
  }
  static main(args: string[]): void {
    const readings = this.read(), at = args.indexOf('--stuck'), stuck = at >= 0 ? args[at + 1] : undefined;
    console.log(this.table(readings));
    if (!args.includes('--spells') && !stuck) { return; }
    for (const r of readings) {
      const lacks = Pipeline.stuck(this.flow, r);
      if (stuck && !lacks.includes(stuck as SpellStage)) { continue; }
      console.log(`${r.group.padEnd(10)} ${r.id.padEnd(30)} ${r.stages.slice(1).join(' ').padEnd(44)} ${r.ways.join(' ')}`
        + lacks.map(s => `\n    not ${s}: ${r.why[s] ?? 'no SRD entry is named for it, so it cannot be read'}`).join(''));
    }
  }
}

if (import.meta.main) { SpellPipeline.main(process.argv.slice(2)); }
