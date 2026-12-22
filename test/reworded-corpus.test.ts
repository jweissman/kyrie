import { describe, expect, it } from 'bun:test';
import { readdirSync } from 'node:fs';
import { Campaign } from '../src/campaign/campaign';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { RewordedSource } from './support/reworded-source';
import { PlaySession } from '../src/session/play-session';
import { Played } from './support/played';
import { WorldAssembler } from '../src/world/world-assembler';
import type { Operator, Predicate } from 'kyr-lang';

// Rewording a line never changes what a game does (OR-9547). Every authored adventure is loaded as it is written and
// with each quoted word of its Kyr changed: what may be done, what each act needs and makes so, and every rule and
// query are the same. One is played both ways as well. Scenes' and personas' words, and what the engine says itself,
// are not reworded here.
class Rewording {
  static readonly source = new RewordedSource(/data\/(adventures|situations|origins|imbar|generation)\//);
  // What is said of a thing, and its name: words alone.
  private static readonly said = new Set(['name', 'role', 'roles']);
  // Any string but an id is a word.
  private static bare(key: string, value: unknown): unknown {
    return typeof value === 'string' && !/^[a-z][\w:.$?-]*$/.test(value) ? '~' : value;
  }
  private static of(m: Campaign['module']): Map<string, string> {
    const entities = m.entities.map(e => [`entity ${e.id}`,
      Object.fromEntries(Object.entries(e).filter(([k]) => !Rewording.said.has(k)))] as const);
    const rest = (['actions', 'rules', 'observations'] as const)
      .flatMap(kind => (m[kind] ?? []).map((v, i) => [`${kind} ${'id' in v ? v.id : i}`, v] as const));
    const named = (['queries', 'relations', 'measures'] as const)
      .flatMap(kind => m[kind].map(v => [`${kind} ${v.name}`, v] as const));
    return new Map([...entities, ...rest, ...named, ['initial', m.initial] as const]
      .map(([k, v]) => [k, JSON.stringify(v, Rewording.bare)]));
  }
  static differs(was: Campaign, now: Campaign): string[] {
    const [a, b] = [Rewording.of(was.module), Rewording.of(now.module)];
    return [...new Set([...a.keys(), ...b.keys()])].filter(k => a.get(k) !== b.get(k));
  }
}
// Every question that can be asked again can be: none of the copies waits on its own fact being unknown (the
// architecture review's A19, from its probe new-topic-again: 10 of What Tessary Owes' and 12 of a generated country's
// could never be offered), and none repeats more than teaching.
class Copies {
  static key(c: { name: string; args: string[] }) { return `${c.name}(${c.args.join(',')})`; }
  static negated(p: Predicate | undefined, out = new Set<string>()): Set<string> {
    if (!p) { return out; }
    if (p.kind === 'not' && p.value.kind === 'call') { out.add(this.key(p.value)); }
    if (p.kind === 'and' || p.kind === 'or') { this.negated(p.left, out); this.negated(p.right, out); }
    return out;
  }
  static dead(c: Campaign): string[] {
    const actions = c.module.actions as Operator[], byId = new Map(actions.map(a => [a.id, a]));
    return actions.filter(a => a.recalls).filter(a => {
      const asked = byId.get(a.id.slice(0, -'_again'.length))!, barred = this.negated(a.requires);
      return asked.success.some(e => e.kind === 'assert' && barred.has(this.key(e.call)));
    }).map(a => a.id);
  }
}
describe('an adventure reworded', () => {
  const files = readdirSync('data/campaigns').filter(f => f.endsWith('.campaign.json')).sort();
  for (const f of files) {
    it(`${f.replace('.campaign.json', '')} is the same game, and its questions can be asked again`, async () => {
      const written = await Campaign.load(`data/campaigns/${f}`, 's0', NodeBundleSource.shared);
      expect(Rewording.differs(written, await Campaign.load(`data/campaigns/${f}`, 's0', Rewording.source))).toEqual([]);
      expect(Copies.dead(written)).toEqual([]);
    }, 60000);
  }
  it('plays the same: the same acts offered, and the same made so by each', async () => {
    const file = 'data/campaigns/half-the-hive.campaign.json', done = new Map<string, number>();
    const both = [await PlaySession.start(file, 'w', NodeBundleSource.shared),
      await PlaySession.start(file, 'w', Rewording.source)];
    for (let i = 0; i < 40; i++) {
      const [offered, reworded] = both.map(s => s.campaign.offered().map(o => o.id).sort());
      expect(reworded).toEqual(offered!);
      const act = offered!.filter(o => !/^(attack|wait|kill)/.test(o))
        .sort((a, b) => (done.get(a) ?? 0) - (done.get(b) ?? 0))[0];
      if (!act) { break; }
      done.set(act, (done.get(act) ?? 0) + 1);
      const [was, now] = [await Played.perform(both[0]!, act), await Played.perform(both[1]!, act)]
        .map(e => ({ result: e.result, elapsed: e.elapsed, changes: [...e.changes].sort() }));
      expect(now).toEqual(was!);
    }
    expect(done.size).toBeGreaterThan(10);
  }, 120000);
});
describe('a question that can be asked again', () => {
  it('can be in a drawn country', async () => {
    const w = await WorldAssembler.assemble('s0', NodeBundleSource.shared);
    const drawn = await Campaign.load(w.path, 's0', w.source);
    expect(Copies.dead(drawn)).toEqual([]);
    expect(drawn.module.actions.filter(a => a.recalls).length).toBeGreaterThan(20);
  }, 240000);
});
