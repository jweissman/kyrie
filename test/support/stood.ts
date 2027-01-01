import { expect } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import type { Battle } from '../../src/battle';
import type { CreatureStore } from '../../src/creature-store';
import { DangerSense } from '../../src/presentation/danger-sense';
import { ForecastScopes } from '../../src/presentation/forecast-scope';
import { LedUnchosen } from '../../src/presentation/led-unchosen';
import { LedPages } from '../../src/presentation/led-pages';
import { PlaySession } from '../../src/session/play-session';
import { DangerAhead } from '../../web/engine/danger-ahead';
import { Played } from './played';
import { Tiny } from './tiny';

// under: a condition with three watches of it to run; awake: for how many watches they have been up; led: whether the
// page the act is done from led with it, as a page read ahead of it goes by.
export interface Begun { dark?: boolean; hp?: number; rats?: number; calling?: string; under?: string; awake?: number;
  led?: boolean }

// A hall with a band in each of the two rooms past it, and a company that stands in it as a spec says: what the bands
// are asked after an act there, and the fights that plays, the host reading ahead meanwhile or not (OR-13131).
export class Stood {
  // One rat, where a spec asks for no more: a fight of three is played in half the time of one of four, and each
  // band is weighed by as many (OR-13306).
  private static world({ dark, rats = 1 }: Begun): string {
    return `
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
  Action mend(actor: group) "Mend your boots" { Requires able(actor) and at(actor, hall). Time 60 minutes. }
  Goal false.`;
  }
  static async begun(at: Begun): Promise<Tiny> {
    const t = await Tiny.start(this.world(at), { party: [{ name: 'Wynn', raceId: 'human',
      classId: at.calling ?? 'warrior' }], seed: 'b',
      horizon: ['bonds', 'belongings', 'care', 'needs', 'services', 'inhabitants', 'conflict', 'canon'] });
    const { creatures } = t.campaign as unknown as { creatures: CreatureStore };
    const lease = creatures.acquire([...t.campaign.readout.partyIds]), wynn = lease.creatures[0]!;
    try {
      wynn.state.hp = at.hp ?? wynn.state.hp;
      if (at.under) {
        wynn.state.conditions = [{ id: at.under, remaining: 3, clock: 'world-time', source: wynn.id }];
      }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    const now = t.campaign.world, clock = now.number(ModuleWriter.call('watch', 'clock'));
    if (at.awake) {
      t.campaign.commitWorld(now.apply([{ kind: 'set', call: ModuleWriter.call('lastSlept', t.campaign.playerActor!),
        value: ModuleWriter.number(clock - at.awake) }]));
    }
    t.campaign.refreshProjection(); DangerSense.forget();
    return t;
  }
  // What a page asks of the bands about it.
  private static asks(c: Tiny['campaign']) {
    return ['t__rats', 't__bats'].map(b => [DangerSense.asks(c, b), DangerSense.beyond(c, b), DangerSense.shuns(c, b),
      DangerSense.reckon(c, b, true)?.text]);
  }
  private static found(t: Tiny, does: RegExp): string { return t.campaign.offered().find(o => does.test(o.id))!.id; }
  static act(t: Tiny, does: RegExp, fights = PlaySession.auto) {
    return Played.leg(t.journey.session, this.found(t, does), fights);
  }
  // What was played of the game's fights let go, and every answer made of them, but not what was last said of each
  // band, which the words of a change stand on (ForecastScopes: causes).
  private static unplayed(): void {
    const { now } = (DangerSense as unknown as { scopes: ForecastScopes }).scopes, { owner, game, causes } = now;
    Object.assign(now, new ForecastScopes().now, { owner, game, causes });
  }
  // Read ahead, what is asked after the act plays no fight, and is answered in the words it has cold: asked again of
  // the same company where it then stands, with no fight kept, which plays them. (A second life begun to be asked
  // cold had been half of what each of these cost.) And nothing of the world is moved by the reading.
  static async same(does: RegExp, at: Begun): Promise<void> {
    const t = await this.begun(at), { campaign } = t, { session } = t.journey, ahead = new DangerAhead();
    let read = 0;
    const reading = async (battle?: Battle) => {
      const played = DangerSense.played, { world } = campaign;
      ahead.start(session, battle); await ahead.done;
      expect(campaign.world).toBe(world);
      read += DangerSense.played - played;
    };
    this.asks(campaign);
    const from = DangerSense.played;
    if (at.led) {
      const led = [{ choice: this.found(t, does) }];
      LedPages.keep(campaign, { four: LedUnchosen.page(campaign, 't__hall', led, []) });
    }
    await reading();
    await this.act(t, does, async battle => { await reading(battle); return PlaySession.auto(battle); });
    const said = this.asks(campaign), then = DangerSense.played;
    expect(then - from - read).toBe(0);
    this.unplayed();
    expect(said).toEqual(this.asks(campaign));
    expect(DangerSense.played).toBeGreaterThan(then);
  }
}
