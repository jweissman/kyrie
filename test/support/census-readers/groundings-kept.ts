import type { Operator, World } from 'kyr-lang';
import { KeptGroundings } from '../../../src/campaign/kept-groundings';
import { CensusReader, type Turn } from './census-reader';

// Incremental equals full (OR-183, mission-22/beta/execution-plan.md task 2): what the kept groundings give an actor
// for every world they are asked in is what grounding every schema afresh in that world gives, in order. Each answer is
// taken as it is given and checked after the turn, when no reading is under way, so that grounding afresh reads nothing
// into what the engine keeps.
interface Asked { world: World; actor?: string; schemas: readonly Operator[]; ground: (s: Operator) => Operator[];
  out: string[] }
export class GroundingsKept extends CensusReader {
  private asked: Asked[] = [];
  private was = KeptGroundings.prototype.all;
  override begin() {
    const asked = this.asked, all = this.was = KeptGroundings.prototype.all;
    KeptGroundings.prototype.all = function (this: KeptGroundings, ...args: Parameters<KeptGroundings['all']>) {
      const out = all.apply(this, args), [world, actor, schemas, ask] = args;
      // Some of them only (OR-5412: Asking.only): what those alone ground to afresh.
      asked.push({ world, actor, schemas: ask.only ? schemas.filter(s => ask.only!.has(s.id)) : schemas,
        ground: ask.ground.bind(ask), out: out.map(o => o.id) });
      return out;
    };
  }
  override end() { KeptGroundings.prototype.all = this.was; }
  override done({ turn, line }: Turn) {
    for (const a of this.asked.splice(0)) {
      this.looked++;
      const d = this.differs(a);
      if (d) { this.wrong.push(`t${turn} ${line}: ${d}`); }
    }
    this.asked.length = 0;
  }
  // What the page's other readers asked is theirs: a line's own asking is held.
  let(): void { this.asked.length = 0; }
  // The first difference between the kept answer and the fresh one, if any.
  private differs(a: Asked): string | undefined {
    const fresh = a.schemas.flatMap(s => a.ground(s)).map(o => o.id);
    const at = fresh.findIndex((id, i) => a.out[i] !== id);
    if (at < 0 && fresh.length === a.out.length) { return undefined; }
    const i = at < 0 ? fresh.length : at;
    return `${a.actor ?? '(anyone)'}: kept ${a.out[i] ?? '(end)'}, fresh ${fresh[i] ?? '(end)'} at ${i}`;
  }
}
