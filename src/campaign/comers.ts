import { ModuleWriter, PutQuestions, type Operator, type World, KyrObservations } from 'kyr-lang';
import { CampaignTick, type Happening, type TickHost } from './campaign-tick';

// Whoever has a question for the company (PutQuestions) and is where it stands, and where that is.
export interface Asking { here?: string; who: ReadonlySet<string> }

// Someone who comes to where the company stands, by no act of its own, with something to ask it, speaks first (the
// owner, 28 December: "Morrow isn't a character, just a gate at the end"; DR-390; OR-11080): they put their question
// as they would had the company greeted them, and the page turns to their talk (Focusing.after) until they are
// answered or left. What brings them is the world's (a rule, their own hours, an act of theirs), and whether they have
// anything to ask is their question's own condition: no script says that they are met. The company coming to them is
// not their coming, and they are then spoken to as anyone is.
export class Comers {
  static present(host: TickHost): Asking {
    const { world, playerActor: player } = host, asking = PutQuestions.by(host.module.rules ?? []);
    const here = player && asking.size ? world.one('at', player) : undefined;
    return here ? { here, who: new Set([...asking.keys()].filter(who => world.one('at', who) === here)) }
      : { who: new Set() };
  }
  // One of those come since, the company where it was: spoken to by them, their question put. One at a time: whoever
  // comes beside them waits to be turned to.
  static speak(host: TickHost, before: Asking, happenings: Happening[], began: World = host.world): Asking {
    const now = this.present(host), player = host.playerActor;
    if (!player || !now.here || now.here !== before.here) { return now; }
    for (const who of now.who) {
      if (before.who.has(who) || !this.would(host.world, who, player)) { continue; }
      const spoken = host.world.apply(PutQuestions.greeting(who, player));
      const theirs = PutQuestions.by(host.module.rules ?? []).get(who)!
        .filter(r => spoken.test(r.when, { '?c': player, '?s': now.here! }));
      // One it has not answered is asked still (RuleWords.asked), and nothing put again.
      if (!theirs.length && !this.holds(spoken, PutQuestions.relation, who, player)) { continue; }
      host.commitWorld(spoken);
      if (theirs.length) { CampaignTick.rules(host, happenings, began, { rules: theirs }); }
      break;
    }
    return now;
  }
  // Whatever is said to one with a question for the company begins speaking with them, whichever installation it is
  // said in: the language's lowering greets them in the words of their question's own module alone
  // (PutQuestions.speaking). Asked about the crypt by the word of a life's origin, Finnan had never asked what
  // brought the company to the woods, nor of the herb it came back with (29 December; the whole suite's herb-wife;
  // OR-13434).
  static greeted(world: World, action: Operator, host: Pick<TickHost, 'module' | 'playerActor'>): World {
    const who = action.speaker, player = host.playerActor;
    return who && player && !this.holds(world, 'addressed', who, player)
      && PutQuestions.by(host.module.rules ?? []).has(who) ? world.apply(PutQuestions.greeting(who, player)) : world;
  }
  // Whether they can and would speak to it: both awake, each aware of the other, and no quarrel between them.
  private static would(world: World, who: string, player: string): boolean {
    return this.holds(world, 'able', player) && this.holds(world, 'able', who) && this.holds(world, 'talks', who)
      && !this.holds(world, 'asleep', who) && !this.holds(world, 'asleep', player)
      && !this.holds(world, 'unseen', player, who) && !this.holds(world, 'hostile', who, player)
      && !this.holds(world, 'addressed', who, player)
      && KyrObservations.noticed(world, who, player);
  }
  private static holds(world: World, relation: string, ...args: string[]): boolean {
    return world.test(ModuleWriter.call(relation, ...args));
  }
}
