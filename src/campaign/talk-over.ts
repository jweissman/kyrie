import { LineIndex, type Change, ModuleWriter, ObservationText, type Operator, type World } from 'kyr-lang';
import type { CampaignEvent } from '../record/command-event';
import { Services } from '../record/services';
import type { Campaign } from './campaign';

type Said = NonNullable<CampaignEvent['perceptions']>;
// Whose talk an act was the end of, by no leave taken of them, and what the company was told as it went.
interface Parting { over: string[]; said: Said }

// Where a talk ends (OR-13285, DR-508): with the act that leaves nothing to be said to somebody nor had of them, or
// with any act that is not theirs. To leave somebody had been an act of its own: 38 of 762 commands of eleven blind
// plays did nothing else. Read as an act's time has passed, so that what the world answers it with (a question of
// theirs put, a door it opened to more) keeps the talk going, and before what the company then notices, which some hold
// back until they are done (word.kyrt's rumours). Kept in the world alone (people.kyr's addressed): the page, the
// terminal and the service each turn from the talk because the world has.
// To be looked at, given a thing or fought is not to be told anything: a talk is what is said (Operator.speaker) and
// what is had for coin or work.
export class TalkOver {
  private static readonly turning: ReadonlySet<string> = new Set(['talk_to', 'take_leave']);
  // An order to one who has joined, which stands on the company's sheet, and what is bought of a counter.
  private static readonly orders: ReadonlySet<string> = new Set(['hold_here']);
  private static readonly wares: ReadonlySet<string> = new Set(['buy_item', 'buy_goods']);
  // Whoever it was talking with before the act, no longer addressed where the act ended their talk. None by a blow, nor
  // where something broke in: whoever a fight falls on is told no news in it (they are left by the next act). And what
  // one of them says as the company walks off from them: news they held back for the end of the talk, told as it goes,
  // for the talk's own end is out of their reach (OR-13285: a storekeeper's had been heard by taking leave alone).
  static let(campaign: Campaign, action: Operator, { before, broken }: { before: World; broken: boolean }): Parting {
    const { world, playerActor: player } = campaign;
    if (!player || broken || action.resolve?.name === 'combat' || !before.relates('addressed')) {
      return { over: [], said: [] };
    }
    const was = before.relatedTo('addressed', player).map(a => a.args[0]!);
    const held = new Set(world.relatedTo('addressed', player).map(a => a.args[0]!));
    const along = this.along(world, action, player), over = [...new Set([...was, ...along])]
      .filter(who => !(action.schema === 'take_leave' && this.theirs(action, who)) && (!held.has(who) && !along.includes(who)
        || !this.goesOn(campaign, action, { who, player })));
    const ended = over.filter(who => held.has(who)).map(who => this.ended(who, player));
    if (ended.length) { campaign.commitWorld(world.apply(ended)); }
    const here = world.one('at', player), left = was.filter(who => world.one('at', who) !== here
      && before.one('at', who) === before.one('at', player) && world.test(ModuleWriter.call('able', who)));
    return { over, said: left.flatMap(who => this.news(before, who, player)).slice(0, 1) };
  }
  // Those who go with the company whom the act is with: the world holds no talk with them (conversation_ends: they are
  // where it is), and theirs too is over when nothing is left to say.
  private static along(world: World, action: Operator, player: string): string[] {
    return world.relates('travelsWith') ? world.relatedTo('travelsWith', player).map(a => a.args[0]!)
      .filter(who => who !== player && this.theirs(action, who)) : [];
  }
  private static ended(who: string, player: string): Change {
    return { kind: 'retract', call: ModuleWriter.call('addressed', who, player) };
  }
  // What they would have told it unasked, the talk over, before it went.
  private static news(before: World, who: string, player: string): Said {
    const free = before.apply([this.ended(who, player)]);
    return LineIndex.of(before.module.observations).placed(who).filter(o => o.aspect === 'hearsay' && o.anchor === 'near'
      && free.test(o.when)).map(o => ({ id: o.id, kind: 'observation', text: this.asWent(ObservationText.render(o.text,
      free, true)) }));
  }
  // Told where the company has come to, and said where it was: "Cedric has news for you" on the green, and Cedric at
  // his counter.
  private static asWent(text: string): string {
    return `As you go, ${text.replace(/^(?:The|An?) /, the => the.toLowerCase())}`;
  }
  // Whether an act is somebody's: spoken with them, or done with them.
  private static theirs(op: Operator, who: string): boolean {
    return op.speaker === who || Object.entries(op.bindings ?? {}).some(([k, v]) => v === who && !['actor', 'site'].includes(k));
  }
  private static goesOn(campaign: Campaign, action: Operator, { who, player }: { who: string; player: string }):
    boolean {
    const { world, history } = campaign;
    if (!this.theirs(action, who)) { return false; }
    if (this.waits(world, action, { who, player, had: history })) { return true; }
    const only = new Set(campaign.module.actions.filter(a => this.within(a, who)).map(a => a.id));
    return this.more(campaign.operators.legalOf(world, player, only), action, { who, had: history });
  }
  // Whether an act of theirs keeps the talk open whatever is left to say: turned to, or asked again what they had said
  // before (had: the commands before it), for whoever comes back to them has a reason to; or they wait on an answer.
  private static waits(world: World, action: Operator, { who, player, had }: { who: string; player: string;
    had: readonly CampaignEvent[] }): boolean {
    return action.schema === 'talk_to' || !!action.recalls || had.some(e => e.action === action.id)
      || (world.relates('asks') && world.test(ModuleWriter.call('asks', who, player)));
  }
  // Whether anything is left to be said to them or had of them, of what is offered now (ops).
  private static more(ops: readonly Operator[], action: Operator, { who, had }: { who: string;
    had: readonly CampaignEvent[] }): boolean {
    const done = new Set(had.map(e => e.action));
    return ops.some(op => this.left(op, who, done, action.id));
  }
  // What could be said to them or had of them, by its schema: the few that are grounded.
  private static within(a: Operator, who: string): boolean {
    return !a.recalls && (a.speaker === who || !!a.addressee || this.wares.has(a.id) || Services.names.has(a.id));
  }
  private static left(op: Operator, who: string, done: ReadonlySet<string>, now: string): boolean {
    const schema = op.schema ?? op.id;
    if (!this.theirs(op, who) || this.turning.has(schema) || this.orders.has(schema) || Services.asides.has(schema)) {
      return false;
    }
    return this.wares.has(schema) || Services.names.has(schema) || op.id !== now && !done.has(op.id);
  }
}
