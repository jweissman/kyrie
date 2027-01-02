import { EngineOwned, EntityIndex, LineIndex, ModuleWriter, PutQuestions, QueryIndex, Reads, type Call,
  type Operator, type Predicate, type World, type WorldRule } from 'kyr-lang';
import { InstalledBy } from '../installed-by';
import type { CampaignEvent } from '../record/command-event';
import { Services } from '../record/services';
import { EventDelta } from '../record/event-delta';
import { Anchoring } from './anchoring';
import { CampaignTick } from './campaign-tick';
import { Happenings, type Happening } from './happening';
import type { Hears, Host, Telling } from './one-story';

// One person says one thing unasked as the company comes in (OR-14244): what is nearest to what it has just done, and
// what they have of another story waits for its next act there, a talk with them included, or the next time it comes.
// Up from the crypt with the founder's tub, a company had been told by the shrine-keeper, in the one breath, of a party
// gone in for a king's horn, of the bed there was for it, since it had left the founder his bracers, and of the seed he
// lent every farm.
// Nor is anybody's said on a turn of a talk, which holds the answer and what can be said next: it is for the company's
// next act that is none, and where that takes it away from whoever has it to say, is said as it goes.
// What answers an act done where they are is that act's own; nor does a question put wait here (OneStory), nor what
// they have called the company over to hear, nor what the clock has a part in, nor a warning of who lies in wait, nor
// anything done to the company; and what one story has them say is one thing, as its author wrote it.
export class OneVoice {
  private static readonly clock: ReadonlySet<string> = new Set(EngineOwned.clock);
  constructor(private readonly before: World, private readonly act?: Operator) {}
  waits(host: Host, t: Telling, told: readonly Happening[], hears: Hears): boolean {
    const { world, playerActor: player } = host, { rule, binding } = t;
    const said = OneVoice.speaker(rule) ?? '', by = binding[said] ?? said;
    if (!by || !player || !this.unasked(host, t)) { return false; }
    if (Services.turn(this.act) && hears(rule, binding)) { return true; }
    // Kept back, and the company gone from them: it is for the next time.
    if (!hears(rule, binding)) {
      return rule.anchor === 'near' && Anchoring.perceives(this.before, player, by, 'near');
    }
    const others = (world.module.rules ?? []).filter(r => OneVoice.speaker(r) === by && OneVoice.apart(r, rule));
    if (!others.length) { return false; }
    const ids = new Set(others.map(r => r.id));
    if (told.some(h => ids.has(h.id.split('@')[0]!)) || this.toldNow(world, player, by).some(f =>
      InstalledBy.entity(world.module, f) !== InstalledBy.of(rule))) { return true; }
    const mine = OneVoice.since(host, rule);
    return others.some(r => OneVoice.since(host, r) > mine && CampaignTick.instances(r, world)
      .map(([effects, b]) => ({ rule: r, binding: b, effects, instance: r.id }))
      .some(x => this.unasked(host, x) && hears(r, x.binding)));
  }
  // What a talk alone kept back, as the company goes off straight from a turn of it: one word of somebody's there, as
  // the world stood before it went. hears: whether it would have heard one there.
  owed(host: Host, hears: Hears): Telling | undefined {
    const { before } = this, { playerActor: player, history } = host, last = history?.at(-1);
    if (!player || !last || !OneVoice.turned(before, last) || !this.came(host.world, player)) { return undefined; }
    const here = before.one('at', player);
    for (const rule of before.module.rules ?? []) {
      const said = rule.say && OneVoice.speaker(rule);
      if (!said || (!said.startsWith('?') && before.one('at', said) !== here)) { continue; }
      for (const [effects, binding] of CampaignTick.solved(rule, before)) {
        const of = Object.values(binding), instance = of.length ? `${rule.id}@${of.join(',')}` : rule.id;
        const t = { rule, binding, effects, instance }, told = host.tickState?.current.standing?.[instance];
        if (told === undefined && before.one('at', binding[said] ?? said) === here && this.unasked(host, t)
          && hears(rule, binding)) { return t; }
      }
    }
    return undefined;
  }
  private static turned({ module }: World, event: CampaignEvent): boolean {
    return Services.turn(LineIndex.of(module.actions).get(event.action.split('(')[0]!));
  }
  // Whether a word said on the last act had been kept back for another of theirs: since anything it turns on, they have
  // told the company something of another story. A journey through where they are goes on past it, and tells it where
  // it ends (Travel.aside): the keeper's thanks for a quiet crypt, kept back for a bed there was to let, had stopped
  // the company on its next way down.
  static kept({ world, history = [] }: Host, rule: WorldRule): boolean {
    const by = this.speaker(rule), earlier = history.slice(0, -1), rules = LineIndex.of(world.module.rules);
    if (!by || Reads.names(world.module, [rule.when]).some(n => this.clock.has(n))) { return false; }
    if (earlier.length && this.turned(world, earlier.at(-1)!)) { return true; }
    return earlier.slice(this.since({ world, history: earlier }, rule) + 1).some(e => e.perceptions?.some(p => {
      const other = p.kind === 'event' ? rules.get(p.id.split('@')[0]!) : undefined;
      return !!other && this.speaker(other) === by && this.apart(other, rule);
    }));
  }
  // What they have told the company since the act began, by whichever rule (toldBy).
  private toldNow(world: World, player: string, by: string): string[] {
    return !world.relates('toldBy') ? [] : world.related('toldBy', player)
      .filter(r => r.args[1] === by && !this.before.test(ModuleWriter.call('toldBy', ...r.args))).map(r => r.args[2]!);
  }
  // Whose word a rule is: whoever speaks first in it, where it is told part by part; or whoever it says told them so.
  private static speaker(rule: WorldRule): string | undefined {
    return rule.by ?? rule.lines?.find(l => l.by)?.by
      ?? rule.effects.find(c => c.kind === 'assert' && c.call.name === 'toldBy')?.call.args[1];
  }
  // Whether two words are of two stories. What a country has somebody say is each a story of its own.
  private static apart(a: WorldRule, b: WorldRule): boolean {
    const [one, other] = [InstalledBy.of(a), InstalledBy.of(b)];
    return a.id !== b.id && (one !== other || one === InstalledBy.country);
  }
  // Somebody's word that the act is not what brings out: said as the company comes in, or held before it.
  private unasked({ world, playerActor }: Host, { rule, binding, effects }: Telling): boolean {
    return !!rule.say && !(rule.upkeep || rule.late || rule.again) && !PutQuestions.putBy(rule)
      && !OneVoice.called(rule) && !Happenings.rouses(effects, playerActor)
      && !effects.some(c => c.call.name === 'forewarned') && !Reads.names(world.module, [rule.when])
        .some(n => OneVoice.clock.has(n)) && (this.came(world, playerActor) || this.before.test(rule.when, binding));
  }
  private came(world: World, player = ''): boolean {
    return !!this.act?.movement || world.one('at', player) !== this.before.one('at', player);
  }
  // Whether a rule is of a trouble that somebody calls the company over for (bonds.kyr's brings_up): the call, or what
  // they called it over to hear, which is never kept back once they have. Back with somebody who had been lost in the
  // deep, and thanked for it, a company had been called over by the keeper of the house and told nothing, and had heard
  // of the candles at Undley House out on the green, as it left.
  static called(rule: WorldRule): boolean {
    let reads = false;
    ModuleWriter.conditionCalls(rule.when, c => { reads ||= this.calls.has(c.name); return c; });
    return reads || rule.effects.some(e => this.calls.has(e.call.name));
  }
  private static readonly calls: ReadonlySet<string> = new Set(['bringingUp', 'remindingOf']);
  // How lately the company did something that a word turns on, by its place in the history; none, before all of it.
  // By what it asks of whom: a tale heard at the inn, or a rope untied, is nothing to the keeper's thanks for a quiet
  // crypt, though the thanks ask what the company knows and how things stand.
  private static since({ world: { module }, history = [] }: Host, rule: WorldRule): number {
    const asked = new Map<string, Call[]>(), { byId } = EntityIndex.of(module.entities);
    this.asks(module, rule.when, asked);
    const reads = new Set(Reads.names(module, [rule.when]).filter(n => !this.everywhere.has(n)));
    return history.findLastIndex((e: CampaignEvent) => EventDelta.of(e).changes.some(({ name, args }) => reads.has(name)
      && (asked.get(name)?.some(c => c.args.every((a, i) => !byId.has(a) || a === args[i])) ?? true)));
  }
  // Each thing that a condition asks, through the queries it asks it by.
  private static asks(module: World['module'], when: Predicate, asked: Map<string, Call[]>): void {
    ModuleWriter.conditionCalls(when, c => {
      const had = asked.get(c.name), query = QueryIndex.of(module, c.name);
      asked.set(c.name, [...had ?? [], c]);
      if (query && !had) { this.asks(module, query.body, asked); }
      return c;
    });
  }
  // Written by nearly every act, and so nearer to none.
  private static readonly everywhere: ReadonlySet<string> =
    new Set(['at', 'been', 'visited', 'addressed', 'acquainted']);
}
