import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ModuleParser, ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { ScreenModel } from '../../src/ui/screen-model';
import { Sure } from '../../src/presentation/sure';
import { TerminalScene } from '../../src/cli/terminal-scene';
import type { CreatureGenerationContext } from '../../src/content';
import { Checks } from '../../src/rules/checks';

// A perception scanned by the character's perception (the owner's narratology, 1 December: "perceptions are scanned
// by the character's perception, so only some show, seeded meaningfully, never chaotically … A perceptive character
// sees more, and some things are 'deep blue', a sure thing"; OR-4912, OR-4913). A line set against a difficulty
// (`Observe … against dc_fair`) is told only where the company's watch (keenness: ten and its keenest one's
// Perception, projected from the creatures) meets it, its difficulty swung by the line's own identity; beaten by five,
// it is sure, and the leaf names it for every client to mark. Proved on the first hour's old woods: the boar's wallow,
// its lines read from the template the towns are drawn from.
const wallow = readFileSync('data/generation/town/woods.kyrt', 'utf8').split('\n')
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
