import { beforeAll, describe, expect, it } from 'bun:test';
import { TownLeadWalk } from '../../support/town-lead-walk';
import type { TwoExpeditions } from '../../support/two-expeditions';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The town leads on: each adventure integrated
// on 1 and 2 December (integrate3-1201, integrate4-1201, beyond2-1201, integrate-1202) reached from the first town by
// its lead, as the Lull is by the first (test/features/world/the-town-leads-out). The reference life on s0 down under
// the stones and back to the board, kept once; for each province, the sign seen on the green, asked of the one it is
// asked of, and the aim followed by its gold alone to the province's way in, where the province is installed
// (TownLeadWalk: the ways in the town gives before its own are marked been). A whole drawn life and a trip down, then
// a walk across the country for each: CI's suite and the night's, never the push lane's ten seconds.
const reached: Record<string, [RegExp, RegExp, string]> = {
  dryfleet: [/bucket of grey mud/, /[‘']Landfall mud,[’'] says/, 'Go east to Landfall, where the sea went out.'],
  rejoinder: [/twist of grey wool/, /[‘']Rejoinder wool,[’'] says/, 'Go west to Rejoinder, on the Reply.'],
  stillhours: [/seedlings in a bread-crock/, /[‘']Sellow seedlings,[’'] says/,
    'Go south to Haywad, on the edge of the Sellow Wood.'],
  winnard: [/pale pearls off a tray/, /[‘']Winnard pearls,[’'] says/, 'Go south to Ebbscar, for the fair on Old Winnard.'],
  latethunder: [/plugs of tallow-coloured wax/, /[‘']Hush-wax,[’'] says/,
    'Go north to Brattle, where the thunder is late.'],
  ridgerace: [/THE RIDGE RACE AT THACKROW/, /[‘']Thackrow,[’'] says/, 'Go south to Thackrow, for the Ridge Race.'],
  lowlight: [/THE SALT WIFE, A MASQUE/, /[‘']From Samphire Stair, south on the coast,[’'] says/,
    'Go south to Samphire Stair, for the Long Ebb.'],
  glassfall: [/bolts of quilted felt/, /[‘']Cullet felt,[’'] says/, 'Go to Cullet, for the Night of the Glassfall.'],
  haywad: [/combs cut from grey baleen/, /[‘']Stranding baleen,[’'] says/,
    'Go to Stranding, on Skelder Moor, where the whale lies.'],
  candlewing: [/CANDLE-GOLD, FROM WENNOCK/, /[‘']Candle-gold,[’'] says/,
    'Go west to Wennock, in the Candlewood, before the moths rise.'],
  whaleface: [/OSTREL MOONLIGHT, UNSOLD/, /[‘']Ostrel moonlight,[’'] says/, 'Go east to Ostrel, on the mere, where the whale hangs.'],
  skirl: [/IF THE SPAN HOLDS/, /[‘']Gorsedown perry,[’'] says/, 'Go south to Gorsedown, on the lip of the Skirl.'],
};
describe('World › The town leads on', () => {
  let home: TwoExpeditions;
  beforeAll(async () => { home = await TownLeadWalk.home(); }, 600000);
  // A literal table, so that the feature file's names are read without running the spec (haystack).
  const leads = async (country: keyof typeof reached) => {
    const [seen, told, aim] = reached[country]!;
    const r = await TownLeadWalk.walk(home, country);
    expect(r.seen).toMatch(seen);
    expect(r.told).toMatch(told);
    expect(r.aim).toBe(aim);
    expect(r.at).toBe(`region__gate_${country}`);
    expect(r.w.campaign.installed).toContain(`p${country}`);
    // The gold went on at every act taken in it (GoldPath, OR-5903).
    expect([...home.path.breaches, ...r.w.path.breaches]).toEqual([]);
  };
  it.each([["dryfleet"], ["rejoinder"], ["stillhours"], ["winnard"], ["latethunder"], ["ridgerace"],
    ["lowlight"], ["glassfall"], ["haywad"], ["candlewing"], ["whaleface"],
    ["skirl"]] as const)(
    'leads a life from the first town into %s by its sign on the green', country => leads(country), 600000);
});
