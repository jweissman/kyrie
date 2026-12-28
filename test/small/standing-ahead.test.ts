import { describe, expect, it } from 'bun:test';
import { StandingAhead } from '../../src/campaign/standing-ahead';
import { DangerSense } from '../../src/presentation/danger-sense';
import { PlaySession } from '../../src/session/play-session';
import { Stood } from '../support/stood';

// Each band about it is weighed for the company as it stands, and an act that leaves it otherwise (a rest, a friend
// asked along, a light lit, a fight won) had every band weighed again at the act: 534 fights on s0's page after a night
// at the shrine, 372 after a fight at the stair's foot (OR-13131). The page's host plays them while the player reads
// the page before, or waits on their blow, for the company as the act would leave it (DangerAhead): then what is asked
// after it plays none, and is answered in the same words. What the time an act takes does is standing-led's.
describe('the bands about a company, once an act has left it otherwise', () => {
  it('are weighed by fights played before a rest, and told the same', () => Stood.same(/^rest\(/, { hp: 3 }), 20_000);
  it('are weighed by fights played before a friend joins', () => Stood.same(/take\(/, {}), 20_000);
  it('are weighed by fights played before a torch is lit', () =>
    Stood.same(/^light_item\(.*torch/, { dark: true }), 20_000);
  it('are weighed by fights played before a fight is won', () => Stood.same(/^go\(/, { rats: 7 }), 20_000);
  it('are weighed of a company come out of a fight only once the fight is near won, and of its foes as down', async () => {
    const t = await Stood.begun({ rats: 13 });
    const won: { left: number; view: ReturnType<typeof StandingAhead.won> }[] = [];
    await Stood.act(t, /^go\(/, battle => {
      const foes = battle.state.combatants.filter(f => f.team !== 'fighters'), hp = foes.map(f => f.hp);
      const came = foes.map(f => battle.original(f.id)!.state.hp), sum = (of: number[]) => of.reduce((a, b) => a + b);
      won.push({ left: sum(hp) / sum(came), view: StandingAhead.won(t.campaign, battle) });
      return PlaySession.auto(battle);
    });
    expect(won.map(w => !!w.view)).toEqual(won.map(w => w.left <= 0.6));
    expect([won[0]!.view, DangerSense.there(won.at(-1)!.view!, 't__rats')]).toEqual([undefined, undefined]);
    expect(DangerSense.there(won.at(-1)!.view!, 't__bats')).toBeDefined();
  }, 20_000);
});
