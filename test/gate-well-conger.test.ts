import { beforeAll, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { Beside } from '../src/campaign/beside';
import type { Campaign } from '../src/campaign/campaign';
import { KeptReading } from 'kyr-lang';
import { Guarded } from '../src/presentation/guarded';
import { Gauntlet } from './support/gauntlet';
import { AsMeant } from './support/as-meant';

// The danger on the representative route (CP-18; S3-0: the warrior's drove route met seven of eight beats in 34 turns,
// with no fight and no risk, the gate-well only dark). By night a conger comes up the sea-gate's chain into the
// gate-well, where the pawl lies: heard from the gatehouse before anyone goes down, warning in the well, and coming at
// whoever stays to search the silt. The route's own lines (golden/warrior-lines.txt), by act id: Wenna and Carlin come
// to the gatehouse at half past ten at night. By day it is down in the sluice, and the weir's mage, who goes down at a
// quarter to nine in the morning, meets nothing (cold play 5). Its odds are held as the weir's are
// (test/weir-mage-odds): fought 200 times from where the company stands, by the game's own tactics.
const lines = readFileSync('doc/architecture/mission-22/golden/warrior-lines.txt', 'utf8').split('\n').filter(Boolean);
const conger = 'gate__conger', trials = 200;
// Where the route comes into the gatehouse (39 when it was kept; later as the town's ways are walked: OR-8098).
const g = lines.indexOf('{"act":"go(gate__gate_door,gate__gatehouse)"}');
const text = (s: Said) => s.scene.lines.join(' ');
const said = (x: Said | { error: string }): Said => { if ('error' in x) { throw new Error(x.error); } return x; };
const keepers = (campaign: Campaign) => {
  let kept = KeptReading.read(campaign.world, () => Guarded.keeper(campaign, 'gate__well')).kept;
  const differences: { turn: number; held?: string; fresh?: string }[] = [];
  return { differences, after(turn: number) {
    if (!kept || !KeptReading.holds(campaign.world, kept)) {
      kept = KeptReading.read(campaign.world, () => Guarded.keeper(campaign, 'gate__well')).kept;
      return;
    }
    const fresh = Guarded.keeper(campaign, 'gate__well');
    if (kept.value !== fresh) { differences.push({ turn, held: kept.value, fresh }); }
  } };
};
class Odds {
  // plain: struck at with plain blows alone, its gathered bite never answered.
  static won(c: Campaign, ours: string[], plain = false): number {
    const read = c.readout, foes = Beside.members(c.world, read.inhabitants, conger)
      .map(id => read.creatures.find(x => x.id === id)!), us = ours.map(id => read.creatures.find(x => x.id === id)!);
    return Array.from({ length: trials }, (_, i) => Gauntlet.fought(Gauntlet.between(c.catalog, us, foes, `conger-${i}`),
      plain)).filter(f => f.won).length / trials;
  }
}
describe('the conger in the gate-well, on the warrior\'s route', () => {
  let r: Runner, c: Campaign;
  const at: Said[] = [];
  let keeperWalk: ReturnType<typeof keepers>;
  beforeAll(async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--earned', '--world', 'iscoed', '--as', 'human/warrior/Wenna']));
    r = new Runner(journey.session); c = journey.session.campaign;
    keeperWalk = keepers(c);
    for (const [turn, line] of lines.slice(0, g + 4).entries()) {
      const s = await AsMeant.ask(r, line);
      at.push('error' in s ? at.at(-1)! : s);
      if (!('error' in s)) { keeperWalk.after(turn); }
    }
    // Warned in the well, the company answers the conger, not the silt (OR-163: Engaged offers no search while a
    // threat stands): it stands its ground where the route searched, and the conger comes on.
    const stand = at.at(-1)!.offer.primary.concat(at.at(-1)!.offer.rest).find(o => o.label === 'Stand your ground')!;
    at.push(said(await r.ask(JSON.stringify({ act: stand.id }))));
    keeperWalk.after(g + 4);
  }, 120000);
  it('is heard from the gatehouse before anyone goes down, and warns in the well', () => {
    expect([at[g]!.at, text(at[g]!)]).toEqual(['gate__gatehouse', expect.stringContaining(
      'Something big is feeding in the gate-well')]);
    expect([at[g + 2]!.at, at[g + 2]!.moment]).toEqual(['gate__well', 'arrive']);
    expect(text(at[g + 2]!)).toContain('A grey back as long as you are rolls past the chain');
  });
  it('comes at whoever stays in the well, keeps the keeper equal to fresh, and leaves the pawl under the silt', async () => {
    const fight = at[g + 4]!;
    expect([fight.moment, fight.scene.lines[0]]).toEqual(['fight',
      'The conger comes at you out of the silt, its jaws wide.']);
    // A blow at it is offered first, whoever's turn it is (Wenna's melee; Carlin's ranged where, on the dice keyed by
    // who draws them, OR-6302, he acts first).
    expect(fight.offer.primary.map(o => o.id)).toEqual(expect.arrayContaining([
      expect.stringMatching(/^fight:(melee|ranged):gate__conger_person$/)]));
    expect(KeptReading.read(c.world, () => Guarded.keeper(c, 'gate__well')).kept).toBeUndefined();
    let s = fight;
    for (let n = 0; s.moment === 'fight' && n < 40; n++) {
      s = said(await r.ask('{"act":"fight:auto"}'));
      keeperWalk.after(g + 5 + n);
    }
    expect(keeperWalk.differences).toEqual([]);
    expect(text(s)).toMatch(/The fight is won\b[^.]*\./);
    // Its coming is told as the fight begins, never again after it is won (GR-05, S3-0's warrior step 43).
    expect(text(s)).not.toContain('comes at you out of the silt');
    // The search it broke off, made again; then the pawl taken, as the route took it.
    expect(text(said(await r.ask(lines[g + 4]!)))).toContain('under the silt, a curved bar of iron');
    expect(text(said(await r.ask(lines[g + 5]!)))).toContain('pawl');
    // Dead, it feeds no more: the gatehouse above says the windlass as by day (GR-04, S3-0's warrior step 46).
    const up = said(await r.ask('{"act":"go(gate__well_ladder,gate__gatehouse)"}'));
    expect([up.at, text(up)]).toEqual(['gate__gatehouse', expect.not.stringContaining('Something big is feeding')]);
    expect(text(up)).toContain('a windlass of black oak');
  }, 60000);
  // Fair for the company the route has, and a real risk alone: one conger, as the undertown sets one of each for a
  // company of one. Level 5 (an eel's hit die is a d4): Wenna alone won 180 of 200 (90 %), with Carlin all 200;
  // at level 2 alone had won 195, no risk to speak of. Level 10 since 25 December: harm adds up against a gathered
  // blow (OR-11144), and played well she turns each of its bites and wins nearly always at any level under twelve
  // (198 of 200 at ten), so that the risk is in how she plays: by plain blows alone she wins 98 (at five, 168).
  it('is won by Wenna alone if she answers its bite, half the time if she does not, and by both nearly always', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--earned', '--world', 'iscoed', '--as', 'human/warrior/Wenna']));
    const fresh = journey.session.campaign, ids = fresh.readout.partyIds;
    const there = { kind: 'call' as const, name: 'at', args: [conger, 'gate__well'] };
    fresh.commitWorld(fresh.world.apply([{ kind: 'assert', call: there }]));
    expect(Beside.members(fresh.world, fresh.readout.inhabitants, conger)).toHaveLength(1);
    const alone = Odds.won(fresh, ids.slice(0, 1)), both = Odds.won(c, c.readout.partyIds);
    const plain = Odds.won(fresh, ids.slice(0, 1), true);
    expect(alone).toBeGreaterThanOrEqual(0.8);
    expect(plain).toBeGreaterThanOrEqual(0.4);
    expect(plain).toBeLessThanOrEqual(0.6);
    expect(both).toBeGreaterThanOrEqual(0.9);
  }, 60000);
  it('is down in the sluice by day: the weir\'s mage goes down at a quarter to nine and meets nothing', async () => {
    const cold5 = readFileSync('doc/architecture/mission-22/cold/cold-5-lines.txt', 'utf8').split('\n').filter(Boolean);
    const { journey } = await PlayTool.start(PlayTool.parse(['--earned', '--world', 'iscoed', '--as', 'elf/mage/Ilse/scholar']));
    const mage = new Runner(journey.session);
    let s: Said | undefined;
    for (const line of cold5.slice(0, 10)) { const x = await AsMeant.ask(mage, line); if (!('error' in x)) { s = x; } }
    expect(journey.session.campaign.world.one('at', conger)).toBeUndefined();
    expect(s!.moment).not.toBe('fight');
    expect(text(s!)).not.toContain('conger');
  }, 60000);
});
