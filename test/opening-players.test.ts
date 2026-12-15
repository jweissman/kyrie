import { describe, expect, it } from 'bun:test';
import { AutoplayRun } from '../src/autoplay/run';
import { VisitedPlaces } from '../src/presentation/visited-places';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { RunnerFight } from '../src/cli/runner-fight';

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
    for (const step of result.steps) { await s.leg(step.command); }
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

// The oubliette's yard is no place to talk Morrow round (the owner's playtest, 12 December, night, OR-8376): the band's
// generic parleys (inhabitants.kyr: ask them to let you by, warn them off, say you are after the same thing) had been
// offered there, and one that succeeded made Morrow tolerate the company while the ford road stayed shut "while Morrow
// holds the yard", with nothing to do. The opening says the band already spoken to (spokenTo, opening.kyr), so no
// parley is offered; the yard is the opening's own to resolve (OR-8733: talked round by the charter, outwitted into the
// toll-pit, paid, or fought), or left by the wheel-slot. Played as the gold leads, from the pit.
class Yard {
  static readonly parley = /^(talk_round|face_down|pass_off)\(/;
  static rows(s: Said): Said['offer']['primary'] { return [...s.offer.primary, ...s.offer.rest]; }
  static async reached(): Promise<Said['offer']['primary'] | undefined> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', '7', '--as', 'human/fighter/Odo',
      '--opening', 'oubliette']));
    const runner = new Runner(journey.session);
    let said = await Yard.ask(runner, '{"look":true}');
    for (let n = 0; n < 30 && said && journey.session.campaign.running; n++) {
      if (said.at === 'region__s1_oubliette_yard' && said.moment !== 'fight') { return Yard.rows(said); }
      const id = said.led?.[0] ?? Yard.rows(said)[0]?.id;
      if (!id) { return undefined; }
      said = await Yard.ask(runner, JSON.stringify({ act: id }));
      while (said?.moment === 'fight') { said = await Yard.ask(runner, '{"act":"fight:through"}'); }
    }
    return undefined;
  }
  static async ask(runner: Runner, line: string): Promise<Said | undefined> {
    const said = await runner.ask(line);
    return 'error' in said ? undefined : said;
  }
  // 19 December (OR-8733): the first fight comes sooner, the rats met below (12 to 10), and the first companion later
  // (6 to 8: Wenna is freed from below by the bar found past the rats, and the gold asks Aled along first), within the
  // owner's ten.
  static readonly kept = { fight: 10, companion: 8, open: 17 };
  static readonly promised = { fight: 5, companion: 10, open: 20 };
  static async promises(as: string): Promise<{ fight?: number; companion?: number; open?: number }> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', '7', '--as', as,
      '--opening', 'oubliette']));
    const runner = new Runner(journey.session), at: { fight?: number; companion?: number; open?: number } = {};
    let said = await Yard.ask(runner, '{"look":true}');
    const done = () => !!(at.fight && at.companion && at.open);
    for (let n = 1; n <= 40 && said && journey.session.campaign.running && !done(); n++) {
      const id = said.led?.[0] ?? Yard.rows(said)[0]?.id;
      if (!id) { break; }
      said = await Yard.ask(runner, JSON.stringify({ act: id }));
      if (said?.moment === 'fight') { at.fight ??= n; }
      while (said?.moment === 'fight') { said = await Yard.ask(runner, '{"act":"fight:through"}'); }
      if ((said?.company?.length ?? 0) > 0) { at.companion ??= n; }
      if (said && !(said.at ?? '').includes('oubliette')) { at.open ??= n; }
    }
    return at;
  }
}
describe('the oubliette\'s yard', () => {
  it('offers Morrow no generic parley, and goes on by the fight or the wheel-slot', async () => {
    const yard = await Yard.reached();
    expect(yard).toBeDefined();
    expect(yard!.filter(r => Yard.parley.test(r.does ?? r.id)).map(r => r.label)).toEqual([]);
    expect(yard!.some(r => /Morrow/.test(r.label))).toBe(true);
  }, 120_000);
});

// The constrained opening's promises measured (the owner's playtest, 12 December, night, OR-8377: "a fight within 5
// acts, a companion within 10, the open world within 20"): acts from the oubliette's first page, the gold followed, to
// the first fight, to the first companion, and out into the open country. Each held at what it is (13 December: the
// fight at 12, the companion at 6, the open world at 17), so that each only falls; the fight is not yet within its
// promise (OR-8428). Re-pinned 19 December for the knot (OR-8733): the fight at 10, the companion at 8.
describe('the oubliette\'s promises', () => {
  it('come to a fight, a companion and the open country in no more acts than kept', async () => {
    const at = await Yard.promises('human/fighter/Odo');
    console.log(`the oubliette: a fight at ${at.fight}, a companion at ${at.companion}, the open country at ${at.open}`
      + ` (promised ${Yard.promised.fight}, ${Yard.promised.companion}, ${Yard.promised.open})`);
    expect(at.fight).toBeLessThanOrEqual(Yard.kept.fight);
    expect(at.companion).toBeLessThanOrEqual(Yard.kept.companion);
    expect(at.open).toBeLessThanOrEqual(Yard.kept.open);
    const kept = [at.companion! <= Yard.promised.companion, at.open! <= Yard.promised.open];
    expect(kept).toEqual([true, true]);
  }, 120_000);
});
