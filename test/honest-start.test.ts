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
// Each life is begun once and walked on from case to case (OR-13306: two cases of the four had been the beginnings of
// the other two, walked again): the son to his errand done, the debtor to the place told of; and a later case goes on.
const once = <T>(walk: () => Promise<T>) => {
  let walked: Promise<T> | undefined;
  return () => walked ??= walk();
};
const son = once(async () => {
  const p = await start('kin');
  return { p, found: await p.until(() => held(p, 'tell_kin'), 12), told: await p.until(() => !held(p, 'tell_kin'), 16) };
});
const debtor = once(async () => {
  const p = await start('debt');
  return { p, asked: await p.until(() => held(p, 'owing_out'), 10),
    // Out by the map's journey to the nearest place told of, and there.
    out: await p.until(() => /journey: arrived/.test(p.log.join('\n')), 4) };
});
describe('the opening, as the page leads it', () => {
  it('takes a son home to his father’s fate: the ruts found, the brother and the mother told, the aim done', async () => {
    const { p, found, told } = await son();
    expect([found, told]).toEqual([true, true]);
    expect(p.log.join('\n')).toMatch(/says: Tell your mother what you found/);
  }, 180000);
  it('takes a debtor from the shop to the inn, and out to the place told of there, kept over a save', async () => {
    const { p, asked, out } = await debtor(), c = p.s.campaign;
    expect([asked, out]).toEqual([true, true]);
    expect(p.log.join('\n')).toMatch(/says: Ask about the country round/);
    const restored = PlaySession.resume(JSON.parse(JSON.stringify(p.s.checkpoint())));
    expect(restored.campaign.world.one('at', 'party')).toBe(c.world.one('at', 'party'));
    expect(new HonestPlayer(restored).aim()).toBe(p.aim());
  }, 240000);
  // Its errand done, the son goes where the page leads: a danger met and something found there, by its leads alone. Met
  // by a blow or by a word: a fight won had been looked for, and since 30 December this life talks the captain out of
  // Redkeep's hall at its fortieth press and wins its first fight near its hundredth.
  it('leads a son with his errand done to a danger met and something found', async () => {
    const { p, told } = await son(), c = p.s.campaign, from = p.log.length;
    expect(told).toBe(true);
    const carried = () => p.glanced.screen.items.map(i => i.id), before = new Set(carried());
    const met = () => p.log.slice(from).some(l => l.includes('[danger]'));
    // Where it was met: something may be found after, elsewhere (a brother joins on the green with goods of his own,
    // the works' tower told as beyond a lone warrior and no longer led to: OR-10761).
    let where = '';
    expect(await p.until(() => {
      if (met()) { where ||= c.world.one('at', 'party') ?? ''; }
      return met() && carried().some(id => !before.has(id));
    }, 90)).toBe(true);
    // Out of his own town, wherever that was. Seven kinds of place had been named here one after another as his way
    // changed (the undertown, the raiders' ledge, a wild site, the road between two towns), and an eighth was a good
    // one: a ruin gone through and told of at the next town's inn, and the man with the adze beaten on its green
    // (OR-11793).
    expect(where).toMatch(/^\w/);
    expect(where).not.toMatch(/^region__s5_(green|taproom|approach|inn|shop)/);
  }, 300000);
  // Mission 20's reference journey, as far as the page's leads take a lone warrior: out to Seolforfyrd, the parley, the
  // stolen bell rung to send the hobs running, the hold walked through and left, the toll-house's
  // music box found, and home to Tuck, who buys such things, to sell it: within a few coin of the debt.
  it('takes a debtor out through the hobs’ hold and home to sell what was found to the creditor', async () => {
    const { p } = await debtor();
    // At the creditor's counter, or by the page's own row for it at one press (OR-13283).
    const sold = () => p.log.some(l => /trades: sell_valuable|does: Sell /.test(l));
    // A hundred and ten steps from the start, the fourteen at most to the place told of among them.
    const ok = await p.until(sold, 96); if (!ok) { console.log(p.log.slice(-40).join("\n")); }
    expect(ok).toBe(true);
    // The boy in the hobs' pit, untied after the bell until 30 December, is led back to by nothing now (OR-14017).
    expect(p.log.join('\n')).toMatch(/Ring the bell/);
    expect(p.glanced.screen.party.every(m => m.hp > 0)).toBe(true);
  }, 400000);
});
