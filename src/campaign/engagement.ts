import { EventDelta } from './event-delta';
import { CreatureFacts } from './creature-facts';
import { Delta, ModuleWriter, type Change, type Operator } from 'kyr-lang';
import type { CampaignEvent } from './campaign-types';
import type { Moment } from '../model';
import type { TickHost } from './campaign-tick';
import type { Battle } from '../arena';
import type { CommandResult } from './command-result';

export interface EngagementHost extends TickHost {
  operator(id: string): Operator | undefined;
  // What has happened so far, as it is kept (not a copy: the log was copied whole on every command, the slowest
  // thing in a long game).
  readonly history: readonly CampaignEvent[];
}
// When someone falls on the company. A fact that a group assails the company, while both stand in one place and the
// assailant can fight, stops whatever the company was doing; the fight that follows is an attack the company did not
// choose, fought there and then. Afterwards the assault is spent, and a company that ran is back where it came from.
export class Engagement {
  // The group falling on the company now, if any.
  static foe(host: TickHost): string | undefined { return this.foes(host)[0]; }
  // Every group falling on the company where it stands.
  static foes(host: TickHost): string[] {
    const player = host.playerActor, world = host.world;
    if (!player || !world.module.relations.some(r => r.name === 'assails')) { return []; }
    const here = world.one('at', player);
    return world.related('assails').filter(r => r.args[1] === player
      && world.test(ModuleWriter.call('able', r.args[0]!)) && world.test(ModuleWriter.call('at', r.args[0]!, here ?? '')))
      .map(r => r.args[0]!);
  }
  // The moment the company has before what falls on it closes (PT-10: a five-hit-point mage died before acting, and
  // most bands fell on a company with no turn to back away): seen as it moves, the company acts first; sprung on it
  // from hiding, it acts after the first blows; one that warned it first and was not heeded (territorial, defensive,
  // proud) gives none.
  static moment(host: TickHost, foe: string): Moment | undefined {
    const world = host.world, temper = world.relates('temperament') ? world.one('temperament', foe) : undefined;
    if (temper && world.relates('warnsFirst') && world.test(ModuleWriter.call('warnsFirst', temper))) { return undefined; }
    return temper === 'temper_ambush' ? 'sprung' : 'seen';
  }
  // Someone who has stopped the company where it is, if anyone: the stop is spent once it has been told.
  static halt(host: TickHost): string | undefined {
    const player = host.playerActor, world = host.world;
    if (!player || !world.module.relations.some(r => r.name === 'halts')) { return undefined; }
    const here = world.one('at', player) ?? '';
    const stop = world.related('halts').find(r => r.args[1] === player
      && world.test(ModuleWriter.call('able', r.args[0]!)) && world.test(ModuleWriter.call('at', r.args[0]!, here)));
    if (!stop) { return undefined; }
    host.commitWorld(world.apply([{ kind: 'retract', call: ModuleWriter.call('halts', ...stop.args) }]));
    return this.told(host, stop.args[0]!).replace(/ (comes|come) at you!$/, (_, v: string) => ` ${v === 'come' ? 'stop' : 'stops'} you.`);
  }
  // How the company learns it is set upon: in the assailant's own words, if they were just told ("The Wet comes down
  // the gallery at you"), or plainly.
  // Its own coming said by a rule first, by the words it was given (OR-10024: "Morrow comes at you across the cobbles"
  // names Captain Morrow without his role, and the company that ran from him was told it in the cellar).
  static announced(host: TickHost, foe: string, told: { text: string; id?: string }[]): string {
    const name = (host.world.module.entities.find(e => e.id === foe)?.name ?? foe).split(', ')[0]!.toLowerCase();
    return this.onslaught(host, foe, told)?.text ?? told.find(h => h.text.toLowerCase().includes(name))?.text
      ?? this.told(host, foe);
  }
  // A foe's onslaught as a rule said it (temper_closes@foe,party,its onslaught's words): by the words' entity.
  static onslaught<T extends { text: string; id?: string }>(host: TickHost, foe: string, told: readonly T[]):
    T | undefined {
    const world = host.world;
    if (!world.relates('onslaught')) { return undefined; }
    const own = new Set(world.related('onslaught', foe).map(r => r.args[1]!));
    return told.find(t => {
      const args = /^temper_\w+@(.+)$/.exec(t.id ?? '')?.[1]?.split(',') ?? [];
      return args[0] === foe && args.some(a => own.has(a));
    });
  }
  // The company that fell on a band is not told that the band came at it: the fight's page says how it began ("You
  // fall on Captain Morrow"), and the band's own onslaught, said by its warning running out in the same command, had
  // been told over the place after the fight, won or run from (OR-10024).
  private static unheralded(host: EngagementHost, result: CommandResult) {
    const event = result.kept, player = host.playerActor, op = event && host.operator(event.action);
    const foe = op?.bindings?.opponent;
    if (!event?.combat.length || !player || op?.schema !== 'attack' || op.bindings?.actor !== player || !foe) { return; }
    const line = this.onslaught(host, foe, event.perceptions ?? []);
    if (!line) { return; }
    const { response, ...rest } = event;
    result.keep({ ...rest, ...response && response !== line.text ? { response } : {},
      perceptions: event.perceptions!.filter(p => p !== line) });
  }
  // "The gate sentry comes at you!": the name without its role, and the verb for how many they are.
  static told(host: TickHost, foe: string): string {
    const name = (host.world.module.entities.find(e => e.id === foe)?.name ?? foe).split(', ')[0]!;
    const many = (host.tickState.definition.actors.find(a => a.id === foe)?.members.length ?? 1) > 1
      || CreatureFacts.plural(name);
    return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${many ? 'come' : 'comes'} at you!`;
  }
  // The attack the company is drawn into: the standard attack, against the assailant, where they stand. A company
  // that has just run from a fight it chose has gone back the way it came first, and is not fallen on again by what
  // it ran from (the cold playtest fled the cave spiders, and "The ferocious cave spiders come at you!" followed).
  // result: the command's, as it stands (its part not yet written, which a company that ran is kept by).
  static assault(host: EngagementHost, result: CommandResult): Operator | undefined {
    this.unheralded(host, result);
    this.withdraw(host, result);
    const foe = this.foe(host), player = host.playerActor;
    if (!foe || !player) { return undefined; }
    const here = host.world.one('at', player);
    return host.operator(`attack(${player},${foe},${here})`);
  }
  // Another band come at the company while it fought, met in the same command where it stands, as the first was, not
  // told and dropped (OR-8700: the banshees down the passage as the corpse-lights' fight ended, left standing as the
  // company walked on); not where the company ran from its fight, or fell in it. Four at most in one command, a bound
  // a world that spends each assault never reaches. met: how many it has met.
  static next(host: EngagementHost, result: CommandResult, battle: Battle, met: number): Operator | undefined {
    return this.held(battle) && met < 4 ? this.assault(host, result) : undefined;
  }
  // The company held its ground: it won the fight, or its foes ran from it.
  static held(battle: Battle): boolean {
    return battle.state.outcome === 'fighters'
      || battle.events.some(e => e.type === 'end' && e.fled?.team === 'goblins');
  }
  // The assault is over: it no longer stands, and a company that ran from it goes back the way it came. The fight told
  // with all of the command before it (result), the command's next part.
  static after(host: EngagementHost, result: CommandResult, fight: CampaignEvent, assault: Operator): CampaignEvent {
    const player = host.playerActor!, world = host.world, foe = assault.bindings!.opponent!, first = result.event;
    const changes: Change[] = [{ kind: 'retract', call: ModuleWriter.call('assails', foe, player) }];
    const ran = this.ran(fight);
    // Run from, it is run from whoever else fell on the company there as it fought (see withdraw): not come at again,
    // and not said to (OR-10185).
    const others = ran ? this.foes(host).filter(f => f !== foe) : [];
    // Its own coming, told as the fight opened, is not said again over the place the company ran to.
    const gone = new Set([...others.map(f => this.announced(host, f, (fight.perceptions ?? []).filter(p => p.kind === 'event'))),
      ...ran ? [this.told(host, foe)] : []]);
    for (const f of others) { changes.push({ kind: 'retract', call: ModuleWriter.call('assails', f, player) }); }
    const here = world.one('at', player);
    const back = ran ? this.cameFrom([...host.history, fight], player, here) : undefined;
    if (back && here) {
      changes.push({ kind: 'retract', call: ModuleWriter.call('at', player, here) },
        { kind: 'assert', call: ModuleWriter.call('at', player, back) });
    }
    const after = world.apply(changes);
    host.commitWorld(after);
    // Both fights are told: the one the company chose (the mud it attacked), then the one that came at it after.
    // What came of the first is told too (the cage wound up), but not who came at the company: that is told between,
    // as the last words of the first's response, after what was done ("Wenna Hale lights a torch. The corpse-lights
    // come at you."), and had been told again after the fight was won, the one compared with the whole response.
    // Met after another fight, who came at the company is told between the two, with their coming (see onset).
    const came = (first.prelude ? first.perceptions ?? [] : [])
      .filter(p => p.kind === 'event' && this.coming(p.id, foe));
    const before = (first.perceptions ?? []).filter(p => p.kind === 'event' && !first.response?.includes(p.text)
      && !came.includes(p));
    const { response, ...kept } = fight;
    const told: CampaignEvent = { ...kept, ...response && !gone.has(response) ? { response } : {},
      combat: [...first.combat, ...fight.combat],
      perceptions: [...before, ...(fight.perceptions ?? []).filter(p => !gone.has(p.text))],
      changes: EventDelta.joined(EventDelta.of(fight), after.delta(world)),
      prelude: { ...first.prelude ? this.onset(first.prelude, first, came)
        : { action: first.action, fought: first.combat.length, ...(first.response ? { response: first.response } : {}),
          ...(first.perceptions?.length ? { perceptions: first.perceptions } : {}) }, ...this.came(first) },
      ...(back ? { fledTo: back } : {}) };
    return told;
  }
  // What the parts before this one came to, carried on to be told with it (OR-10300).
  private static came(first: CampaignEvent): { consequences?: NonNullable<CampaignEvent['consequences']> } {
    const all = [...first.prelude?.consequences ?? [], ...first.consequences ?? []];
    return all.length ? { consequences: all } : {};
  }
  // A fight met after another in one command: what was done before the first is still the prelude, and who came at the
  // company after it is told between the two fights, where the combat parts (see ActionFeedbackView.fights).
  // ("Coming along the passage toward you: the banshees." had been told after the banshees fell).
  private static onset(prelude: NonNullable<CampaignEvent['prelude']>, fought: CampaignEvent,
    came: { text: string }[]) {
    return { ...prelude, onsets: [...prelude.onsets ?? [], { fought: fought.combat.length,
      told: [...came.map(p => p.text), ...fought.response ? [fought.response] : []] }] };
  }
  // Its coming as it is told: come into the room (Arrivals), or along the passage from the rooms of its level (the
  // deep's wanderers, `{id}_wanders`).
  private static coming(perceived: string, foe: string): boolean {
    return [`${foe}__arrives`, `${foe}_wanders`].includes(perceived.split('@')[0]!);
  }
  private static withdraw(host: EngagementHost, result: CommandResult) {
    const event = result.kept, player = host.playerActor, world = host.world;
    if (!event || !player || !this.ran(event)) { return; }
    const here = world.one('at', player), back = this.cameFrom(host.history, player, here);
    if (!back || !here) { return; }
    // Whoever would have come at it where it stood does not, and is not said to: the company has gone. Every one of
    // them: of two that fell on it as it ran (the hollow-stalker and the bear at the foot of the winze), the second's
    // charge had been told over the place it ran to, and nothing came of it (impatient-presser-v3-1, P141, OR-10185).
    const foes = this.foes(host), heard = (event.perceptions ?? []).filter(p => p.kind === 'event');
    const gone = new Set(foes.map(foe => this.announced(host, foe, heard)));
    const after = world.apply([{ kind: 'retract', call: ModuleWriter.call('at', player, here) },
      { kind: 'assert', call: ModuleWriter.call('at', player, back) },
      ...foes.map(foe => ({ kind: 'retract' as const, call: ModuleWriter.call('assails', foe, player) }))]);
    host.commitWorld(after);
    const { response, ...rest } = event;
    result.keep({ ...rest, ...response && !gone.has(response) ? { response } : {},
      perceptions: event.perceptions?.filter(p => !gone.has(p.text)),
      changes: EventDelta.joined(EventDelta.of(event), after.delta(world)), fledTo: back });
  }
  private static ran(event: CampaignEvent): boolean {
    return event.combat.some(e => e.type === 'end' && e.outcome === 'escaped' && e.fled?.team !== 'goblins');
  }
  // The place the company was in before it came here, from what the log records.
  private static cameFrom(events: readonly CampaignEvent[], player: string, here?: string): string | undefined {
    for (const event of events.toReversed()) {
      const left = Delta.facts(EventDelta.of(event), 'at', '-').find(a => a.length === 2 && a[0] === player)?.[1];
      if (left && left !== here) { return left; }
    }
    return undefined;
  }
}
