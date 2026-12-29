import { Guards, type Operator, type World } from 'kyr-lang';
import type { Battle } from '../battle';
import type { CombatEvent } from '../model';
import type { CreatureStore } from '../creature-store';
import type { CampaignEvent } from '../record/command-event';
import { EventDelta } from '../record/event-delta';
import { Checks } from '../rules/checks';
import { ActionTime } from '../time/action-time';
import { ActConsequences } from './act-consequences';
import { Aftermath } from './aftermath';
import type { Campaign } from './campaign';
import { CommandLineage } from './command-lineage';
import { CommandResolutions } from './command-resolution';
import { CommandResult } from './command-result';
import { Engagement } from './engagement';
import { FollowedAim } from './followed-aim';
import { HostTransitions } from './host-transitions';
import { Interruption, type BrokenBy } from './interruption';
import { Journey, type Leg } from './journey';
import { Perceptions } from './perceptions';
import { TalkOver } from './talk-over';
import { ToldNames } from './told-names';
import { WatchLoop } from './watch-loop';

// What a part of a command began from, to be told against (Campaign.checkpoint).
// was: the creatures as the part began (CreatureDelta), where not as the command began: a fight that falls on the
// company after the act is the command's next part, its creatures' changes from before it was drawn.
export interface Begun { creatures: CreatureStore; world: World; current: { elapsed: number };
  was?: CreatureStore | undefined }
// What is due of an act: its changes, its guards read once; what its fight and its field gave; the world before any of
// it is done; whether it comes off, so far as can be known before its time has passed; the leg it travels; and whether
// it waits for its end to take effect: an activity that can be interrupted when it has run its course, a journey when
// the company arrives, anything else at once.
interface Due { foes?: CampaignEvent['foes']; rehearsed?: true; action: Operator; combat: CombatEvent[]; before: World; comes: boolean; leg?: Leg | undefined;
  waits: boolean }
type Told = ReturnType<typeof ToldNames.act>;
type Passed = ReturnType<typeof WatchLoop.pass>;
// What became of it: whether it came off, what is told of it, and what broke in. said: whether its own words are among
// what is told, to cover a consequence of it (ActConsequences.done).
interface Outcome { success: boolean; response?: string | undefined; said: boolean; interrupted?: BrokenBy | undefined }

