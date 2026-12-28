import { KyrObjectives, ModuleSource, type Module, type Objective, type Predicate } from 'kyr-lang';
import type { Campaign } from '../campaign/campaign';
import { Undertakings } from '../presentation/undertakings';
import { AimSuccession, type AimGone, type SucceededBy, type Successor } from '../session/aim-succession';
import type { Journey } from '../session/journey';
import { AimUntied } from './aim-untied';
import type { WhySources } from './why-sources';

// An aim ended in the steps played: the step, the watch, how it ended and by which fact (AimsConcluded's record; none
// where the record can name nothing), what arose with its going, and every way there was on from it, the first taken.
export interface Ending { aim: string; step: string; watch: number; ended?: { how: string; by: string };
  gone: AimGone; ways: Successor[] }

// `kyrie inspect --why process` of an aim (an Objective, by its id): what ends it, what may follow it, and, through the
// steps played, what ended it, which aims could have followed, which did, by which way, where each is written, and
// whether a name chose it (OR-12937). Until then an author who renamed a stage changed what was followed, and only the
// engine's source could say so. The aim is followed from when it is first held, as a player's own choice, and so is
// each aim it goes on into.
//   bin/kyrie inspect --why process <campaign.json> | --world <seed> <aim> [step ...]
export class WhyAim {
  static readonly ways: Record<SucceededBy, string> = {
    end: 'has the same end (until)',
    name: 'is named alike but for its last word',
    door: 'is the first of the adventure this one leads to',
    lone: 'is the one aim that arose with it',
    errand: 'is the one aim of its own story that arose with it',
    taught: 'is the one aim opened by what this story taught',
    meanwhile: 'is the one other of its story still held, while its next part is out of reach' };
  // The aims a name asks for: its id, or its id as its module has it.
  static found(module: Module, name: string): Objective[] {
    return (module.objectives ?? []).filter(o => o.id === name || o.id.endsWith(`__${name}`));
  }
  // Plays the steps, the aim followed from when it is held, keeping each end of it and of those it goes on into.
  static async play(j: Journey, steps: string[], aim: string): Promise<Ending[]> {
    const endings: Ending[] = [], before = AimSuccession.witness, seen: Omit<Ending, 'step' | 'watch'>[] = [];
    AimSuccession.witness = this.witnessed.bind(this, seen);
    try {
      await this.follow(j, aim, endings);
      for (const step of steps) {
        const at = j.taken.length;
        await j.step(step);
        const act = j.taken.slice(at).at(-1);
        endings.push(...seen.splice(0).map(e => ({ ...e, step: act?.label ?? step, watch: j.watch() })));
        await this.follow(j, aim, endings);
      }
    } finally { AimSuccession.witness = before; }
    return endings;
  }
  // Until it has ended once, it is the aim followed whenever it is held.
  private static async follow(j: Journey, aim: string, endings: Ending[]): Promise<void> {
    const { campaign } = j;
    if (endings.some(e => e.aim === aim) || Undertakings.followed(campaign)?.id === aim) { return; }
    if (Undertakings.held(campaign).some(o => o.id === aim)) { await j.perform(`follow:${aim}`); }
  }
  private static witnessed(seen: Omit<Ending, 'step' | 'watch'>[], campaign: Campaign, gone: AimGone) {
    const how = (campaign.history.at(-1)?.consequences ?? [])
      .flatMap(c => c.kind === 'aim' && c.aim === gone.aim ? [{ how: c.ended, by: c.by }] : [])[0];
    seen.push({ aim: gone.aim, ...how ? { ended: how } : {}, gone, ways: AimSuccession.all(campaign, gone) });
  }
  static async report(j: Journey, o: Objective, endings: Ending[], sources?: WhySources): Promise<string[]> {
    const told = await Promise.all(endings.map(e => this.told(j, e, sources)));
    const held = Undertakings.held(j.campaign).some(x => x.id === o.id);
    return [`aim ${await this.said(o, sources)}`, `  "${this.own(o, o.text)}"`, `  held while: ${this.condition(o, o.when)}`,
      `  ends: ${this.end(o)}`, ...await this.may(j.campaign.module, o, sources),
      ...told.flat(), ...endings.some(e => e.aim === o.id) ? []
        : [`  ended: not in the steps played; it is ${held ? 'held' : 'not held'} now`]];
  }
  private static end(o: Objective): string {
    const denied = KyrObjectives.denied(o);
    return o.until ? `when ${this.condition(o, o.until)} (until)`
      : denied ? `when ${this.condition(o, denied)}, the one thing that its condition denies`
        : 'with its condition; which part of that it is for, it does not say (give it an until)';
  }
  // What of the source alone says which may follow it: an aim of the same end, and one named alike.
  private static async may(module: Module, o: Objective, sources?: WhySources): Promise<string[]> {
    const end = o.until && JSON.stringify(o.until), others = (module.objectives ?? []).filter(x => x.id !== o.id);
    const by = others.flatMap(x => [...end && x.until && JSON.stringify(x.until) === end ? [{ x, by: 'end' as const }] : [],
      ...Undertakings.part(x.id, o.id) ? [{ x, by: 'name' as const }] : []]);
    const lines = by.map(async ({ x, by: way }) => `    ${await this.said(x, sources)}: ${this.ways[way]}`);
    return ['  as written, goes on into the one aim of its story that arises with its going'
      + `${lines.length ? '; and before any other:' : ''}`, ...await Promise.all(lines)];
  }
  private static async told(j: Journey, e: Ending, sources?: WhySources): Promise<string[]> {
    const at = j.campaign.module.objectives!.find(o => o.id === e.aim)!, [on, next] = e.ways;
    const could = [...new Map([...e.gone.arisen, ...e.ways.map(w => w.next)].map(o => [o.id, o])).values()];
    const lines = could.map(async o => {
      const ways = e.ways.filter(w => w.next.id === o.id).map(w => this.ways[w.by]);
      return `    ${await this.said(o, sources)}: ${e.gone.arisen.includes(o) ? 'arose with its going' : 'was held already'}; `
        + `${ways.length ? ways.join('; ') : 'nothing ties it to this one'}`;
    });
    const story = Undertakings.story(e.aim);
    const passed = e.gone.held.filter(o => !could.includes(o) && Undertakings.story(o.id) === story);
    return [`  ended: ${this.local(at)}, by "${e.step}" (watch ${e.watch}): ${e.ended
      ? `${e.ended.how}, by ${this.own(at, e.ended.by)}` : 'over, by nothing its source names'}`,
    ...lines.length ? ['    could have followed:', ...(await Promise.all(lines)).map(l => `  ${l}`)]
      : ['    could have followed: none, no aim having arisen with its going'],
    ...passed.length ? [`    held already, and so not gone on into: ${passed.map(o => this.local(o)).join(', ')}`] : [],
    `    followed: ${on ? `${this.local(on.next)}, as it ${this.ways[on.by]}` : 'none'}`,
    ...on ? [`    chosen by a name: ${on.by === 'name' ? this.renamed(on, next) : 'no'}`] : [this.untied(at, e.gone)]];
  }
  // Why none was, and what the author would write for one to be.
  private static untied(at: Objective, gone: AimGone): string {
    const { why, on, more } = AimUntied.of(at, gone), end = on && AimUntied.end(on);
    if (!on || !end) { return `    why none: ${why}; an aim of its story with the same end (until) would be followed`; }
    const until = `until ${this.condition(on, end)}`, name = this.local(on);
    return `    why none: ${why}; one end (until) ties ${more ? 'one of its story' : name} to it${more ? `, as ${name}` : ''}: `
      + `${this.local(at)} when ${this.condition(at, at.when)} ${until}${on.until ? '' : `, and ${name} ${until}`}`;
  }
  // What would have been followed, had the two not been named alike.
  private static renamed(on: Successor, next: Successor | undefined): string {
    return !next ? 'yes; renamed, none would be followed'
      : next.next.id === on.next.id ? `yes; renamed, it would be followed still, as it ${this.ways[next.by]}`
        : `yes; renamed, ${this.local(next.next)} would be followed, as it ${this.ways[next.by]}`;
  }
  // An aim by its id, and where it is written.
  private static async said(o: Objective, sources?: WhySources): Promise<string> {
    const line = await sources?.declared(o.id, 'Objective');
    return `${this.local(o)}${line ? `, written at ${line.file}:${line.line}` : ''}`;
  }
  private static local(o: Objective): string { return o.id.replace(/^.*?__/, ''); }
  private static condition(o: Objective, p: Predicate): string { return this.own(o, ModuleSource.condition(p)); }
  // Its own names for what the installation renamed.
  private static own(o: Objective, text: string): string {
    const prefix = /^(.*?)__/.exec(o.id)?.[1];
    return prefix ? text.replaceAll(`${prefix}__`, '') : text;
  }
}
