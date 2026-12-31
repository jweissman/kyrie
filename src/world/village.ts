import text from '../../data/generation/town/village.kyrt' with { type: 'text' };
import { KyrTemplates, type KyrSection } from './kyr-template';
import { ModuleSource, type PersonPart } from './kyr-values';
import { ReferenceSettlement } from './reference-settlement';
import { RegionKey } from './region-key';
import { RegionShops } from './region-shops';
import { SettlementWriter } from './settlement-writer';
import { Foundings } from './founding';
import { FamilyNames } from '../canon/family-names';
import { StoryPeople } from './story-people';
import type { FirstLead } from './region-gates';
import type { Region, Settlement } from './region-writer';
import { DeepWrong } from './deep/deep-wrong';
import type { DeepBand } from './deep/deep-plan';
import { Draw } from './land/draw';

// The farming village a life begins in (DR-510, the owner, 28 December: "the first place you land is much simpler -- a
// tiny farming village"): the reference game's settlement (ReferenceSettlement), with a smith beside its three keepers
// and a crypt under its church; and the town, its nearest neighbour by road, which has whatever had made the first
// town full. Its words are the author's, in data/generation/town/village.kyrt.
export class Village {
  static readonly template = KyrTemplates.parse(text);
  // The places of it a company can stand in, and who lives by keeping one: held by test/small/village.
  static readonly places = ['green', 'shop', 'shrine', 'taproom', 'smithy', 'wood_edge'] as const;
  // In a country whose first settlement is the village (Atlas.clear), it is a hamlet, and the settlement nearest it by
  // road is the country's town, whatever ground each stands on. Said once the country is laid, peopled and named, so
  // that each keeps the name, the people and the past the land gave it.
  static seated(region: Region): void {
    const { ways, seats } = region.atlas!;
    const by = ways.filter(w => w.start === 0 || w.end === 0).sort((a, b) => a.cells.length - b.cells.length)[0];
    const town = by ? by.start + by.end : 1;
    seats.forEach((seat, i) => { seat.size = i === town ? 'town' : i ? seat.size : 'hamlet'; });
    region.settlements.forEach((s, i) => { s.size = seats[i]!.size; });
  }
  // The country's town, where it has a village.
  static town(region: Region): Settlement | undefined {
    return ReferenceSettlement.of(region) && ReferenceSettlement.others(region).find(s => s.size === 'town');
  }
  private static readonly made = { generator: 'village', construct: 'Person' };
  static lines(region: Region, s: Settlement): string[] {
    const values = { t: s.id, town: s.name, heart: Foundings.of(region, region.settlements.indexOf(s)).heart };
    return [...KyrTemplates.group(this.template, 'smithy', values, 'village'), ...this.smith(region, s),
      ...['yard', 'plot', 'seen'].flatMap(g => KyrTemplates.group(this.template, g, values, 'village')),
      ...KyrTemplates.group(this.template, 'dear', { ...values, big: this.town(region)?.name ?? 'the town' }, 'village')];
  }
  // The smith: arms and armour, up to plate, and whatever arms are brought back.
  private static smith(region: Region, s: Settlement): string[] {
    const id = `${s.id}_smith`, key = `${RegionKey.of(region)}:${id}`, as = key.length % 2 ? 'she' : 'he';
    const name = FamilyNames.incomer({ key, as, taken: StoryPeople.country(region) });
    const sells = [...ReferenceSettlement.arms, ...ReferenceSettlement.dearer]
      .map(([what, fee, n]) => ['Sells', what, fee, n] as PersonPart);
    return SettlementWriter.purse(ModuleSource.person(this.made, { id, name, at: `${s.id}_smithy`,
      parts: [['Role', `the smith at ${s.name}`], ['Ancestry', 'human'], ['Peaceable'], ['Pronouns', as], ...sells] }),
    { who: id, coin: 100, generator: 'village', deals: RegionShops.dealing(id, 'arms'), treasure: false });
  }
  // What lies under its church, and opens into the deep under its woods ({w}): one foe, one prize and one lot of
  // silver, each drawn from its table (crypted), and the foe's own sign in the priest's words ({heard}); and how the
  // healer looks at whoever has not been there, before she asks what brings them (`look`).
  static crypt(region: Region, s: Settlement, at: { w: string; site: string }): string[] {
    const drawn = this.crypted(region), unwronged = DeepWrong.unless(region, s.id);
    const values = { t: s.id, town: s.name, unwronged, aftertold: this.afterTold(s.id, unwronged), ...at,
      ...this.said(drawn), ninth: this.ninth(s.id) };
    return [...drawn.flatMap(x => KyrTemplates.declared(x.lines, values, 'village crypt')),
      ...KyrTemplates.group(this.template, 'look', values, 'village look')];
  }
  // Its silver is sold next after the telling of its quiet, where whoever keeps the church is told of it for a wrong
  // that the deep does the village (mechanisms.kyrt's crypt_tell).
  static afterTold(t: string, unwronged: string): string { return unwronged && ` after ${t}_crypt_tell`; }
  // Its smith, as the founder's bushel has the ninth farm: none in a village written without one (TinyCrypt).
  private static ninth(t: string): string { return ` ninth bound to ${t}_smith. forge bound to ${t}_smithy.`; }
  // What its smith once promised its healer, read by its other stories ({w}: the deep's first room, under the stones);
  // and the first adventure the town leads to, where a light at the stones is answered (RegionGates.first): with none,
  // no promise was made.
  static promise(s: Settlement, w: string, first?: FirstLead): string[] {
    return first ? KyrTemplates.group(this.template, 'promise', { t: s.id, w, ...first }, 'village promise') : [];
  }
  // How often a company has come home from below; and what the table has for it in the crypt after ({w}: the deep's
  // first room; at.bands: who lives in the deep, whose first two floors' keepers hold the way down; at.first: as
  // promise's; at.niche: a room on the first floor's way down, where a lamp lent from the healer's door was left).
  static under(region: Region, s: Settlement, w: string,
    at: { bands: readonly DeepBand[]; first?: FirstLead; niche?: string }): string[] {
    const homes = [...['homes', ...this.told].flatMap(g =>
      KyrTemplates.group(this.template, g, { t: s.id, w }, 'village homes')), ...at.niche
      ? KyrTemplates.group(this.template, 'ring', { t: s.id, town: s.name, niche: at.niche }, 'village ring') : []];
    const [leader, below] = [0, 1].map(level => at.bands.find(b => b.keeps && b.level === level)?.id);
    if (!leader) { return homes; }
    const draw = new Draw(`${region.world ?? RegionKey.of(region)}:under`), called = draw.pick([...this.named]);
    const other = draw.pick(this.named.filter(n => n !== called));
    return [...homes, ...KyrTemplates.group(this.template, 'under', { t: s.id, leader, below: below ?? leader,
      thread: at.first ? this.thread(s) : '', called: `${s.id}_${called}`, other: `${s.id}_${other}` }, 'village under')];
  }
  // What a story that carries on the smith's promise is bound to.
  private static thread({ id }: Settlement): string {
    return ` word bound to ${id}_word. giver bound to ${id}_smith. owed bound to ${id}_innkeeper.`
      + ` far bound to ${id}_wood_stones.`;
  }
  // The stories that its people have to tell a company home from below, each a section of its own.
  private static readonly told = ['sack', 'bell'] as const;
  // Those of the village that a story under it may be about.
  private static readonly named = ['merchant', 'smith', 'innkeeper'] as const;
  // Who waits on the ledge past its broken wall (data/generation/town/below.kyrt).
  static ledge(s: Settlement): string { return `${s.id}_ud_waiting`; }
  // What of it a life's reason leads to (ReferenceOrigins.under), and the church's own door; and whoever that life may
  // ask of its reason, beside its keepers and those who would come along (AskedAfter).
  static exported(s: Settlement): string[] {
    return [this.ledge(s), ...[...this.places, 'smith', 'crypt_vault', 'crypt_founder', 'crypt_way', 'crypt_through', 'crypt_told',
      'shrine_door'].map(x => `${s.id}_${x}`)];
  }
  // The crypt's sections as this country draws them. The salt was chosen so that the four countries the site hands out
  // (LoopCensus.site) have no foe, prize or silver in common (test/village-crypt), as FirstDeep's are.
  static readonly salt = 'crypt:1467';
  static crypted(region: Region): KyrSection[] {
    const groups = ['crypt', 'foe', 'prize', 'silver'], own = this.template.sections.filter(x => groups.includes(x.group));
    return this.whole(KyrTemplates.choose({ ...this.template, sections: own },
      `${region.world ?? RegionKey.of(region)}:${this.salt}`));
  }
  // Those drawn, with what the beast had of the church's where it had any; and what they say for the lines to say:
  // the foe's own sign, and what of the church's it had.
  static whole(drawn: KyrSection[]): KyrSection[] {
    return this.said(drawn).lost ? [...drawn, ...this.template.sections.filter(x => x.group === 'lost')] : drawn;
  }
  static said(drawn: KyrSection[]): Record<string, string> {
    return Object.fromEntries(['heard', 'sound', 'lost'].flatMap(w => KyrTemplates.said(drawn, w).map(l => [w, l])));
  }
}
