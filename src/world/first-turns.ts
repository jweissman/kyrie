import type { FirstTurn } from '../first-turn';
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
    return turn.where && !this.place(region, turn.where)
      ? `${turn.where} is no place of ${region.name}'s wild; there are ${region.sites.map(s => s.name).join(', ')}` : undefined;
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
    const place = this.place(region, turn.where) ?? this.near(region, settlement, key);
    const values: Values = { ...this.drawn(turn, region, `${key}:${turn.id}`), approach, inn, home: settlement.name,
      folk: region.ancestry, ...place ? { where: place.name, whereup: this.up(place.name) } : {} };
    const sections = this.template.sections.filter(s =>
      (s.group === 'base' || s.group === 'turnbase' || s.group === 'turn' && s.option === turn.id) && (!s.when || values[s.when]));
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
    const role = turn.role ?? this.one(option, 'role', key), what = turn.what ?? this.one(option, 'what', key);
    const who = turn.who ?? names.who!;
    return { ...forms, es: forms.s ? 'es' : '', as, theyup: this.up(forms.they), who, name: this.called(who),
      other: turn.other ?? names.other!.split(' ')[0]!, role, roleup: this.up(role), what, whatup: this.up(what) };
  }
  private static one(option: KyrSection, word: 'role' | 'what', key: string): string {
    return new Draw(`${key}:${word}`).pick(this.said(option, word));
  }
  // Their names, of the country's people: none that anybody here has, nor a family's here, as long as there is another.
  private static named(region: Region, key: string, roster: string): Record<string, string> {
    const taken = StoryPeople.country(region), kin = new Set(taken.map(n => n.split(' ').at(-1)!));
    const drawn = Array.from({ length: 8 }, (_, n) =>
      FamilyNames.household({ key: `${key}:${n}`, people: region.ancestry, roster, taken }));
    return drawn.find(d => !kin.has(d.who!.split(' ').at(-1)!)) ?? drawn[0]!;
  }
  // What somebody is called once met: Maud Tarrow, Maud; the abbot, the abbot.
  private static called(who: string): string { return /^\p{Lu}/u.test(who) ? who.split(/[ ,]/)[0]! : who; }
  private static up(text: string): string { return text.charAt(0).toUpperCase() + text.slice(1); }
  // A place of the country's wild by the name a plan gives it.
  private static place(region: Region, name?: string) {
    const said = name?.toLowerCase().replace(/^the /, '');
    const site = said && region.sites.find(s => s.name.toLowerCase().replace(/^the /, '') === said);
    return site ? { name: site.name, at: site.id, named: `${site.id}_named`, found: `${site.id}_found` } : undefined;
  }
  // Where a turn leads that names nowhere: under the first town's church, in the reference game's country, where every
  // reason leads (DR-510); elsewhere one of the places an hour or so off.
  private static near(region: Region, settlement: Settlement, key: string) {
    if (ReferenceSettlement.is(region, settlement)) {
      const [at, named, found] = Object.values(ReferenceOrigins.under(settlement)).map(([id]) => id.replace('region.', ''));
      return { name: 'the vault under the church', at: at!, named: named!, found: found! };
    }
    const least = Math.min(...region.sites.map(s => s.hours));
    const sites = region.sites.filter(s => s.hours === least);
    return sites.length ? this.place(region, new Draw(`${key}:where`).pick(sites).name) : undefined;
  }
}
