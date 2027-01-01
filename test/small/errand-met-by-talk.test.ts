import { describe, expect, it } from 'bun:test';
import { ElementDeclarations } from '../../src/world/element-declarations';
import { ElementLowering } from '../../src/world/element-lowering';
import { ModuleSource } from 'kyr-lang';
import { RegionElements } from '../../src/world/region-elements';
import { Tiny } from '../support/tiny';
import chains from '../../data/generation/wild/chains.kyrt' with { type: 'text' };

// An errand heard of in the first town, to somebody out in the country round it (data/generation/wild/chains.kyrt), is
// done by speaking with them. It was met by coming to where they live: at the pinfold and at the turf-hut the page had
// said so on arrival and led straight off again, with nobody spoken to (the second outings, 27 December, OR-12505).
const said = (kind: string, n: number, own: Record<string, string>) => {
  const { declares } = RegionElements.read(chains).stories(kind)[n]!;
  const near = { innkeeper: 'nell', merchant: 'nell', priest: 'nell', town: 'Holm' };
  return ElementDeclarations.heard([], declares, { ...own, ...near },
    { near: RegionElements.near, beside: Object.keys(RegionElements.beside) })
    .flatMap(d => ElementLowering.line(kind, d, { ...own, ...near })).map(l => ModuleSource.read(l).kyr).join('\n');
};
describe('an errand to somebody in the country round', () => {
  it('is met by speaking with them, and led to them where they are', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room outdoors. Place pound "the pinfold" is room outdoors.
      Passage lane "the lane" is path between yard and pound taking 10 minutes.
      Company party "You" of 1 at yard.
      Person nell "Nell" at yard { Role "a storekeeper". Ancestry human. Peaceable. Pronouns she. }
      Person magot "Magot" at pound { Role "a pinder with a book of fines". Ancestry human. Peaceable. Pronouns she. }
      Topic magot_life with magot "Ask Magot about the pinfold" when true once { Says "'Whatever strays comes to me,' says Magot.". }
      ${said('pinder', 0, { e: 'magot', pinfold: 'pound', heath: 'the Heath', name: 'Magot' })}
      Initially Assert established(magot_told). Initially Assert knows(party, magot_told).`, { horizon: ['bonds', 'inhabitants'], follow: 'magot_go', unread: true });
    await t.play('To the pinfold');
    expect(t.screen.aims?.find(a => a.followed)?.id).toBe('t__magot_go');
    expect(t.gold.map(a => a.label)).toEqual(['Talk to Magot']);
    await t.play('Talk to Magot');
    expect(t.screen.aims?.some(a => a.id === 't__magot_go') ?? false).toBe(false);
  }, 20_000);
  // Met by a good day, it had said so with nothing yet spoken of (OR-12972): by their telling of it, then, in every
  // story whose trouble is theirs to tell; the heifer's is the girl's, at the pinder's gate.
  it('is met by their telling of it, where it is theirs to tell', async () => {
    const told = /^ {2}Stage \{e\}_\w+ ".*?" of ([\w-]+) at [\s\S]*?^ {2}Objective \{e\}_go when (.*?) toward /gm;
    const stories = [...chains.matchAll(told)];
    expect(stories.length).toBeGreaterThan(7);
    for (const [, situation, when] of stories) {
      const files = [...new Bun.Glob('*.{kyr,scene}').scanSync(`data/situations/${situation}`)];
      const text = (await Promise.all(files.map(f => Bun.file(`data/situations/${situation}/${f}`).text()))).join('\n');
      const theirs = /Topic \w+ with (?:keeper|porter) [^\n]*\n[^\n]*\n\s*On discuss \{ Assert knows\(actor/.test(text)
        || /^> .*Ask \{keeper\} [^\n]*\n(?:[^>-][^\n]*\n)*?\(you (?:know|have heard) /m.test(text);
      expect(`${situation}: ${when}`).toBe(`${situation}: knows(party, {e}_told) and not ${
        theirs ? 'heardFrom(party, {e})' : 'acquainted({e}, party)'}`);
    }
  });
});
