import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { Runner } from '../../../src/cli/runner';
import { HonestPlayer } from '../../support/honest-player';
import { ReferenceSettlement } from '../../../src/world/reference-settlement';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The start is the dungeon (the owner, 26
// November: "I still feel like we're being sent on random pointless fetchquests that don't have meaningful combat or
// resistance; that the world is still too full (ideally in the starting area, I'd like the First Town and the Big
// Dungeon and not much else around at all; at least one companion in the Dungeon)"; register OR-1074, OR-1075). A new
// life come over the hills to the reference game's town, following only the page's gold: work is asked after at the
// house of the one who buys what the woods give, and it is the woods; told where the stones are, the way there is gold
// from the town, and the way down between them is in plain sight once the company stands there (OR-1501); it is taken,
// with someone on the ledge who would come down with the company for a fee, and below, a fight. Nowhere but the town,
// its woods and the deep place under them is gone to. The shrine is not on the way: the walk had come by it only
// because the stones' fact told no way to them, and a night was slept there between (OR-1972). Re-pinned 28 December:
// whoever waits on the ledge had been read there still at the walk's end; one alone is now led to ask them along before
// going in (OR-11102), so they are read where the company met them, and are taken on.
type Row = { label: string; opens?: Row[] };
const flat = (rs: Row[]): Row[] => rs.flatMap(x => [x, ...flat(x.opens ?? [])]);
describe('World › The start is the dungeon', () => {
  it('leads a new life from the town to the stones and down into resistance, and nowhere else', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none', '--origin', 'wanderer']));
    const s = journey.session, c = s.campaign, h = new HonestPlayer(s), r = new Runner(s);
    const been = new Set<string>();
    // Poor to start (OR-1081): the purse does not buy the store's gear and the ledge's hire together.
    const purse = r.said('look').purse?.coin ?? 0;
    const store = ReferenceSettlement.provisions.concat(ReferenceSettlement.arms).reduce((t, [, fee]) => t + fee, 0);
    expect(purse).toBeLessThan(store / 4);
    const waiting = c.module.entities.find(e => e.id === 'region__s1_ud_waiting')!;
    let fights = 0, ledge: string[] = [], stood: string | undefined;
    for (let i = 0; i < 70 && c.running && fights === 0; i++) {
      const at = c.world.one('at', 'party') ?? '';
      been.add(at);
      if (at === 'region__s1_ud' && !ledge.length) {
        stood = c.world.one('at', waiting.id);
        const said = r.said('look');
        const offered = [...said.offer.primary, ...said.offer.rest, ...Object.values(said.offer.lenses ?? {}).flat()];
        ledge = flat(offered as Row[]).map(x => x.label);
      }
      if (!await h.step()) { break; }
      fights = c.history.filter(e => e.combat.some(x => x.type === 'initiative')).length;
    }
    // The town's three, its woods, and the deep place under them: nothing else in the country.
    expect([...been].filter(p => !/^region__s1_(approach|green|taproom|shop|shrine|wood|ud)/.test(p))).toEqual([]);
    expect(been.has('region__s1_taproom') && been.has('region__s1_wood_stones')).toBe(true);
    expect([...been].some(p => p.startsWith('region__s1_ud_'))).toBe(true);
    // Someone on the ledge, inside, to take on for a fee, and talked to there.
    expect(stood).toBe('region__s1_ud');
    expect(c.world.number({ kind: 'call', name: 'hire', args: [waiting.id] })).toBeGreaterThan(0);
    expect(ledge.some(l => l.includes(waiting.name.split(', ')[0]!))).toBe(true);
    // And taken on, before the first way in.
    const did = c.history.map(e => e.action);
    const asked = did.findIndex(a => a.startsWith('recruit(') && a.includes(waiting.id));
    expect(asked).toBeGreaterThan(-1);
    expect(asked).toBeLessThan(did.findIndex(a => /^go\(party,region__s1_ud_in,/.test(a)));
    expect(fights).toBeGreaterThan(0);
  });
});
