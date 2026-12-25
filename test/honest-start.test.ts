import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { Undertakings } from '../src/presentation/undertakings';
import { HonestPlayer } from './support/honest-player';
import { Glanced } from './support/glanced';

// The opening, played as a player who knows only what the page shows (see HonestPlayer), from the normal start of a
// fixed world by an ordinary character: the reviews of 9 November asked for one honest-start journey that proves the
// next thing to do can be found, not only done. Each step is the page's lead; nothing is put, taught or chosen by id.
const start = async (origin: string) => {
  // The debtor's cases walk the salvage (the inn's word, the place told of, what is found sold): its chain fixed so,
  // not drawn (DebtShapes), as the specs that walk it fix it.
  const w = await WorldAssembler.assemble('kahitude', NodeBundleSource.shared, { origin,
    ...origin === 'debt' ? { chain: 'salvage' } : {}, party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
  // The reason the company came followed, as the page offers it (Follow this): nothing is followed for the player
  // until they choose (the owner, 12 November).
  return new HonestPlayer(Glanced.following(await PlaySession.start(w.path, 'kahitude', w.source)));
};
const held = (p: HonestPlayer, id: string) => Undertakings.held(p.s.campaign).some(o => o.id.endsWith(id));
describe('the opening, as the page leads it', () => {
  it('takes a son home to his father’s fate: the ruts found, the brother and the mother told, the aim done', async () => {
    const p = await start('kin');
    expect(await p.until(() => held(p, 'tell_kin'), 12)).toBe(true);
    expect(await p.until(() => !held(p, 'tell_kin'), 16)).toBe(true);
    expect(p.log.join('\n')).toMatch(/says: Tell your mother what you found/);
  }, 180000);
  it('takes a debtor from the shop to the inn, and out to the place told of there, kept over a save', async () => {
    const p = await start('debt'), c = p.s.campaign;
    expect(await p.until(() => held(p, 'owing_out'), 10)).toBe(true);
    expect(p.log.join('\n')).toMatch(/says: Ask about the country round/);
    // Out by the map's journey to the nearest place told of, and there.
    expect(await p.until(() => /journey: arrived/.test(p.log.join('\n')), 4)).toBe(true);
    const restored = PlaySession.resume(JSON.parse(JSON.stringify(p.s.checkpoint())));
    expect(restored.campaign.world.one('at', 'party')).toBe(c.world.one('at', 'party'));
    expect(new HonestPlayer(restored).aim()).toBe(p.aim());
  }, 240000);
  // Its errand done, the son goes where the page leads: a fight won and something found there, by its leads alone.
  it('leads a son with his errand done to a fight won and something found', async () => {
    const p = await start('kin'), c = p.s.campaign;
    expect(await p.until(() => held(p, 'tell_kin'), 12)).toBe(true);
    expect(await p.until(() => !held(p, 'tell_kin'), 16)).toBe(true);
    const carried = () => p.glanced.screen.items.map(i => i.id), before = new Set(carried());
    // A fight the company's side won (its side is the fighters).
    const won = () => c.history.some(e => e.combat.some(x => x.type === 'end' && 'outcome' in x
      && x.outcome === 'fighters'));
    // Where it was won: something may be found after, elsewhere (a brother joins on the green with goods of his own,
    // the works' tower told as beyond a lone warrior and no longer led to: OR-10761).
    let where = '';
    expect(await p.until(() => {
      if (won()) { where ||= c.world.one('at', 'party') ?? ''; }
      return won() && carried().some(id => !before.has(id));
    }, 90)).toBe(true);
    // Down under the town, or, the aim now followed first (HeldActs.follow), at the raiders' ledge, or, its gold step
    // first of the four (the owner, 18 November, OR-110), in the deep site the aim names: a fight won. Or on the road
    // to it since 28 December (OR-8125): told the works' tower is beyond him, he is offered another aim he holds beside
    // it, takes his brother along to it, and is met on the way there; he had wandered back under the town. Or before
    // the barrow (25 December: this country's lives come with a map of it, and none is to be bought in the town, whose
    // buying had led him about it: OR-11254): he goes across the country by it, and the first fight won is his
    // eighty-third step's, where fifty had been enough. Or before the door of a wild site, not in a room of it. Or on
    // the road between two towns, at the pikes that bar it, his fifty-first step's (the towns have their small
    // pleasures since 25 December, and he comes to the road by day: OR-11379).
    expect(where).toMatch(/_u_|_ud|raidersHold|region__w\d+(_|$)|region__t\d+$|region__s\d+_s\d+_way$|^howe__/);
  }, 300000);
  // Mission 20's reference journey, as far as the page's leads take a lone warrior: out to Seolforfyrd, the parley, the
  // stolen bell rung to send the hobs running, the boy untied, the hold walked through and left, the toll-house's
  // music box found, and home to Tuck, who buys such things, to sell it: within a few coin of the debt.
  it('takes a debtor out through the hobs’ hold and home to sell what was found to the creditor', async () => {
    const p = await start('debt');
    const sold = () => p.log.some(l => /trades: sell_valuable/.test(l));
    const ok = await p.until(sold, 110); if (!ok) { console.log(p.log.slice(-40).join("\n")); }
    expect(ok).toBe(true);
    expect(p.log.join('\n')).toMatch(/Ring the bell[\s\S]*Untie/);
    expect(p.glanced.screen.party.every(m => m.hp > 0)).toBe(true);
  }, 400000);
});
