import { describe, expect, it } from 'bun:test';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { HonestPlayer } from './support/honest-player';

// Where the aim has come to a stop, only what bears on it leads the gold back (LeadBears, LedAgain.stopped; OR-10843):
// in Haddle Cross, with everything said to Dame Meggy Peake and the pot filled, a word with the reeve in the square had
// led it in to her kitchen again, and one with anybody else again after that, the page saying there each time that
// nothing bore on the supper. Her own questions are led each in turn until then, and the pot they open on.
describe('the kitchen of the Bell and Barrow', () => {
  it('is no step of the supper\'s once all is said and done in it, whatever is done elsewhere', async () => {
    const s = await PlaySession.start('data/campaigns/leaving.campaign.json', 's4', NodeBundleSource.shared);
    const p = new HonestPlayer(s), done = () => p.log.join('\n');
    let stopped = false;
    const back: string[] = [];
    for (let n = 0; n < 30; n++) {
      const { acts, continuance } = p.glanced.glance, here = s.campaign.world.one('at', 'party');
      const kitchen = acts.find(a => a.exit === 'exit:leaving__kitchen');
      if (stopped && kitchen?.continues) { back.push(`${n} from ${here}`); }
      stopped ||= here === 'leaving__kitchen' && !acts[0]?.subject && continuance?.kind === 'frontier';
      if (!await p.step()) { break; }
    }
    expect(done()).toMatch(/Ask Meggy what the larder holds[^]*Put the white flour in the pot/);
    expect(done()).toMatch(/Ask the reeve about the grain[^]*Nettlefold's mill/);
    expect([stopped, back]).toEqual([true, []]);
  }, 60000);
});
