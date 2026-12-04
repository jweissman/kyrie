import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ModuleParser, ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { ScreenModel } from '../../src/ui/screen-model';
import { Sure } from '../../src/presentation/sure';
import { TerminalScene } from '../../src/cli/terminal-scene';
import type { CreatureGenerationContext } from '../../src/content';
import { Checks } from '../../src/rules/checks';
import { SceneTold } from '../../src/frame/scene-told';
import { TerminalColour } from '../../src/cli/terminal-colour';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';

// A perception scanned by the character's perception (the owner's narratology, 1 December: "perceptions are scanned
// by the character's perception, so only some show, seeded meaningfully, never chaotically … A perceptive character
// sees more, and some things are 'deep blue', a sure thing"; OR-4912, OR-4913). A line set against a difficulty
// (`Observe … against dc_fair`) is told only where the company's watch (keenness: ten and its keenest one's
// Perception, projected from the creatures) meets it, its difficulty swung by the line's own identity; beaten by five,
// it is sure, and the leaf names it for every client to mark. Proved on the first hour's old woods: the boar's wallow,
// its lines read from the template the towns are drawn from.
// (The woods' own groups: the coast's, under its prefix, write the same ids for its conger's ledge.)
const wallow = readFileSync('data/generation/town/woods.kyrt', 'utf8').split('--- coastbase')[0]!.split('\n')
  .filter(l => /Observe \{t\}_wood_wallow_/.test(l)).map(l => l.replaceAll('{t}_', '')).join('\n');
const kyr = `Place wood_wallow "the boar's wallow" is room at 0, 0 outdoors. Company party "You" of 1 at wood_wallow.
${wallow}`;
const qualities = (wisdom: number) => ({ strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom,
  charisma: 10 });
// A dull warrior, and a keen ranger who knows how to look.
const dull: CreatureGenerationContext = { name: 'Ama', raceId: 'human', classId: 'warrior', rolled: qualities(6) };
const keen: CreatureGenerationContext = { name: 'Ione', raceId: 'human', classId: 'ranger', level: 5,
  rolled: qualities(18) };
const start = (who: CreatureGenerationContext) => Tiny.start(kyr, { horizon: ['probing'], party: [who] });
const seen = (t: Tiny) => ScreenModel.build(t.campaign).observed.map(o => `${o.id.replace(/^t__wood_wallow_/, '')}${
  o.sure ? ' (sure)' : ''}`);
describe('a perception scanned by the character\'s perception', () => {
  it('reads and writes the difficulty a line is noticed against', () => {
    const m = ModuleParser.parse(`Module w "w" {\n  Place p "p" is room.\n  Observe a at p as sign by smell against dc_fair when true "x".\n  Goal true.\n}`);
    expect(m.observations![0]!.against).toBe('dc_fair');
    expect(ModuleWriter.write(m)).toContain('Observe a at p as sign by smell against dc_fair when true "x".');
    expect(ModuleParser.parse(ModuleWriter.write(m)).observations).toEqual(m.observations);
  });
  it('tells a keen character more than a dull one, in the same place, and the same each time', async () => {
    const [a, b] = [await start(dull), await start(keen)];
    expect([a, b].map(t => t.journey.campaign.world.number(ModuleWriter.call('keenness', 'party')))).toEqual([8, 17]);
    expect(seen(a)).toEqual(['scene', 'reek']);
    expect(seen(b)).toEqual(['scene', 'reek', 'bristles (sure)', 'bed']);
    // The draw is the line's own, never a stream: started again, and read again, the same.
    const again = await start(keen);
    expect([seen(again), seen(again)]).toEqual([seen(b), seen(b)]);
  });
  it('names what the keen character is sure of, for every client to mark beside its words', async () => {
    const t = await start(keen), bristles = 'Black bristles hang in the alder bark at waist height.';
    expect(t.leaf.sure?.some(s => s.includes(bristles))).toBe(true);
    expect(Sure.of(t.leaf, bristles)).toBe(true);
    expect(Sure.of(t.leaf, 'Bracken lies pressed flat under the far alders')).toBe(false);
    const looked = new TerminalScene().lines(t.screen, t.leaf, 'look');
    expect(looked.find(l => l.includes(bristles))).toStartWith(`${Sure.sign} `);
    expect(looked.find(l => l.includes('Bracken'))).not.toStartWith(Sure.sign);
    const dull1 = await start(dull);
    expect(dull1.leaf.sure).toBeUndefined();
  });
  // The mark in deep blue, the Atlas's fourth (the owner, 1 December; OR-4916, OR-4915): the engine's telling names
  // the sure lines of each part (ToldPart's sure, read once by Sure), and the page and the Spectrum mark exactly those,
  // never by reading the words themselves; the terminal draws its sign in the Atlas's shade.
  it('names the sure lines in the engine\'s telling, which the Spectrum marks, and the terminal in deep blue', async () => {
    const t = await start(keen), bristles = 'Black bristles hang in the alder bark at waist height.';
    const parts = SceneTold.of({ screen: t.screen, leaf: t.leaf, subjects: [] });
    const sure = parts.flatMap(p => 'sure' in p ? p.sure ?? [] : []);
    expect(sure.length).toBe(1);
    expect(sure[0]).toContain(bristles);
    const zx = parts.flatMap(p => ZxPlay.part(p));
    expect(zx.filter(l => l.sure).map(l => l.text.includes(bristles))).toEqual([true]);
    expect(zx.filter(l => !l.sure).length).toBeGreaterThan(0);
    const dull1 = await start(dull);
    expect(SceneTold.of({ screen: dull1.screen, leaf: dull1.leaf, subjects: [] }).some(p => 'sure' in p && p.sure))
      .toBe(false);
    expect(TerminalColour.shaded(Sure.marks, Sure.sign, 'true')).toBe(`\x1b[38;2;51;102;230m${Sure.sign}\x1b[39m`);
  });
  it('reads how hard from the world, which keeps the rules\' four difficulties', async () => {
    const w = (await start(dull)).journey.campaign.world;
    expect(Object.keys(Checks.difficulties).map(dc => w.number(ModuleWriter.call('toBeat', dc))))
      .toEqual(Object.values(Checks.difficulties));
  });
  it('is written so in the first hour\'s old woods', () => {
    expect(wallow).toMatch(/Observe wood_wallow_bristles at wood_wallow as sign against dc_fair when true/);
    expect(wallow).toMatch(/Observe wood_wallow_bed at wood_wallow as sign against dc_hard when true/);
  });
});
