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
    near: Record<string, string[]>; passing: string; hire: string; hiring: string };
  static readonly file = 'arrival.kyr';
  static readonly classes: Record<string, string> = Object.fromEntries(Object.entries(this.table.callings)
    .map(([k, v]) => [k, v.class]));
  static readonly near = this.table.near;
  static readonly brings: Record<string, string> = Object.fromEntries(Object.entries(this.table.callings)
    .map(([k, v]) => [k, v.brings]));
  // Each settlement's traveller follows a different calling, where the country has callings enough: two pilgrims in
  // one country would have the same things to say.
  static distinct(region: Region, seed: string): Region {
    const tables = GenerationSetting.tables as unknown as { travellerCalling: { groups: Record<string, string[]> } };
    const pool = tables.travellerCalling.groups[region.terrain] ?? [];
    if (!pool.length) { return region; }
    const order = new Draw(`${seed}:${RegionKey.of(region)}:callings`).shuffle(pool);
    return { ...region, settlements: region.settlements.map((s, i) => ({ ...s, calling: order[i % order.length]! })) };
  }
  // Why the company has come, said as it arrives, as a module of its own so it stands apart from the town: each
  // member an old acquaintance sent word to, and what of. Nothing is a task: it is what they came for. It is said
  // where the company begins, and only there: said all over the town, it was told at the forge the company began at,
  // again in the square, and a third time at the inn (play 8).
  static arrival(region: Region, company: { size: number; contacts: Contact[]; start?: string }) {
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
    const alone = company.size === 1 ? ModuleSource.written(() => this.alone(region, town, imports)) : [];
    if (!said.length && !alone.length) { return undefined; }
    const names = Object.keys(imports), places = ['start', 'inn'];
    // Its declarations as values beside its text (arrival.kyr.ir.json, which its manifest names: ModuleSource).
    const { text, source } = ModuleSource.parted(this.file, ModuleSource.written(() => [...this.lines('arrival'),
      ...names.filter(n => n !== 'party' && !places.includes(n)).flatMap(name => this.lines('contact', { name })),
      ...said.length ? this.lines('told', { said: JSON.stringify(said.join(' ')) }) : [], ...alone,
      ...this.lines('end')]));
    const ir = source.declared.length ? JSON.stringify(source) : undefined;
    return { source: text.join('\n'), imports, ...ir ? { ir } : {}, manifest: { version: 1, source: this.file,
      rules: ['world'], globals: ['party'], imports: names, ...ir ? { ir: { [this.file]: `${this.file}.ir.json` } } : {},
      roles: Object.fromEntries(names.map(n => [n, { type: places.includes(n) ? 'place' : 'group' }])) } };
  }
  // One who comes alone knows before they set out who at the inn of the town they begin in is looking for work, by
  // name, and its keeper says so there, in the telling of the room, until that one has been asked: a lone mage, thief
  // or bard does not get far alone (PT-11), and wherever in the town they begin it is in their notes (said on the
  // town's green, it was never heard by one who began at its shrine: play 7). Said on the first page, it had stood
  // between the way in and why they came (OWN-17); said as the keeper's own doing, it was on no card a desktop shows
  // (the opening's critique).
  private static alone(region: Region, town: Settlement, imports: Record<string, string>): string[] {
    const a = /^[aeiou]/i.test(town.calling ?? '') ? 'an' : 'a';
    const one = town.traveller && town.calling ? `${town.traveller}, ${a} ${town.calling},` : 'a traveller';
    const known = this.lines('alone',
      { hire: JSON.stringify(Foundings.fill(this.table.hire, { town: town.name, one, country: region.name })) });
    if (!town.traveller) { return known; }
    // Where the keeper stands: the taproom, or the heart of a place that keeps no inn (see SettlementWriter.standing).
    const inn = Foundings.of(region, region.settlements.indexOf(town)).keeping !== 'none' ? 'taproom' : 'green';
    Object.assign(imports, { keeper: `region.${town.id}_innkeeper`, traveller: `region.${town.id}_traveller`,
      inn: `region.${town.id}_${inn}` });
    // Once they have joined, it is over, and the Notes let it go (FH-25).
    // The keeper is said to be the keeper: a name alone was nobody the ear had met (OR-11198).
    return [...known, ...this.lines('hiring', { hiring: JSON.stringify(this.table.hiring
      .replace('{house}', inn === 'taproom' ? ', who keeps the house,' : '')) })];
  }
  // A group of the template, filled: lines of a module written whole (the arrival's).
  // A group's lines filled: its declarations as values (KyrTemplates.declared, OR-8067), the module's head and its
  // closing brace as their text (as ScenarioWord's).
  private static lines(group: string, values: Record<string, string> = {}): string[] {
    const lines = this.template.sections.filter(s => s.group === group).flatMap(s => s.lines);
    const head = /^Module /.test(lines[0] ?? '') ? 1 : 0, end = lines.at(-1)?.trim() === '}' ? 1 : 0;
    return [...KyrTemplates.fill(lines.slice(0, head), values),
      ...KyrTemplates.declared(lines.slice(head, lines.length - end), values, `arrival ${group}`),
      ...KyrTemplates.fill(lines.slice(lines.length - end), values)];
  }
  // Whether one of a people may follow a calling.
  static allows(ancestry: string, calling: string): boolean {
    return Canon.ancestries[ancestry]?.classes?.includes(calling) ?? false;
  }
  // A calling one of a people can take for going down into the dark: the first of these their people allow.
  static fighting(ancestry: string): string {
    const allowed = Canon.ancestries[ancestry]?.classes ?? [];
    return ['warrior', 'ranger', 'thief', 'cleric'].find(c => allowed.includes(c))
      ?? allowed.find(c => Canon.classes[c]?.adventuring !== false) ?? 'warrior';
  }
  static traveller(s: Settlement, i: number, region: Region, at = `${s.id}_taproom`): string[] {
    const q = JSON.stringify, id = `${s.id}_traveller`, ancestry = s.people?.traveller ?? s.folk ?? region.ancestry;
    const allowed = Canon.ancestries[ancestry]?.classes ?? ['commoner'];
    // One whose people cannot take the calling's class takes one near it: a halfling scholar a bard, not a warrior
    // (the play-structure investigation's PT-13).
    const wanted = this.classes[s.calling], calling = wanted && allowed.includes(wanted) ? wanted
      : (wanted ? this.near[wanted] ?? [] : []).find(c => allowed.includes(c))
        ?? allowed.find(c => Canon.classes[c]?.adventuring !== false) ?? 'commoner';
    // A real price beside what a newcomer has and owes: at three coin a sellsword was no decision, and fought every
    // fight of the first hour for a debtor fifty in debt (Mission 20's cold rounds: "no fight cost a hit point").
    const hire = 6 + (i % 3), brings = this.brings[s.calling] ?? this.table.passing;
    const pronoun = s.pronouns?.traveller, they = { he: 'he', she: 'she' }[pronoun ?? ''] ?? 'they';
    return KyrTemplates.group(this.template, 'traveller', { id, name: q(s.traveller), at, role: q(s.calling), ancestry,
      calling, pronouns: pronoun ? ` Pronouns ${pronoun}.` : '', hire: String(hire), they, brings }, 'recruits');
  }
}
