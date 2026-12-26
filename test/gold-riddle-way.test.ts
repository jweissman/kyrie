import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { HonestPlayer } from './support/honest-player';
import { ModuleWriter } from 'kyr-lang';

// A riddle on the way the aim goes (Redkeep's speaking door, iscoed), followed as the page leads it (OR-192): the gold
// rests on the look at the door, and within it on the next safe try not yet made, push, then listen, then none, for
// what is left is the riddle's words, a guess the gold never makes (Leaves.tries). It had stayed on "Push and pull at
// it", pushed and pushed again, and the gold-follower stopped at the gate (the continuity census's gold walk, 14
// turns). A player who knows only the page reads the riddle and answers it, guessing in order, and goes in.
describe('a riddle on the way, as the gold leads it', () => {
  it('moves the gold off each try once made, and the gold-follower goes in past the door', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', 'human/warrior/Wenna']));
    const s = journey.session, within: string[][] = [];
    // The map of the land had, as the fourth level gives it: Redkeep lies across the hex from where the life begins,
    // and no way across is drawn without it (OR-7282).
    s.campaign.commitWorld(s.campaign.world.apply([{ kind: 'assert',
      call: ModuleWriter.call('earned', s.campaign.playerActor ?? 'party', 'the_map') }]));
    const p = new HonestPlayer(s);
    // Past the door is the gate-passage: the wolves of the bailey beyond it are heard from there, and are more than a
    // lone warrior can take, so the gold goes no further in (OR-10761; it had led on into them).
    // The host is heard out first, and what he tells of the town gone to (OR-11922): the door is come to at the
    // thirty-first step.
    for (let i = 0; i < 50 && s.campaign.world.one('at', 'party') !== 'region__w5_gate'; i++) {
      const lead = p.glanced.glance.acts[0];
      if (lead?.choice === 'exit:region__w5_gate/0:Look at the speaking door') {
        within.push(lead.inside?.map(x => x.command) ?? []);
      }
      if (!await p.step()) { break; }
    }
    // The gold within, turn by turn at the door: the first safe try, the next, then none (the riddle's words left).
    expect(within.slice(0, 3)).toEqual([['push(region__w5_riddle)'], ['listen(region__w5_riddle)'], []]);
    expect(p.log.join('\n')).toMatch(/tries: region__w5_riddle_word2/);
    expect(s.campaign.world.one('at', 'party')).toBe('region__w5_gate');
  }, 300000);
});
