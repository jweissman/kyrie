import { EngineOwned, ModuleWriter, PutQuestions, Reads, type Change, type Operator, type World, type WorldRule }
  from 'kyr-lang';
import type { CampaignEvent } from '../record/command-event';
import { CampaignTick, type TickHost } from './campaign-tick';
import { Happenings, type Happening } from './happening';
import { OneVoice } from './one-voice';
import { Membership } from './membership';
import { RuleTelling, type RuleTold } from './rule-telling';

// What a rule would do and tell now, and of what: its instance, each binding its own identity for the trace and for
// whoever hears the rule.
export interface Telling { rule: WorldRule; instance: string; binding: Record<string, string>; effects: Change[] }
export interface Host { world: World; playerActor?: string | undefined; tickState?: { current: RuleTold } | undefined;
  history?: readonly CampaignEvent[] }
// Whether the company would hear a rule told now, where it is.
export type Hears = (rule: WorldRule, binding: Record<string, string>) => boolean;
// One page tells one story at length (OR-12853): a night at home had told three people's on one, a horse, the
// innkeeper's of a herb and a letter to be read. Somebody's word of three sentences or more is told, and the next waits
// for the company's next act, or a look: it is not done until it is told, so that whatever it asks for is asked from
// then. What answers the act itself never waits, nor what the clock has a part in, a question put, a warning, or
// anything done to the company; and one that waits is told before the company, or whoever tells it, is gone. Where the
// act itself brings somebody to tell of something at length, that is the page's story, and goes first.
// Nor does one breath hold two turns of a talk (OR-14094): somebody who has just answered the company, or been asked
// something that it has now to answer, puts no question of their own until a later act (second). Asked of the dead boy,
// Pernel had said that he would not be long, and asked in the same breath for a lantern to be set down for somebody
// else's mother. Read here, as the world's rules run, and not where a question is lowered: two questions of one person
// come of modules joined at different times, neither of which sees the other.
// Of one command: the world before its act, as the act left it, and the act.
export class OneStory {
  static readonly length = 3;
  private static readonly clock: ReadonlySet<string> = new Set(EngineOwned.clock);
  private readonly waited = new Map<string, World>();
  private wrote?: ReadonlySet<string>;
  private readonly voice: OneVoice;
  constructor(private readonly before: World, private readonly done: World, private readonly act?: Operator) {
    this.voice = new OneVoice(before, act);
  }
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
    if (this.second(host.world, t) || this.voice.waits(host, t, told, hears)) { return true; }
    const waits = this.may(host.world, t) && !Happenings.rouses(t.effects, host.playerActor)
      && OneStory.untold(host, t.instance) && hears(t.rule, t.binding)
      && (told.some(h => OneStory.long(h.text)) || this.answered(host, hears));
    if (waits) { this.waited.set(t.instance, host.world); }
    return waits;
  }
  // What a talk had kept back (OneVoice.owed), done and told as the company goes off from it, before its way's time has
  // passed: it had waited for the company to come again, and a shrine-keeper's asking for a horn might wait for good.
  parting(host: TickHost, happenings: Happening[]): void {
    const t = this.voice.owed(host, (r, b) => CampaignTick.heard(host, r, [this.before], b));
    const told = host.tickState?.current;
    if (!t || !told) { return; }
    const { rule, binding, effects, instance } = t, prior = host.world;
    const next = prior.apply(CampaignTick.yielding(host, rule, effects));
    host.commitPaid(next, { rule: rule.id });
    happenings.push(Happenings.went(Happenings.heard(instance, RuleTelling.of(told, rule, instance), rule,
      { prior, next, effects, player: host.playerActor, binding, you: Membership.you(host) })));
  }
  // Whether a rule is somebody's question that would be their second turn in the one breath: put as they answer or are
  // asked something, unless what was said opened it, in its own story ("'Good. And will you carry it?'"); or put over
  // one the company has asked of them and has the answers to still before it, whichever story each is of.
  private second(world: World, { rule, binding }: Telling): boolean {
    const who = PutQuestions.putBy(rule), { '?c': actor, '?s': site } = binding;
    if (!who || !actor) { return false; }
    const is = { actor, site: site ?? world.one('at', actor) ?? '' }, { act } = this;
    return !!act && act.speaker === who && !!(act.topic || act.answers) && !this.opened(world, { rule, binding }, act)
      || OneStory.owed(world, who, is);
  }
  // Whether the company has the answers still before it to something it has asked them, or they it.
  static owed(world: World, who: string, is: { actor: string; site: string }): boolean {
    return world.module.actions.some(a => a.topic && a.answers && a.speaker === who && world.test(a.requires, is));
  }
  // What the act itself made theirs to ask, in its own story: the next of theirs, where it answered one of theirs (the
  // captain at the mill asks what the company is, and then for its word); or one not theirs before it, had they been
  // spoken to and owed no answer.
  private opened({ module }: World, { rule, binding }: Pick<Telling, 'rule' | 'binding'>, act: Operator): boolean {
    const who = rule.place!, company = binding['?c']!, theirs = module.actions.find(a => `${a.id}_put` === rule.id);
    if (theirs?.identity?.installation !== act.identity?.installation) { return false; }
    const free = this.before.apply([...PutQuestions.greeting(who, company),
      { kind: 'retract', call: ModuleWriter.call(PutQuestions.relation, who, company) }]);
    return !!act.answers && !!module.rules?.some(r => r.id === `${act.answers}_put`) || !free.test(rule.when, binding);
  }
  private static untold(host: Host, instance: string): boolean {
    return host.tickState?.current.standing?.[instance] === undefined;
  }
  // Whether the act has brought somebody to tell of something at length, whose turn in the pass is still to come: asked
  // only where one that can wait is about to be told, a few times in a game.
  private answered({ world, tickState }: Host, hears: Hears): boolean {
    return (world.module.rules ?? []).some(r => OneStory.long(r.say ?? '') && this.reads(world, r, this.written)
      && CampaignTick.instances(r, world).map(([effects, binding]) => OneStory.telling(r, binding, effects))
        .some(t => this.answers(world, t) && hears(r, t.binding) && OneStory.untold({ world, tickState }, t.instance)));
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
