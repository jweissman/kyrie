import { Canon } from '../canon/canon';
import { GenerationSetting } from '../canon/generation-setting';
import { Draw } from './land/draw';
import { Foundings } from './founding';
import type { Contact, Region, Settlement } from './region-writer';
import travellers from '../../data/generation/scenes/travellers.json';
import text from '../../data/generation/scenes/travellers.kyrt' with { type: 'text' };
import { KyrTemplates } from './kyr-template';
import { ModuleSource } from './kyr-values';
import { RegionKey } from './region-key';

// Somebody a town has looking for work: who they are, how they are spoken of ("a pilgrim"), the room they are in, and
// that room as it is said ("the shrine").
export interface Looking { id: string; name: string; called: string; at: string; where: string }

// Who in a generated region would go along with a company: the traveller at each inn, whose calling is a class (a
// drover can fight, a pilgrim pray, a tinker open locks). Asked whether they would come along, they say what brings
// them there, and that they would travel with a company for a few coins and their keep; then they can be asked to
// join (the hire had been asked for as small talk, "what brings them", and was passed by: the play-structure
// investigation's PT-12). The first settlement's is the cheapest, so a company of one is never long alone. Their Kyr
// is the author's, in data/generation/scenes/travellers.kyrt (OR-2560); this draws them and fills it.
export class RegionRecruits {
  static readonly template = KyrTemplates.parse(text);
  // The callings, their classes and what each says brings them, and the rest of what is said of the inn's traveller:
  // the author's (data/generation/scenes/travellers.json).
  static readonly table = travellers as { callings: Record<string, { class: string; brings: string }>;
    near: Record<string, string[]>; passing: string; where: Record<string, string>; village: Record<string, string>;
    hire: string; hiring: string; hiringat: string; parted: string };
  // The people of whoever a drawn country has for hire: the one the sitters are painted of, so that whoever joins a
  // company is painted as one of them (DR-487: "a people nobody has sat for is not offered"). A town's other people
  // are of whatever people they were drawn.
  static readonly folk = 'human';
  static readonly file = 'arrival.kyr';
  static readonly classes: Record<string, string> = Object.fromEntries(Object.entries(this.table.callings)
    .map(([k, v]) => [k, v.class]));
  static readonly brings: Record<string, string> = Object.fromEntries(Object.entries(this.table.callings)
    .map(([k, v]) => [k, v.brings]));
  // Each settlement's traveller follows a different calling, where the country has callings enough: two pilgrims in
  // one country would have the same things to say.
  static distinct(region: Region, seed: string, village = false): Region {
    const tables = GenerationSetting.tables as unknown as { travellerCalling: { groups: Record<string, string[]> } };
    const pool = tables.travellerCalling.groups[region.terrain] ?? [];
    if (!pool.length) { return region; }
    const drawn = new Draw(`${seed}:${RegionKey.of(region)}:callings`).shuffle(pool);
    // The village a life begins in has one of the basic callings at its fire (DR-510): the first drawn of them.
    const basic = village && drawn.find(c => ['warrior', 'cleric', 'thief', 'mage'].includes(this.classes[c] ?? ''));
    const order = basic ? [basic, ...drawn.filter(c => c !== basic)] : drawn;
    return { ...region, settlements: region.settlements.map((s, i) => ({ ...s, calling: order[i % order.length]! })) };
  }
  // Why the company has come, said as it arrives, as a module of its own so it stands apart from the town: each
  // member an old acquaintance sent word to, and what of. Nothing is a task: it is what they came for. It is said
  // where the company begins, and only there: said all over the town, it was told at the forge the company began at,
  // again in the square, and a third time at the inn (play 8).
  static arrival(region: Region, company: { size: number; contacts: Contact[]; start?: string;
    another?: Looking | undefined; calling?: string | undefined }) {
    const first = region.settlements[0]!, start = company.start ?? `${first.id}_green`;
    // The town the company begins in, by the place it begins at (a drover's child comes home to a town ten hours from
    // the first, and was told of the first one's inn: the opening's critique).
    const town = region.settlements.find(s => start.startsWith(`${s.id}_`)) ?? first;
    const imports: Record<string, string> = { party: 'region.party', start: `region.${start}` };
    const said = company.contacts.map((c, i) => {
      const s = region.settlements.find(x => c.carrier.startsWith(`${x.id}_`));
      imports[`c${i + 1}`] = `region.${c.carrier}`;
      const who = `{c${i + 1}}, the ${c.carrier.replace(/^s\d+_/, '')} at ${s?.name ?? town.name}`;
      return c.concern ? `${c.member} came because ${who}, sent word of ${c.concern}.`
        : `${c.member} came to see ${who}, an old friend.`;
    });
    const alone = company.size === 1 ? ModuleSource.written(() => this.alone(region, town, imports,
      company)) : [];
    if (!said.length && !alone.length) { return undefined; }
    const names = Object.keys(imports), places = ['start', 'inn', 'whereabouts'];
    // Its declarations as values beside its text (arrival.kyr.ir.json, which its manifest names: ModuleSource).
    const { text, ir } = ModuleSource.filed(this.file, ModuleSource.written(() => [...this.lines('arrival'),
      ...names.filter(n => n !== 'party' && !places.includes(n)).flatMap(name => this.lines('contact', { name })),
      ...said.length ? this.lines('told', { said: JSON.stringify(said.join(' ')) }) : [], ...alone,
      ...this.lines('end')]));
    return { source: text.join('\n'), imports, ...ir ? { ir } : {}, manifest: { version: 1, source: this.file,
      rules: ['world'], globals: ['party'], imports: names, ...ir ? { ir: { [this.file]: `${this.file}.ir.json` } } : {},
      roles: Object.fromEntries(names.map(n => [n, { type: places.includes(n) ? 'place' : 'group' }])) } };
  }
  // One who comes alone knows before they set out who at the inn of the town they begin in is looking for work, by
  // name, and its keeper says so there, in the telling of the room, until that one has been asked: a lone mage, thief
  // or bard does not get far alone (PT-11), and wherever in the town they begin it is in their notes (said on the
  // town's green, it was never heard by one who began at its shrine: play 7). Said on the first page, it had stood
  // between the way in and why they came (OWN-17); said as the keeper's own doing, it was on no card a desktop shows
  // (the opening's critique). It is the inn's traveller, but where that one is of their own calling, and the town has
  // another looking for work (TownHires.other: looking): a second mage is little help to a mage.
  private static alone(region: Region, town: Settlement, imports: Record<string, string>,
    { another, calling }: { another?: Looking | undefined; calling?: string | undefined }): string[] {
    const other = calling === this.calling(town, region) ? another : undefined;
    const a = /^[aeiou]/i.test(town.calling ?? '') ? 'an' : 'a', where = other?.where ?? Foundings.house(region, town).house;
    // Where a place keeps no house for travellers, its traveller is on its heart.
    const housed = Foundings.of(region, region.settlements.indexOf(town)).keeping !== 'none';
    const one = other ? `${other.name}, ${other.called},`
      : town.traveller && town.calling ? `${town.traveller}, ${a} ${town.calling},` : 'a traveller';
    const known = this.lines('alone', { hire: JSON.stringify(Foundings.fill(this.table.hire,
      { where: other || housed ? `${where} in ${town.name}` : Foundings.of(region, region.settlements.indexOf(town)).heart,
        one, country: region.name })) });
    if (!town.traveller) { return known; }
    // Where the keeper stands: the taproom, or the heart of a place that keeps no inn (see SettlementWriter.standing).
    // Both who might be told of are the module's to name, whichever is, so that the manifest is one for whoever comes.
    const inn = housed ? 'taproom' : 'green';
    Object.assign(imports, { keeper: `region.${town.id}_innkeeper`, traveller: `region.${town.id}_traveller`,
      inn: `region.${town.id}_${inn}`,
      ...another ? { another: `region.${another.id}`, whereabouts: `region.${another.at}` } : {} });
    // Once they have joined, it is over, and the Notes let it go (FH-25).
    // The keeper is said to be the keeper: a name alone was nobody the ear had met (OR-11198).
    const said = Foundings.fill(other ? this.table.hiringat : this.table.hiring,
      { house: inn === 'taproom' ? ', who keeps the house,' : '', where });
    // And one who has gone from the company since is spoken of as one of it, where they are (OR-13344).
    const parted = Foundings.fill(this.table.parted, { who: other ? '{another}' : '{traveller}' });
    return [...known, ...this.lines('hiring', { ...another ? { another: 'yes' } : {}, hiring: JSON.stringify(said),
      parted: JSON.stringify(parted), ...other ? { who: 'another', where: 'whereabouts' } : { who: 'traveller', where: 'inn' } })];
  }
  // A group of the template, filled: lines of a module written whole (the arrival's).
  // A group's lines filled: its declarations as values (KyrTemplates.declared, OR-8067), the module's head and its
  // closing brace as their text (as ScenarioWord's).
  private static lines(group: string, values: Record<string, string> = {}): string[] {
    return KyrTemplates.module(this.template, group, values, `arrival ${group}`);
  }
  // A calling one of a people can take for going down into the dark: the first of these their people allow.
  static fighting(ancestry: string): string {
    const allowed = Canon.ancestries[ancestry]?.classes ?? [];
    return ['warrior', 'ranger', 'thief', 'cleric'].find(c => allowed.includes(c))
      ?? allowed.find(c => Canon.classes[c]?.adventuring !== false) ?? 'warrior';
  }
  // The class a settlement's traveller is of: their trade's, or, where the people they were drawn of cannot take it,
  // one near it (a halfling scholar a bard, not a warrior: the play-structure investigation's PT-13). Human as they are
  // now, they keep the class they were drawn with, so that no life finds another sort of companion at its first inn
  // than it was written and measured with (the weir life's mage has a warrior there: test/weir-route).
  static calling(s: Settlement, region: Region): string {
    const allowed = Canon.ancestries[s.people?.traveller ?? s.folk ?? region.ancestry]?.classes ?? ['commoner'];
    const wanted = this.classes[s.calling];
    return wanted && allowed.includes(wanted) ? wanted
      : (wanted ? this.table.near[wanted] ?? [] : []).find(c => allowed.includes(c))
        ?? allowed.find(c => Canon.classes[c]?.adventuring !== false) ?? 'commoner';
  }
  // What a week of anybody met on the road costs (DR-673).
  static readonly wage = 6;
  static traveller(s: Settlement, region: Region, at = `${s.id}_taproom`): string[] {
    const q = JSON.stringify, id = `${s.id}_traveller`, calling = this.calling(s, region);
    // A real price beside what a newcomer has and owes: at three coin a sellsword was no decision, and fought every
    // fight of the first hour for a debtor fifty in debt (Mission 20's cold rounds: "no fight cost a hit point").
    const brings = this.brings[s.calling] ?? this.table.passing;
    const pronoun = s.pronouns?.traveller, they = { he: 'he', she: 'she' }[pronoun ?? ''] ?? 'they';
    return KyrTemplates.group(this.template, 'traveller', { id, name: q(s.traveller), at, role: q(s.calling),
      ancestry: this.folk, calling, pronouns: pronoun ? ` Pronouns ${pronoun}.` : '', hire: String(this.wage), they,
      brings }, 'recruits');
  }
}
