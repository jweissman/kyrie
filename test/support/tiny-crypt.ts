import type { BundleSource } from '../../src/campaign/bundle-source';
import { KyrTemplates, type KyrSection } from '../../src/world/kyr-template';
import { Village } from '../../src/world/village';
import { DangerSense } from '../../src/presentation/danger-sense';
import { Tiny } from './tiny';

// A village of a green, a church and a gate, with the crypt under it as the author writes it
// (data/generation/town/village.kyrt) and a room of the deep beyond its broken wall: any foe, prize and silver of its
// tables, by their names, for a company of any callings.
export class TinyCrypt {
  static readonly errand = `Person gil "Gil" at road { Role "a carter". Peaceable. }
  Objective bread when at(gil, road) toward gil "Carry the bread to Gil.".`;
  static readonly hob = `Person hob "Hob" at v_green { Role "a ditcher". Peaceable. Class warrior. Level 1. }
  Initially Assert willing(hob, party).`;
  static sections(group: string): KyrSection[] { return Village.template.sections.filter(x => x.group === group); }
  static options(group: string): string[] { return this.sections(group).map(x => x.option); }
  // This village has no smith, and its ninth farm nobody of its own (founders-bushel): the farms send a woman with a
  // sack, as they do wherever nobody of the place has it. With one, it is the village of test/support/one-cast.
  private static unsmithed(kyr: string): string { return kyr.replace(/^\s*ninth bound to .*$/m, ''); }
  static start(drawn: { foe: string; prize?: string; silver?: string }, callings = ['warrior'], more = '',
    { base, unwronged = '', beyond = [] }: { base?: BundleSource; unwronged?: string; beyond?: string[] } = {}):
    Promise<Tiny> {
    const of = { crypt: 'crypt', prize: this.options('prize')[0]!, silver: this.options('silver')[0]!, ...drawn };
    const sections = Village.whole(Object.entries(of)
      .map(([group, option]) => this.sections(group).find(x => x.option === option)!));
    const values = { t: 'v', town: 'Ley', w: 'deep', site: 'the old workings', unwronged, ...Village.said(sections) };
    return Tiny.start(`Place v "Ley" is settlement. Place v_green "the green" is room within v outdoors.
  Place v_shrine "the church" is room within v.
  Place road "the road" is room outdoors.
  Place deep "the ledge" is room underground 1 down.
  Passage v_shrine_door "the church door" is path between v_green and v_shrine taking 1 minutes.
  Place v_shop "the gate" is room within v outdoors.
  Passage v_shop_door "the lane to the gate" is path between v_green and v_shop taking 1 minutes.
  Person v_merchant "Osgar" at v_shop { Role "a trader". Peaceable. Pronouns he. }
  Initially Assert buysValuables(v_merchant). Initially Set quantity(v_merchant, gold) to 500.
  Passage lane "the lane" is path between v_green and road taking 5 minutes.
  Person v_priest "Aiden" at v_shrine { Role "a priest". Peaceable. Pronouns he. }
  Initially Assert holdsTongue(v_priest).
  ${this.unsmithed(KyrTemplates.fill(sections.flatMap(x => x.lines), values).join('\n  '))}
  ${more}
  Company party "You" of ${callings.length} at road.`, { horizon: ['bonds', 'inhabitants', 'belongings', 'conflict', 'probing', ...beyond], seed: 'crypt', ...base ? { base } : {},
      party: callings.map((classId, i) => ({ name: ['Wren', 'Ash', 'Bryn', 'Cole'][i]!, raceId: 'human', classId })) });
  }
  static readonly foe = 't__v_crypt_foe';
  // How often each of the company would beat the crypt's foe alone, and all of them together, by the fights the page's
  // own forecast plays.
  static odds(t: Tiny, trials: number): { alone: number[]; together: number } {
    const sense = DangerSense as unknown as { setup(c: unknown, g: string): { id: string; ours: { id: string }[] };
      trial(s: object, n: number): { won: boolean } };
    const set = sense.setup(t.campaign, this.foe), won = (ours: { id: string }[]) => {
      const sides = { ...set, ours, id: `${set.id}:${ours.map(x => x.id).join()}` };
      return Array.from({ length: trials }, (_, i) => sense.trial(sides, i)).filter(x => x.won).length / trials;
    };
    return { alone: set.ours.map(x => won([x])), together: won(set.ours) };
  }
}
