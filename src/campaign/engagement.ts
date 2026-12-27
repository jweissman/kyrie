import { EventDelta } from '../record/event-delta';
import { Counted } from '../counted';
import { Interruption, type BrokenBy } from './interruption';
import { Delta, ModuleWriter, type Change, type Operator, type World } from 'kyr-lang';
import type { CampaignEvent } from '../record/command-event';
import type { Moment } from '../model';
import type { TickHost } from './campaign-tick';
import { Journey } from './journey';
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
  // The group falling on the company now, if any; but for one that waits its time (brought).
  static foe(host: TickHost, but?: string): string | undefined { return this.foes(host).find(f => f !== but); }
  // Whoever an act has just set on the company (before: the world before it), who falls on it when the act is over, its
  // time taken as its row said: an hour's walk back to face a man had come to blows in ten minutes of it (OR-12601).
  // They may not stand there yet (Bring, which the act's first watch does).
  static brought({ world, playerActor }: TickHost, before: World): string | undefined {
    return !world.relates('assails') ? undefined : world.related('assails').find(r => r.args[1] === playerActor
      && !before.test(ModuleWriter.call('assails', ...r.args)))?.args[0];
  }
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
  static moment(host: Pick<TickHost, 'world'>, foe: string): Moment | undefined {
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
  static announced(host: TickHost, foe: string, told: readonly { id: string; text: string; assailants?: string[] }[]):
    BrokenBy {
    const own = told.find(h => h.assailants?.includes(foe));
    return own ? Interruption.quoting(own) : { text: this.told(host, foe) };
  }
  // The company that fell on a band is not told that the band came at it: the fight's page says how it began ("You
  // fall on Captain Morrow"), and the band's own onslaught, said by its warning running out in the same command, had
  // been told over the place after the fight, won or run from (OR-10024).
  private static unheralded(host: EngagementHost, result: CommandResult) {
    const event = result.kept, player = host.playerActor, op = host.operator(event.action);
    const foe = op?.bindings?.opponent;
    if (!event.combat.length || !player || op?.schema !== 'attack' || op.bindings?.actor !== player || !foe) { return; }
    const line = event.perceptions?.find(p => p.assailants?.includes(foe));
    if (!line) { return; }
    const { response, quotes, ...rest } = event;
    result.keep({ ...rest, ...this.response(response, quotes, new Set([line.text])),
      perceptions: event.perceptions!.filter(p => p !== line) });
  }
  // The response and what it quotes, but for one that is only what is told no more.
  private static response(response: string | undefined, quotes: string | undefined, gone: ReadonlySet<string>):
    Pick<CampaignEvent, 'response' | 'quotes'> {
    return response && !gone.has(response) ? { response, ...quotes ? { quotes } : {} } : {};
  }
  // "The gate sentry comes at you!": the name without its role, and the verb for how many they are.
  static told(host: TickHost, foe: string): string {
    const name = (host.world.module.entities.find(e => e.id === foe)?.name ?? foe).split(', ')[0]!;
    const many = (host.tickState.definition.actors.find(a => a.id === foe)?.members.length ?? 1) > 1
      || Counted.several(name);
    return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${many ? 'come' : 'comes'} at you!`;
  }
  // The attack the company is drawn into: the standard attack, against the assailant, where they stand. A company
  // that has just run from a fight it chose has gone back the way it came first, and is not fallen on again by what
  // it ran from (the cold playtest fled the cave spiders, and "The ferocious cave spiders come at you!" followed).
  // result: the command's, as it stands (its last part, which a company that ran is kept by).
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
  static battle(host: { encounterBattle(id: string, assault: boolean): Battle }, act: Operator,
    result: CommandResult, earlier?: Battle): Battle {
    result.count();
    const battle = host.encounterBattle(act.id, true);
    if (earlier) {
      battle.previous = { battle: earlier, onset: this.arrival(result.event, act.bindings!.opponent!).lines };
    }
    return battle;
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
    const standing = this.foes(host), others = ran ? standing.filter(f => f !== foe) : [];
    // Its own coming, told as the fight opened, is not said again over the place the company ran to, nor over a fight
    // it lost, where the foe still stands to be said to come (OR-10563: "The four wardens come at you!" twice); beaten,
    // the words are another's of its name, and are told.
    const gone = new Set([...standing.includes(foe) ? [this.told(host, foe)] : [], ...others.map(f =>
      this.announced(host, f, (fight.perceptions ?? []).filter(p => p.kind === 'event')).text)]);
    for (const f of others) { changes.push({ kind: 'retract', call: ModuleWriter.call('assails', f, player) }); }
    const here = world.one('at', player);
    const back = ran ? this.cameFrom([...host.history, fight], player, here) : undefined;
    for (const c of back && here ? this.returned(player, here, back) : []) { changes.push(c); }
    const after = Journey.along(world, world.apply(changes), player);
    host.commitWorld(after);
    // Both fights are told: the one the company chose (the mud it attacked), then the one that came at it after.
    // What came of the first is told too (the cage wound up), but not who came at the company: that is told between,
    // as the last words of the first's response, after what was done ("Wenna Hale lights a torch. The corpse-lights
    // come at you."), and had been told again after the fight was won, the one compared with the whole response.
    // Met after another fight, who came at the company is told between the two, with their coming (see onset).
    const { came, lines } = this.arrival(first, foe);
    const before = (first.perceptions ?? []).filter(p => p.kind === 'event' && p.id !== first.quotes
      && !came.includes(p));
    const { response, quotes, ...kept } = fight;
    const told: CampaignEvent = { ...kept, ...this.response(response, quotes, gone),
      combat: [...first.combat, ...fight.combat],
      perceptions: [...before, ...(fight.perceptions ?? []).filter(p => !p.assailants?.some(f => others.includes(f)))],
      ...EventDelta.said(EventDelta.of(fight), after.delta(world)),
      prelude: { ...first.prelude ? this.onset(first.prelude, first, lines)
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
    lines: string[]) {
    return { ...prelude, onsets: [...prelude.onsets ?? [], { fought: fought.combat.length,
      told: lines }] };
  }
  // The same words introduce a chained fight live and in the completed command.
  private static arrival(first: CampaignEvent, foe: string) {
    const came = (first.prelude ? first.perceptions ?? [] : [])
      .filter(p => p.kind === 'event' && this.coming(p.id, foe));
    return { came, lines: [...came.map(p => p.text), ...first.response ? [first.response] : []] };
  }
  // Its coming as it is told: come into the room (Arrivals), or along the passage from the rooms of its level (the
  // deep's wanderers, `{id}_wanders`).
  private static coming(perceived: string, foe: string): boolean {
    return [`${foe}__arrives`, `${foe}_wanders`].includes(perceived.split('@')[0]!);
  }
  private static withdraw(host: EngagementHost, result: CommandResult) {
    const event = result.kept, player = host.playerActor, world = host.world;
    if (!player || !this.ran(event)) { return; }
    const here = world.one('at', player), back = this.cameFrom(host.history, player, here);
    if (!back || !here) { return; }
    // Whoever would have come at it where it stood does not, and is not said to: the company has gone. Every one of
    // them: of two that fell on it as it ran (the hollow-stalker and the bear at the foot of the winze), the second's
    // charge had been told over the place it ran to, and nothing came of it (impatient-presser-v3-1, P141, OR-10185).
    const foes = this.foes(host), heard = (event.perceptions ?? []).filter(p => p.kind === 'event');
    const gone = new Set(foes.map(foe => this.announced(host, foe, heard).text));
    const after = Journey.along(world, world.apply([...this.returned(player, here, back),
      ...foes.map(foe => ({ kind: 'retract' as const, call: ModuleWriter.call('assails', foe, player) }))]), player);
    host.commitWorld(after);
    const { response, quotes, ...rest } = event;
    result.keep({ ...rest, ...this.response(response, quotes, gone),
      perceptions: event.perceptions?.filter(p => !p.assailants?.some(f => foes.includes(f))),
      ...EventDelta.said(EventDelta.of(event), after.delta(world)), fledTo: back });
  }
  // The company back where it came from; whoever follows it goes with it (Journey.along), as on any way it takes: a man
  // led out of the old workings had been left at the foot of the stair with the golem it fled, and no page spoke of him
  // again (impatient-presser-v3-4, P88: OR-10870).
  private static returned(player: string, here: string, back: string): Change[] {
    return [{ kind: 'retract', call: ModuleWriter.call('at', player, here) },
      { kind: 'assert', call: ModuleWriter.call('at', player, back) }];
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
