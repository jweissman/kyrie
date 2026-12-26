import { ChoiceList, type Choice } from '../presentation/choice-list';
import type { Screen } from '../presentation/screen-types';
import type { Offered } from './journey';
import type { CampaignEvent } from '../record';

// A choice a journey can take, by its label under the headings it sits in (see Journey.choices).
export interface Leaf { label: string; command: string; act?: string; does?: string; grave?: string; was?: string }
// The screen's choices flattened for a journey to find by their words: a group's children under its label, a thing's
// acts under its name; each with its command, the act its row carries (OR-8750) and what kind of act it is.
export class JourneyChoices {
  // What a command told, as its event says it: what was perceived, then the answer.
  static told(event: CampaignEvent): string {
    return ' ' + [...(event.perceptions ?? []).map(p => p.text), event.response ?? ''].join(' ');
  }
  // The choices a screen offers, its rows' leaves each with its heading (Journey.choices).
  static listed(screen: Screen): Offered[] {
    const out: Offered[] = [];
    const ways = this.entered(screen);
    for (const section of ChoiceList.explore(screen)) {
      for (const c of this.leaves(section.choices)) {
        const way = ways.get(c.command), was = way && ChoiceList.byWay(way, c.label);
        out.push({ ...c, full: `${section.title}: ${c.label}`, ...was && was !== c.label ? { was } : {} });
      }
    }
    for (const section of ChoiceList.pack(screen)) {
      for (const c of this.leaves(section.choices, 'Pack › ')) { out.push({ ...c, full: c.label }); }
    }
    for (const item of screen.items) {
      for (const c of this.acts(item.acts, `${item.name}: `)) { out.push({ ...c, full: c.label }); }
    }
    return out;
  }
  // The ways in told by their place alone, no other way in being known (OR-12160), by the command that goes in: a step
  // written with the way's own name ("Into the keep by the gate") is that way still.
  private static entered(screen: Screen): Map<string, Screen['exits'][number]> {
    return new Map(screen.exits.filter(e => e.transition === 'enter' && !e.several && !e.oneWay)
      .flatMap(e => e.acts.flatMap(a => a.command ? [[a.command, e] as const] : [])));
  }
  static leaves(list: Choice[], trail = ''): Leaf[] {
    return list.flatMap(c => c.children ? this.leaves(c.children, `${trail}${c.label} › `)
      : c.command ? [{ label: trail + c.label, command: c.command, ...c.act ? { act: c.act } : {},
        ...c.does ? { does: c.does } : {},
        ...c.grave ? { grave: c.grave } : {},
        ...c.id.split('/').length > 2 ? { was: c.id.replace(/(^|\/)\d+:/g, '$1').split('/').slice(1).join(' › ') } : {} }]
        : []);
  }
  static acts(acts: { label: string; command?: string; children?: { label: string; command?: string }[] }[],
    trail: string): { label: string; command: string }[] {
    return acts.flatMap(a => a.children ? this.acts(a.children, `${trail}${a.label} › `)
      : a.command ? [{ label: trail + a.label, command: a.command }] : []);
  }
}
