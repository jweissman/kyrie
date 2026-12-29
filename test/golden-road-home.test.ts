import { beforeAll, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { Narrator } from '../src/presentation/narrator';
import { ScreenModel } from '../src/ui/screen-model';
import type { Campaign } from '../src/campaign/campaign';
import { AsMeant } from './support/as-meant';

// The road home on S3-0's two clean runs (mission-22/s3-0-run-2026-11-20.md: the warrior's drove and the mage's weir,
// their lines in mission-22/s3-0/), where the run met what the owner would: two golds at once (GR-01), a journey
// stopped short with nothing said of why (GR-02), and the aim followed led in gold on the page and not in the runner's
// account of it (GR-03). Each turn as the recording has it, by its step.
class Route {
  // after: where the world now asks more of the run than it did, the acts it asks, played after the recording's line
  // (by its number, from one), as the run's player would have played them. instead: where the protagonist now sets
  // out otherwise than the run's did, the act the run's player would have played in place of the recording's line.
  // played: where the game now plays the recording's line itself, the line kept in its place by what the act before it
  // said (a led talk asks what it is led for: the reeve's talk, led in the four, asks the sea-gate at once), or where
  // the world no longer holds what the line asked of (a thread dealt to another town), the line passed over in place.
  // asked: an act more after the line, no turn of the run's: how whoever goes along is answered, their favour asked
  // there (OR-11135), or a journey set out on again where it was broken off.
  static async played(as: string, file: string, upto: number,
    { after = {}, instead = {}, played = [], asked = {} }: { after?: Record<number, string[]>;
      instead?: Record<number, string>; played?: number[]; asked?: Record<number, string[]> } = {}):
    Promise<{ at: Said[]; c: Campaign }> {
    const lines = readFileSync(`doc/architecture/mission-22/s3-0/${file}`, 'utf8').split('\n').filter(Boolean)
      .slice(0, upto)
      .flatMap((line, i) => [played.includes(i + 1) ? '' : instead[i + 1] ?? line,
        ...(asked[i + 1] ?? []).map(a => `+${a}`), ...after[i + 1] ?? []]);
    const { journey } = await PlayTool.start(PlayTool.parse(['--earned', '--world', 'iscoed', '--as', as]));
    const r = new Runner(journey.session), at: Said[] = [];
    for (const line of lines) {
      if (!line) { at.push(at[at.length - 1]!); continue; }
      if (line.startsWith('+')) {
        const answer = await r.ask(JSON.stringify({ act: line.slice(1) }));
        if ('error' in answer) { throw new Error(`${line}: ${answer.error}`); }
        continue;
      }
      const blow = line.includes('"fight:');
      // The recording's fights as the dice now fall (OR-6302: a fight's draws keyed by who draws them): a blow the
      // fight is over before is passed over; a companion whose turn comes first plays it as the rules would, and the
      // blow is struck on the protagonist's; a fight still on at a line that is no blow is pressed through.
      if (blow && r.said().moment !== 'fight') { at.push(at[at.length - 1] ?? r.said()); continue; }
      if (!blow && r.said().moment === 'fight') { await r.ask(JSON.stringify({ act: 'fight:through' })); }
      let s = await AsMeant.ask(r, line);
      for (let n = 0; blow && 'error' in s && / acts? now\)/.test(s.error) && n < 6; n++) {
        await r.ask(JSON.stringify({ act: 'fight:auto' }));
        s = r.said().moment === 'fight' ? await AsMeant.ask(r, line) : r.said();
      }
      if ('error' in s) { s = await Route.answer(r, line, at) ?? s; }
      if ('error' in s) { throw new Error(`${line}: ${s.error}`); }
      at.push(s);
    }
    return { at, c: journey.session.campaign };
  }
  // A line the recording took that a warning now holds (OR-163: under a warning only its answers are offered): the
  // warning answered as the engine's rows offer it. Going on elsewhere is leaving by the way the company came, and
  // then the line (the mage's drain, the centipede warning her off); anything else is standing its ground, which lets
  // what warns come on, as the line had (the warrior's search of the gate-well, the conger coming at the search).
  static async answer(r: Runner, line: string, at: Said[]): Promise<Said | undefined> {
    const s = r.said(), rows = [...s.offer.primary, ...s.offer.rest].flatMap(o => [o, ...o.opens ?? []]);
    const stand = rows.find(o => o.label === 'Stand your ground');
    if (!stand) { return undefined; }
    // Where it was before, not a turn of a fight (which stands nowhere: the buck fought on past the recording's blows).
    const before = [...at].reverse().find(x => x.at && x.at !== s.at)?.at;
    const back = rows.find(o => /^go\(/.test(o.does ?? o.id) && !!before && (o.does ?? o.id).endsWith(`,${before})`));
    const done = (x: Said | { error: string }) => ('error' in x ? undefined : x);
    if (line.includes('travel:') && back) {
      return done(await r.ask(JSON.stringify({ act: back.id }))) && done(await AsMeant.ask(r, line));
    }
    return done(await r.ask(JSON.stringify({ act: stand.id })));
  }
  // What the page draws in gold toward the aim followed: the glance's acts drawn for it.
  static gold(c: Campaign): string[] {
    const g = Narrator.leaf(c, ScreenModel.build(c)).glance!;
    return g.acts.filter(a => a.facets?.includes('aimed') && ['named', 'toward', 'advance'].includes(a.why))
      .map(a => a.choice);
  }
}
describe('the road home, on the warrior\'s route', () => {
  let at: Said[] = [];
  // The journey home from the sea-bank (line 50) had gone past Gatesend's green, where the town was out thanking the
  // company, to the bridge over the Whitewater, where the company was weary. It stops at the green now, for the paper
  // the reeve's levy sit under, a sign newly there of people the company can speak with (ArrivalAttention's sign; the
  // old glance led them for the place's life alone, OR-748); the company sets out home again from there, as the run
  // had (the same line again), and comes to the bridge weary as before. The reeve's talk is led in the four now (her
  // telling is marked, the owner's ruling of 1 December), and a led talk asks what it is led for: line 31's sea-gate
  // question is asked by line 30's talk.
  beforeAll(async () => {
    ({ at } = await Route.played('human/warrior/Wenna', 'warrior-lines.txt', 52,
      // The footpads stand on the roads they go over since 29 December (OR-12097, DR-510): the leg to Gatesend stops
      // before them at the Whitewater's bridge, and the company does as the page leads, and sets out again.
      { asked: { 23: ['regionfavourroad__walk_in_front_of_asker_to_meet_the_white_horse'],
        36: ['region__wr173r/0:Attack', 'fight:through', 'travel:region__s4'] },
        after: { 50: [JSON.stringify({ act: 'travel:region__s1' })] }, played: [31],
        // The road out is a minute longer through the market street now (into Holgar's, and out of the chandlery to
        // the reeve: ways follow topology, OR-8098, OR-8151), so the company goes weary a leg sooner, short of the
        // Wolds, which are no way on from there: the evening is watched out where it stops, until a pedlar comes by at
        // ten, and the night is camped there, in place of the record's way to the Wolds and its camp there (lines 34
        // and 35). (It had slept twice, the pedlar's greeting breaking the first; a greeting wakes no one now,
        // OR-12523.) It comes to Gatesend in the night as the record did, and home weary at Reedbridge as before.
        instead: { 34: JSON.stringify({ act: 'wait_watch' }), 35: JSON.stringify({ act: 'camp(region__t174)' }) } }));
  }, 180000);
  it('leads out of the Wardens\' gatehouse toward the reeve, and to her at the landing', () => {
    // Step 48, the claim followed in the gatehouse: the way out toward her, gold on the page, is led; as far as one
    // walk over the town's ground they have been goes since OR-11102 (AimStride): to Gatesend's green. (While the
    // road's favour was a man with an adze to beat, what he was worth made the gate wound shut the warrior's second
    // level, and the brothers' guest-hall was led to first, OR-11141. The country draws the white horse now, no fight.)
    // Since 28 December (DR-510) the gold is first to the guest-hall, twelve minutes off, for a bed: Carlin is at
    // five of eight, and nobody sets out half mended from a town with a bed (OR-13283). Led as it is gold, and why.
    expect([at[47]!.at, at[47]!.led]).toEqual(['gate__gatehouse', ['travel:region__s4_taproom']]);
    expect(at[47]!.going).toMatchObject({ kind: 'gilded', act: 'travel:region__s4_taproom' });
    expect(at[47]!.need?.join(' ')).toContain('Carlin is hurt');
    // Step 52, come to the landing (one later for the stop at Gatesend): the claim itself, said to the reeve.
    expect([at[52]!.at, at[52]!.led]).toEqual(['region__s1_green', ['gate__claim_whole']]);
    // And says no need of another aim's there: the corn-store's padlock is nothing to the claim (GR-11).
    expect(at[52]!.scene.lines.join(' ')).not.toContain('Pick the corn-store padlock');
  });
  it('says why the journey home stopped short', () => {
    expect([at[49]!.at, at[50]!.at]).toEqual(['region__s4_green', 'region__s5_s2_way']);
    expect(at[50]!.scene.lines.join(' ')).toContain('You stopped short of Porthalen. You are weary.');
  });
  // What a place passed on the way said is said with where (GR-07), not as if where the company stopped. Gatesend's
  // thanks, which had been said so as the company passed its green, are said at the green itself now that the journey
  // stops there, as its own. The pedlar once met on the woodland south of Reedbridge on the last leg home is met by
  // the rover's fortune for that stretch and day now (OR-1345), which that day does not bring; the last leg passes
  // nothing that speaks, and nothing is said at the landing as if passed (test/small/travel-passed holds GR-07's
  // telling with its place). The landing's own talk of the gate that the company mended is its own.
  it('tells what a place passed on the way said with that place', () => {
    const thanks = (i: number) => at[i]!.scene.lines.filter(l => /Doors are open all along the lane\./.test(l));
    expect([thanks(49), thanks(50), thanks(52)])
      .toEqual([[expect.stringMatching(/^Doors are open all along the lane\. Someone has chalked/)], [], []]);
    const own = 'At the well they are talking of the sea-gate';
    expect(at[52]!.scene.lines.filter(l => /^At [^:]+: /.test(l) && !l.startsWith(own))).toEqual([]);
  });
});
describe('the road home, on the mage\'s route', () => {
  let at: Said[] = [], c: Campaign;
  // Ilse is a diviner, her first-level spells drawn by her own seed, each spell ranked by its own hash
  // (SpellSelection.ranked). Her one pick of divination was Second Sight until Comprehend Languages came into the
  // catalog (b40e30950, OR-1099), the other spell of the school, which wins that draw; every other spell she knows is
  // as it was. Her step 33 prepares Siphon Life in place of her divination, which is Comprehend Languages now.
  // Light lasts ten minutes at first level. Her candle covers the twenty-minute search.
  const candle = 'light_item(region__party_1__candle)';
  const prepared = 'prepare_spell(region__member_party_1,siphon_life,comprehend_languages,circle_1)';
  // Her step 29 asked the merchant of Gatesend's thread, the coin on the cord; the country's threads are dealt to
  // its towns by their ids now (OR-10361), and Gatesend's is the levy, the innkeeper's to tell: the merchant has no
  // coin to ask of, so the line is passed over, kept in its place, and the talk goes on to the store as before.
  // The favour asked indoors is the warm egg now, set down for its mother at once; half an hour is waited after it,
  // which the bite the country drew before took to cut out (OR-11135), so that the road home breaks where it did. The
  // store is not searched for it (line 32), its trap standing open before that: or weariness would stop them a hex
  // short of Porthalen's own road.
  beforeAll(async () => {
    ({ at, c } = await Route.played('elf/mage/Ilse/scholar', 'mage-lines.txt', 51,
      { asked: { 23: ['regionfavourindoors__have_asker_set_the_egg_down_for_its_mother', 'company/0:Wait a while'] },
        instead: { 8: JSON.stringify({ act: candle }), 33: JSON.stringify({ act: prepared }) }, played: [29, 32] }));
  }, 180000);
  it('says why the journey home stopped short', () => {
    expect(at[49]!.at).toBe('region__s5_s2_way');
    expect(at[49]!.scene.lines.join(' ')).toContain('You stopped short of Porthalen. Night has come on.');
  });
  it('has one gold on the road beside Porthalen: the landing, not a journey to the country it is in', () => {
    expect(at[50]!.at).toBe('region__s1_s5_way');
    expect(Route.gold(c)).toEqual(['exit:region__s1_green']);
    // Led across into the next hex, it opens the map at the landing, every client alike (the owner's ruling, MT-18).
    expect(at[50]!.led).toEqual(['view:map:region__s1_green']);
  });
});
