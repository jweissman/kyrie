import text from '../../../data/generation/deep/wrong.kyrt' with { type: 'text' };
import { KyrTemplates } from '../kyr-template';
import type { Region, Settlement } from '../region-writer';
import { SettlementArchetypes } from '../settlement-archetypes';
import type { DeepLayout } from './deep-layout';
import { DeepPlans } from './deep-plan';
import { DeepPurposes, type DeepPurpose } from './deep-purposes';
import { FirstDeep } from './first-deep';

// The wrong a deep place does to the village over it (OR-13493, DR-545): a few fields of that place's own file, the
// words of data/generation/deep/wrong.kyrt filled from them.
// over: what of the deep place's own file is otherwise where it does a village wrong ({town}, the village).
// works: the thing down there that does it: its room's role, the end of its id, and the state it does it in.
// thing: what is wanted to mend it: the role of the room it lies in, and how it is told. back: the door it opens beside
// the makers' gear, up from it. warned: what is written at the makers' seal in letters anybody reads.
// well: how the village shows it, amiss, and mended with the seal standing (right), broken (ill) or what it kept dead
// (healed); home: the same said by whoever was the worse for it.
export interface Wrong {
  over: Record<string, unknown>;
  works: { role: string; thing: string; amiss: string };
  thing: { role: string; name: string; text: string; seen: string };
  warned: string; back: string; since: string; asked: string; mended: string;
  well: Record<Left, string>; home: Record<Left, string>;
  aims: Record<'tell' | 'cause' | 'thing' | 'mend' | 'home' | 'under' | 'beyond', string>;
}
type Left = 'amiss' | 'right' | 'ill' | 'healed';

export class DeepWrong {
  static readonly template = KyrTemplates.parse(text);
  // The wrong done to a country's village by what lies under its woods, or none.
  static of(region: Region): Wrong | undefined {
    return region.history && DeepPurposes.of(FirstDeep.of(region))?.wrong;
  }
  // What a line of the village's own waits on, where the village has a wrong of its own to tell in its place.
  static unless(region: Region, t: string): string { return this.of(region) ? ` and not ${t}_wronged()` : ''; }
  // What the village's own folk say of it, written with them; and what they ask of the country for it.
  static calls(region: Region, s: Settlement): string[] {
    const wrong = this.of(region);
    return wrong ? KyrTemplates.group(this.template, 'calls', { t: s.id, since: JSON.stringify(wrong.since) }, 'deep wrong')
      : [];
  }
  static exported(region: Region, s: Settlement): string[] { return this.of(region) ? [`${s.id}_wronged`] : []; }
  // A deep place as it is under a village it does wrong to.
  static dress(purpose: DeepPurpose, town: string): DeepPurpose {
    const over = purpose.wrong?.over;
    return over ? SettlementArchetypes.merge(purpose,
      JSON.parse(JSON.stringify(over).replaceAll('{town}', town)) as Record<string, unknown>) as DeepPurpose : purpose;
  }
  static lines(s: Settlement, at: { w: string; site: string; purpose: DeepPurpose; layout: DeepLayout; last: string }):
    string[] {
    const { purpose: { wrong }, layout: { links }, layout } = at;
    const seal = links.find(l => l.mechanism === 'seal'), gear = links.find(l => l.mechanism === 'winch');
    if (!wrong || !seal) { return []; }
    const spring = this.room(at, wrong.works.role), place = this.room(at, wrong.thing.role);
    return [...KyrTemplates.group(this.template, 'wrong', { t: s.id, w: at.w, last: at.last, spring, place,
      works: `${spring}_${wrong.works.thing}`, amiss: wrong.works.amiss, heart: DeepPlans.kept(layout).heart.id,
      seal: `${seal.id}_wall`, sealed: seal.a, ...this.words(wrong, s, at.site) }, 'deep wrong'),
    ...gear ? KyrTemplates.group(this.template, 'back', { w: at.w, upper: gear.a, lower: gear.b,
      back: JSON.stringify(wrong.back) }, 'deep wrong') : []];
  }
  private static room({ w, layout }: { w: string; layout: DeepLayout }, role: string): string {
    const room = layout.levels.flatMap(l => l.rooms).find(r => r.role === role);
    if (!room) { throw new Error(`${w}: its wrong names a room it has not (${role})`); }
    return room.id;
  }
  // The first thing seen of the village: written before its green's own scene, so that the page tells it in its place.
  static seen(region: Region, s: Settlement): string[] {
    const well = this.of(region)?.well.amiss.replaceAll('{town}', s.name);
    return well ? KyrTemplates.group(this.template, 'seen', { t: s.id, wellamiss: JSON.stringify(well) }, 'deep wrong')
      : [];
  }
  // Its words, each as a Kyr string under the name the template has it by: a list's by the list's name and their own.
  private static words(x: Wrong, s: Settlement, site: string): Record<string, string> {
    const { name, text: thingtext, seen: thingseen } = x.thing, healer = `${s.id}_innkeeper`;
    const lists = Object.entries({ well: x.well, home: x.home, aim: x.aims })
      .flatMap(([of, words]) => Object.entries(words).map(([k, v]) => [`${of}${k}`, v] as const));
    const all = { asked: x.asked, mended: x.mended, warned: x.warned, thing: name, thingtext, thingseen,
      ...Object.fromEntries(lists) };
    return Object.fromEntries(Object.entries(all).map(([k, v]) => [k, JSON.stringify(v.replaceAll('{town}', s.name)
      .replaceAll('{site}', site).replaceAll('{priest}', `{${s.id}_priest}`).replaceAll('{healer}', `{${healer}}`)
      .replaceAll('{their}', `{their ${healer}}`))]));
  }
}
