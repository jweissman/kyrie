import { EngineOwned, ModuleWriter, Reads, type Change, type Module, type World, type WorldRule } from 'kyr-lang';
import type { CampaignEvent } from '../record/command-event';
import { CampaignTick } from './campaign-tick';
import { Happenings, type Happening } from './happening';
import type { RuleTold } from './rule-telling';

// What a rule would do and tell now, and of what: its instance, each binding its own identity for the trace and for
// whoever hears the rule.
interface Telling { rule: WorldRule; instance: string; binding: Record<string, string>; effects: Change[] }
interface Host { world: World; playerActor?: string | undefined; tickState?: { current: RuleTold } | undefined }
// Whether the company would hear a rule told now, where it is.
type Hears = (rule: WorldRule, binding: Record<string, string>) => boolean;
// One page tells one story at length (OR-12853): a night at home had told three people's on one, a horse, the
// innkeeper's of a herb and a letter to be read. Somebody's word of three sentences or more is told, and the next waits
// for the company's next act, or a look: it is not done until it is told, so that whatever it asks for is asked from
// then. What answers the act itself never waits, nor what the clock has a part in, a question put, a warning, or
// anything done to the company; and one that waits is told before the company, or whoever tells it, is gone. Where the
// act itself brings somebody to tell of something at length, that is the page's story, and goes first.
// Of one command: the world before its act, and as the act left it.
export class OneStory {
  static readonly length = 3;
  private static readonly clock: ReadonlySet<string> = new Set(EngineOwned.clock);
  // A module's rules that tell of something at length, picked out once.
  private static readonly tellers = new WeakMap<Module, readonly WorldRule[]>();
  private readonly waited = new Map<string, World>();
  private wrote?: ReadonlySet<string>;
  constructor(private readonly before: World, private readonly done: World) {}
  static telling(rule: WorldRule, binding: Record<string, string>, effects: Change[]): Telling {
    const of = Object.values(binding);
    return { rule, binding, effects, instance: of.length ? `${rule.id}@${of.join(',')}` : rule.id };
  }
  // Whether words are told at length: their sentences, a quotation's among them.
  static long(text: string): boolean { return (text.match(/[.!?](?=['’”"]?(?:\s|$))/g)?.length ?? 0) >= this.length; }
  // Whether a command's page has a story on it already.
  static told(perceptions: CampaignEvent['perceptions']): boolean {
    return !!perceptions?.some(p => p.kind === 'event' && this.long(p.text));
  }
  // A staging's condition that asks whether the company has stopped a while: what somebody brings up when there is time
  // for it (a favour, a pleasure), which a page with a story on it is not.
  static idle(world: World, awaits: string | undefined): boolean {
    return !!awaits && Reads.names(world.module, [ModuleWriter.call(awaits)]).includes('lingered');
  }
  // Whether this one is a second story on the page, which waits where the company hears it; never one told already and
  // holding still, whose words are none now (RuleTelling.holds).
  waits(host: Host, t: Telling, told: readonly Happening[], hears: Hears): boolean {
    const waits = this.may(host.world, t) && !Happenings.rouses(t.effects, host.playerActor)
      && OneStory.untold(host, t.instance) && hears(t.rule, t.binding)
      && (told.some(h => OneStory.long(h.text)) || this.answered(host, hears));
    if (waits) { this.waited.set(t.instance, host.world); }
    return waits;
  }
  private static untold(host: Host, instance: string): boolean {
    return host.tickState?.current.standing?.[instance] === undefined;
  }
  // Whether the act has brought somebody to tell of something at length, whose turn in the pass is still to come.
  private answered(host: Host, hears: Hears): boolean {
    const { module } = host.world;
    const tellers = OneStory.tellers.get(module) ?? (module.rules ?? []).filter(r => OneStory.long(r.say ?? ''));
    OneStory.tellers.set(module, tellers);
    return tellers.some(r => this.reads(host.world, r, this.written) && CampaignTick.instances(r, host.world)
      .map(([effects, binding]) => OneStory.telling(r, binding, effects))
      .some(t => this.answers(host.world, t) && hears(r, t.binding) && OneStory.untold(host, t.instance)));
  }
  // The world one that has waited was last to be heard in, by this command or the one before; none, where it is new.
  since(t: Telling): World[] {
    const waited = this.waited.get(t.instance);
    if (waited) { return [waited]; }
    return this.may(this.before, t) && this.before.test(t.rule.when, t.binding) ? [this.before] : [];
  }
  // Somebody's word at length, nothing of the clock in its condition, which the act is not what makes hold.
  private may(world: World, t: Telling): boolean {
    const { rule } = t;
    return !(rule.upkeep || rule.late || rule.again) && !!(rule.by || rule.anchor === 'near')
      && OneStory.long(rule.say ?? '') && !this.reads(world, rule, OneStory.clock) && !this.answers(world, t);
  }
  // Whether one answers the act: it turns on something the act wrote, and did not hold before it.
  private answers(world: World, { rule, binding }: Telling): boolean {
    return this.reads(world, rule, this.written) && !this.before.test(rule.when, binding);
  }
  private reads(world: World, rule: WorldRule, names: ReadonlySet<string>): boolean {
    return Reads.names(world.module, [rule.when]).some(n => names.has(n));
  }
  private get written(): ReadonlySet<string> {
    return this.wrote ??= new Set(this.done.delta(this.before).changes.map(c => c.name));
  }
}
