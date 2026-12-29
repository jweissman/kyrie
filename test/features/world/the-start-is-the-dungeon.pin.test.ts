import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { Runner } from '../../../src/cli/runner';
import { HonestPlayer } from '../../support/honest-player';
import { ReferenceSettlement } from '../../../src/world/reference-settlement';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The start is the dungeon (the owner, 26
// November: "I still feel like we're being sent on random pointless fetchquests that don't have meaningful combat or
// resistance; that the world is still too full (ideally in the starting area, I'd like the First Town and the Big
// Dungeon and not much else around at all; at least one companion in the Dungeon)"; register OR-1074, OR-1075). A new
// life come over the hills to the reference game's first settlement, a tiny village since 28 December (DR-510),
// following only the page's gold: called over from the church door as it comes, it is told of the crypt, takes on
// whoever on the green would go down with it, and within ten acts is in a fight under the church, over the way to the
// founder's vault; past that, the vault's broken wall opens on the deep, with someone on the ledge who would come down
// with the company for a fee, and below, the barrow's rooms. Nowhere but the village and the deep place under it is
// gone to. (Until then: the work asked after at the inn, the old woods, the stones in them and the way down between
// those, and the first fight past the ledge.)
type Row = { id: string; label: string; opens?: Row[] };
const flat = (rs: Row[]): Row[] => rs.flatMap(x => [x, ...flat(x.opens ?? [])]);
describe('World › The start is the dungeon', () => {
  it('leads a new life from the green to the crypt under the church and down into resistance, and nowhere else', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none', '--origin', 'wanderer']));
    const s = journey.session, c = s.campaign, h = new HonestPlayer(s), r = new Runner(s);
    const been = new Set<string>();
    // Poor to start (OR-1081): the purse does not buy the store's gear and the ledge's hire together.
    const purse = r.said('look').purse?.coin ?? 0;
    const store = ReferenceSettlement.provisions.concat(ReferenceSettlement.arms).reduce((t, [, fee]) => t + fee, 0);
    expect(purse).toBeLessThan(store / 4);
    let ledge: Row[] = [], waited: string | undefined, dark: Row[] = [];
    let fought: { act: number; at: string; party: number } | undefined;
    const shown = (): Row[] => {
      const { primary, rest, lenses } = r.said('look').offer;
      return flat([...primary, ...rest, ...Object.values(lenses ?? {}).flat()] as Row[]);
    };
    for (let i = 0; i < 70 && c.running && ![...been].some(p => p.startsWith('region__s1_ud_')); i++) {
      const at = c.world.one('at', 'party') ?? '';
      been.add(at);
      if (at === 'region__s1_crypt' && !dark.length) { dark = shown(); }
      if (at === 'region__s1_ud' && !ledge.length) {
        ledge = shown();
        waited = c.world.one('at', 'region__s1_ud_waiting');
      }
      if (!await h.step()) { break; }
      if (!fought && c.history.some(e => e.combat.some(x => x.type === 'initiative'))) {
        fought = { act: i + 1, at, party: c.readout.partyIds.length };
      }
    }
    // The village, and the deep place under it: nothing else in the country.
    expect([...been].filter(p => !/^region__s1_(approach|green|taproom|shop|shrine|smithy|crypt|wood|ud)/.test(p)))
      .toEqual([]);
    expect(been.has('region__s1_green') && been.has('region__s1_crypt_vault')).toBe(true);
    expect([...been].some(p => p.startsWith('region__s1_ud_'))).toBe(true);
    // Resistance, and soon: among the bones under the church, with somebody of the village beside them.
    expect(fought).toMatchObject({ at: 'region__s1_crypt_bones', party: 2 });
    expect(fought!.act).toBeLessThanOrEqual(10);
    // Someone on the ledge, inside, to take on for a fee, and talked to there (as the company comes to it: taken on, he
    // is of the company), whatever they are called before there is a light to see them by (Strangers).
    const waiting = c.module.entities.find(e => e.id === 'region__s1_ud_waiting')!;
    expect(waited).toBe('region__s1_ud');
    expect(c.world.number({ kind: 'call', name: 'hire', args: [waiting.id] })).toBeGreaterThan(0);
    expect(ledge.some(l => l.id === `${waiting.id}#talk`)).toBe(true);
    // And of the lights carried, the brightest is led with, where it is first dark.
    expect(dark.find(l => l.id.startsWith('light:'))?.label).toBe('Light a torch');
  });
});
