import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ModuleParser, ModuleWriter, Senses } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { ScreenModel } from '../../src/ui/screen-model';

// A line tagged with the sense it reaches the company by, and told only where the company has that sense (the owner's
// narratology, 1 December: "perceptions … tagged by sense";
// doc/design/direction-2026-11-29-senses.md (archived: docs-prune-2026-12-28); OR-3130's
// clause, `Observe … by <sense>`, and OR-3131's reading, Senses). The engine tells it (KyrObservations, the glance),
// so every client draws the same lines. The first-hour scene it is proved on: the boar's wallow in the old woods,
// whose reek is smelled in the dark where its mud is not seen.
const wallow = `
  Place wallow "the boar's wallow" is room at 0, 0 underground.
  Company party "You" of 1 at wallow.
  Initially Assert unlit(wallow).
  Observe wallow_scene at wallow as fixture when true "A sunk place of mud among alders.".
  Observe wallow_reek at wallow as ambience by smell when true "It smells rank: boar, and old mud.".`;
const told = (t: Tiny) => ScreenModel.build(t.campaign).observed.map(o => o.text).join(' ');
describe('a line told by its sense', () => {
  it('reads and writes the sense a line reaches by, and takes the aspect\'s where none is said', () => {
    const m = ModuleParser.parse(`Module w "w" {\n${wallow}\n  Goal true.\n}`);
    const [scene, reek] = m.observations!;
    expect([Senses.of(scene!), Senses.of(reek!)]).toEqual(['sight', 'smell']);
    expect(Senses.of({ aspect: 'felt' })).toBe('touch');
    expect(ModuleWriter.write(m)).toContain('Observe wallow_reek at wallow as ambience by smell when true');
    expect(ModuleParser.parse(ModuleWriter.write(m)).observations).toEqual(m.observations);
  });
  it('tells the reek and not the mud in the dark, and both by a light', async () => {
    const t = await Tiny.start(wallow, { horizon: ['probing'] });
    expect(t.journey.holds('benighted', 'party')).toBe(true);
    expect(told(t)).toContain('smells rank');
    expect(told(t)).not.toContain('sunk place');
    const c = t.journey.campaign;
    c.commitWorld(c.world.apply([{ kind: 'retract', call: ModuleWriter.call('unlit', 't__wallow') }]));
    expect(told(t)).toContain('sunk place');
    expect(told(t)).toContain('smells rank');
  });
  it('is written so in the first hour\'s old woods', () => {
    const woods = readFileSync('data/generation/town/woods.kyrt', 'utf8');
    expect(woods).toMatch(/Observe \{t\}_wood_wallow_reek at \{t\}_wood_wallow as ambience by smell when true/);
    expect(woods).not.toMatch(/_wallow_scene[^\n]*smells/);
  });
});
