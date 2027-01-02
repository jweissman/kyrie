import { ActionTime } from '../time/action-time';
import { CampaignTick, type Happening, type TickDecision, type TickHost } from './campaign-tick';
import { Consequences } from './consequences';
import { FindsSold } from './finds-sold';
import { Engagement } from './engagement';
import { OneStory } from './one-story';
import { Interruption, type BrokenBy } from './interruption';
import { Arrivals } from './arrivals';
import { Comers } from './comers';
import { Journey, type Leg } from './journey';
import { QuietWatches } from './quiet-watches';
import { type Operator, type World, ModuleWriter, Transitions } from 'kyr-lang';
import type { CombatEvent } from '../model';

interface Passing { before: World; combat: CombatEvent[]; journey?: { leg: Leg; arrive: () => void }; page?: OneStory }
// What the campaign gives the loop: one watch's bookkeeping before the world moves and after it has.
export interface WatchHost extends TickHost {
  readonly persistent: boolean;
  advanceWatch(combat: CombatEvent[], asleep?: boolean): void;
  settleWatch(combat: CombatEvent[]): void;
}
// A command's time passes a watch at a time: conditions run out, people act, rules fire, what the world turns on
// the company happens to it, modules progress; an activity that can be interrupted stops when something does.
export class WatchLoop {
  // What an act holds while it runs that has the company put its lights out (see core.kyr's sittingOut).
  private static readonly lightless = ['asleep', 'sittingOut'];
  // Minutes add up: what is left over from the last action and this one's, every ten of them a watch passed.
  private static spend(host: WatchHost, minutes: number): number {
    const current = host.tickState.current, spent = (current.minutes ?? 0) + minutes;
    current.minutes = spent % 10;
    if (host.persistent && minutes % 10 && host.world.module.measures.some(m => m.name === 'minuteHand')) {
      host.commitWorld(host.world.apply([{ kind: 'set', call: ModuleWriter.call('minuteHand', 'clock'),
        value: ModuleWriter.number(current.minutes) }]));
    }
    return Math.floor(spent / 10);
  }
  // A company fallen as the time passed is read for the endings once more, so that a module can say what comes after
  // (see CampaignTick.endings).
  // What an act says holds while it runs (Meanwhile) holds for its watches, and not after (LUL-02).
  static pass(host: WatchHost, action: Operator, at: Passing) {
    const page = new OneStory(at.before, host.world, action);
    this.meanwhile(host, action, 'assert');
    const passed = this.watches(host, action, { ...at, page });
    this.meanwhile(host, action, 'retract');
    if (host.persistent && this.fallen(host)) { CampaignTick.endings(host, passed.happenings); }
    QuietWatches.witness?.(host);
    return passed;
  }
  // What holds meanwhile is its transition's watch's (Transitions.watch).
  private static meanwhile(host: WatchHost, action: Operator, kind: 'assert' | 'retract') {
    const meanwhile = Transitions.watch(action)?.meanwhile;
    if (meanwhile && host.persistent) { host.commitWorld(host.world.apply(meanwhile.map(call => ({ kind, call })))); }
  }
  private static stopped(warned: Happening | undefined, text: string): BrokenBy {
    return warned ? Interruption.quoting(warned) : { text };
  }
  private static fallen(host: WatchHost): boolean {
    const { definition, creatures } = host.tickState;
    const members = definition.actors.find(a => a.id === host.playerActor)?.members ?? [];
    return members.length > 0 && members.every(id => creatures.peek(id).state.hp <= 0);
  }
  // On a journey, every watch but the last is spent on the way; the company arrives for the last.
  private static watches(host: WatchHost, action: Operator, { before, combat, journey, page }: Passing) {
    const npc: TickDecision[] = [], happenings: Happening[] = [];
    if (host.persistent) { page?.parting(host, happenings); }
    const player = host.playerActor, watches = WatchLoop.spend(host, ActionTime.minutes(action, before));
    const watch = Interruption.begin(host.world, action, player, host.tickState.current.elapsed);
    let why: BrokenBy | undefined, present = Arrivals.present(host.world, player), asking = Comers.present(host);
    // Something done in no time at all, or in a few minutes (a word, a pat on the head, a lid lifted), takes no watch,
    // but the world still answers it: its rules, and whatever it sets off.
    if (!watches && host.persistent) {
      CampaignTick.rules(host, happenings, host.world, { page });
      Arrivals.tell(host.world, player, present, happenings);
      Comers.speak(host, asking, happenings);
      Consequences.strike(host, combat); this.hand(host, combat, happenings); Consequences.restore(host);
      Consequences.slay(host);
      const foe = Engagement.foe(host);
      if (foe) { return { npc, happenings, interrupted: Engagement.announced(host, foe, happenings) }; }
      Engagement.halt(host);
    }
    // A company asleep puts its lights out (see FieldUse.advance), and so does one sitting out the hours.
    const asleep = ['recover', 'rough'].includes(action.resolve?.name ?? '')
      || (Transitions.watch(action)?.meanwhile ?? []).some(call => WatchLoop.lightless.includes(call.name));
    const own = host.persistent ? Engagement.brought(host, before) : undefined;
    for (let tick = 0; tick < watches && !why; tick++) {
      if (journey && tick === watches - 1) { journey.arrive(); }
      host.advanceWatch(combat, asleep);
      if (host.persistent) {
        // What the company perceived as the watch began, before anyone acted, it hears said in the watch.
        const said = happenings.length, began = host.world;
        CampaignTick.npcs(host, npc);
        present = Arrivals.tell(host.world, player, present, happenings);
        CampaignTick.rules(host, happenings, began, { page });
        present = Arrivals.tell(host.world, player, present, happenings);
        asking = Comers.speak(host, asking, happenings, began);
        Consequences.strike(host, combat); this.hand(host, combat, happenings); Consequences.restore(host);
        Consequences.slay(host);
        host.settleWatch(combat);
        // Someone falling on the company stops whatever it was doing, interruptible or not.
        const foe = Engagement.foe(host, tick < watches - 1 ? own : undefined);
        const halted = foe ? undefined : Engagement.halt(host);
        if (foe) { return { npc, happenings, interrupted: Engagement.announced(host, foe, happenings.slice(said)) }; }
        // What stopped it is told once, among what happened; the response says only that it was stopped.
        // A warning given as the company is stopped is what stopped it: it is told once, not 'X stops you' as well.
        if (halted) { return { npc, happenings, interrupted: this.stopped(happenings.at(-1), halted) }; }
        if (journey && tick < watches - 1 && !Journey.open(host.world, journey.leg)) {
          host.commitWorld(Journey.back(host.world, journey.leg));
          return { npc, happenings, interrupted: { text: Journey.told(host.world, journey.leg) }, turned: true };
        }
      }
      // What is said in its last watch does not break it off: it has run its course, and what was said is told among
      // what happened (the bell on the east point at first light had been a wait's whole answer, every morning:
      // BO-09). A light given out or someone come still does; and a watchful one waits for just what is said.
      const said = tick === watches - 1 && !watch?.seen ? happenings.slice(0, watch?.heard) : happenings;
      why = watch && Interruption.check(watch, host.world, player!, said);
    }
    const interrupted = watch && why ? Interruption.told(watch, why, host.tickState.current.elapsed) : undefined;
    // A warning stops what the company was doing when it was given, and nothing after.
    if (host.persistent) { Engagement.halt(host); }
    return { npc, happenings, interrupted };
  }
  // What changes hands, and, of a sale of all the company found, what the world's rules make of it in the same command:
  // done after they had run, its easing of a load had been said on the next thing bought (careful-reader-v3-16, P93,
  // P100; OR-13466).
  private static hand(host: WatchHost, combat: CombatEvent[], happenings: Happening[]) {
    const was = host.world, sale = FindsSold.due(was);
    Consequences.hand(host, combat);
    if (sale) { for (const said of CampaignTick.answer(host, was)) { happenings.push(said); } }
  }
}
