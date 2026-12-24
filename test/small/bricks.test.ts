import { describe, expect, it } from 'bun:test';
import { readdirSync } from 'node:fs';
import { SceneSockets } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Bricks } from '../../src/campaign/bricks';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { StagedSituations } from '../../src/campaign/staged-situations';

// A brick (OR-11110; DR-396): a situation of the library written as a script, whose front matter says its order, its
// stakes and its sockets. One is staged by name, or by asking for any that fits; a socket for a brick of a lower order
// is filled from the one table, by the identity of what it stands on. Played on the kernel, in a hut and on a road.
type Rows = Record<string, { discriminator: string; groups: Record<string, (string | object)[]> }>;
class Hut {
  static readonly source = NodeBundleSource.shared;
  static start(stage: string, at: { base?: OverlayBundleSource; seed?: string } = {}): Promise<Tiny> {
    return Tiny.start(`Place hut "the hut" is room at 1, 0 outdoors.
  Place road "the road" is room at 0, 0 outdoors.
  Passage road_way "the road" is path between hut and road taking 5 minutes.
  Person nell "Nell Rook" at hut { Role "a tinker". Peaceable. Pronouns she. }
  Person abel "Abel Moss" at road { Role "a chandler". Peaceable. Pronouns he. }
  Company party "You" of 1 at hut.
  Initially Set quantity(party, gold) to 5.
  ${stage}`, { horizon: [], seed: at.seed ?? 'brick', ...at.base ? { base: at.base } : {} });
  }
  // The false tokens, named; and any situation about a livelihood.
  static named(): Promise<Tiny> {
    return this.start('Stage tokens "the false tokens" of false-tokens at hut { keeper bound to nell. near bound to abel. }');
  }
  static any(at: { base?: OverlayBundleSource; seed?: string; on?: string } = {}): Promise<Tiny> {
    const on = at.on ? ` on ${at.on}` : '';
    return this.start(`Stage trouble "a trouble at the hut" of any situation about livelihood${on} at hut {
    keeper bound to nell.
  }`, at);
  }
  static async refused(stage: string, base?: OverlayBundleSource): Promise<string> {
    return this.start(stage, base ? { base } : {}).then(() => 'loaded', (e: Error) => e.message);
  }
  static async rows(): Promise<Rows> {
    return JSON.parse(await this.source.read(this.source.resolve(Bricks.table))) as Rows;
  }
  // The library with a row more in its table, and any scripts laid over it.
  static async with(row: object | string, scripts: Record<string, string> = {}): Promise<OverlayBundleSource> {
    const rows = await this.rows();
    rows.situation!.groups.livelihood!.push(row);
    return new OverlayBundleSource(this.source, { [Bricks.table]: JSON.stringify(rows), ...Object.fromEntries(
      Object.entries(scripts).map(([id, text]) => [StagedSituations.script(id), text])) });
  }
  static script(id: string): Promise<string> {
    return this.source.read(this.source.resolve(StagedSituations.script(id)));
  }
  // The bricks a world was given, by its installations.
  static given(t: Tiny): string {
    const world = t.world, held = (id: string) => world.module.entities.some(e => e.id === id);
    return held('ttrouble__dish_told') ? 'toll-dish' : held('ttrouble__tokens_told') ? 'false-tokens' : 'another';
  }
}
const lines = (text: string, at: number) => text.split('\n')[at - 1]!;

