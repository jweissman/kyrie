import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { HonestPlayer } from './support/honest-player';

// The smallest whole loop the game has (OR-10898; the owner, 28 December: "positive obvious loops"): a boast taken up
// on the road into town, a bell fetched out from inside the door of a place underground, and twelve coin counted out
// for it at the inn, played by what the page leads with alone. With the bell in hand the page had led nowhere: the one
// who holds the money had never been met, and no row asked where the aim's own words place them (OR-10897).
describe('the wager, followed by the page', () => {
  it('goes down for the bell, is led home with it, and is paid at the counter', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Tam', '--origin',
      'wager']));
    const player = new HonestPlayer(journey.session), homeward: string[] = [];
    const paid = () => journey.session.campaign.world.test({ kind: 'call', name: 'origin__wagerPaid', args: ['party'] });
    for (let acts = 0; acts < 24 && !paid(); acts++) {
      if (journey.session.campaign.following?.id === 'origin__wager_back') {
        homeward.push(player.glanced.glance.acts.find(a => a.continues)?.label ?? 'nothing led');
      }
      if (!await player.step()) { break; }
    }
    expect(homeward.length).toBeGreaterThan(3);
    expect(homeward).not.toContain('nothing led');
    expect(paid()).toBe(true);
  }, 60000);
});
