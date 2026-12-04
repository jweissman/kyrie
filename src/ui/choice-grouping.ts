import type { ItemCatalog } from '../item-catalog';
import { NewsFold } from './news-fold'; import { Lessons } from './lessons';
import type { Operator, Predicate, World } from 'kyr-lang';
import { PurchaseCompare } from './purchase-compare';
import { PronounWords } from './pronoun-words';
import { ActionTime } from '../campaign/action-time';
import { Provocation } from '../campaign/provocation';
import { ChoiceFight, type Reckoned } from './choice-fight';
import type { PublicChoice } from '../presentation/action-presentation';
import type { ExitActs } from '../presentation/passages';
import type { Act, Passage } from '../presentation/screen-types';
import type { Names } from './known-names';
import { Exposure } from './exposure';
import { Carriers } from '../presentation/carriers';
import { Leaders } from './leaders';
import { ChoiceIds } from '../presentation/choice-ids';
import { ChoiceWords } from '../presentation/choice-words';
import { ChoiceTries } from '../presentation/choice-tries';
import { ArcanaRows } from './arcana-rows';

type Slot = 'exit' | 'target' | 'item' | 'member' | 'camp';
export interface Rule {
  slot: Slot; param?: string; path: string[]; passage?: Passage; via?: string; risk?: boolean;
  also?: { param: string; path: string[] };
  // Whether doing it is going by the way (a walk, a journey), not something done at it.
  moves?: boolean;
  // The binding whose own account (a spell's) is what the choice means, rather than the action's description.
  tells?: string;
  // The path when the subject stands on a way rather than in the place: tries gather under one entry per thing.
  onWay?: string[];
  // What a try is called standing alone, out of its group (see Act.alone): its thing named, and, for one on a way, the
  // way where that is what it is done at (one listens at a door, not at its padlock: the owner, 11 November).
  alone?: string; aloneOnWay?: string;
  // The binding who does it, said beside the choice rather than in it ("using the Abbess's Eye", by Elen).
  doer?: string;
}
export type Filling = { choice: string; b: Record<string, string>; context: GroupingContext };
export interface Grouped {
  exits: Map<string, ExitActs>; targets: Map<string, Act[]>; items: Map<string, Act[]>;
  members: Map<string, Act[]>; camp: Act[]; unplaced: Act[];
}
// A legal command, or one the company could make with a skill it lacks (wanting says which), and who it needs.
export interface Row { choice: PublicChoice; action: Operator; wanting?: string; by?: string[] }
export interface GroupingContext {
  names: Names; prices: Map<string, number>; present: Set<string>; passageOf: Map<string, string>;
  fees?: Map<string, number>; several?: Set<string>;
  // Where a night in the open costs something, and what, and whether it is night now (see Exposure).
  exposed?: Map<string, string>; night?: boolean;
  // Where a band lies in wait after dark, and who (see Waylaid).
  waylaid?: Map<string, string>;
  tell?: (id: string) => string | undefined;
  // Who takes an item the company picks up or buys; the other hands are not offered.
  carrier?: (item: string) => string | undefined;
  // Whom each thing is offered to, of those the choices offer it to (see Carriers.hands); how whole each of the company
  // is, for who goes first at a hazard asked once (see Leaders).
  hands?: Map<string, string>; bearer?: (member: string) => number;
  // One who has come alone does everything themselves: who would do a thing is not said ("A torch · Ilse").
  solo?: boolean;
  // The world as it is, by which a choice is reckoned as long as the clock will reckon it (ActionTime): a step through
  // a door is a minute, not ten.
  world?: World;
  // The kinds of thing its campaign knows (see ItemCatalog): what a ware is beside what is worn.
  catalog: ItemCatalog;
  // How a fight with a group would go, for a choice that begins one (see DangerSense).
  reckon?: (group: string) => Reckoned | undefined;
  // What an authored act that can hurt the company is done to (see ChoiceGrouping.hurts).
  struck?: Set<string>;
  // What someone of the company has on or in hand, by the item's id: sold, it is asked about first.
  worn?: Set<string>;
  // Whether an act would teach the company something it could foresee (Knowing.teaches: the knowledge boundary's
  // door, OR-527): what it would know after it that it does not now.
  // And whether a telling would move whoever hears it to act (Knowing.sways: CL-31).
  teaches?: (action: Operator) => boolean; sways?: (action: Operator) => boolean;
  // How the company knows enough to put a topic, in a few words (TopicGrounds, OR-1680).
  ground?: (action: Operator) => string | undefined;
}

