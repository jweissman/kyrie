import { describe, expect, it } from 'bun:test';
import { MillWalk } from './support/mill-walk';

const most = Number(process.env['MILL_MOST'] ?? Infinity);
const minus = (a: Iterable<string>, b: ReadonlySet<string> | undefined) => [...a].filter(x => !b?.has(x));
const by = (xs: string[]) => [...Map.groupBy(xs, x => x.split(' ')[0]!)].map(([k, v]) => `${k} ${v.length}`).sort().join('; ');
// Whether one walk by who knows all holds what the walk by who knows nothing does.
describe('the two walks of the mill', () => {
  it('compared', async () => {
    let t = performance.now();
    const none = await MillWalk.whole('nothing', most);
    console.log('nothing', none.states.size, none.edges, Math.round(performance.now() - t)); t = performance.now();
    const all = await MillWalk.whole('all', most);
    console.log('all', all.states.size, all.edges, Math.round(performance.now() - t));
    const only = [...none.states.keys()].filter(k => !all.states.has(k));
    console.log('states of nothing alone', only.length, only.slice(0, 20));
    console.log('states of all alone', [...all.states.keys()].filter(k => !none.states.has(k)).length);
    const offers: string[] = [], bare: string[] = [], over: string[] = [], ways: string[] = [], more: string[] = [];
    for (const [k, went] of none.went) {
      const theirs = all.went.get(k), un = new Set(all.unlearned.get(k));
      const mine = new Set([...went].filter(x => x.endsWith(' offered')).map(x => x.slice(0, -8)));
      if (!theirs) { continue; }
      offers.push(...minus([...mine].map(x => `${x} offered`), theirs));
      bare.push(...minus(mine, un)); over.push(...minus(un, mine));
      ways.push(...minus([...went].filter(x => !x.endsWith(' offered')), theirs));
      more.push(...minus([...theirs].filter(x => !x.endsWith(' offered')), went));
    }
    console.log('offered to nothing and not to all:', by(offers));
    console.log('offered to nothing and not to all with it taken back:', by(bare));
    console.log('offered to all with it taken back and not to nothing:', by(over));
    console.log('ways of nothing not of all:', ways.length, by(ways), ways.slice(0, 20));
    console.log('ways of all not of nothing:', more.length, by(more));
    console.log('gated', by([...all.went].flatMap(([k, went]) => minus([...went].filter(x => x.endsWith(' offered'))
      .map(x => x.slice(0, -8)), new Set(all.unlearned.get(k))))));
    console.log('ends', none.deadEnds.length, all.deadEnds.length, none.idlePages.length, all.idlePages.length,
      'bare idle', [...all.unlearned].filter(([, v]) => !v.length).length);
    // The one walk, with the ways that ask what is learned left out: whom it reaches, and which of them it leaves shut.
    const open = new Map([...all.went].map(([k, went]) => [k, [...went].filter(x => !x.endsWith(' offered')).flatMap(x => {
      const [way, to] = x.split(' => ') as [string, string];
      return new Set(all.unlearned.get(k)).has(way.split(' ')[0]!) ? [to] : [];
    })]));
    const seen = new Set<string>(), left = [[...all.states.keys()][0]!];
    for (let k = left.pop(); k !== undefined; k = left.pop()) {
      if (!seen.has(k)) { seen.add(k); left.push(...open.get(k) ?? []); }
    }
    console.log('reached by the ways of nothing', seen.size, 'of', none.states.size, 'its own; not reached',
      minus(none.states.keys(), seen).length, minus(none.states.keys(), seen).slice(0, 5), 'more', minus(seen, new Set(none.states.keys())).length,
      minus(seen, new Set(none.states.keys())).slice(0, 5));
    const outs = new Set([...seen].filter(k => k.startsWith('road,')));
    for (let grown = true; grown;) {
      grown = false;
      for (const k of seen) { if (!outs.has(k) && open.get(k)?.some(to => outs.has(to))) { outs.add(k); grown = true; } }
    }
    console.log('shut in, by the ways of nothing:', minus(seen, outs).length, minus(seen, outs).slice(0, 5));
    console.log('idle, by the ways of nothing:', [...seen].filter(k => all.unlearned.has(k) && !all.unlearned.get(k)!.length).length);
    expect(1).toBe(1);
  }, 3_000_000);
});
