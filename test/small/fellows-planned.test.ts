import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import { Content } from '../../src/content';
import '../../src/campaign/node-bundle-source';
import type { Kit } from '../../src/world/compose/kit';
import { Ledger } from '../../src/world/compose/ledger';
import { Planner } from '../../src/world/compose/planner';
import { Trace } from '../../src/world/compose/trace';
import { RegionFellows } from '../../src/world/region-fellows';
import { RegionWriter } from '../../src/world/region-writer';
import { WorldAssembler } from '../../src/world/world-assembler';

// Whoever goes along with a company has a home, someone of theirs there, and something their calling has taught them,
// bound by the planner from the country as drawn (data/kits/fellow; OR-10482's fifth step). Whatever it binds must be
// there in the country as written: whom they come home to, where, and what the company learns by asking.
class Drawn {
  static country(seed: string) {
    const region = WorldAssembler.region(seed, [0, 0]);
    return { region, fellows: RegionFellows.fellows(region) };
  }
  static written(region: ReturnType<typeof WorldAssembler.region>): string {
    const files: Record<string, string> = RegionWriter.files(region, null, {}, Content.vocabulary());
    return Object.values(files).join('\n');
  }
  // A kit of one slot and one dimension, whose only row asks for a warm room.
  static kit(optional: boolean): Kit {
    return { path: 'test', tables: { stove: { discriminator: 'of', groups: { 'eel-catcher': [
      { _key: 'lit', _implies: { by: { is: 'warm(?by)' } } }] } } } as unknown as Kit['tables'],
    manifest: { version: 1, id: 'stove', name: 'A stove', about: 'A stove.', slots: { room: { is: 'room(?room)' } },
      proposals: { fire: { table: 'stove', by: 'of', ...optional ? { optional: true as const } : {} } },
      provides: ['slept(?room)', 'near(?by, ?who)'], modules: [] } };
  }
  static house() {
    const ledger = new Ledger(ModuleParser.parse(`Module house "A house" { Kind place.
      Relation room(place). Relation warm(place). Relation slept(place). Relation near(place, group). Goal false. }`));
    ledger.commit('room', ['attic'], { by: 'the house' });
    return { ledger, planner: new Planner(ledger, new Trace(), 'k0') };
  }
}

describe('whoever goes along, planned', () => {
  it('has all that is said of them there in the country as written', () => {
    for (let i = 0; i < 6; i++) {
      const { region, fellows } = Drawn.country(`fellow${i}`), kyr = Drawn.written(region);
      expect(fellows.length).toBe(region.settlements.length);
      for (const { id, s, plan: { bindings: b } } of fellows) {
        const at = `${region.name}, ${id}`;
        expect(b.home, at).not.toBe(s.id);
        expect(new RegExp(`Person ${b.kin} .*? at ${b.room}\\b`).test(kyr), `${at}: ${b.kin} at ${b.room}`).toBe(true);
        expect(new RegExp(`(Place|Room) ${b.green}\\b`).test(kyr), `${at}: ${b.green}`).toBe(true);
        if (b.fact) {
          expect(new RegExp(`(Entity|Discovery|fact) ?${b.fact}\\b`).test(kyr), `${at}: ${b.fact}`).toBe(true);
        }
      }
      // An author's word nothing filled would be said as written.
      expect(kyr.match(/\{\w+\.\w+\}/g), region.name).toBeNull();
    }
  });
  it('has words for whatever a calling may be found to know', () => {
    const { groups } = RegionFellows.kit.tables.fellow_knows as unknown as
      { groups: Record<string, { _key: string }[]> };
    for (const [calling, { knows }] of Object.entries(RegionFellows.table.callings)) {
      expect(Object.keys(knows), calling).toEqual(groups[calling]!.map(r => r._key));
    }
  });
  it('is never given the home or the place another has, while there is one nobody has', () => {
    let homes = 0, known = 0, all = 0;
    for (let i = 0; i < 16; i++) {
      const { fellows } = Drawn.country(`fellow${i}`);
      all += fellows.length;
      homes += new Set(fellows.map(f => f.plan.bindings.home)).size;
      known += new Set(fellows.map(f => f.plan.bindings.fact)).size;
    }
    // The last to be planned may have only their own settlement left.
    expect(homes / all).toBeGreaterThan(0.95);
    expect(known / all).toBeGreaterThan(0.95);
  });
  it('is the same however often the country is drawn', () => {
    const plans = () => Drawn.country('fellow3').fellows.map(f => f.plan);
    expect(plans()).toEqual(plans());
  });
});
describe('a plan without what is optional', () => {
  const at = { step: 'stove', given: { who: 'cook' }, context: { of: 'eel-catcher' } };
  it('is refused where a dimension that is not cannot be filled', () => {
    expect(Drawn.house().planner.plan(Drawn.kit(false), at)).toBeUndefined();
  });
  it('goes without one that is, and establishes nothing of it', () => {
    const { ledger, planner } = Drawn.house(), kit = Drawn.kit(true), plan = planner.plan(kit, at)!;
    expect(plan).toEqual({ bindings: { who: 'cook', room: 'attic' }, choices: {} });
    planner.establish(kit.manifest.provides, plan, { step: 'stove', by: { by: 'stove' } });
    expect(ledger.solve(ModuleParser.predicate('slept(?r)'))).toEqual([{ '?r': 'attic' }]);
    expect(ledger.solve(ModuleParser.predicate('near(?r, ?w)'))).toEqual([]);
  });
  it('has it where it can be filled, of what is given', () => {
    const { ledger, planner } = Drawn.house();
    ledger.commit('warm', ['kitchen'], { by: 'the house' });
    expect(planner.plan(Drawn.kit(true), at)).toEqual({ bindings: { who: 'cook', room: 'attic', by: 'kitchen' },
      choices: { fire: 'lit' } });
  });
});
