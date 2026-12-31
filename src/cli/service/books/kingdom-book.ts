import countries from '../../../../data/adventures/countries.json';
import ancestries from '../../../../data/catalog/ancestries.json';
import religion from '../../../../data/catalog/religion.json';
import type { Region } from '../../../world/region-writer';
import { BookPage } from './book-page';

const people = ancestries.ancestries as Record<string, { name: string } | undefined>;
const domains = religion.domains as Record<string, { name: string; description?: string } | undefined>;
interface Authored { id: string; name?: string; far?: string; heard?: string }
interface Told { region: Region; adventures: { title: string; story: string; about: string[] }[];
  origins: { title: string; choice: string }[] }

// The Kingdom: the one country a table's life begins in, as it is drawn, for its narrator: its people and faith first,
// its towns and who keeps them, its wild places, what was there before, and the troubles it holds.
export class KingdomBook {
  static write({ region, adventures, origins }: Told): string {
    return BookPage.set(`The Kingdom: ${region.name}`, `${this.first(region)}\n\nThis book is the narrator's. What is in it `
      + 'is true of the world; the player finds it out by going, looking and asking.', [
      ['The land', this.land(region)], ['Towns', this.towns(region)], ['Wild places', this.wild(region)],
      ['Before them', this.before(region)],
      ['Troubles in it', adventures.map(a => `- **${a.title}.**${a.story ? ` ${a.story}` : ''}${a.about.length ? ` Heard of as: ${a.about.join('; ')}.` : ''}`)],
      ['Up the roads', this.roads(region)],
      ['Why a life may begin here', origins.map(o => `- **${o.title}.** ${o.choice}`)]]);
  }
  static people(id: string): string { return people[id]?.name.toLowerCase() ?? id.replaceAll('_', ' '); }
  private static first(r: Region): string {
    const [most, ...others] = r.peoples ?? [r.ancestry], faith = domains[r.domain];
    return `${r.name} is a ${r.terrain} country. Most of its people are ${this.people(most!)}`
      + `${others.length ? `, with ${BookPage.list(others.map(p => this.people(p)))} among them` : ''}. They pray to ${r.deity}, for `
      + `${(faith?.name ?? r.domain).toLowerCase()}${faith?.description ? `: ${faith.description}` : '.'}`;
  }
  private static land(r: Region): string[] {
    const beyond = Object.entries(r.beyond ?? {}).map(([side, b]) => `${b.name} to the ${side}`);
    return [...r.land?.length ? [`- By name: ${BookPage.list(r.land.map(l => `${l.name} (a ${l.form})`))}.`] : [],
      `- Its wonder: ${r.wonder.description.replace(/\.?$/, '.')}`, ...beyond.length ? [`- Beyond it: ${BookPage.list(beyond)}.`] : []];
  }
  private static towns(r: Region): string[] {
    return r.settlements.map(s => `- **${s.name}**, a ${s.size} living by ${s.trade}. ${s.innkeeper} keeps ${s.inn}; `
      + `${s.priest} keeps the shrine; ${s.merchant} is the ${s.merchantType}. ${s.traveller}, ${BookPage.a(s.calling)}, is passing through.`);
  }
  private static wild(r: Region): string[] {
    return r.sites.map(s => `- ${s.name}, a ${s.kind}, ${s.hours} hour${s.hours === 1 ? '' : 's'} from the road`
      + `${s.gloss && s.gloss.replace(/\W/g, '') !== s.name.toLowerCase().replace(/\W/g, '') ? `; its name means "${s.gloss}"` : ''}.`);
  }
  private static before({ history: h }: Region): string[] {
    if (!h) { return []; }
    return [...h.makers.map(m => `- **${BookPage.upper(m.epithet)}.** ${m.craft} ${m.belief} ${m.fate}`),
      ...h.successors ? [`- **After them, ${h.successors.were}.** They made ${h.successors.made}. They fell to ${h.successors.fall}.`] : []];
  }
  // The authored countries a road of this one goes to, nearest first, and what is said of each.
  private static roads(r: Region): string[] {
    const [near, farther] = [this.near(r).slice(0, 12), this.near(r).slice(12)];
    return [...near.map(p => `- **${p.name}**, ${p.side}, ${p.hours} hours: ${p.far}.`), ...farther.length
      ? [`- Farther: ${BookPage.list(farther.map(p => `${p.name} (${p.side}, ${p.hours})`))}. plan_story says of any it finds.`] : []];
  }
  static near(r: Region): { id: string; name: string; side: string; hours: number; far: string; heard: string }[] {
    const told = new Map((countries.countries as Authored[]).map(c => [c.id, c]));
    return (r.provinces ?? []).flatMap(({ country, name, gate }) => {
      const { far, heard = '' } = told.get(country) ?? {};
      return gate && far ? [{ id: country, name, side: gate.side, hours: gate.road.hours, far, heard }] : [];
    }).sort((a, b) => a.hours - b.hours);
  }
}
