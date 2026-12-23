import { ModuleParser } from 'kyr-lang';
import kit from '../../data/kits/house/kit.json';
import rules from '../../data/rules/houses.kyr' with { type: 'text' };
import { Content } from '../content';
import { Ledger } from './compose/ledger';
import type { Kit, KitManifest } from './compose/kit';
import { Planner, type Plan } from './compose/planner';
import { Trace } from './compose/trace';
import { ModuleSource } from './kyr-values';

// One more room: its id, and what kind of room it is (data/rules/houses.kyr's homerooms).
export interface HouseRoom { made: string; room: string }
export interface House { hosts: Record<string, string>; lines: string[] }

// A house drawn a room at a time by its kit (data/kits/house, OR-10641): what each room is built against is the
// planner's to bind, by the footings the shared rules say a room brings, needs and takes. The ledger it is drawn in is
// of those rules themselves, so that the act that adds a room in play (raise_room) and the drawing before play ask one
// question of one set of facts; and the same plan can be asked of a world in play (more).
export class HouseKit {
  static readonly kit: Kit = { path: 'data/kits/house/kit.json', manifest: kit as unknown as KitManifest, tables: {} };
  private static readonly provenance = { generator: 'house-kit', construct: 'Initially' };
  // The house of its first room and the rest in the order they were built: what each was built against, and the facts
  // of it all as a country says them.
  static draw(house: string, first: HouseRoom, rest: readonly HouseRoom[]): House {
    const ledger = this.ledger(), by = { by: `house:${house}` }, hosts: Record<string, string> = {}, trace = new Trace();
    const had = ledger.commitments.length;
    ledger.commit('roomIs', [first.made, first.room], by); ledger.commit('roomOf', [first.made, house], by);
    const planner = new Planner(ledger, trace, house);
    for (const { made, room } of rest) {
      const step = `house#${made}`, plan = this.more(planner, { house, made, room, step });
      if (!plan) { throw new Error(`${house} takes no ${room}: ${trace.refusals().at(-1)}`); }
      planner.establish(this.kit.manifest.provides, plan, { step, by });
      hosts[made] = plan.bindings.host!;
    }
    return { hosts, lines: ledger.commitments.slice(had)
      .map(c => ModuleSource.asserted(this.provenance, c.fact, ...c.args)) };
  }
  // What one more room of a house would be built against, or nothing where it cannot be.
  static more(planner: Planner, { step, ...given }: HouseRoom & { house: string; step: string }): Plan | undefined {
    return planner.plan(this.kit, { step, given });
  }
  // A ledger that holds what the rules hold of every house from the first: what each kind of room brings, needs and
  // takes.
  private static ledger(): Ledger {
    const module = ModuleParser.parseWithin(Content.vocabulary(), rules);
    return Ledger.restore(module, module.initial.flatMap(c => c.kind === 'assert'
      ? [{ fact: c.call.name, args: c.call.args, by: { by: 'rules' } }] : []));
  }
}
