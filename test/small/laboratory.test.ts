import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { KyrTemplates } from '../../src/world/kyr-template';
import { RegionUndertown } from '../../src/world/region-undertown';
import { Laboratory } from '../../scripts/laboratory';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { RunnerFidelity } from '../../src/cli/runner-fidelity';
import { PlaySession } from '../../src/session/play-session';
import { Tiny } from '../support/tiny';
import { Costs } from '../../src/costs';

// The laboratory (M21's consolidated priority 3): the first town's undertown alone on a host of a few lines, played
// on the production engine. Its file is the template's render, current; it starts in about a second, drawing no
// country; and it plays the same way every time.
describe('the laboratory', () => {
  it('is the undertown as its template and host write it now', () => {
    expect(readFileSync(Laboratory.file, 'utf8')).toBe(Laboratory.text());
  });
  it('spares a defeated company its wounds and clears the glass once they leave', async () => {
    const glass = KyrTemplates.written(RegionUndertown.template, 'glass', { t: 'low', glassat: 'low_u_undercroft' });
    const t = await Tiny.start('Place low_u_undercroft "the undercroft" is room outdoors. '
      + 'Place gallery "the gallery" is room outdoors. Passage arch "an arch" is arch between low_u_undercroft and gallery. '
      + 'Company party "You" of 1 at low_u_undercroft.' + glass, { horizon: ['discovery', 'conflict', 'probing'] });
    const c = t.campaign, face = () => c.offered().find(o => o.name.includes('Fight your doubles'));
    const save = c.save(), kept = await RunnerFidelity.of(t.glance, () => PlaySession.fromSave(structuredClone(save)));
    expect(kept.broken.filter(row => row.includes('standing glass'))).toEqual([]);
    expect(face()).toBeUndefined();
    const inspect = c.offered().find(o => /look/i.test(o.name) && o.name.includes('standing glass'));
    expect(inspect).toBeDefined();
    c.execute(inspect!.id);
    const before = c.creatureStore.peek(c.partyIds[0]!).state.hp;
    c.execute(face()!.id, b => b.close());
    expect(face()).toBeUndefined();
    expect(c.world.related('knows', c.playerActor).map(r => r.args[1])).toContain('t__low_u_glass_spares');
    expect(c.creatureStore.peek(c.partyIds[0]!).state.hp).toBe(before);
    await t.play('To the gallery', 'To the undercroft');
    expect(face()).toBeDefined();
  });
  it('starts drawing no country, and says the same first turn every time', async () => {
    const said = async () => {
      const mark = Costs.mark();
      const { journey } = await PlayTool.start(PlayTool.parse([Laboratory.file, '--as', 'human/thief/Haze']));
      const costs = Costs.since(mark);
      return { costs: [costs.region, costs.world], first: new Runner(journey.session).said() };
    };
    const a = await said(), b = await said();
    expect(a.costs).toEqual([undefined, undefined]);
    expect(a.first.offer.primary.map(o => o.id)).toEqual(b.first.offer.primary.map(o => o.id));
    expect(a.first.offer.primary.map(o => o.label)).toContain('Read the notice on the well-post');
  });
});
