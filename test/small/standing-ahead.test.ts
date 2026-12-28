import { describe, expect, it } from 'bun:test';
import type { Battle } from '../../src/battle';
import type { CreatureStore } from '../../src/creature-store';
import { DangerSense } from '../../src/presentation/danger-sense';
import { StandingAhead } from '../../src/presentation/standing-ahead';
import { PlaySession } from '../../src/session/play-session';
import { DangerAhead } from '../../web/engine/danger-ahead';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// Each band about it is weighed for the company as it stands, and an act that leaves it otherwise (a rest, a friend
// asked along, a light lit, a fight won) had every band weighed again at the act: 534 fights on s0's page after a night
// at the shrine, 372 after a fight at the stair's foot (OR-13131). The page's host plays them while the player reads
// the page before, or waits on their blow, for the company as the act would leave it (DangerAhead): then what is asked
// after it plays none, and is answered in the same words.
interface Begun { dark?: boolean; hp?: number; rats?: number }
const world = ({ dark, rats = 2 }: Begun) => `
  Place hall "the hall" is room underground. Place lair "the side chamber" is room underground.
  Place cave "the far cave" is room underground.
  ${dark ? ['hall', 'lair', 'cave'].map(p => `Initially Assert unlit(${p}).`).join(' ') : ''}
  Passage arch "the arch" is passage between hall and lair. Passage gap "the gap" is passage between lair and cave.
  Person rats "the rats" at lair { Role "rats". Species rat. Numbers ${rats}. Level 1. Temperament savage. Lair lair. }
  Person bats "the bats" at cave { Role "bats". Species bat. Numbers 1. Level 1. Temperament savage. Lair cave. }
  Person hob "Hob Ware" at hall { Role "a drover". Ancestry human. Calling warrior. Level 1. Peaceable. Pronouns he. }
  Company party "You" of 1 at hall. Initially Set quantity(party, rations) to 6. Initially Assert restful(hall).
  Action take(actor: group, who: group) "Take {who} on" { Requires able(actor) and at(who, hall)
      and distinct(actor, who) and not travelsWith(who, actor). Time 1 minute.
    Resolve enlist(who, actor). On success { Assert travelsWith(who, actor). Retract at(who, hall). } }
  Goal false.`;
const begun = async (at: Begun) => {
  const t = await Tiny.start(world(at), { party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }], seed: 'b',
    horizon: ['bonds', 'belongings', 'care', 'needs', 'services', 'inhabitants', 'conflict', 'canon'] });
  const { creatures } = t.campaign as unknown as { creatures: CreatureStore };
  const lease = creatures.acquire([...t.campaign.readout.partyIds]), wynn = lease.creatures[0]!;
  try { wynn.state.hp = at.hp ?? wynn.state.hp; lease.commit(lease.creatures); } finally { lease.release(); }
  t.campaign.refreshProjection(); DangerSense.forget();
  return t;
};
// What a page asks of the bands about it.
const asks = (c: Tiny['campaign']) => ['t__rats', 't__bats'].map(b => [DangerSense.asks(c, b), DangerSense.beyond(c, b),
  DangerSense.shuns(c, b), DangerSense.reckon(c, b, true)?.text]);
const act = (t: Tiny, does: RegExp, fights = PlaySession.auto) =>
  Played.leg(t.journey.session, t.campaign.offered().find(o => does.test(o.id))!.id, fights);
// What is asked after an act, and the fights that plays: the host reading ahead meanwhile, or not.
const after = async (does: RegExp, reads: boolean, at: Begun) => {
  const t = await begun(at), { session } = t.journey, ahead = new DangerAhead();
  let from = 0;
  const reading = async (battle?: Battle) => {
    const played = DangerSense.played;
    if (reads) { ahead.start(session, battle); await ahead.done; }
    from += DangerSense.played - played;
  };
  asks(t.campaign); from = DangerSense.played;
  await reading();
  await act(t, does, async battle => { await reading(battle); return PlaySession.auto(battle); });
  const said = asks(t.campaign);
  return { said, played: DangerSense.played - from };
};
describe('the bands about a company, once an act has left it otherwise', () => {
  const same = async (does: RegExp, at: Begun) => {
    const cold = await after(does, false, at), read = await after(does, true, at);
    expect(cold.played).toBeGreaterThan(0);
    expect(read).toEqual({ ...cold, played: 0 });
  };
  it('are weighed by fights played before a rest, and told the same', () => same(/^rest\(/, { hp: 3 }), 20_000);
  it('are weighed by fights played before a friend joins', () => same(/take\(/, {}), 20_000);
  it('are weighed by fights played before a torch is lit', () => same(/^light_item\(.*torch/, { dark: true }), 20_000);
  it('are weighed by fights played before a fight is won', () => same(/^go\(/, { rats: 7 }), 20_000);
  it('are weighed of a company come out of a fight only once the fight is half won, and of its foes as down', async () => {
    const t = await begun({ rats: 7 }), won: { left: number; view: ReturnType<typeof StandingAhead.won> }[] = [];
    await act(t, /^go\(/, battle => {
      const foes = battle.state.combatants.filter(f => f.team !== 'fighters'), hp = foes.map(f => f.hp);
      const came = foes.map(f => battle.original(f.id)!.state.hp), sum = (of: number[]) => of.reduce((a, b) => a + b);
      won.push({ left: sum(hp) / sum(came), view: StandingAhead.won(t.campaign, battle) });
      return PlaySession.auto(battle);
    });
    expect(won.map(w => !!w.view)).toEqual(won.map(w => w.left <= 0.5));
    expect([won[0]!.view, DangerSense.there(won.at(-1)!.view!, 't__rats')]).toEqual([undefined, undefined]);
    expect(DangerSense.there(won.at(-1)!.view!, 't__bats')).toBeDefined();
  }, 20_000);
});
