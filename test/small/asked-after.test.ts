import { describe, expect, it } from 'bun:test';
import { ModuleParser, ModuleSource } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { AskedAfter } from '../../src/world/asked-after';
import { Origins } from '../../src/world/origins';
import { RegionWriter } from '../../src/world/region-writer';
import { WorldAssembler } from '../../src/world/world-assembler';

// What a life has come to the village for can be asked about there (OR-13470; the careful reader's second play of it:
// come for a sister gone into the crypt, nobody she met could be asked the one question she came with). Every reason a
// life may begin in it with is known something of by three people at least, each with one row, each with a true thing
// of their own; and a sister looked for has a name (OR-13471).
class Asked {
  static readonly region = WorldAssembler.region('s0', [0, 0]);
  static async written(protagonist = 'Nest', only?: string) {
    return (await Origins.load(NodeBundleSource.shared)).filter(o => !only || o.manifest.id === only).flatMap(o => {
      const files: Record<string, string> = {};
      const made = Origins.write(o, { region: this.region, placements: [], protagonist, root: 'x', files });
      if (!made) { return []; }
      const ir = files['x/origin/origin.kyr.ir.json'];
      const text = ModuleSource.whole(files['x/origin/origin.kyr']!, ir ? JSON.parse(ir) : undefined);
      return [{ id: o.manifest.id, text, request: made.request,
        module: ModuleParser.parseWithin(CanonVocabulary.context(), text) }];
    });
  }
}
describe('what a life has come to the village for', () => {
  it('can be asked about of three people there at least, a row each, no two of them saying the same', async () => {
    const all = await Asked.written();
    expect(all.map(o => o.id).sort()).toEqual(['debt', 'lost', 'map', 'order', 'wager', 'wanderer']);
    // Whoever would come along is the company's part of the country's own (RegionWriter.partManifest).
    const there = (at: string) => at.replace('region.', '') in RegionWriter.manifest(Asked.region).exports || /_hire_/.test(at);
    for (const { id, module, text, request } of all) {
      const rows = module.actions.filter(a => !a.recalls
        && /^(Ask|Give) .*(about|letter|what you owe|where a person)/.test(a.name));
      const who = AskedAfter.sections(id).map(x => x.option);
      expect(new Set(rows.map(r => r.speaker)).size, id).toBeGreaterThanOrEqual(3);
      for (const w of who) {
        expect(rows.filter(r => r.speaker === w).map(r => r.name)).toEqual([`Ask {${w}} about ${AskedAfter.about(id)}`]);
        expect(there(request.imports![w]!), `${id} ${w}`).toBe(true);
      }
      const says = who.map(w => new RegExp(`Topic ${w}_asked [^]*?Says ("[^\n]*")`).exec(text)![1]!);
      expect(new Set(says).size, id).toBe(who.length);
    }
  });
  it('is a sister with a name, in her letter, on her pin and in the aim', async () => {
    const lost = async (as?: string) => (await Asked.written(as, 'lost'))[0]!;
    const { text } = await lost(), name = /Look for your sister ([A-Z]\w+) in /.exec(text)![1]!;
    expect(text).toMatch(new RegExp(`Your sister ${name} writes: `));
    expect(text).toMatch(new RegExp(`On the back you read '${name}'`));
    // Never the protagonist's own.
    expect(/Look for your sister (\w+) in /.exec((await lost(name)).text)![1]).not.toBe(name);
  });
});