describe('a brick', () => {
  it('staged by name is played to one of its ends, which the place and the town keep', async () => {
    const t = await Hut.named();
    expect(t.journey.offers('Tell the market\'s man')).toBe(false);
    await t.play('Ask Nell Rook what the market\'s man wants', 'Tell the market\'s man that Nell Rook casts them');
    expect(t.journey.latest).toContain('ten coins');
    expect(t.journey.seen()).toContain('a seal on it in red wax');
    // He is gone, and the talk with him, in the act that sent him in.
    expect([t.journey.offers('Talk to the market'), t.journey.offers('Take your leave of the market')]).toEqual([false, false]);
    await t.play('To the road', 'Tell Abel Moss that Nell Rook\'s lead-pot is shut');
    expect(t.journey.latest).toContain('six coins');
  }, 10000);

  it('has its socket filled by a complication, which ends it another way and leaves its own mark', async () => {
    const t = await Hut.named();
    expect(t.journey.seen()).toContain('A red scarf hangs on a nail');
    await t.play('Show the market\'s man the scarf on the nail');
    expect(t.journey.latest).toContain('Tell her I never came');
    expect(t.journey.seen()).toContain('Two red scarves');
    // The situation is over by it: he is gone, and the farms keep their stalls.
    expect(t.journey.seen()).toContain('Lead tokens hang by the door');
    expect(t.journey.offers('Talk to the market')).toBe(false);
    await t.play('To the road', 'Tell Abel Moss the market\'s man found nobody');
    const paid = await Hut.named();
    await paid.play('Ask the market\'s man for five coins');
    expect(paid.journey.seen()).toContain('the ash smells of wool');
  }, 10000);

  it('is asked for by its order and stakes, and drawn by the staging\'s identity: a row added moves only what it wins',
    async () => {
      const seeds = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], other = (await Hut.script('toll-dish'))
        .replaceAll('dish_told', 'pan_told').replaceAll('dish told', 'pan told').replace('id: toll-dish', 'id: toll-pan');
      const more = await Hut.with('toll-pan', { 'toll-pan': other });
      const had: string[] = [], has: string[] = [];
      for (const seed of seeds) {
        had.push(Hut.given(await Hut.any({ seed }))); has.push(Hut.given(await Hut.any({ seed, base: more })));
      }
      expect(new Set(had)).toEqual(new Set(['toll-dish', 'false-tokens']));
      expect(has).toContain('another');
      expect(has.filter((h, i) => h !== had[i] && h !== 'another')).toEqual([]);
      expect(had.filter((h, i) => h === has[i]).length).toBeGreaterThan(0);
    }, 20000);

  it('stands on the grounds its row says, and one that fits nothing says why at its line', async () => {
    const rows = await Hut.rows();
    rows.situation!.groups.livelihood = [{ brick: 'toll-dish', on: ['river'] }];
    const base = new OverlayBundleSource(Hut.source, { [Bricks.table]: JSON.stringify(rows) });
    expect(Hut.given(await Hut.any({ base, on: 'river' }))).toBe('toll-dish');
    await expect(Hut.any({ base, on: 'lake' })).rejects.toThrow(
      /site\.kyr:9: Stage trouble asks for any situation about livelihood on lake, and none fits/);
    expect(await Hut.refused('Stage trouble "a trouble" of any situation about livelihood at hut { }'))
      .toContain(':9: Stage trouble asks for any situation about livelihood, and none fits (false-tokens wants keeper; '
        + 'toll-dish wants keeper)');
  }, 10000);

  it('holds only a brick of a lower order: a round, or a stake there is none of, is refused at its line', async () => {
    const text = await Hut.script('false-tokens'), stage = 'Stage t "t" of round at hut { keeper bound to nell. }';
    const round = async (from: string, to: string) => Hut.refused(stage,
      new OverlayBundleSource(Hut.source, { [StagedSituations.script('round')]: text.replace(from, to) }));
    const own = await round('a complication of belonging', 'a situation of livelihood');
    expect(own).toMatch(/situation\.scene:11:\d+: snag \(a situation of livelihood\): a situation holds only bricks/);
    expect(lines(text, 11)).toMatch(/^ {2}snag:/);
    expect(await round('a complication of belonging', 'a complication of money'))
      .toMatch(/situation\.scene:11:\d+: money: no stake/);
    expect(await round('order: situation', 'order: tale')).toMatch(/situation\.scene:4:\d+: tale: no order of brick/);
    // One in Kyr, its order in its manifest, that names the brick it holds.
    const kyr = new OverlayBundleSource(Hut.source, { [StagedSituations.path('round')]: JSON.stringify({ version: 1,
      source: 'situation.kyr', rules: ['core'], order: 'complication', stakes: ['belonging'], globals: ['party'],
      imports: ['party', 'home', 'keeper'],
      roles: { party: { type: 'group' }, home: { type: 'place' }, keeper: { type: 'group' } } }),
    'data/situations/round/situation.kyr': `Module round "A round" {
  Entity party: group "You". Place home "the house" is room. Entity keeper: group "the keeper".
  Stage inner "a dish" of toll-dish at home { keeper bound to keeper. }
}` });
    expect(await Hut.refused(stage, kyr))
      .toMatch(/situation\.kyr:3: Stage inner stages toll-dish, a situation: a complication holds only bricks of/);
  }, 10000);

  it('says its order and stakes as the table has them, each in a row of its own order for every stake', async () => {
    const rows = await Hut.rows(), named = new Set<string>();
    for (const [order, { groups }] of Object.entries(rows)) {
      for (const [stake, ids] of Object.entries(groups)) {
        for (const row of ids) {
          const id = typeof row === 'string' ? row : (row as { brick: string }).brick;
          const found = await StagedSituations.manifest(id, Hut.source);
          expect({ id, order: found?.manifest.order, stake: found?.manifest.stakes?.includes(stake) })
            .toEqual({ id, order, stake: true });
          named.add(`${id} ${stake}`);
        }
      }
    }
    // And none of the library is left out of it.
    for (const id of readdirSync(Hut.source.resolve('data/situations'), { withFileTypes: true })
      .filter(d => d.isDirectory()).map(d => d.name)) {
      const { manifest } = (await StagedSituations.manifest(id, Hut.source))!;
      expect((manifest.stakes ?? []).filter(s => !named.has(`${id} ${s}`) || !SceneSockets.stakes.includes(s))).toEqual([]);
    }
  });
});
