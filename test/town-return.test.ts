import { describe, expect, it } from 'bun:test';
import { ModuleWriter, type Change } from 'kyr-lang';
import { Glanced } from './support/glanced';
import type { CreatureStore } from '../src/creature-store';
import type { PlaySession } from '../src/session/play-session';
import { Pursuit } from '../src/session/pursuit';
import { Played } from './support/played';
import { HonestPlayer } from './support/honest-player';
import { PlayTool } from '../src/cli/play-tool';
import { StockOpenings } from '../src/world/stock-openings';
import { Called } from './support/called';

// Back in town with what was won, the page leads with what it can be put to: someone here who buys a treasure the
// company carries, someone who teaches what it has earned and can pay for (a company back from a site was shown
// nothing to do with its winnings: the owner, 31 October, OWN-56).
class Back {
  static async at(room: string, won: { rings?: boolean; gold?: number; experience?: number }) {
    const g = await Glanced.country('kite'), c = g.campaign, s = (g as unknown as { s: PlaySession }).s;
    const member = c.module.entities.find(e => c.world.test(ModuleWriter.call('memberOf', e.id, 'party')))!.id;
    const store = (c as unknown as { creatures: CreatureStore }).creatures, lease = store.acquire(c.state.partyIds);
    try {
      lease.creatures[0]!.state.gold = won.gold ?? 0; lease.creatures[0]!.state.experience = won.experience ?? 0;
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    await Played.leg(s, 'wait');
    const k = c as unknown as { world: { apply(c: Change[]): unknown }; commit(w: unknown): void };
    k.commit(k.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', room) },
      ...won.rings ? [{ kind: 'retract' as const, call: ModuleWriter.call('at', 'tower__rings', c.world.one('at', 'tower__rings')!) },
        { kind: 'assert' as const, call: ModuleWriter.call('ownedItem', 'tower__rings', member) }] : []]));
    return { called: Called.town(s), led: Glanced.of(s).glance.acts.map(a => `${a.why}: ${a.label}${a.note ? ` — ${a.note}` : ''}`) };
  }
}

