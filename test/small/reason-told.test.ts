import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ModuleParser, ModuleSource, type Predicate } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { OpeningAfter } from '../../src/world/opening-after';
import { Origins } from '../../src/world/origins';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { RegionUndertown } from '../../src/world/region-undertown';
import { RegionWoods } from '../../src/world/region-woods';
import { StockOpenings } from '../../src/world/stock-openings';
import { WorldAssembler } from '../../src/world/world-assembler';

// A reason for coming is told before the page calls it the life's own (OR-11204: come up out of the mill at the ford,
// "Your first goal: Twelve coin says you will not go down into the old workings", of a wager nobody had spoken of; the
// opening's lines had stood in place of the origin's).
class Reason {
  // Whether this holds before anything is done: what is said to hold at the start holds, and nothing else does.
  static atFirst(p: Predicate, held: ReadonlySet<string>): boolean {
    switch (p.kind) {
      case 'boolean': return p.value;
      case 'not': return !this.atFirst(p.value, held);
      case 'and': return this.atFirst(p.left, held) && this.atFirst(p.right, held);
      case 'or': return this.atFirst(p.left, held) || this.atFirst(p.right, held);
      case 'call': return held.has(`${p.name}(${p.args.join()})`);
      default: return true;
    }
  }
  // Each origin that this country can begin, as written for a life begun in this opening: its aims held at the start,
  // and what it tells once the life is out of it.
  static async begun(seed: string, opening?: string) {
    return (await this.written(seed, opening)).map(({ id, module }) => {
      const held = new Set((module.initial ?? []).flatMap(c =>
        c.kind === 'assert' ? [`${c.call.name}(${c.call.args.join()})`] : []));
      const aims = (module.objectives ?? []).filter(a => this.atFirst(a.when, held)).map(a => a.id);
      // What it tells once out, and the writes a rule may not make (a rule teaches by what it says).
      const rules = (module.rules ?? []).filter(r => r.id.startsWith('reason_') || r.id.endsWith('_tells'));
      return { id, aims, told: rules.map(r => r.say ?? ''), when: rules.map(r => r.when),
        refused: rules.filter(r => r.effects.some(c => c.call.name === 'knows')).map(r => r.id) };
    });
  }
  // Each origin's own module, as this country writes it, and its text.
  static async written(seed: string, opening?: string) {
    const region = WorldAssembler.region(seed, [0, 0]);
    const stock = opening && await StockOpenings.load(NodeBundleSource.shared, opening);
    return (await Origins.load(NodeBundleSource.shared)).flatMap(o => {
      const files: Record<string, string> = {};
      if (!Origins.write(o, { region, placements: [], protagonist: 'Nest', root: 'x', files,
        ...stock ? { opening: stock } : {} })) { return []; }
      const ir = files['x/origin/origin.kyr.ir.json'];
      const text = ModuleSource.whole(files['x/origin/origin.kyr']!, ir ? JSON.parse(ir) : undefined);
      return [{ id: o.manifest.id, text, module: ModuleParser.parseWithin(CanonVocabulary.context(), text) }];
    });
  }
  // What a module says holds at its start, by its name: `handed(…)`, `undertakes(…)`.
  static first(module: ReturnType<typeof ModuleParser.parseWithin>, name: string): string[][] {
    return (module.initial ?? []).flatMap(c => c.kind === 'assert' && c.call.name === name ? [c.call.args.map(String)] : []);
  }
}
describe('the reason a life begun in an opening came for', () => {
  it('is an aim of no origin until it is told', async () => {
    const kept = await Reason.begun('talirawe'), aims = (id: string) => kept.find(o => o.id === id)?.aims;
    expect([aims('wager'), aims('lost'), aims('map')]).toEqual([['wager_go'], ['gone'], ['marked']]);
    const found = [...await Reason.begun('talirawe', 'undercroft'), ...await Reason.begun('a1', 'oubliette')]
      .filter(o => o.id !== 'debt');
    expect(found.filter(o => o.aims.length)).toEqual([]);
    expect([...new Set(found.map(o => o.id))].sort()).toEqual(['courier', 'lost', 'map', 'order', 'wager', 'wanderer']);
    // Told in the origin's own words, each hole of its template filled.
    expect(found.filter(o => !o.told.length || o.refused.length || o.told.some(l => !l || /[{]!/.test(l)))).toEqual([]);
  });
  it('is told in a contested opening\'s own yard once it has let the company go, and in no other\'s rooms', async () => {
    // Morrow talked round, the yard had led nothing and said nothing (test/features/world/the-contested-opening).
    const told = async (seed: string, opening: string, held: string[]) => (await Reason.begun(seed, opening))
      .find(o => o.id === 'wager')!.when.map(w => Reason.atFirst(w, new Set(held)))[0];
    expect(await told('a1', 'oubliette', ['at(party,opening_yard)', 'contested(opening_yard)'])).toBe(false);
    expect(await told('a1', 'oubliette', ['at(party,opening_yard)'])).toBe(true);
    expect(await told('talirawe', 'undercroft', ['at(party,opening_cellar)'])).toBe(false);
  });
  it('is told by every origin once the life is out, but a debt, which is in the journal from the first', async () => {
    const after = readFileSync(OpeningAfter.file, 'utf8');
    const untold = (await Origins.load(NodeBundleSource.shared)).filter(o => !OpeningAfter.has(after, o.manifest.id));
    expect(untold.map(o => o.manifest.id)).toEqual(['debt']);
  });
});
describe('what a life is said to have come with and to have come for', () => {
  // Asked what it meant to do, a life come for its lost sister had said it was bound under the stones to bring up what
  // was there, as every life did (a cold play, 25 December: OR-11560).
  it('is an undertaking in its own words, set down once it is done', async () => {
    const lives = [...await Reason.written('talirawe'), ...await Reason.written('a1')];
    expect([...new Set(lives.map(l => l.id))].sort()).toEqual(['courier', 'debt', 'lost', 'map', 'order', 'wager', 'wanderer']);
    for (const { id, module } of lives) {
      const [meant] = Reason.first(module, 'undertakes').map(([, what]) => module.entities.find(e => e.id === what)?.name);
      expect({ id, says: /^[a-z][^.]+$/.test(meant ?? '') }).toEqual({ id, says: true });
    }
    const done = lives.filter(l => (l.module.rules ?? []).some(r => r.effects.some(c => c.kind === 'retract' && c.call.name === 'undertakes')));
    expect(done.map(l => l.id)).toEqual(lives.map(l => l.id));
  });
  // "You have her last letter" had been said over a pack with none in it; the brothers' letter was handed over by a
  // life that had never held it, and the sealed one was an empty scrollcase (OR-11563, DR-045).
  it('is in the pack where the telling says it is carried, and the sister\'s letter can be read there', async () => {
    const lives = [...await Reason.written('talirawe'), ...await Reason.written('a1')];
    const carried = (id: string) => lives.filter(l => l.id === id).map(l => Reason.first(l.module, 'handed').map(a => a[0]));
    expect([carried('lost'), carried('order'), carried('courier')])
      .toEqual([[['her_letter'], ['her_letter']], [['prior_letter'], ['prior_letter']], [['sealed']]]);
    const lost = lives.find(l => l.id === 'lost')!.module;
    const words = lost.entities.find(e => e.id === Reason.first(lost, 'kindTeaches')[0]?.[1])?.name;
    expect(words).toMatch(/^Your sister writes: '.*Mother's pin is on my cloak\./);
  });
  // She had gone into "the old workings", the aim named "the old air shaft", and her pin lay "at the door" of a shaft
  // that has none (OR-11565): over the page's seeds, the one name of the place drawn, and what that is gone into by.
  it('sends its seeker to one place by one name, in words that fit it', async () => {
    for (const seed of ['pufopude', 'talirawe', 'nuvabefu', 'tazegoze']) {
      const region = WorldAssembler.region(seed, [0, 0]), town = ReferenceSettlement.of(region)!;
      const words = RegionUndertown.purpose(region)!.woods!, woods = RegionWoods.lines(town, { w: 'w', site: 'the deep',
        old: 'the makers', vent: 'v', words }), { text } = (await Reason.written(seed)).find(l => l.id === 'lost')!;
      const drawn = new RegExp(`Place ${town.id}_wood_top "([^"]*)"`).exec(ModuleSource.text(woods).join('\n'))![1]!;
      expect(text).toContain(`Your sister went into ${drawn}, in `);
      expect(text).toContain(`At ${words.mouth} a cloak-pin`);
      // Until her pin is found: the aim is then to find her, down in the deep by its name (OR-12835).
      const before = text.split('Place bottom')[0]!;
      expect({ seed, told: before.includes(RegionUndertown.called(region, town)), door: / at the door/.test(text) })
        .toEqual({ seed, told: false, door: false });
    }
  });
});
