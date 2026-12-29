import { describe, expect, it } from 'bun:test';
import { FirstQuarter } from '../scripts/first-quarter';

// The first quarter hour, played by the gold as the owner plays it (the owner, 19 November: "a random chain of quests
// that don't circle back", the dungeons "deathly dull"). The rats paid for, the gold goes back down: through the runs
// to the drain, the undercroft, the lettered flag's letters searched out where they are cut, and the sealed vault
// under it. It had gone up to be paid and off to the next notice, and the rooms below were never led to.
describe('the first quarter hour, by the gold', () => {
  it('goes from the corn-store job on down to the sealed vault', async () => {
    // The buck rat worn down first: on the SRD's blows (OR-11018) he could end a lone warrior of the first level, so
    // no gold leads her in to him (test/nest-aim holds that), and this walk is of what the gold does once he is dead.
    // The notice read and its rats asked after, as it says: its jobs are leads until their giver is asked (HP-01).
    const q = await FirstQuarter.walk('iscoed', 'debt', 'warrior', { steps: 42, asked: [
      'region__s1_u_notice_read(party,region__s1_green)', 'go(region__s1_shop_door,region__s1_shop)',
      'region__s1_u_rats_job_ask'], worn: ['region__s1_u_buck'] });
    const places = q.steps.map(x => x.place);
    expect(places).toContain('the undercroft');
    expect(places).toContain('the sealed vault');
    // The rats and their buck fought, and the rats come up into the drain behind them (OR-413). The vault's keeper is
    // beyond one alone and is not led into (OR-412): the page says who at the landing would go with her, and the gold
    // goes up to him, and he comes along (OR-11544, 25 December). It had only named him, and the walk went on by the
    // charnel passage to the ossuary, and talked round the man with the black candle; that he is asked who he is once,
    // and not again, is test/small/no-question-again's. The nearest who would go are asked first (OR-12901): paid at
    // the salt-house, she takes on the two there for hire, and then him.
    expect(q.fights).toBeGreaterThanOrEqual(2);
    const commands = q.steps.map(x => x.command);
    expect(commands.indexOf('recruit(region__s1_u_hand)')).toBeGreaterThan(places.indexOf('the sealed vault'));
    // Back down by one walk (29 December, OR-13449), the four of them come to him within these steps, where the walk
    // had ended on the way: a hard fight, says the page, that they would likely win.
    expect(commands.filter(x => /^attack\(region__s1_u_(raiser|dead)/.test(x))).toEqual([]);
    expect(commands.indexOf('attack(region__s1_u_keeper)'))
      .toBeGreaterThan(commands.indexOf('recruit(region__s1_u_hand)'));
  }, 300000);
});
