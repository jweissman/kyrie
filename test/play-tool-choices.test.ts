import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';

// `kyrie play --choices` shows what is offered here, then the pack folded to a line a thing (the Grand Tour's friction
// P1: every thing in the pack with every one of its acts, each twice).
describe('the play tool\'s choices', () => {
  it('resolves a specialization into the scripted character', async () => {
    const options = PlayTool.parse(['data/campaigns/the-long-man.campaign.json', '--as', 'human/cleric/Fen',
      '--specialization', 'darkness']);
    const { journey } = await PlayTool.start(options), campaign = journey.session.campaign;
    expect(campaign.creatureStore.get(campaign.partyIds[0]!).traits).toContain('shadowmancer');
    expect(campaign.partyIds).toHaveLength(3);
  }, 10000);
  it('lists what is here, then each thing carried once with its acts', () => {
    expect(PlayTool.offered([['Here: Talk to Peg', 'Talk to Peg'], ['Pack › a torch › Light', 'Pack › a torch › Light'],
      ['Pack › a torch › Give to Chert', 'Pack › a torch › Give to Chert'], ['a torch: Light', 'a torch: Light']]))
      .toEqual(['Here: Talk to Peg', 'a torch: Light · Give to Chert']);
  });
  // Tethys's papercut 11: a measure asked without its `#` ended in a stack trace.
  it('answers a measure probed with its # or without, and says so where nothing has the name', async () => {
    const said: string[] = [], campaign = 'test/fixtures/probes/counted/probe.campaign.json';
    const args = ['Light a lamp here', '--probe', 'lamps', '--probe', '#lamps', '--probe', 'lamplit 1', '--probe', 'nosuch'];
    expect(await PlayTool.main([campaign, ...args], l => said.push(l))).toBe(1);
    expect(said.slice(-4)).toEqual(['lamps: 1', '#lamps: 1', 'lamplit 1: yes',
      '! nosuch: Nothing in the world is called nosuch']);
  });
});
