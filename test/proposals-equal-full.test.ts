import { describe, expect, it } from 'bun:test';
import { QueryProposals, type Operator, type World } from 'kyr-lang';
import { KeptGroundings } from '../src/campaign/kept-groundings';
import { ReadsCensus } from '../scripts/performance/reads-census';

// A query's proposals compiled (QueryProposals, OR-1700), and a schema's need of what a query proposes (SchemaAsks),
// against the full computation: at every turn of the warrior's golden walk, what the actions offered come to (each
// operator's id, its bindings, its order, its wording) is what grounding every schema afresh gives, each query's
// proposals asked of Candidates and no schema passed over for what its query proposes. Each answer is taken as it is
// given and checked after the turn, when no reading is under way. Its fragments are test/small/query-proposals.
interface Asked { world: World; actor?: string; schemas: readonly Operator[]; ground: (s: Operator) => Operator[];
  out: readonly Operator[] }
const asked: Asked[] = [];
const said = (o: Operator) => `${o.id} ${JSON.stringify(o.bindings ?? {})} ${o.name}`;

describe('the actions offered with what queries propose compiled equal the full computation', () => {
  it('at every turn of the golden walk', async () => {
    const all = KeptGroundings.prototype.all, wrong: string[] = [];
    let checked = 0;
    KeptGroundings.prototype.all = function (this: KeptGroundings, ...args: Parameters<KeptGroundings['all']>) {
      const out = all.apply(this, args), [world, actor, schemas, ask] = args;
      // Some of them only (OR-5412: Asking.only): what those alone ground to afresh.
      asked.push({ world, actor, schemas: ask.only ? schemas.filter(s => ask.only!.has(s.id)) : schemas,
        ground: ask.ground.bind(ask), out });
      return out;
    };
    const check = () => {
      QueryProposals.compiled = false;
      try {
        for (const a of asked.splice(0)) {
          checked++;
          const fresh = a.schemas.flatMap(s => a.ground(s)).map(said), kept = a.out.map(said);
          const at = fresh.findIndex((f, i) => kept[i] !== f);
          if (at >= 0 || fresh.length !== kept.length) {
            const i = at < 0 ? Math.min(fresh.length, kept.length) : at;
            wrong.push(`${a.actor ?? '(anyone)'}: kept ${kept[i] ?? '(end)'}, full ${fresh[i] ?? '(end)'}`);
          }
        }
      } finally { QueryProposals.compiled = true; }
    };
    try { await ReadsCensus.walk(check); } finally { KeptGroundings.prototype.all = all; }
    expect(wrong).toEqual([]);
    expect(checked).toBeGreaterThan(50);
  }, 300000);
});