// Organizes legal commands by what the player is acting on. It never adds, removes or reinterprets a command;
// an unrecognized schema falls back to its own authored label under its first present binding, or "Other".
export class ChoiceGrouping {
  static readonly rules: Record<string, Rule> = {
    travel: { slot: 'exit', param: 'destination', path: ['Go'], moves: true },
    go: { slot: 'exit', param: 'destination', path: ['Go'], moves: true },
    // Beside the way in, how to meet what is heard there: go in to it, or draw it out (the follow-up review).
    draw_out: { slot: 'exit', param: 'whence', path: ['Draw out what is in there, and wait for it here'] },
    risk: { slot: 'exit', param: 'destination', path: ['Risk {trap}', '{victim} goes first'], passage: 'hazard',
      via: '{trap}', risk: true },
    change_thing: { slot: 'target', param: 'thing', path: ['{how}'] },
    change_thing_paying: { slot: 'target', param: 'thing', path: ['{how}'] },
    // Not "Elen's the Abbess's Eye" (Thrume's B4): a thing is said by its own name, and who carries it beside it.
    change_thing_spending: { slot: 'target', param: 'thing', path: ['{how}', 'using {spent}'], doer: 'carrier' },
    lead: { slot: 'target', param: 'companion', path: ['Ask {them} to come with you'] },
    // What joining costs, where it costs anything (the terminal line: Cyril's 6 coin was said only in her reply).
    recruit: { slot: 'target', param: 'recruit', path: ['Ask {recruit} to join the company{hirefee}'] },
    buy_goods: { slot: 'target', param: 'seller', path: ['Buy', 'A {goods} — {goodsfee} coin'] },
    take_lodging: { slot: 'target', param: 'host', path: ['Take {service} — {fee} coin'] },
    take_healing: { slot: 'target', param: 'healer', path: ['Ask for {service} — {fee} coin'] },
    take_raising: { slot: 'target', param: 'healer', path: ['Ask them to raise {lost} from the dead — {fee} coin'] },
    camp: { slot: 'camp', path: ['Make camp for the night'] },
    part_ways: { slot: 'target', param: 'companion', path: ['Let {them} make {their} own way'] },
    send_off: { slot: 'target', param: 'companion', path: ['Tell {them} not to wait for you'] },
    // The one order given to whoever has joined (the owner, 16 November: through the companion, as a real act). By
    // name, as the rules title it ("Ask Dai Probert to stay here"): {them} reads the companion's pronoun, and a
    // retainer is none, so the menu had said "Ask them to stay here" (offer-parity, 25 November).
    hold_here: { slot: 'target', param: 'retainer', path: ['Ask {retainer} to stay here'] },
    call_on: { slot: 'target', param: 'retainer', path: ['Ask {retainer} to come on again'] },
    walk: { slot: 'exit', param: 'destination', path: ['Walk'], moves: true },
    cross: { slot: 'exit', param: 'destination', path: ['Go past {defender}'], passage: 'guarded', via: '{defender}' },
    slip_past: { slot: 'exit', param: 'destination', path: ['Slip past {gatekeeper}'], passage: 'guarded', via: '{gatekeeper}' },
    passage: { slot: 'exit', param: 'destination', path: ['Take the concealed way'], passage: 'hidden' },
    climb: { slot: 'exit', param: 'destination', path: ['Climb, roped to {bearer}'], passage: 'climb', via: '{kit}' },
    cleared_passage: { slot: 'exit', param: 'destination', path: ['Cross the spent {trap}'], passage: 'hazard' },
    risk_passage: { slot: 'exit', param: 'destination', path: ['Risk {trap}', '{victim} goes first'],
      passage: 'hazard', via: '{trap}', risk: true },
    disarm: { slot: 'exit', param: 'destination', path: ['Disarm {trap}'], passage: 'hazard', via: '{trap}' },
    brace: { slot: 'exit', param: 'destination', path: ['Brace {trap} with {kit}'], passage: 'hazard', via: '{trap}' },
    escort: { slot: 'exit', param: 'destination', path: ['Escort {companion}'] },
    // Flat, in whole words, as the waits are (PB-02): a "Give" opener had held "one coin" and "one ration".
    pay: { slot: 'target', param: 'recipient', path: ['Give one coin'] },
    give_food: { slot: 'target', param: 'recipient', path: ['Give one ration'] },
    attack: { slot: 'target', param: 'opponent', path: ['Attack'], risk: true },
    buy: { slot: 'target', param: 'merchant', path: ['Buy', '{goods} — 2 coin'] },
    buy_item: { slot: 'target', param: 'merchant', path: ['Buy', '{find} — {price} coin', 'for {recipient}{versus}'],
      also: { param: 'find', path: ['Buy from {merchant} — {price} coin', 'for {recipient}'] } },
    // Haggling is the trade's, held by the trader beside what they sell, never a row of the place for each ware (the
    // owner's playtest, 25 November: "haggle with Helga for the price of x" three times in the first town's menu).
    haggle_wares: { slot: 'target', param: 'merchant', path: ['{choice}'] },
    approach_wildlife: { slot: 'target', param: 'animal', path: ['Approach calmly ({skill})'] },
    request_passage: { slot: 'target', param: 'keeper', path: ['Invoke {identity}'] },
    request_custody: { slot: 'target', param: 'keeper', path: ['Present the writ and register'] },
    train_member: { slot: 'target', param: 'mentor', path: ['Train', '{lesson}', '{student}'] },
    fulfill_commission: { slot: 'target', param: 'buyer', path: ['Deliver {cargo}'] },
    free_obstruction: { slot: 'target', param: 'companion', path: ['Free them: shift {device}'] },
    // Said whole, as its action names it ("Tell Huw: …"): a "Tell" opener had held the statements as fragments (PB-29).
    tell: { slot: 'target', param: 'recipient', path: ['{choice}'] },
    ask: { slot: 'target', param: 'informant', path: ['Ask about {topic}'] },
    talk_to: { slot: 'target', param: 'person', path: ['Talk to {person}'] },
    take_leave: { slot: 'target', param: 'person', path: ['Take your leave'] },
    endorse: { slot: 'target', param: 'recipient', path: ['Pledge support'] },
    release: { slot: 'camp', path: ['{choice}'] },
    examine: { slot: 'target', param: 'witness', path: ['Read {witness}'] },
    destroy_source: { slot: 'target', param: 'witness', path: ['Destroy'], risk: true },
    take_item: { slot: 'target', param: 'find', path: ['Take', 'for {recipient}'] },
    salvage_coin: { slot: 'target', param: 'store', path: ['Gather a coin'] },
    forage: { slot: 'target', param: 'patch', path: ['Forage a ration'] },
    gather: { slot: 'target', param: 'stand', path: ['Gather {find}', 'for {recipient}'] },
    collect: { slot: 'target', param: 'store', path: ['Collect {goods}'] },
    put: { slot: 'target', param: 'store', path: ['Deposit {goods}'] },
    fulfill_job: { slot: 'target', param: 'store', path: ['Deliver {goods}'] },
    learn_reward: { slot: 'target', param: 'gift', path: ['Accept', 'for {recipient}'] },
    give: { slot: 'target', param: 'recipient', path: ['Give {gift}'] },
    give_valuable: { slot: 'target', param: 'recipient', path: ['Give {gift}'] },
    give_back: { slot: 'target', param: 'owner', path: ['Give {gift} back'] },
    take_out: { slot: 'target', param: 'find', path: ['Take {find} from {box}', 'for {recipient}'] },
    put_in: { slot: 'target', param: 'box', path: ['Put in', '{cargo}'] },
    search: { slot: 'camp', path: ['Search here'] },
    ...ChoiceTries.rules, ...ArcanaRows.rules,
    // What it fetches is said before it is sold (the follow-up review sold a lamp and learned its price after).
    sell: { slot: 'target', param: 'buyer', path: ['Sell {ware} — {sellfee} coin'] },
    sell_valuable: { slot: 'target', param: 'buyer', path: ['Sell {ware} — {worthfee} coin'] },
    sell_ware: { slot: 'target', param: 'buyer', path: ['Sell {ware} — {worthfee} coin'] },
    open_door: { slot: 'target', param: 'door', path: ['Open'] },
    close_door: { slot: 'target', param: 'door', path: ['Close'] },
    unlock_door: { slot: 'target', param: 'door', path: ['Unlock with {key}'] },
    pick_door: { slot: 'target', param: 'door', path: ['Pick the lock'] },
    take_control: { slot: 'target', param: 'device', path: ['Take the key from {keeper}'] },
    disable: { slot: 'target', param: 'device', path: ['Disable'] },
    shut: { slot: 'target', param: 'device', path: ['Close'] }, open: { slot: 'target', param: 'device', path: ['Open'] },
    use_item: { slot: 'item', param: 'dose', path: ['Use on', '{recipient}'] },
    light_item: { slot: 'item', param: 'dose', path: ['Light'] },
    read_item: { slot: 'item', param: 'page', path: ['Read'] },
    equip_item: { slot: 'item', param: 'tool', path: ['Equip'] },
    transfer_item: { slot: 'item', param: 'cargo', path: ['Give to', '{recipient}'] },
    put_item: { slot: 'item', param: 'cargo', path: ['Set down here'] },
    field_spell: { slot: 'member', param: 'caster', path: ['{technique}', 'on {recipient}'] },
    prepare_spell: { slot: 'member', param: 'caster', path: ['Prepare spells', 'In place of {outgoing} ({tier})', '{incoming}'],
      tells: 'incoming' },
    raise_quality: { slot: 'member', param: 'member', path: ['Advance', 'Raise a quality', '{quality}'] },
    learn_skill: { slot: 'member', param: 'member', path: ['Advance', 'Take up a skill', '{skill}'] },
    learn_spell: { slot: 'member', param: 'member', path: ['Advance', 'Learn a spell', '{spell}'], tells: 'spell' },
    take_feat: { slot: 'member', param: 'member', path: ['Advance', 'Take up a feat', '{choice}'], tells: 'choice' },
    take_perk: { slot: 'member', param: 'member', path: ['Advance', 'Take a perk', '{choice}'], tells: 'choice' },
    // Each wait a flat row in whole words, as the world names it (PB-02, the owner's ruling of 20 November: only a
    // fight unfolds; a "Wait" opener had held "A while", "An hour", "Until dark", fragments of an act).
    wait: { slot: 'camp', path: ['Wait a while'] },
    wait_hour: { slot: 'camp', path: ['Wait an hour'] },
    wait_for_light: { slot: 'camp', path: ['Wait until first light'] },
    wait_for_dark: { slot: 'camp', path: ['Wait until dark'] },
    wait_watch: { slot: 'camp', path: ['Wait and watch, until something changes'] },
    eat: { slot: 'camp', path: ['Eat a ration'] }, rest: { slot: 'camp', path: ['Rest six hours'] },
    // Said as what it is: with nothing to eat, a rest is no rest (it takes a minute, and says so; the architecture
    // review's H5 found it told and kept as six hours' rest).
    rest_unfed: { slot: 'camp', path: ['Try to rest, with nothing to eat'] },
    // What one who lies senseless was carrying is taken from the pack, under the thing in their keeping, beside what
    // is given or set down there (CL-67's fold): fourteen "Take a candle from Elen for Bran" had stood among the
    // waits, one for each thing and each who could take it (OR-381).
    take_from: { slot: 'item', param: 'cargo', path: ['Take for', '{recipient}'] },
  };
  static group(rows: Row[], context: GroupingContext): Grouped {
    const out: Grouped = { exits: new Map(), targets: new Map(), items: new Map(), members: new Map(),
      camp: [], unplaced: [] };
    // A place reached by more than one way offers each by name: a shaft needing rope, a postern needing a picked lock.
    const ways = new Map<string, Set<string>>();
    for (const { action } of rows) {
      const b = action.bindings ?? {}, rule = this.rules[action.schema ?? action.id];
      const to = action.movement?.destination ?? (rule?.slot === 'exit' ? b.destination : undefined);
      const way = action.movement?.passage ?? b.way;
      if (to && way) { ways.set(to, (ways.get(to) ?? new Set()).add(way)); }
    }
    const several = new Set([...ways].filter(([, w]) => w.size > 1).map(([d]) => d));
    const struck = this.struck(rows), hands = context.carrier ? Carriers.hands(rows, context.carrier) : undefined;
    const each = { ...context, several, struck, ...hands ? { hands } : {} };
    for (const row of Leaders.only(rows, context)) { this.place(out, row, each); }
    NewsFold.of(out.targets, context.names, NewsFold.known(context.world));
    for (const acts of [...out.targets.values(), ...out.items.values(), ...out.members.values(), out.camp,
      ...[...out.exits.values()].map(e => e.acts)]) { this.distinguish(acts); }
    return out;
  }
  private static twinned(a: Act, o: Act): boolean { return o !== a && !!o.command && o.label === a.label; }
  // Two choices that read the same but do different things (two doors back through the glass, to two rooms) are
  // both kept, each said with what it is done to that the other is not.
  static distinguish(acts: Act[]) {
    for (const a of acts) { if (a.children) { this.distinguish(a.children); } }
    // Two that differ only in which of the same kind of thing they are done with (two torches on the shelf) are one
    // choice: the first of them.
    for (const a of [...acts]) {
      const twin = acts.find(o => this.twinned(a, o) && acts.indexOf(o) < acts.indexOf(a));
      if (twin && JSON.stringify(twin.bound ?? []) === JSON.stringify(a.bound ?? [])) {
        acts.splice(acts.indexOf(a), 1);
      }
    }
    const twins = acts.filter(a => a.command && acts.some(o => this.twinned(a, o)));
    const labels = twins.map(a => {
      const same = twins.filter(o => o.label === a.label);
      const own = (a.bound ?? []).find(n => !same.filter(o => o !== a).flatMap(o => o.bound ?? []).includes(n));
      return own ? `${a.label} (${own})` : `${a.label} (${same.indexOf(a) + 1})`;
    });
    twins.forEach((a, i) => { a.label = labels[i]!; });
  }
  // What a choice risks, said before it is chosen: a night in the open where that costs something, going on into a
  // bitter night, or where a band lies in wait after dark (see Exposure); and a choice that sets someone on the
  // company (a challenge to single combat) is a fight, weighed up as an attack is (a fresh play took up Sir Hamo's
  // challenge unwarned, a level-one ranger against a knight, and died in two rounds).
  private static warn(leaf: object, action: Operator, context: GroupingContext, name: string) {
    const b = action.bindings ?? {}, camp = (action.schema ?? action.id) === 'camp';
    const exposed = Exposure.risked(context, camp, b.site ?? '', action.movement?.destination ?? b.destination ?? '');
    if (exposed) { Object.assign(leaf, { grave: exposed }); }
    // Selling what someone has on or in hand is asked about first: a bard's only crossbow had gone at one key, and a
    // companion's armour was on the counter with the rest (round 7).
    if (/^sell/.test(action.schema ?? action.id) && b.ware && context.worn?.has(b.ware)) {
      Object.assign(leaf, { grave: `${context.names.get(b.carrier ?? '') ?? 'they'} would go without it` });
    }
    const reckoned = context.reckon && ChoiceFight.of(action, Provocation.read(action, context), context.reckon);
    // A way in reckoned for what is heard there (Provocation.arrival) is said so and stays a way: a risk, it would be
    // led never, and the aim led back to it from outside (OR-2761); a ward is led before it (Wards).
    const going = (action.schema ?? action.id) === 'go';
    const risk = !going && !!reckoned && ChoiceFight.risky(reckoned, name);
    if (reckoned) { Object.assign(leaf, { reckoned, ...risk ? { risk: true } : {} }); }
    const on = Object.entries(b).filter(([k]) => k !== 'actor' && k !== 'site').map(([, v]) => v);
    if (!this.rules[action.schema ?? action.id] && !action.grave && !('risk' in leaf)
      && (this.hurts(action) || on.some(v => context.struck?.has(v)))) { Object.assign(leaf, { risk: true }); }
  }
  // An authored act that can hurt whoever does it (a hazard strikes) is asked about before it is done, and so is every
  // other act on the same thing, alike, so that the asking gives nothing away (of a riddle's words, only the wrong ones
  // strike): nothing that may hurt is done unasked (the owner's play, 31 October, where a word pressed on a speaking
  // door killed the company).
  // So too an act that exposes one of the company to a hazard (Resolve expose): heaving the adit's fallen prop alone
  // had killed a mage of four hit points, unasked and unwarned (CB-01's descent measure).
  static hurts(action: Operator): boolean {
    return action.resolve?.name === 'expose'
      || [...action.success, ...action.failure].some(c => JSON.stringify(c).includes('"name":"strikes"'));
  }
  private static struck(rows: Row[]): Set<string> {
    return new Set(rows.filter(r => !this.rules[r.action.schema ?? r.action.id] && this.hurts(r.action)).flatMap(r =>
      Object.entries(r.action.bindings ?? {}).filter(([k]) => k !== 'actor' && k !== 'site').map(([, v]) => v)));
  }
  // Where under whoever speaks it an act is: a question in talking to them, a deed beside it.
  private static spoken(action: Operator, name: string): string[] { return action.topic ? ['Talk', name] : [name]; }
  // One of the place's own (an authored act), and whether it is done rather than said to someone: an act someone
  // speaks (Speaker) and not a Topic is done, though they speak it (letting a boat through the sea-gate, as its
  // boatman asks, had been had only by talking to him: CL-54).
  private static owned(action: Operator): { own?: boolean; deed?: boolean } {
    return /^\w+__\w/.test(action.id) ? { own: true, ...action.speaker && action.topic ? {} : { deed: true } } : {};
  }
  // A topic's ground, where it has one the company can name (TopicGrounds).
  private static grounded(action: Operator, context: GroupingContext): { ground?: string } {
    const ground = action.topic ? context.ground?.(action) : undefined;
    return ground ? { ground } : {};
  }
  // What a row costs or fetches, where its rule says it in its last words ("Take {service} — {fee} coin", a hire's
  // fee): the row's own field, as the rule's key gives it (AR-05: it had been read back out of the label's words).
  private static price(rule: Rule, data: Filling): Pick<Act, 'price'> {
    const key = / — \{(\w+)\} coin$|\{(hirefee)\}$/.exec(rule.path.at(-1) ?? '');
    const n = key?.[1] ? Number(this.filled(`{${key[1]}}`, data)) : key ? data.context.fees?.get(`hire:${data.b.recruit}`) ?? 0 : 0;
    return n > 0 ? { price: n } : {};
  }
  // The act itself: its command, or why it cannot be done now; and what kind of act it is, either way.
  private static withheld(row: Row, { teaches, sways }: Pick<GroupingContext, 'teaches' | 'sways'>) {
    const does = row.action.schema ?? row.action.id;
    const targets = Object.entries(row.action.bindings ?? {}).filter(([k]) => !['actor', 'site'].includes(k))
      .map(([, v]) => v);
    return { ...row.wanting ? { disabled: row.wanting } : { command: row.choice.id }, does,
      ...targets.length ? { targets } : {},
      ...row.action.movement || ChoiceGrouping.rules[does]?.moves ? { moves: true } : {},
      ...teaches?.(row.action) ? { teaches: true } : {}, ...sways?.(row.action) ? { sways: true } : {} };
  }
  private static place(out: Grouped, row: Row, context: GroupingContext) {
    const { choice, action } = row;
    const bound = Object.entries(action.bindings ?? {}).filter(([k]) => !['actor', 'site'].includes(k))
      .map(([, v]) => context.names.get(v) ?? '').filter(Boolean);
    const minutes = context.world ? ActionTime.minutes(action, context.world) : choice.time * 10;
    const leaf = { ...ChoiceGrouping.withheld(row, context), minutes,
      ...ActionTime.until(action, minutes, context.world),
      ...(action.description ? { about: action.description } : {}),
      ...(row.by?.length && !context.solo ? { by: row.by } : {}),
      ...(bound.length ? { bound } : {}), ...(action.grave ? { grave: action.grave } : {}),
      ...(action.answers ? { answer: true } : {}), ...ChoiceGrouping.owned(action), ...ChoiceIds.again(action),
      ...ChoiceGrouping.grounded(action, context), ...Lessons.of(action, context.names) };
    const schema = action.schema ?? action.id, b = action.bindings ?? {}, by = action.speaker;
    ChoiceGrouping.warn(leaf, action, context, choice.name);
    if (action.movement) {
      const verb = b.escorted_group ? `Escort ${context.names.get(b.escorted_group) ?? b.escorted_group}` : 'Go';
      const way = action.movement.passage ?? b.way;
      const path = [way && context.several?.has(action.movement.destination)
        ? `${verb} by ${context.names.get(way) ?? way}` : verb];
      this.exit(out, action.movement.destination, { acts: [], path, leaf });
      return;
    }
    if (action.searchPlace) { this.insert(out.camp, ['Search this place'], leaf); return; }
    if (by) { this.insert(this.slot(out.targets, by), this.spoken(action, choice.name), leaf); return; }
    const rule = this.rules[schema];
    if (!rule) { this.fallback(out, row, context, leaf); return; }
    const told = rule.tells && b[rule.tells] ? context.tell?.(b[rule.tells]!) : undefined;
    Object.assign(leaf, told ? { about: told } : {});
    const data = { choice: choice.name, b, context };
    const path = rule.path.map(text => this.fill(text, data));
    if (!Carriers.handed(rule.path.at(-1), `${schema}|${b.find}`, data, { path, leaf })) { return; }
    const doer = rule.doer && b[rule.doer];
    if (doer && !leaf.by && !context.solo) { leaf.by = [context.names.get(doer) ?? doer]; }
    if (rule.slot === 'exit' && path.length === 1 && b.way && context.several?.has(b.destination ?? '')) {
      path[0] = `${path[0]} by ${context.names.get(b.way) ?? b.way}`;
    }
    if (!ChoiceWords.unfolds.has(schema)) { path.splice(0, path.length, ...this.whole(path)); }
    const subject = rule.param ? b[rule.param] : undefined;
    const risky = { ...leaf, ...(rule.risk ? { risk: true } : {}), ...this.alone(rule, subject, data),
      ...this.price(rule, data) };
    const also = rule.also ? b[rule.also.param] : undefined;
    if (rule.also && also) {
      this.insert(this.slot(out.targets, also), rule.also.path.map(t => this.fill(t, data)), risky);
    }
    if (rule.slot === 'exit' && subject) {
      this.exit(out, subject, { acts: [], path, leaf: risky, ...(rule.passage ? { passage: rule.passage } : {}),
        ...(rule.via ? { via: this.fill(rule.via, data) } : {}) });
    } else if (rule.slot === 'target' && subject && context.passageOf.has(subject)) {
      const way = rule.onWay ? rule.onWay.map(t => this.fill(t, data)) : path;
      this.exit(out, context.passageOf.get(subject)!, { acts: [], path: way, leaf: risky });
    } else if (rule.slot === 'target' && subject) { this.insert(this.slot(out.targets, subject), path, risky); }
    else if (rule.slot === 'item' && subject) { this.insert(this.slot(out.items, subject), path, risky); }
    else if (rule.slot === 'member' && subject) { this.insert(this.slot(out.members, subject), path, risky); }
    else { this.insert(out.camp, path, risky); }
  }
  // A rule's path said as one row, in whole words, where it is no store's or the Book's (ChoiceWords.unfolds): "Take
  // for Bran", "Put in a weight-stone", "Risk the pit — Bran goes first". Only a fight, a store and creation unfold
  // (the owner's ruling of 20 November, PB-29): "Take", "Put in" and "Risk the pit" had opened on fragments of an act.
  private static whole(path: string[]): string[] {
    return path.length ? [path.reduce((said, part) => ChoiceWords.joined(said, part))] : path;
  }
  // What a try is called standing alone (see Rule.alone): at the way, where it stands on one and that is what it is
  // done at.
  private static alone(rule: Rule, subject: string | undefined,
    data: { choice: string; b: Record<string, string>; context: GroupingContext }): Pick<Act, 'alone'> {
    const text = (subject && data.context.passageOf.has(subject) && rule.aloneOnWay) || rule.alone;
    // Else, done to a thing, by its action's own name: "Wind the sump gate up", where under the gate it is "Wind up"
    // (a lens lists acts without headings: the owner, 15 November); never words that say nothing (P0, 20 November).
    if (!text) { return rule.slot === 'target' && subject && /\S/.test(data.choice) && !data.choice.includes('; ') ? { alone: data.choice } : {}; }
    return { alone: this.filled(text, data).replace(/^./, ch => ch.toUpperCase()) };
  }
  private static fallback(out: Grouped, row: Row, context: GroupingContext, leaf: Partial<Act>) {
    // What it changes, or else what it asks of something in view (the words on a casket, right or wrong, are all
    // pressed on the casket), or else whatever it is done with.
    const changed = [...row.action.success].flatMap(c => c.call.args).find(id => context.present.has(id))
      ?? this.named(row.action.requires).find(id => context.present.has(id));
    const subject = changed ?? Object.entries(row.action.bindings ?? {})
      .find(([k, v]) => k !== 'actor' && k !== 'site' && context.present.has(v))?.[1];
    // Said whole ("Lift it — Bran takes the weight"): a name of parts had opened on its second (PB-29).
    const path = [ChoiceWords.whole(row.choice.name)];
    // One about something on a way out (the words of a speaking door) is done to that thing, at that way: under it,
    // with what else can be done to it, and not said of the way as if it were going in ("Into Gaudumport — press the
    // word Lute" stood apart from the door it is pressed on, and the door's own acts did not show its words: the
    // owner's play, 31 October); one about no one and nothing in view is something the company does here.
    const onWay = Object.entries(row.action.bindings ?? {})
      .find(([k, v]) => k !== 'actor' && k !== 'site' && context.passageOf.has(v))?.[1];
    // Under whoever it is done to, named without them ("Make much of" under Moss); standing alone, by its own whole
    // name ("Make much of Moss"): three animals' rows in one offer had read "Make much of" three times (FM-07).
    const whole = !leaf.alone ? { ...leaf, alone: path[0]! } : leaf;
    if (subject) { this.insert(this.slot(out.targets, subject), path, whole); }
    else if (onWay) {
      this.exit(out, context.passageOf.get(onWay)!, { acts: [], path: this.under(onWay, path, context), leaf });
    }
    else { this.insert(out.camp, path, leaf); }
  }
  // What is done to a thing on a way, under it: "Look at the speaking door", then the act without the thing's name.
  private static under(thing: string, path: string[], context: GroupingContext): string[] {
    const name = context.names.get(thing);
    if (!name || path.length !== 1) { return path; }
    return [`Look at ${name}`, path[0]!.replace(` (${name})`, '')];
  }
  private static named(p: Predicate): string[] {
    if ('args' in p) { return p.args; }
    if (p.kind === 'not') { return this.named(p.value); }
    return p.kind === 'and' || p.kind === 'or' ? [...this.named(p.left), ...this.named(p.right)] : [];
  }
  // A label that starts with a name starts with a capital: "A torch — 1 coin". A fee of nothing is not said.
  private static fill(text: string, data: { choice: string; b: Record<string, string>; context: GroupingContext }) {
    const filled = this.filled(text, data).replace(/ — 0 coin$/, '');
    return text.startsWith('{') ? filled.charAt(0).toUpperCase() + filled.slice(1) : filled;
  }
  private static filled(text: string, data: { choice: string; b: Record<string, string>; context: GroupingContext }) {
    return text.replace(/\{(\w+)\}/g, (_, key: string) => key === 'choice' ? data.choice :
      key === 'passage' ? this.passage(data) :
      key === 'price' ? String(data.context.prices.get(data.b.find ?? '') ?? 0) :
      key === 'fee' ? String(data.context.fees?.get(data.b.service ?? '') ?? 0) :
      key === 'goodsfee' ? String(data.context.fees?.get(`${data.b.seller}:${data.b.goods}`) ?? 0) :
      key === 'sellfee' ? String(data.context.fees?.get(`pays:${data.b.buyer}:${data.b.form}`) ?? 0) :
      key === 'worthfee' ? String(data.context.fees?.get(`worth:${data.b.form}`) ?? 0) :
      key === 'hirefee' ? ` — ${data.context.fees?.get(`hire:${data.b.recruit}`) ?? 0} coin`.replace(/^ — 0 coin$/, '') :
      key === 'them' || key === 'their' ? PronounWords.of(data.context.world, data.b.companion, key) :
      key === 'versus' ? (data.context.world ? PurchaseCompare.versus(data.context.catalog,
        data.context.world, data.b.form ?? '', { recipient: data.b.recipient ?? '', names: data.context.names }) : '') :
        data.context.names.get(data.b[key] ?? key) ?? data.b[key] ?? key);
  }
  // The way a thing stands on, by its name (a door, not where it goes: "Listen at the hall" had been said of a door).
  private static passage({ b, context }: Filling): string {
    const on = context.world?.relates('on') ? context.world.one('on', b.target ?? '') : undefined;
    return context.names.get(on ?? '') ?? context.names.get(context.passageOf.get(b.target ?? '') ?? '') ?? 'it';
  }
  private static slot(map: Map<string, Act[]>, id: string): Act[] {
    if (!map.has(id)) { map.set(id, []); }
    return map.get(id)!;
  }
  private static exit(out: Grouped, destination: string, meta: ExitActs & { path: string[]; leaf: Partial<Act> }) {
    const prior = out.exits.get(destination) ?? { acts: [] };
    const next: ExitActs = { acts: prior.acts };
    const passage = prior.passage && prior.passage !== 'open' ? prior.passage : meta.passage ?? prior.passage;
    const via = passage === prior.passage ? prior.via ?? meta.via : meta.via ?? prior.via;
    if (passage) { next.passage = passage; }
    if (via) { next.via = via; }
    out.exits.set(destination, next);
    this.insert(next.acts, meta.path, meta.leaf);
  }
  static insert(acts: Act[], path: string[], leaf: Partial<Act>) {
    const [head, ...rest] = path;
    if (head === undefined) { return; }
    let node = acts.find(a => a.label === head);
    // Keyed by its label (ChoiceIds): its place among its siblings is no part of its id.
    if (!node) { node = { key: ChoiceIds.key(acts, head), label: head }; acts.push(node); }
    if (!rest.length) {
      // The same command reached twice is one choice; a different command with the same words is another choice.
      if (node.command === leaf.command && node.command) { return; }
      if (node.command) { node = { key: ChoiceIds.key(acts, head), label: head }; acts.push(node); }
      if (node.children) { node = { key: ChoiceIds.key(acts, head), label: head }; acts.push(node); }
      Object.assign(node, leaf);
      return;
    }
    if (node.command) {
      const moved: Act = { key: `${node.key}/0`, label: node.label, command: node.command, minutes: node.minutes,
        ...(node.about ? { about: node.about } : {}) };
      delete node.command; delete node.minutes; delete node.about; node.children = [moved];
    }
    this.insert(node.children ??= [], rest, leaf);
  }
  static leaves(acts: Act[]): Act[] { return acts.flatMap(a => a.children ? this.leaves(a.children) : [a]); }
}