describe('back in town with what was won', () => {
  it('leads with whoever buys a treasure the company carries, and what it fetches', async () => {
    const { called, led } = await Back.at('region__s1_shop', { rings: true });
    expect(led[0]).toBe(called.say('spoils: Sell a cord of grave rings to {merchant} — 7 coin'));
  }, 120000);
  // Kite's warrior takes an aquamarine out of the spring-head on her first day, and a dealer of her first town gives a
  // hundred and twenty-five coin for it. Following the page she had come home with it four times and gone out with it
  // four times, ten coin in her purse, for nothing led to the counter. The rule by itself, and the row that says what a
  // find brings: test/home-with-a-find. Whoever the town has for hire at its counters (OR-12618) she leaves where
  // they are.
  it('leads to whoever buys a find brought home, before the company leaves the town again (OR-12210)', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'kite', '--as', 'human/warrior/Wenna',
      '--opening', StockOpenings.none, '--origin', 'wanderer']));
    const c = journey.session.campaign, h = new HonestPlayer(journey.session, /region__s1_hire_/);
    const led: string[] = [];
    h.perks = true;
    // The stone is taken as she first sees it, a row beside the aim's own on the spring-head's page. Taken only where
    // an errand sent her back for it, it had hung on much else: told truly that three may beat the wheel-room's hounds
    // (OR-13041), she beats them, the innkeeper asks after the hounds before she speaks of her stone, and it was never
    // fetched.
    h.holds = acts => gem() ? undefined : acts.find(a => a.why === 'spoils' && a.label === 'Look at an aquamarine');
    const coin = () => c.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    const gem = () => c.world.relatedTo('memberOf', 'party').some(m => c.world.relatedTo('ownedItem', m.args[0]!)
      .some(r => c.world.one('itemKind', r.args[0]!) === 'aquamarine'));
    const inTown = () => h.glanced.screen.path.some(p => p.kind === 'settlement');
    let homes = 0, sold: { homes: number; coin: number } | undefined;
    for (let i = 0; i < 60 && !sold; i++) {
      const [had, was, purse] = [gem(), inTown(), coin()], first = h.glanced.glance.acts[0];
      if (had && was && first?.why === 'spoils') {
        led.push(`${first.label} (${first.note})${first.continues ? ' gold' : ''}`);
      }
      expect(await h.step()).toBe(true);
      if (had && !was && inTown()) { homes++; }
      if (had && !gem()) { sold = { homes, coin: coin() - purse }; }
    }
    // Sold the first time home, once the innkeeper has been told of the hounds, for the hundred and twenty-five that a
    // dealer gives, or for more (the innkeeper gives twice that, once she has asked for it).
    expect(sold?.homes).toBe(1);
    expect(sold?.coin).toBeGreaterThanOrEqual(125);
    // Where a dealer's counter is led to, said by what the find is and what it brings, and no aim of the company's, so
    // never in gold (led to so in test/home-with-a-find).
    expect(led.length).toBeGreaterThan(0);
    for (const row of led) { expect(row).toMatch(/aquamarine.*125 coin\)$/); }
  }, 300000);
  it('leads with a lesson the company has earned and can pay for, and not one it cannot', async () => {
    const { called, led } = await Back.at('region__s1_drill', { gold: 80, experience: 60 });
    expect(led[0]).toBe(called.say('means: Talk to {drill_master} — a lesson in Dirty Trick'));
    expect((await Back.at('region__s1_drill', { gold: 5, experience: 60 })).led.some(a => a.startsWith('means'))).toBe(false);
  }, 180000);
  // Told where something is, the company is led toward it: an aim names a work's rooms, not the place it is set out
  // for by, and nothing had led toward Moonlake once the factor named its reading-glass (OWN-56).
  it('leads toward a work once an aim names what is in it', async () => {
    const { WorldAssembler } = await import('../src/world/world-assembler');
    const { NodeBundleSource } = await import('../src/campaign/node-bundle-source');
    const { PlaySession: Session } = await import('../src/session/play-session');
    const { PlayerView } = await import('../src/presentation/player-view');
    const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared,
      { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const s = await Session.start(w.path, 'kite', w.source);
    const { Undertakings } = await import('../src/presentation/undertakings');
    const before = new Set(Undertakings.held(s.campaign).map(o => o.id));
    // The cisterns heard of first, as asking after them needs (OR-1680: never asked on no grounds), as the innkeeper
    // tells of them.
    const { TopicGrounds } = await import('../src/ui/topic-grounds');
    const { ModuleWriter } = await import('kyr-lang');
    const ask = s.campaign.module.actions.find(a => a.topic && /_rivals_asked$/.test(a.id))!;
    const heard = TopicGrounds.of(ask.requires).find(g => g.kind === 'knows')!.on;
    s.campaign.commitWorld(s.campaign.world.apply([{ kind: 'assert', call: ModuleWriter.call('knows', 'party', heard) },
      // And the map of the land had, as the fourth level gives it: Moonlake lies across the hex, and no way across is
      // drawn without it (OR-7282).
      { kind: 'assert', call: ModuleWriter.call('earned', s.campaign.playerActor ?? 'party', 'the_map') }]));
    await Played.leg(s, PlayerView.choices(s.campaign).find(x => /^Ask .*old cisterns/.test(x.choice.name))!.choice.id);
    // The aim it gives followed, as the player chooses it (the owner, 12 November: none is followed for them).
    Pursuit.follow(s.campaign, Undertakings.held(s.campaign).find(o => !before.has(o.id))!.id);
    expect(Glanced.of(s).glance.acts[0]).toMatchObject({ label: 'Set out for Moonlake', why: 'named' });
  }, 120000);
});
