import seen from '../../../data/generation/deep/wrongs.json';
import { KyrTemplates } from '../kyr-template';
import type { Region, Settlement } from '../region-writer';
import { SettlementArchetypes } from '../settlement-archetypes';
import type { DeepLayout } from './deep-layout';
import { DeepMechanisms } from './deep-mechanisms';
import { DeepPlans } from './deep-plan';
import { DeepPurposes, type DeepPurpose } from './deep-purposes';
import { FirstDeep } from './first-deep';

// The wrong a deep place does to the village over it (OR-13493, DR-545): a few fields of that place's own file, the
// words of data/generation/deep/mechanisms.kyrt filled from them.
// over: what of the deep place's own file is otherwise where it does a village wrong ({town}, the village).
// works: the thing down there that does it: its room's role, the end of its id, and the state it does it in; and made,
// its own words where the deep has no such thing of its own: a place kept for the thing wanted, empty or laid in.
// thing: what is wanted to mend it: the role of the room it lies in, and how it is told. back: the door it opens beside
// the makers' gear, up from it. warned: what is written at the makers' seal in letters anybody reads.
// told: what the one left behind at the stair's foot says of it, and of what the keeper cannot bear; held: that brought
// to the seal, and those behind it kept from coming up (the seal's own loosed.held). A deep place without a bane has
// none.
// changed: what it did to whoever had the thing wanted, as somebody at home sees it (touched), or did not,
// by what the keeper cannot bear carried beside it (spared);
// and what is seen of it as the thing is taken (begun).
// signs: how the village shows it, amiss, and mended with the seal standing (right), broken (ill) or what it kept dead
// (healed); home: the same said by whoever was the worse for it, and still, to a company home with nothing done.
export interface Wrong {
  over: Record<string, unknown>;
  works: { role: string; thing: string; amiss: string;
    made?: Record<'name' | 'empty' | 'laid' | 'lay' | 'lift', string> };
  thing: { role: string; name: string; text: string; seen: string };
  warned: string; back?: string; told?: string; held?: string; since: string; asked: string; mended: string;
  signs: Record<Left, string>; home: Record<Left | 'still', string>;
  changed: { touched: string; spared?: string; begun?: string };
  aims: Record<'tell' | 'cause' | 'thing' | 'mend' | 'home' | 'under' | 'beyond', string>;
}
// A deep place as it lies under a village: its id and name, and the country beside the village, as it is named.
interface Under { w: string; site: string; wild: string; purpose: DeepPurpose; layout: DeepLayout; last: string }
type Left = 'amiss' | 'right' | 'ill' | 'healed';

export class DeepWrong {
  // The wrong done to a country's village by what lies under its woods, or none.
  static of(region: Region): Wrong | undefined {
    return region.history && DeepPurposes.of(FirstDeep.of(region))?.wrong;
  }
  // What a line of the village's own waits on, where the village has a wrong of its own to tell in its place.
  static unless(region: Region, t: string): string { return this.of(region) ? ` and not ${t}_wronged()` : ''; }
  // What the village's own folk say of it, written with them; and what they ask of the country for it.
  static calls(region: Region, s: Settlement): string[] {
    const wrong = this.of(region);
    return wrong ? this.kyr('wrongcalls', { t: s.id, since: JSON.stringify(wrong.since) }) : [];
  }
  static exported(region: Region, s: Settlement): string[] { return this.of(region) ? [`${s.id}_wronged`] : []; }
  // A deep place as it is under a village it does wrong to.
  static dress(purpose: DeepPurpose, town: string): DeepPurpose {
    const over = purpose.wrong?.over;
    return over ? SettlementArchetypes.merge(purpose,
      JSON.parse(JSON.stringify(over).replaceAll('{town}', town)) as Record<string, unknown>) as DeepPurpose : purpose;
  }
  // What it does to the village, and all that comes of it.
  static lines(s: Settlement, at: Under): string[] {
    const { purpose: { wrong, bane }, layout: { links }, layout, w } = at;
    const seal = links.find(l => l.mechanism === 'seal'), gear = links.find(l => l.mechanism === 'winch');
    if (!wrong || !seal) { return []; }
    const spring = this.room(at, wrong.works.role), lost = `${s.id}_overdue`, q = JSON.stringify;
    const values = { t: s.id, w, last: at.last, spring, place: this.room(at, wrong.thing.role), lost,
      works: `${spring}_${wrong.works.thing}`, amiss: wrong.works.amiss, heart: DeepPlans.kept(layout).heart.id,
      seal: `${seal.id}_wall`, sealed: seal.a, bane: bane?.item ?? '',
      but: bane && wrong.changed.spared ? ` and not holding(party, ${bane.item})` : '', ...this.words(wrong, s, at) };
    const more: [string, unknown, Record<string, string>?][] = [['wrongworks', wrong.works.made],
      ['wrongchanged', wrong.changed], ['wrongbegun', wrong.changed.begun],
      ['wrongspared', bane && wrong.changed.spared], ['wrongtold', bane && wrong.told],
      ['wrongheld', bane && wrong.held],
      ['wrongback', gear && wrong.back, { upper: gear?.a ?? '', lower: gear?.b ?? '', back: q(wrong.back) }]];
    return [this.kyr('wrong', values), ...more.map(([group, has, own]) => has ? this.kyr(group, { ...values, ...own }) : [])]
      .flat();
  }
  private static kyr(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(DeepMechanisms.template, group, values, 'deep wrong');
  }
  private static room({ w, layout }: Under, role: string): string {
    const room = layout.levels.flatMap(l => l.rooms).find(r => r.role === role);
    if (!room) { throw new Error(`${w}: its wrong names a room it has not (${role})`); }
    return room.id;
  }
  // The first thing seen of the village: written before its green's own scene, so that the page tells it in its place.
  static seen(region: Region, s: Settlement): string[] {
    const wrong = this.of(region), site = '', wild = this.wild(region);
    return wrong ? this.kyr('wrongseen', { t: s.id, signamiss: this.words(wrong, s, { site, wild }).signamiss! }) : [];
  }
  // The country beside its village, as its archetype names it.
  static wild(region: Region): string {
    return (SettlementArchetypes.of(region.terrain) ?? SettlementArchetypes.woods).words.wild;
  }
  // Its words, each as a Kyr string under the name the template has it by: a list's by the list's name and their own.
  private static words(x: Wrong, s: Settlement, { site, wild }: Pick<Under, 'site' | 'wild'>):
    Record<string, string> {
    const { name, text: thingtext, seen: thingseen } = x.thing, { made } = x.works, healer = `${s.id}_innkeeper`;
    const lists = Object.entries({ sign: x.signs, home: x.home, aim: x.aims, changed: { ...seen, ...x.changed },
      made: made ?? {} })
      .flatMap(([of, words]) => Object.entries(words).map(([k, v]) => [`${of}${k}`, v] as const));
    const all = { asked: x.asked, mended: x.mended, warned: x.warned, thing: name, thingtext, thingseen,
      made: made?.name ?? '', told: x.told ?? '', held: x.held ?? '', ...Object.fromEntries(lists) };
    const named = { town: s.name, site, wild, priest: `{${s.id}_priest}`, healer: `{${healer}}`,
      their: `{their ${healer}}`, lost: `{${s.id}_overdue}` };
    return Object.fromEntries(Object.entries(all).map(([k, v]) => [k, JSON.stringify(Object.entries(named)
      .reduce((said, [n, by]) => said.replaceAll(`{${n}}`, by), v))]));
  }
}