// One act carried out, a stage at a time, each handing the next a value (DR-429, OR-11502; OR-8671's second slice):
// what is due; what is done of it at once, and told; the time it takes, and what breaks in; what waited for its end;
// what became of it; and all of it kept. It had been one method that wrote over its own answers as it went, changed
// twenty-three times in a month. The world is the campaign's throughout, and a command that throws is undone by it.
export class CommandStages {
  static carried(campaign: Campaign, given: Operator, begun: Begun, battle?: Battle): CampaignEvent {
    const due = this.due(campaign, given, battle), told = this.begin(campaign, due);
    const { action, before, combat, leg } = due;
    const passed = WatchLoop.pass(campaign, action, { before, combat,
      ...leg ? { journey: { leg, arrive: Journey.arrive.bind(Journey, campaign, action, leg) } } : {} });
    const landed = this.landed(campaign, due, passed);
    const outcome = this.standing(campaign, due, this.whole(campaign, due, this.heard(due, { told, passed, landed })));
    return this.kept(campaign, begun, { due, told, passed, outcome });
  }
  private static due(campaign: Campaign, given: Operator, battle?: Battle): Due {
    if (battle && !battle.state.outcome) { throw new Error('Encounter must finish before campaign resolution'); }
    const combat = battle?.events ?? [], meant = FollowedAim.noted(campaign);
    if (meant !== campaign.world) { campaign.commitWorld(meant); }
    // Its guarded changes read once, as its consequence begins, before any of them is made (Guards.settled).
    campaign.settle(given, battle, combat);
    // How far its check went either way, for its guarded changes and words to read (Checks.margin).
    const kept = Checks.margin(campaign.world, given.resolve, combat);
    if (kept !== campaign.world) { campaign.commitWorld(kept); }
    const action = Guards.settled(campaign.world, given), before = campaign.world;
    const comes = (!battle || Engagement.held(battle)) && Checks.passed(combat) && this.survived(campaign, action);
    const leg = comes ? Journey.of(before, action, campaign.playerActor, ActionTime.of(action, before)) : undefined;
    const foes = ['combat', 'exercise'].includes(action.resolve?.name ?? '') && battle ? battle.view.combatants.filter(f => f.team === 'goblins')
      .map(f => ({ raceId: f.raceId, name: f.name, level: f.level, ...f.classId ? { classId: f.classId } : {} })) : [];
    return { action, combat, before, comes, leg, ...foes.length ? { foes } : {},
      ...battle?.rehearsed ? { rehearsed: true as const } : {},
      waits: Interruption.breaks(action) || !!leg };
  }
  // What takes effect at once, and the setting out; then its words, told where the senses it is perceived by reach the
  // company as it stands after it (dark, nothing seen: OR-4920).
  private static begin(campaign: Campaign, { action, combat, before, comes, leg, waits }: Due): Told {
    if (!waits) { campaign.applyAction(action, comes); }
    if (leg) { campaign.commitWorld(Journey.depart(campaign.world, leg)); }
    campaign.refreshProjection();
    campaign.commitWorld(Aftermath.record(before, campaign.world, action, combat));
    campaign.resolutions(combat, true);
    return ToldNames.act(campaign, action, comes);
  }
  // What waited for its end, done now its time has passed: whether it came off after all.
  private static landed(campaign: Campaign, { action, comes, leg, waits }: Due, passed: Passed): boolean {
    if (leg) { return Journey.landed(campaign, action, leg, 'turned' in passed) && comes; }
    if (!waits) { return comes; }
    const success = comes && !passed.interrupted;
    campaign.applyAction(action, success); return success;
  }
  // Cut short, an activity's own words are not said; an act done at once was done, and is told before who fell on the
  // company for it (a warning-off failed had been only "The footpads come at you!": CL-10). A night let is paid for and
  // eaten at once, but its sleep is not had: broken, it had been told as slept long, and what broke it (OR-11681).
  private static heard({ action, waits }: Due, { told, passed: { interrupted }, landed }: { told: Told; passed: Passed;
    landed: boolean }): Outcome {
    const said = !!told.response && !(interrupted && (waits || Interruption.rests(action)));
    return { success: landed, said, interrupted, response: !interrupted ? told.response
      : said ? `${told.response} ${interrupted.text}` : Interruption.cutShort(action, interrupted.text) };
  }
  // A rest whose shelter failed before it was done restores nothing.
  private static whole(campaign: Campaign, { action, combat }: Due, outcome: Outcome): Outcome {
    return outcome.interrupted || campaign.shelter(action, combat, outcome.success) ? outcome
      : { success: false, said: false, response: 'Your shelter becomes unsafe before recovery is complete. '
        + 'Time and the shared ration are spent, but health and mana are not restored.' };
  }
  // An act that came off is not one where nobody is left standing to have done it.
  private static standing(campaign: Campaign, { action }: Due, outcome: Outcome): Outcome {
    const standing = this.survived(campaign, action), { interrupted } = outcome;
    return !outcome.success || standing ? outcome : { success: false, said: false,
      ...interrupted ? { interrupted: { text: interrupted.text } } : {},
      response: 'The company can no longer act. Injuries and deaths remain; the attempt has failed.' };
  }
  private static survived(campaign: Campaign, action: Operator): boolean {
    return CommandResolutions.survived(action, campaign.creatureStore.live,
      campaign.persistent ? campaign.live : undefined, campaign.module.entities);
  }
  // What the command changed, once (OR-9505): its record written from it, and its consequences read from it (OR-9912)
  // with what the rules did in answer to what was learned (CampaignTick.answer): someone sent home, a milestone
  // (OR-8577). The act's part, made whole once; the record is written by the command's result (Campaign.carried).
  private static kept(campaign: Campaign, begun: Begun, { due, told, passed, outcome }: { due: Due; told: Told;
    passed: Passed; outcome: Outcome }): CampaignEvent {
    const { action, combat, before } = due, { success, said } = outcome;
    campaign.resolutions(combat, false);
    const parting = TalkOver.let(campaign, action, { before, broken: !!outcome.interrupted });
    const after = campaign.world, delta = after.delta(before);
    campaign.concluded(action);
    const done: CampaignEvent = { action: action.id, ...action.identity ? { act: action.identity } : {},
      elapsed: campaign.elapsed, result: success ? 'success' : 'failure', ...EventDelta.said(delta),
      combat: combat.filter(e => e.visibility !== 'private'), ...due.rehearsed ? { rehearsed: due.rehearsed } : {},
      ...due.foes ? { foes: due.foes, foeGroup: action.resolve!.args[0]! } : {},
      ...ToldNames.response(outcome.response, told.places, outcome.interrupted, due.waits),
      ...campaign.persistent ? { npc: passed.npc } : {}, ...HostTransitions.spoken(action),
      ...parting.over.length ? { parted: parting.over } : {} };
    const resolution = this.receipt(campaign, begun, due, success);
    const seen = Perceptions.settle(campaign, { before, after, happenings: passed.happenings,
      parting: parting.said, first: !campaign.history.length });
    const answered = seen.answered ? campaign.resolutions(combat, false) : [];
    if (seen.answered) { campaign.updateOutcome(); }
    return CommandResult.act(done, { ...seen, answered, ...resolution ? { resolution } : {},
      consequences: ActConsequences.done(campaign,
        { before, delta, seen, combat, action, success, words: said && told }),
      creatures: [begun.was ?? begun.creatures, campaign.creatureStore], party: campaign.partyIds,
      lineage: CommandLineage.of(campaign.module, action, before, campaign.world) }, campaign.module);
  }
  // Its causal receipt, where the world keeps who attacked whom.
  private static receipt(campaign: Campaign, begun: Begun, { action, combat }: Due, success: boolean) {
    if (!campaign.module.relations.some(r => r.name === 'witnessedAttack')) { return undefined; }
    return CommandResolutions.receipt(action,
      { creatures: begun.creatures.live, world: begun.world, elapsed: begun.current.elapsed },
      { creatures: campaign.creatureStore.live, world: campaign.world, elapsed: campaign.elapsed },
      { events: combat, success, part: campaign.part(!begun.was) });
  }
}
