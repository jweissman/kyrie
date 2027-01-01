import { GoldFollower } from './support/gold-follower';
import { Walked } from './support/walked';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame } from '../src/creation/protocol';
import { describe, expect, it } from 'bun:test';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Journey } from '../src/session/journey';
import { WorldAssembler } from '../src/world/world-assembler';
import { Origins } from '../src/world/origins';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { AutoplayRun } from '../src/autoplay/run';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { RunnerFight } from '../src/cli/runner-fight';
import { VisitedPlaces } from '../src/presentation/visited-places';
import { Played } from './support/played';
import { Kept } from './support/kept';
import { Called } from './support/called';

// The reference start (mission-22/world/orientation.md §4, step 2): Iscoed, the atlas's salt fen, begins a life already
// in it, one of three, each in its own place with its own people, and from any of them the other two are in the world
// to be taken up: a drover held by the customs-men (an inquiry: testimony that disagrees), a salter's cold pans (a
// practical errand against the clock, then a wage), the last sea-gate (a repair down a dark well, against the tide).
class Iscoed {
  static readonly seed = 'iscoed';
  static async begin(origin: string): Promise<Journey> {
    return Kept.begun(this.seed, { origin,
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
  }
  static aims(j: Journey): string { return (j.screen().aims ?? []).map(a => a.text).join(' | '); }
}
describe('the reference start, Iscoed', () => {
  it('begins only its own three lives, and every other country the lives it began before', async () => {
    const loaded = await Origins.load(NodeBundleSource.shared);
    const offered = async (seed: string) => {
      const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared);
      return Origins.choices(loaded, w.report.region, w.report.placements, CanonVocabulary.context()).map(o => o.id);
    };
    expect(await offered(Iscoed.seed)).toEqual(['drove', 'pans', 'weir']);
    expect(await offered('a1')).not.toContain('drove');
  }, 120000);
  it('begins each life in its own place, none on the road in, and the other two invitations are met at once',
    async () => {
      const drove = await Iscoed.begin('drove'), pans = await Iscoed.begin('pans'), weir = await Iscoed.begin('weir');
      const starts = [drove, pans, weir].map(j => j.screen().place.id);
      expect(new Set(starts).size).toBe(3);
      for (const id of starts) { expect(id).not.toMatch(/_approach$/); }
      expect(Iscoed.aims(drove)).toMatch(/Ask Owain how many head came down/);
      expect(Iscoed.aims(pans)).toMatch(/fuel boat/);
      expect(Iscoed.aims(weir)).toMatch(/sea-gate .* will not shut/);
      // Met at once as leads, each with who to ask, not as aims held (HP-01): the drove holds its own errand alone.
      await drove.play('Wait a while');
      const held = Iscoed.aims(drove);
      expect(held).toMatch(/how many head came down/);
      for (const aim of [/fuel boat/, /sea-gate/]) { expect(held).not.toMatch(aim); }
      const leads = (drove.screen().leads ?? []).map(l => `${l.text} (${l.ask.join(', ')})`).join(' | ');
      const asked = [Called.town(drove).like(/chimney.*\({merchant}/), /sea-gate.*\(Reeve Annis Talfryn\)/];
      for (const lead of asked) { expect(leads).toMatch(lead); }
    }, 180000);
  it('frees the drover by what the drove itself shows: the four drowned in the rhyne, against the clerk\'s count',
    async () => {
      const j = await Iscoed.begin('drove');
      await j.play('Ask Owain how many head came down', 'To the drove pens', 'To the Black Rhyne', 'Search');
      expect(Iscoed.aims(j)).toMatch(/Tell the customs clerk what you found/);
      await j.play('To the drove pens', 'To the landing', 'To the customs-house', 'Tell Mardle the four bullocks are in the Rhyne');
      expect(j.latest).toMatch(/Let him out/);
      expect(Iscoed.aims(j)).not.toMatch(/Bran/);
    }, 180000);
  it('lights the cold pans by poling the fuel boat down, and then pays a shift\'s wage', async () => {
    const j = await Iscoed.begin('pans'), called = Called.town(j);
    j.roll('pass');
    const fuel = /at (\w+): the salt-pans/.exec(Iscoed.aims(j))![1]!;
    await j.play(`map:${fuel}`, `?map:${fuel}`, `?map:${fuel}`, 'To the staithe', 'Ask Ianto about the fuel boat',
      'Pole Ianto\'s fuel boat down the cut');
    // Down the cut by the company's own journey, walked on the map (TR-20), not by the act.
    await j.play('map:Porthalen', '?map:Porthalen', '?map:Porthalen', called.say('To {merchant}\'s salt-house'),
      called.say('Tell {merchant} the fuel boat is at the quay'));
    expect(j.latest).toMatch(/The whole load/);
    await j.play(called.say('Ask {merchant} for your week\'s wage'), 'To the boiling-house', 'Work a shift at the pans');
    expect(j.latest).toMatch(/three coin into your hand/);
  }, 180000);
  it('shuts the sea-gate with the pawl brought up out of the dark well, and finds it was sawn loose', async () => {
    const j = await Iscoed.begin('weir');
    j.roll('pass');
    await j.play('To the sea-bank', 'To the Wardens\' gatehouse', 'Search');
    expect(Iscoed.aims(j)).toMatch(/lost pawl/);
    await j.play('Pack › A torch › Light', 'To the gate-well', 'Search', 'Take', 'To the Wardens\' gatehouse');
    expect(j.latest).toMatch(/sawn through/);
    await j.play('Set the pawl in its socket and wind the sea-gate shut');
    expect(Iscoed.aims(j)).toMatch(/Tell the reeve/);
  }, 180000);
});

describe('the gold through the ravine', () => {
  it('leads the drove company on Iscoed from the spider to the service ladder', async () => {
    const host = new EngineHost(() => undefined);
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'iscoed', origin: 'drove', opening: 'ravine',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    const steps: string[] = [];
    // The dark comes first, and no aim is held in it: the life's own reason is told once it is out (OR-11204), so the
    // torch is lit for the dark's sake (AimKindle), and the first aim is the ravine's, seen by its light.
    expect(f.screen.aims ?? []).toEqual([]);
    f = await Walked.fought(host, GoldFollower.rows(f).find(x => x.row.label === 'Light a torch')!.row.command!);
    for (let i = 0; i < 10 && f.screen.place.id !== 'region__s1_ravine_gallery'; i++) {
      const pick = GoldFollower.pick(f), next = f.leaf.glance?.continuance;
      if (!pick?.command) { break; }
      if (next?.kind === 'step' || next?.kind === 'gilded') { steps.push(next.witness); }
      f = await Walked.fought(host, pick.command);
    }
    expect(steps).toContain('ravinegroundgave__spider/0:Attack');
    expect(steps).toContain('exit:region__s1_ravine_gallery');
    expect(f.screen.place.id).toBe('region__s1_ravine_gallery');
  }, 120000);
});

// The opening's successive revelations (OR-441) played by the cheap players of the acceptance ladder, out of the adit:
// the gold-follower (the autoplay laboratory's gold temper, every step checked by its invariants), and a cold walk that
// takes whatever the page leads with, first, each turn, as one who has never seen it would, fighting through what it
// meets. Both come out at the drift's mouth, with no softlock and no broken invariant, in a few dozen steps.
const mouth = 'region__s1_adit_mouth';
describe('the opening, played cold', () => {
  it('is walked out of by the gold-follower, every step within the invariants', async () => {
    const result = await AutoplayRun.run({ seed: 'iscoed', origin: 'drove', opening: 'adit', policy: 'gold', steps: 40,
      protagonist: { name: 'Wenna', raceId: 'human', classId: 'warrior' }, frontier: false });
    expect(result.failure).toBeUndefined();
    const s = await AutoplayRun.start({ seed: 'iscoed', origin: 'drove', opening: 'adit', policy: 'gold', steps: 0,
      protagonist: { name: 'Wenna', raceId: 'human', classId: 'warrior' }, frontier: false });
    for (const step of result.steps) { await Played.leg(s, step.command); }
    expect(VisitedPlaces.of(s.campaign, s.campaign.playerActor!).has(mouth)).toBe(true);
  }, 240000);
  it('is walked out of by taking the first row the page leads with, each turn', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', 'elf/mage/Ilse', '--opening',
      'adit']));
    const r = new Runner(journey.session);
    let s: Said = r.said('look'), turns = 0;
    for (; turns < 30 && journey.session.campaign.world.one('at', 'party') !== mouth; turns++) {
      const first = s.offer.primary.find(o => !o.id.startsWith('follow:')) ?? s.offer.primary[0]!;
      const next = await r.ask(JSON.stringify({ act: first.id }));
      if ('error' in next) { throw new Error(`${first.label}: ${next.error}`); }
      s = next.moment === 'fight' ? await r.ask(JSON.stringify({ act: RunnerFight.through })) as Said : next;
    }
    expect(journey.session.campaign.world.one('at', 'party')).toBe(mouth);
    console.log(`the cold walk: out of the adit in ${turns} turns`);
  }, 240000);
});
