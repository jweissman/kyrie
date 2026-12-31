import type { FirstTurn } from '../first-turn';
import { Canon } from '../canon/canon';
import { FamilyNames } from '../canon/family-names';
import { KyrTemplates, type KyrSection } from './kyr-template';
import { Draw } from './land/draw';
import { OriginPrologue } from './origin-prologue';
import { ReferenceOrigins } from './reference-origins';
import { ReferenceSettlement } from './reference-settlement';
import type { OriginBound } from './origins';
import type { Region, Settlement } from './region-writer';
import { StoryPeople } from './story-people';

type Imports = OriginBound['imports'];
type Values = Record<string, string>;
export interface TurnChoice { id: string; title: string; about: string }
// The town a life comes into: how the origin's module names its way in and its inn, and what the life draws by.
interface Into { region: Region; settlement: Settlement; key: string; approach: string; inn: string }
interface Spoken { they: string; them: string; their: string; s: string; is: string }

// The first turn of a life (OR-13847): one person on the way in who wants one thing, and what can be done about it
// that the world keeps. A table of options (data/origins/prologue.kyrt's turns), drawn for a life made at creation as
// the road's meetings are, or named by a narrator's plan with whoever and wherever it is about; an option added there
// is drawn, offered and named with nothing else to write.
export class FirstTurns {
  static readonly template = OriginPrologue.template;
  // Of the lives made at creation, how many in ten open on a turn and not on one of the road's meetings.
  private static readonly often = 5;
  private static readonly forms: Record<'she' | 'he' | 'they', Spoken> = {
    she: { they: 'she', them: 'her', their: 'her', s: 's', is: 'is' },
    he: { they: 'he', them: 'him', their: 'his', s: 's', is: 'is' },
    they: { they: 'they', them: 'them', their: 'their', s: '', is: 'are' } };
  private static options(): KyrSection[] {
    return this.template.sections.filter(s => s.group === 'turn' && s.said.length);
  }
  private static said(option: KyrSection, word: string): string[] { return KyrTemplates.said([option], word); }
  // What each is, as whoever chooses among them is told it.
  static all(): TurnChoice[] {
    return this.options().map(o => ({ id: o.option, title: this.said(o, 'title')[0]!,
      about: this.said(o, 'about')[0]!.replace(/[{}]/g, '') }));
  }
  static readonly ids = this.all().map(t => t.id) as [string, ...string[]];
  // Why a turn asked for cannot be had: none is called that, or its place is not one of the country's.
  static refused(turn: FirstTurn, region: Region): string | undefined {
    if (!this.ids.includes(turn.id)) { return `no first turn is called ${turn.id}; there are ${this.ids.join(', ')}`; }
    const places = this.places(turn.id, region);
    if (!turn.where || places.some(p => this.same(p.name, turn.where!))) { return undefined; }
    return `${this.sends(turn.id, region) ? `a life in ${region.name} begins in a village, and is sent no further at first`
      : `no wild place here is called ${turn.where}`}; there are ${places.map(p => `${p.name}, a ${p.kind}`).join('; ')}`;
  }
  // Where a turn may lead, by name and kind. One that sends the company somewhere leads, in the reference game's
  // country, under the first town's church, where every reason does (DR-510): the wild is past the edge of the map a
  // life there comes with, and an aim past it is not held (BeyondEdge). One that only speaks of a place, anywhere.
  static places(id: string, region: Region): { name: string; kind: string }[] {
    return this.sends(id, region) ? [{ name: this.vault, kind: 'crypt' }] : region.sites;
  }
  // Whether a turn leads somewhere: every one does but one in a plan's own words that names nowhere, which is done
  // where they stand.
  private static errand(turn: FirstTurn): boolean {
    return !!turn.where || !(turn.happened ?? turn.what) || !this.options().some(o => o.option === turn.id
      && this.said(o, 'thenhere').length > 0);
  }
  // What a plan with a matter of its own has left unsaid, where somebody will go to look.
  static unsaid(turn: FirstTurn): string | undefined {
    const looked = this.options().some(o => o.option === turn.id && this.said(o, 'barefound').length > 0);
    return looked && !turn.found && (turn.happened ?? turn.what)
      ? 'nothing is said of what comes of it, or is there to be found, and so nothing will be; say it as found' : undefined;
  }
  private static readonly vault = 'the vault under the church';
  private static sends(id: string, region: Region): boolean {
    return !!ReferenceSettlement.of(region)
      && this.options().some(o => o.option === id && this.said(o, 'found').length > 0);
  }
  private static same(a: string, b: string): boolean {
    const [one, other] = [a, b].map(x => x.toLowerCase().replace(/^the /, ''));
    return one === other;
  }
  // The turn a life opens on: the one asked for, or one drawn by who it is (key: Origins.meeting), where it is a life
  // made at creation (made) and its draw is not one of the road's. The road's own draw is another stream, and so a life
  // that opens on the road meets there whom it always did.
  static of(key: string, made: boolean, asked?: FirstTurn): FirstTurn | undefined {
    if (asked) { return asked; }
    if (!made || new Draw(`${key}:first`).int(10) >= this.often) { return undefined; }
    return { id: new Draw(`${key}:turn`).weighted(this.options().map(o => [o, o.weight] as const)).option };
  }
  // Which turn or meeting a life opens on, by its key.
  static option(key: string, made: boolean): string | undefined {
    return this.of(key, made)?.id ?? OriginPrologue.drawn(key)?.option;
  }
  // What a life meets first in the town it comes into: a first turn, or else the road's meeting drawn by its key.
  static met(turn: FirstTurn | undefined, at: Into): { lines: string[]; imports: Imports } {
    const { region, approach, inn, settlement: { name: home } } = at;
    return turn ? this.lines(turn, at)
      : { lines: OriginPrologue.lines(at.key, { approach, inn, home, folk: region.ancestry }), imports: {} };
  }
  // The module's lines for one turn, and what they import.
  private static lines(turn: FirstTurn, { region, settlement, key, approach, inn }: Into) {
    const refused = this.refused(turn, region);
    if (refused) { throw new Error(`Invalid turn: ${refused}`); }
    const place = this.errand(turn) ? this.place(region, turn.where) ?? this.near(region, settlement, key) : undefined;
    const drawn = this.drawn(turn, region, `${key}:${turn.id}`);
    const values: Values = { approach, inn, home: settlement.name,
      folk: region.ancestry, ...drawn, waits: drawn.creature ? 'here' : `at {${inn}}`,
      ...place ? { where: place.name, whereup: this.up(place.name), errand: 'errand', ...drawn.found ? { looked: 'looked' } : {} } : {} };
    const sections = this.template.sections.filter(s =>
      (s.group === 'base' || s.group === 'turnbase' || s.group === 'turn' && s.option === turn.id) && (!s.when || values[s.when])
      && (!s.unless || !values[s.unless]));
    const lines = KyrTemplates.runs(KyrTemplates.lines(sections), values, 'first turn');
    const imports: Imports = place ? { turnplace: [`region.${place.at}`, 'place'],
      turnnamed: [`region.${place.named}`, 'fact'], turnfound: [`region.${place.found}`, 'fact'] } : {};
    return { lines, imports };
  }
  // Whoever and whatever it is about: as named, and what is not named drawn.
  private static drawn(turn: FirstTurn, region: Region, key: string): Values {
    const option = this.options().find(o => o.option === turn.id)!;
    const as = turn.pronouns ?? new Draw(`${key}:as`).pick(['she', 'he'] as const), forms = this.forms[as];
    const other = new Draw(`${key}:other`).pick(['she', 'he'] as const);
    const names = this.named(region, key, `${as}:who ${other}:other`);
    const role = turn.role ?? new Draw(`${key}:role`).pick(this.said(option, 'role')), who = turn.who ?? names.who!;
    // Told already in what has happened, they are not said over again as they speak.
    const told = turn.happened?.toLowerCase().split(/[^\p{L}-]+/u).includes(this.head(role).at(-1)!) ? `${this.up(forms.they)} turn${forms.s}`
      : `${this.up(role)}${this.aside(role)} turns`;
    return { ...forms, turner: told, es: forms.s ? 'es' : '', as, theyup: this.up(forms.they), who, name: this.called(who),
      other: turn.other ?? names.other!.split(' ')[0]!, role, rolec: `${role},`,
      rolecup: `${this.up(role)}${this.aside(role)}`,
      ...this.matter(option, turn, key), ...this.kind(role, region.ancestry) };
  }
  // What is the matter, what has happened and what there is to be found: all of one row of the option's, or as a plan
  // has them; and what a plan leaves out of a matter of its own, in words that go with any (bare).
  private static matter(option: KyrSection, turn: FirstTurn, key: string): Values {
    const rows = this.said(option, 'what'), row = new Draw(`${key}:what`).pick(rows.map((_, i) => i));
    const { what: asked, happened, found } = this.row(option, turn, row), what = asked!.replace(/[.?!]+$/, '');
    const then = turn.then ?? this.said(option, this.errand(turn) ? 'then' : 'thenhere')[0];
    return { what, whatup: this.up(what), ...happened ? { happened: this.sentence(happened) } : {},
      ...found ? { found: this.sentence(found) } : {}, ...then ? { then: this.sentence(then) } : {} };
  }
  private static row(option: KyrSection, turn: FirstTurn, row: number): Pick<FirstTurn, 'what' | 'happened' | 'found'> {
    const own = [turn.what, turn.happened, turn.found].some(Boolean), here = !this.errand(turn);
    return Object.fromEntries((['what', 'happened', 'found'] as const).map(word => [word, turn[word]
      ?? (own ? this.said(option, here && word === 'found' ? 'barehere' : `bare${word}`)[0] : undefined)
      ?? this.said(option, word)[row]]));
  }
  // What they are of the peoples and the creatures, where a plan's word for them says it: a goblin with a stall, a
  // wolf who can speak; and not a wolf-hunter. A creature stays where it is met, and walks with nobody.
  private static kind(role: string, folk: string): Values {
    const words = this.head(role).map(w => w.replaceAll('-', '_')), last = words.at(-1)!;
    const people = words.find(w => Object.hasOwn(Canon.ancestries, w));
    const creature = !people && Object.hasOwn(Canon.species, last) ? last : undefined;
    return { people: people ?? folk, ...creature ? { creature } : {} };
  }
  // The words of what somebody is, before anything said of them; and the stop after what is said so.
  private static head(role: string): string[] {
    return role.toLowerCase().split(/,? (?:who|whose|with|in|of|from|at|by|that|and|on|to)\b/)[0]!.split(/[ ,]+/);
  }
  private static aside(role: string): string {
    return /, (?:who|whose|which|with|now|once|come|from)\b/.test(role) ? ',' : '';
  }
  // Their names, of the country's people: none that anybody here has, nor a family's here, as long as there is another.
  private static named(region: Region, key: string, roster: string): Record<string, string> {
    const taken = StoryPeople.country(region), kin = new Set(taken.map(n => n.split(' ').at(-1)!));
    const drawn = Array.from({ length: 8 }, (_, n) =>
      FamilyNames.household({ key: `${key}:${n}`, people: region.ancestry, roster, taken }));
    return drawn.find(d => !kin.has(d.who!.split(' ').at(-1)!)) ?? drawn[0]!;
  }
  // What somebody is called once met: Maud Tarrow, Maud; Brother Anselm of the Snows, Brother Anselm; the abbot, the
  // abbot.
  private static readonly titles = new Set(('Brother Sister Mother Father Captain Sergeant Lord Lady Sir Dame '
    + 'Master Mistress Doctor King Queen Prince Princess Uncle Aunt Old Young Little Big Grey Black White Red').split(' '));
  private static called(who: string): string {
    const [first = who, second] = who.split(/[ ,]+/);
    if (!/^\p{Lu}/u.test(who)) { return who; }
    return second && this.titles.has(first) ? `${first} ${second}` : first;
  }
  private static sentence(text: string): string { return /[.!?…]$/.test(text) ? this.up(text) : `${this.up(text)}.`; }
  private static up(text: string): string { return text.charAt(0).toUpperCase() + text.slice(1); }
  // A place of the country's wild by the name a plan gives it.
  private static place(region: Region, name?: string) {
    const site = name && region.sites.find(s => this.same(s.name, name));
    return site ? { name: site.name, at: site.id, named: `${site.id}_named`, found: `${site.id}_found` } : undefined;
  }
  // Where a turn leads that names nowhere: under the first town's church, in the reference game's country, where every
  // reason leads (DR-510); elsewhere one of the places an hour or so off.
  private static near(region: Region, settlement: Settlement, key: string) {
    if (ReferenceSettlement.is(region, settlement)) {
      const [at, named, found] = Object.values(ReferenceOrigins.under(settlement)).map(([id]) => id.replace('region.', ''));
      return { name: this.vault, at: at!, named: named!, found: found! };
    }
    const sites = region.sites.filter(s => region.sites.every(o => o.hours >= s.hours));
    return sites.length ? this.place(region, new Draw(`${key}:where`).pick(sites).name) : undefined;
  }
}
