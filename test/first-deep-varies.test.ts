import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { ReferenceSettlement } from '../src/world/reference-settlement';
import { RegionUndertown } from '../src/world/region-undertown';
import { FirstDeep } from '../src/world/deep/first-deep';
import { DeepPurposes } from '../src/world/deep/deep-purposes';
import { ReferenceOrigins, type Arrive } from '../src/world/reference-origins';
import { RegionWoods } from '../src/world/region-woods';

// The first dungeon varies (the owner's play of 3 December, OR-7353: "I knew where I could go to find a dungeon just by
// rote … this is terminally boring"). Every seed of the page's pool (scripts/site-snapshots.ts: the worlds the page's
// New Game draws first) had put the same barrow under the fallen stones, up the same old ride, and the dead man's map
// and the lost sister had walked the same way to the same stair. Over the pool: at least three kinds of deep and two
// ways up through the woods; and the lost sister's door (the deep's vent's head in the woods) is not the map's (the
// stones over the stair) on any seed. The world gate's reference lives (s0, s4, s7) keep the deep and the way they were
// measured on (FirstDeep's salts). Each country is drawn alone (WorldAssembler.region), no world assembled.
const pool = ['pufopude', 'talirawe', 'nuvabefu', 'tazegoze'];
const drawn = (seed: string) => {
  const region = WorldAssembler.region(seed, [0, 0]), s = ReferenceSettlement.of(region);
  if (!s) { throw new Error(`${seed} has no reference town`); }
  return { region, s, art: RegionUndertown.art(region), approach: FirstDeep.approach(region) };
};
describe('the first dungeon over the page\'s seed pool', () => {
  const seeds = pool.map(drawn);
  it('is of three kinds or more, up two ways or more', () => {
    expect(new Set(seeds.map(x => x.art)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(seeds.map(x => x.approach)).size).toBeGreaterThanOrEqual(2);
  });
  it('is never of the art of the country\'s own deep work, and every kind is written for the woods', () => {
    for (const { region, art } of seeds) {
      expect(art).not.toBe(region.sites.find(x => x.work?.deep)?.work?.art);
      const purpose = DeepPurposes.of(art)!;
      expect([!!purpose.woods, !!purpose.wooded, !!purpose.land?.wooded, !!purpose.mechanisms.vent])
        .toEqual([true, true, true, true]);
    }
  });
  // The dead man's map, the bell of the wager and the lost sister had each led to a door of the woods' deep of its own.
  it('is come to under the village\'s church by each reason that leads to it, the deep beyond by the brothers\' alone', () => {
    // How the life comes into the town is the origin's own (Origins); only where it is sent is asked here.
    const by = { arriving: () => ({ start: {}, approach: ['region.road', 'place'] as [string, string] }),
      approach: () => ({}) } as unknown as Arrive;
    for (const { region, s } of seeds) {
      const sent = (['map', 'lost', 'wager', 'order'] as const)
        .map(o => ReferenceOrigins.bind(o, region, by)!.imports!.delving![0].replace(`region.${s.id}_`, ''));
      expect(sent).toEqual(['crypt_vault', 'crypt_vault', 'crypt_vault', 'ud']);
    }
  });
  it('tells each the way up its own approach, and the woods write it', () => {
    for (const { s, approach } of seeds) {
      const said = RegionWoods.said(approach);
      expect(said.route && said.lie && said.advice).toBeTruthy();
      const lines = RegionWoods.lines(s, { w: `${s.id}_ud`, site: 'the deep', old: 'the makers', approach,
        vent: `${s.id}_ud_vent`, words: DeepPurposes.of('bone')!.woods! }).join('\n');
      expect(lines).toContain(`Place ${s.id}_wood_top `);
      expect(lines).toMatch(new RegExp(`Passage ${s.id}_wood_slip .* between ${s.id}_wood_top and ${s.id}_ud_vent`));
    }
  });
  it('keeps the world gate\'s reference lives on the deep and the way they were measured on', () => {
    expect(['s0', 's4', 's7'].map(drawn).map(x => `${x.art}/${x.approach}`)).toEqual(['bone/ride', 'deep/ride', 'bone/ride']);
  });
});
