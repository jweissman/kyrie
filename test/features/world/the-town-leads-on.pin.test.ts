import { beforeAll, describe, expect, it } from 'bun:test';
import { TownLeadWalk } from '../../support/town-lead-walk';
import type { TwoExpeditions } from '../../support/two-expeditions';
import { AimMet } from '../../../src/presentation/aim-met';
import { AimSaid } from '../../../src/presentation/aim-said';
import { Typography } from '../../../src/presentation/typography';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The town leads on: each adventure integrated
// on 1, 2, 25 and 26 December (integrate3-1201, integrate4-1201, beyond2-1201, integrate-1202, leftoff-1225,
// longline-1225, gaddow-1226, adventures-1226) reached from the first town by its lead, as the Lull is by the first
// (the-town-leads-out). The reference life on s0 down under the stones and back to the board, kept once; for each
// province, the sign seen on the green, asked of the one it is asked of, and the aim followed by its gold alone to the
// province's way in, where the province is installed (TownLeadWalk: the ways in the town gives before its own are
// marked been). Then, of every province the town gives a lead to, the gold read at every act taken in it (GoldPath,
// OR-5903): each walked once in the file, for its own case or for the last two (until 30 December the census walked
// twenty-five of them again, in a file of its own: OR-13824). A whole drawn life and a trip down, then some sixty walks
// across the country: CI's suite and the night's, never the push lane's ten seconds.
const reached: Record<string, [RegExp, RegExp, string]> = {
  dryfleet: [/bucket of grey mud/, /[‘']Landfall mud,[’'] says/,
    'Take the east track from the edge of the old woods toward the Seaward Flat.'],
  rejoinder: [/twist of grey wool/, /[‘']Rejoinder wool,[’'] says/,
    'Take the west track from the edge of the old woods toward the Reply country.'],
  stillhours: [/seedlings in a bread-crock/, /[‘']Sellow seedlings,[’'] says/,
    'Take the south track from the old ride toward Haywad on the Sellow.'],
  winnard: [/pale pearls off a tray/, /[‘']Winnard pearls,[’'] says/,
    'Take the south track from the old ride toward the Hexam Slakes.'],
  latethunder: [/plugs of tallow-coloured wax/, /[‘']Hush-wax,[’'] says/,
    'Take the north track from the edge of the old woods toward the Brattle Cleugh.'],
  ridgerace: [/THE RIDGE RACE AT THACKROW/, /[‘']Thackrow,[’'] says/,
    'Take the south track from the edge of the old woods toward Thackrow.'],
  lowlight: [/THE SALT WIFE, A MASQUE/, /[‘']From Samphire Stair, south on the coast,[’'] says/,
    'Take the south track from the old ride toward the Pellmouth country.'],
  glassfall: [/bolts of quilted felt/, /[‘']Cullet felt,[’'] says/,
    'Take the east track from the edge of the old woods toward the Lee of the Strewn.'],
  haywad: [/combs cut from grey baleen/, /[‘']Stranding baleen,[’'] says/,
    'Take the north track from the edge of the old woods toward Skelder Moor.'],
  candlewing: [/CANDLE-GOLD, FROM WENNOCK/, /[‘']Candle-gold,[’'] says/,
    'Take the west track from the old ride toward the Candlewood.'],
  whaleface: [/OSTREL MOONLIGHT, UNSOLD/, /[‘']Ostrel moonlight,[’'] says/,
    'Take the east track from the old ride toward Ostrel Mere.'],
  skirl: [/IF THE SPAN HOLDS/, /[‘']Gorsedown perry,[’'] says/,
    'Take the south track from the edge of the old woods toward the Skirl.'],
  leftoff: [/HETTIE cut in the knot/, /[‘']Aberdoon spoons,[’'] says/,
    'Take the west track from the edge of the old woods toward the Doon commote.'],
  longline: [/one stitch in it is crooked/, /[‘']Pennow kites, from Skelling Head,[’'] says/,
    'Take the north track from the edge of the old woods toward the Skelling Shore.'],
  gaddow: [/THE ORCHARD AT GADDOW STEPS/, /[‘']From Gaddow Steps,[’'] says/,
    'Take the south track from the edge of the old woods toward the Gaddow cut.'],
  drumble: [/A MOVE IS WANTED AT DRUMBLE/, /[‘']That is the Drumble game,[’'] says/,
    'Take the north track from the edge of the old woods toward the Drumble country.'],
  crowle: [/THIRTY GOLD FOR THE EGG OF CROWLE/, /[‘']Crowle eggs,[’'] says/,
    'Take the west track from the edge of the old woods toward the Crowle country.'],
  bounds: [/A STRANGER IS WANTED AT FENDLEY/, /[‘']Fendley walks its bounds against Warsh,[’'] says/,
    'Take the east track from the edge of the old woods toward the Fendley marches.'],
  strawking: [/A KING IS WANTED AT NANTHAVER/, /[‘']That is Nanthaver, in the south hills,[’'] says/,
    'Take the south track from the edge of the old woods toward the Nanthaver country.'],
  soulby: [/ALL DISTANCES FROM KETTERICK THORN/, /[‘']Ketterick Law, at Soulby, in the north hills,[’'] says/,
    'Take the north track from the edge of the old woods toward the Soulby dale.'],
  bearsrind: [/THE BEST IS ALL EATEN/, /[‘']From Quarn, in the west hills,[’'] says/,
    'Take the west track from the edge of the old woods toward the Quarn Edge.'],
  lastnote: [/WILL HE RUN\?/, /[‘']He means Fettle, Maud Ellerby[’']s dog, in the dale east of here,[’'] says/,
    'Take the east track from the edge of the old woods toward the Harrowgill dale.'],
  lotforty: [/IS IT THE CAT\?/, /[‘']Pelle, down the south lanes,[’'] says/,
    'Take the south track from the edge of the old woods toward the Pelle lanes.'],
  smoor: [/SMOOR, says the barrow/, /[‘']Under the crag, west of here,[’'] says/,
    'Take the west track from the edge of the old woods toward the Smoor country.'],
  kettlewarm: [/FOR THE BRAZIER/, /[‘']She was a dragon, over the fell at Kettlewarm,[’'] says/,
    'Take the north track from the edge of the old woods toward the Kettlewarm dale.'],
};
let home: TwoExpeditions;
// How the walk to each province went, for the last two cases: where it came, and the gold that went nowhere. The life
// itself is its own case's, and let go with it.
const gone = new Map<string, { at?: string; breaches: string[]; judged: number }>();
const walk = async (country: string) => {
  gone.set(country, { breaches: [], judged: 0 });
  const r = await TownLeadWalk.walk(home, country);
  gone.set(country, { at: r.at, breaches: [...r.w.path.breaches], judged: r.w.path.judged });
  return r;
};
beforeAll(async () => { home = await TownLeadWalk.home(); }, 600000);
describe('World › The town leads on', () => {
  // A literal table, so that the feature file's names are read without running the spec (haystack).
  const leads = async (country: keyof typeof reached) => {
    const [seen, told, aim] = reached[country]!;
    const r = await walk(country);
    expect(r.seen).toMatch(seen);
    expect(r.told).toMatch(told);
    expect(r.aim).toBe(aim);
    expect(r.at).toBe(`region__way_${country}`);
    expect(r.w.campaign.installed).toContain(`p${country}`);
    // The gold went on at every act taken in it (GoldPath, OR-5903).
    expect([...home.path.breaches, ...r.w.path.breaches]).toEqual([]);
    // Nor does it end on the bare track (OR-11209): the aim met by arriving is said to be met, with the one it leads
    // on into, whose gold goes on, act by act, to the first of the country's people.
    // By its first clause, the whole of it the aside's (AimMet); and which was met is named, where its words begin
    // with something to do (OR-14218).
    const on = Typography.curl(AimMet.lines({ met: { on: AimSaid.told(r.w.s.aim!) } })[0]!.text);
    expect(r.w.steps.at(-1)!.told.join(' ')).toMatch(/Your aim (to .+ )?is met\./);
    expect(r.w.steps.at(-1)!.told.join(' ')).toContain(on.replace('Your aim is met.', 'is met.'));
    const folk = () => r.w.world.related('at').some(a => a.args[1] === r.w.at() && a.args[0]!.startsWith(`p${country}__`)
      && r.w.campaign.module.actions.some(o => o.speaker === a.args[0]));
    for (let i = 0; i < 6 && !folk(); i++) {
      const gold = r.w.rows().find(x => x.aspects.includes('undertaking'));
      expect(gold, `${r.w.at()}: ${r.w.s.aim}: ${r.w.rows().map(x => x.label).join(' | ')}`).toBeDefined();
      await r.w.say(gold!.id, gold!.label);
    }
    expect([r.w.at()!.startsWith(`p${country}__`), folk()]).toEqual([true, true]);
  };
  it.each([["dryfleet"], ["rejoinder"], ["stillhours"], ["winnard"], ["latethunder"], ["ridgerace"],
    ["lowlight"], ["glassfall"], ["haywad"], ["candlewing"], ["whaleface"],
    ["skirl"], ["leftoff"], ["longline"], ["gaddow"], ["drumble"],
    ["crowle"], ["bounds"], ["strawking"], ["soulby"], ["bearsrind"], ["lastnote"], ["lotforty"], ["smoor"],
    ["kettlewarm"]] as const)(
    'leads a life from the first town into %s by its sign on the green', country => leads(country), 600000);
});

// The gold followed, census (OR-5903; GoldPath). At every act taken in gold, the gold goes on: never to a turn with
// nothing in gold and nothing said of what stands (a map opened that marks nothing: the deserters' bar on the road to
// Thackrow), never round the same act a third time, never into a fight the company is wiped in. Held at zero: none
// known since gold2-1202 mended OR-6020, and OR-6001 with it.
describe('the gold followed from the first town into every province', () => {
  let order: string[] = [];
  beforeAll(async () => {
    order = await TownLeadWalk.order();
    // One that nothing leads on from is left with nowhere come to, and is said below.
    for (const country of order.filter(c => !gone.has(c))) { await walk(country).catch(() => undefined); }
  }, 900000);
  it('goes on at every act taken in gold', () => {
    const at = (who: string, breaches: string[]) => breaches.map(b => `${who}: ${b}`);
    expect([...at('home', home.path.breaches), ...order.flatMap(c => at(c, gone.get(c)!.breaches))]).toEqual([]);
  });
  it('judged the gold on every walk, and on the way home', () => {
    expect(home.path.judged).toBeGreaterThan(0);
    expect(order.filter(c => !gone.get(c)!.judged)).toEqual([]);
  });
  it('leaves no life short of its way in', () => {
    expect(order.length).toBeGreaterThan(40);
    expect(order.filter(c => gone.get(c)!.at !== `region__way_${c}`)
      .map(c => `${c}: come to ${gone.get(c)!.at ?? 'nothing led on'}`)).toEqual([]);
  });
});
