import type { Predicate, VocabularyContext } from 'kyr-lang';
import { RegionGeography } from './region-geography';
import { RegionRenewal } from './region-renewal';
import { RegionRumours } from './region-rumours';
import { RegionSites } from './region-sites';
import { RegionStock } from './region-stock';
import { SettlementWriter, type Known } from './settlement-writer';
import { Village } from './village';
import type { Region, Site } from './region-writer';
import type { WorkPlan } from './history/work-plans';
import { KyrTemplates } from './kyr-template';
import { WrittenKyr } from './written-kyr';
import text from '../../data/generation/works/renewal.kyrt' with { type: 'text' };

// Who hears of it, and who else would where they cannot: whoever sent the company there, or the keeper at home.
interface Hearers { hearer: Known; others: (Known & { as: 'sender' | 'home' })[] }

// What a work's end is answered by (OR-11793; DR-467). Its aim is to go and see, over in its far room, and nobody had
// heard what was found there. Whoever of the nearest town told of the work now does (the hook its plan drew), or its
// innkeeper. They answer what was done there: what lived in it dead or left be, its treasure in hand or not
// (OR-12078); and know of the next. Its Kyr is the author's, in data/generation/works/renewal.kyrt.
export class RegionHomecoming {
  static readonly template = KyrTemplates.parse(text);
  static work(region: Region, site: Site, at: { plan: WorkPlan; written: string[]; values: Record<string, string>;
    taken: Record<string, string>; vocabulary: VocabularyContext }): string[] {
    const { written, values } = at, w = site.id, kyr = WrittenKyr.of(written, at.vocabulary), { module } = kyr;
    const aim = module.objectives?.find(o => o.id === `${w}_sought`), far = aim && this.far(aim.when);
    if (!far) { return []; }
    const hears = this.hearers(region, module.actions.find(a => a.id === `${w}_hook`)?.speaker, values.town!);
    const treasure = module.initial.flatMap(c => c.kind === 'assert' && c.call.name === 'itemKind'
      && c.call.args[1] === values.rich ? [c.call.args[0]!] : [])[0];
    const near = this.near(region, site, at.taken), to = { w, far, town: values.town!, ...this.telling(w, hears) };
    const { keeper, keeperat } = values as { keeper: string; keeperat: string }, known = near.map(n => n.known).join(' ');
    // Of the two things asked, each the next step of the other once it is paid (OR-13140); alone, of nothing.
    const lived = this.lived(region, site, at.plan, kyr);
    return [...this.declared('told', { ...to, keeper, keeperat, known,
      ...lived, fetched: treasure ? `after ${w}_fetched ` : '', smoked: lived.dweller ? `after ${w}_smelt ` : '',
      ...treasure ? { wanted: 'yes', treasure, kept: kyr.holder(treasure) ?? treasure,
        lies: kyr.room(treasure) ?? far, rich: values.rich!, richname: values.richname!,
        price: values.richworth! } : {} }),
    ...near.flatMap(n => this.declared('next', { ...to, ...n })),
    ...this.others(w, hears).flatMap(o => [...this.declared('other', { ...to, known, ...o }),
      ...near.flatMap(n => this.declared('next', { ...to, ...o, ...n, n: `${n.n}_${o.as}` }))])];
  }
  // Who hears of a work's end, by who they are and not by how their id is spelled (OR-13307): whoever of a settlement
  // its plan has tell of it, or the innkeeper of the settlement nearest. And, where that one cannot, the others: a
  // traveller of the next settlement, who may have been the one to send the company; and whoever keeps the house a
  // life sets out from (the village's healer), where who should have heard is dead, or has come along.
  static hearers(region: Region, told: string | undefined, town: string): Hearers {
    const teller = SettlementWriter.who(region, told), sent = teller?.role === 'traveller' && teller.of.id !== town;
    const near = region.settlements.find(s => s.id === town)!;
    const home = Village.town(region) ? region.settlements[0]! : near;
    const hearer = teller && !sent ? teller : SettlementWriter.person(region, near, 'innkeeper');
    const keeper = SettlementWriter.person(region, home, 'innkeeper');
    return { hearer, others: [...sent ? [{ ...teller, as: 'sender' as const }] : [],
      ...keeper.id === hearer.id ? [] : [{ ...keeper, as: 'home' as const }]] };
  }
  // When its own hearer is the one to be told: there to hear it, and no traveller sent the company; and when each other
  // is, as the template asks it.
  static telling(w: string, { hearer, others }: Hearers): Record<string, string> {
    return { hearer: hearer.id, hearerat: hearer.at, hears: [`able(${hearer.id})`, `not travelsWith(${hearer.id}, party)`,
      ...others.some(o => o.as === 'sender') ? [`not ${w}_sent_by()`] : []].join(' and ') };
  }
  static others(w: string, { hearer, others }: Hearers): Record<string, string>[] {
    const sent = others.some(o => o.as === 'sender');
    return others.map(o => ({ as: o.as, [o.as]: 'yes', main: hearer.id, hearer: o.id, hearerat: o.at,
      open: o.as === 'sender' ? `${w}_sent_by()` : `not ${w}_hears()${sent ? ` and not ${w}_sent_by()` : ''}` }));
  }
  // What lives there that the company may have to answer for: the first of those its plan wrote who are not peaceable,
  // or what dens in it, and the room they are met in; and what will move in after them. Nobody where nothing would: a
  // great work's keeper is a story of its own.
  private static lived(region: Region, site: Site, plan: WorkPlan, kyr: WrittenKyr): Record<string, string> {
    const taken = RegionRenewal.taken(region, site, plan);
    const who = taken && (kyr.dwellers()[0] ?? RegionStock.denned(region, site, { great: false, kyr }));
    return who ? { dweller: who.id, seen: who.room, lair: taken.lair, comers: taken.comers, told: taken.told,
      thanks: taken.thanks } : {};
  }
  private static declared(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.declaredWhere(this.template, group, values, 'homecoming');
  }
  // The room an aim is over in: the one it says the company has not been to.
  private static far(when: Predicate): string | undefined {
    if (when.kind === 'and') { return this.far(when.left) ?? this.far(when.right); }
    return when.kind === 'not' && when.value.kind === 'call' && when.value.name === 'been' ? when.value.args[1] : undefined;
  }
  // The two nearest other works an innkeeper would tell a newcomer of (RegionRumours.told), none a story has taken: the
  // second is spoken of where the company has been to the first (s8's third tower was answered with its second).
  private static near(region: Region, site: Site, taken: Record<string, string>): Record<string, string>[] {
    const from = RegionGeography.spot(region, site.cell!);
    const near = RegionRumours.told(region).filter(s => s.site !== site && s.site.work && !taken[s.site.id]
      && s.site.cell !== undefined).map(s => ({ s,
      d: Math.hypot(...RegionGeography.spot(region, s.site.cell!).map((v, i) => v - from[i]!)) }))
      .sort((a, b) => a.d - b.d).slice(0, 2).map(n => n.s);
    return near.map((s, i) => {
      const next = s.site.id, open = `${i ? `been(party, ${near[0]!.site.id}) and ` : ''}not been(party, ${next})`;
      return { next, n: String(i + 1), open, nextwhere: RegionSites.where(s, region),
        known: `If ${open} { Assert knows(actor, ${next}_named). Assert knows(actor, ${next}_found). }` };
    });
  }
}
