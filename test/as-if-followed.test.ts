import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { PlayerRevision } from '../src/presentation/player-revision';
import { PlayerView } from '../src/presentation/player-view';
import { Undertakings } from '../src/presentation/undertakings';
import type { CampaignView } from '../src/campaign-view';

// A campaign read as if another aim were followed (Undertakings.as) takes its rows and what is perceived from the
// campaign itself, but for which aim that is (OR-13587). Held here to both worked out whole for it, on a view nothing
// has been told of, at each page of a short walk.
describe('a campaign read as if another aim were followed', () => {
  const whole = (campaign: CampaignView, id: string): CampaignView =>
    Object.create(campaign, { following: { value: { id, chosen: true } } }) as CampaignView;
  it('has the rows and the sight of the campaign itself, and its own aim', async () => {
    let compared = 0;
    for (const world of ['iscoed']) {
      const { journey } = await PlayTool.start(PlayTool.parse(['--world', world, '--as', 'human/warrior/Wenna']));
      const { campaign } = journey.session, r = new Runner(journey.session);
      let said = r.said('look');
      for (let i = 0; i < 6; i++) {
        for (const { id } of Undertakings.held(campaign).slice(0, 3)) {
          const as = Undertakings.as(campaign, id), own = whole(campaign, id);
          expect(PlayerView.frameRows(as)).toEqual(PlayerView.frameRows(own));
          expect(PlayerView.observe(as)).toEqual(PlayerView.observe(own));
          expect(PlayerView.observe(as).followed).toBe(id);
          compared++;
        }
        const ways = said.offer.primary.concat(said.offer.rest).filter(o => /^(exit:|company\/0:Wait)/.test(o.id));
        const now = await r.ask(JSON.stringify({ act: ways[i % ways.length]?.id ?? 'company/0:Wait a while' }));
        said = 'offer' in now ? now : r.said('look');
      }
    }
    expect(compared).toBeGreaterThan(5);
  }, 60000);
  it('is one view for an aim while the world stands, and another once it is written', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', 'human/warrior/Wenna']));
    const { campaign } = journey.session, [aim] = Undertakings.held(campaign);
    const before = Undertakings.as(campaign, aim!.id);
    expect(Undertakings.as(campaign, aim!.id)).toBe(before);
    expect(Undertakings.under(before)).toBe(campaign);
    expect(PlayerRevision.of(before).campaign.following?.id).toBe(aim!.id);
    await new Runner(journey.session).ask(JSON.stringify({ act: 'company/0:Wait a while' }));
    expect(Undertakings.as(campaign, aim!.id)).not.toBe(before);
  }, 60000);
});
