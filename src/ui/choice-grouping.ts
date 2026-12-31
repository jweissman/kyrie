import { NewsFold } from './news-fold'; import { Lessons } from './lessons';
import { SecondPerson, type Operator, type Predicate } from 'kyr-lang';
import { Presses, type Held } from '../presentation/press';
import { PurchaseCompare } from './purchase-compare'; import { PronounWords } from './pronoun-words';
import { ActionTime } from '../time'; import { Services } from '../record';
import { Provocation } from '../process';
import { ChoiceFight } from './choice-fight'; import { FindsRow } from './finds-row';
import { ServiceRows } from './service-rows';
import type { ExitActs } from '../presentation/passages';
import type { Act } from '../presentation/screen-types';
import { Exposure } from './exposure';
import { Carriers } from '../presentation/carriers'; import { ItemUses } from '../presentation/item-uses';
import { ActTree } from './act-tree'; import { Leaders } from './leaders'; import { HeroWord } from '../presentation/hero-word';
import { ChoiceIds } from '../presentation/choice-ids';
import { ChoiceWords } from '../presentation/choice-words';
import { ChoiceTries } from '../presentation/choice-tries';
import { ArcanaRows } from './arcana-rows'; import { RowPerson } from '../presentation/row-person';

import type { Filling, Grouped, GroupingContext, Row, Rule } from '../presentation/grouping-types';

// Organizes legal commands by what the player is acting on. It never adds, removes or reinterprets a command;
// an unrecognized schema falls back to its own authored label under its first present binding, or "Other".
export class ChoiceGrouping {
  static readonly rules: Record<string, Rule> = {
    travel: { slot: 'exit', param: 'destination', path: ['Go'], moves: true },
    go: { slot: 'exit', param: 'destination', path: ['Go'], moves: true },
    // Beside the way in, how to meet what is heard there: go in to it, or draw it out (the follow-up review).
    draw_out: { slot: 'exit', param: 'whence', path: ['Draw out what is in there, and wait for it here'],
      alone: 'Draw out what is in {whence}, and wait for it here' },
    risk: { slot: 'exit', param: 'destination', path: ['Risk {trap}', '{victim} goes first'], passage: 'hazard',
      yours: ['Risk {trap}', 'You go first'], lone: ['Risk {trap}'], via: '{trap}', risk: true },
    change_thing: { slot: 'target', param: 'thing', path: ['{how}'] },
    change_thing_paying: { slot: 'target', param: 'thing', path: ['{how}'] },
    // Not "Elen's the Abbess's Eye" (Thrume's B4): a thing is said by its own name, and who carries it beside it.
    change_thing_spending: { slot: 'target', param: 'thing', path: ['{how}', 'using {spent}'], doer: 'carrier' },
    lead: { slot: 'target', param: 'companion', path: ['Ask {them} to come with you'] },
    // What joining costs, where it costs anything (the terminal line: Cyril's 6 coin was said only in her reply).
    recruit: { slot: 'target', param: 'recruit', path: ['Ask {recruit} to join the company{hirefee}'] },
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
      yours: ['Risk {trap}', 'You go first'], lone: ['Risk {trap}'], passage: 'hazard', via: '{trap}', risk: true },
    disarm: { slot: 'exit', param: 'destination', path: ['Disarm {trap}'], passage: 'hazard', via: '{trap}' },
    brace: { slot: 'exit', param: 'destination', path: ['Brace {trap} with {kit}'], passage: 'hazard', via: '{trap}' },
    escort: { slot: 'exit', param: 'destination', path: ['Escort {companion}'] },
    // Flat, in whole words, as the waits are (PB-02): a "Give" opener had held "one coin" and "one ration".
    pay: { slot: 'target', param: 'recipient', path: ['Give one coin'] },
    give_food: { slot: 'target', param: 'recipient', path: ['Give one ration'] },
    attack: { slot: 'target', param: 'opponent', path: ['Attack'], risk: true },
    buy: { slot: 'target', param: 'merchant', path: ['Buy', '{goods} — 2 coin'] },
    // Haggling is the trade's, held by the trader beside what they sell, never a row of the place for each ware (the
    // owner's playtest, 25 November: "haggle with Helga for the price of x" three times in the first town's menu).
    haggle_wares: { slot: 'target', param: 'merchant', path: ['{choice}'] },
    approach_wildlife: { slot: 'target', param: 'animal', path: ['Approach calmly ({skill})'] },
    request_passage: { slot: 'target', param: 'keeper', path: ['Invoke {identity}'] },
    request_custody: { slot: 'target', param: 'keeper', path: ['Present the writ and register'] },
    train_member: { slot: 'target', param: 'mentor', path: ['Train', '{lesson}', '{student}'],
      yours: ['Train', '{lesson}', 'Yourself'], lone: ['Train', '{lesson}', ''] },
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
    put_in: { slot: 'target', param: 'box', path: ['Put in {cargo}'] },
    search: { slot: 'camp', path: ['Search here'] },
    ...ChoiceTries.rules, ...ArcanaRows.rules, ...FindsRow.sales, ...ServiceRows.rules,
    open_door: { slot: 'target', param: 'door', path: ['Open'] },
    close_door: { slot: 'target', param: 'door', path: ['Close'] },
    unlock_door: { slot: 'target', param: 'door', path: ['Unlock with {key}'] },
    pick_door: { slot: 'target', param: 'door', path: ['Pick the lock'] },
    take_control: { slot: 'target', param: 'device', path: ['Take the key from {keeper}'] },
    disable: { slot: 'target', param: 'device', path: ['Disable'] },
    shut: { slot: 'target', param: 'device', path: ['Close'] }, open: { slot: 'target', param: 'device', path: ['Open'] },
    use_item: { slot: 'item', param: 'dose', path: ['Use on', '{recipient}'], yours: ['Use on {self}'], lone: ['Use'] },
    light_item: { slot: 'item', param: 'dose', path: ['Light'] },
    read_item: { slot: 'item', param: 'page', path: ['Read'] },
    equip_item: { slot: 'item', param: 'tool', path: ['Equip{instead}'] },
    unequip_item: { slot: 'item', param: 'tool', path: ['Remove'] },
    transfer_item: { slot: 'item', param: 'cargo', path: ['Give to', '{recipient}'], yours: ['Take it from {carrier}'] },
    put_item: { slot: 'item', param: 'cargo', path: ['Set down here'] },
    field_spell: { slot: 'member', param: 'caster', path: ['{technique}', 'on {recipient}'],
      yours: ['{technique}', 'on {self}'], lone: ['{technique}'], tells: 'technique' },
    prepare_spell: { slot: 'member', param: 'caster', path: ['Prepare spells', 'In place of {outgoing} ({tier})', '{incoming}'],
      tells: 'incoming', instead: 'outgoing' },
    raise_quality: { slot: 'member', param: 'member', path: ['Advance', 'Raise a quality', '{quality}'] },
    learn_skill: { slot: 'member', param: 'member', path: ['Advance', 'Take up a skill', '{skill}'] },
    learn_spell: { slot: 'member', param: 'member', path: ['Advance', 'Learn a spell', '{spell}'], tells: 'spell' },
    take_feat: { slot: 'member', param: 'member', path: ['Advance', 'Take up a feat', '{choice}'], tells: 'choice' },
    take_perk: { slot: 'member', param: 'member', path: ['Advance', 'Take a perk', '{choice}'], tells: 'choice' },
    // Each wait a flat row in whole words, as the world names it (PB-02, the owner's ruling of 20 November: only a
    // fight unfolds; a "Wait" opener had held "A while", "An hour", "Until dark", fragments of an act).
    wait: { slot: 'camp', path: ['Wait a while'] }, wait_hour: { slot: 'camp', path: ['Wait an hour'] },
    wait_for_light: { slot: 'camp', path: ['Wait until first light'] },
    wait_for_dark: { slot: 'camp', path: ['Wait until dark'] },
    wait_watch: { slot: 'camp', path: ['Wait and watch, until something changes'] },
    eat: { slot: 'camp', path: ['Eat a ration'] }, rest: { slot: 'camp', path: ['Rest six hours'] },
    // Said as what it is: with nothing to eat, a rest is no rest (it takes a minute, and says so; the architecture
    // review's H5 found it told and kept as six hours' rest).
    rest_unfed: { slot: 'camp', path: ['Try to rest, with nothing to eat'] },
    // What a role lets the company do of itself, and with a find it carries (roles.kyr).
    find_food: { slot: 'camp', path: ['{choice}'] },
    cast_line: { slot: 'camp', path: ['{choice}'] }, see_to_hurts: { slot: 'camp', path: ['{choice}'] },
    send_for: { slot: 'camp', path: ['{choice}'] }, send_back: { slot: 'camp', path: ['{choice}'] },
    // Never beside the way in, as a place's own is (draw_out): the way stays a way, led to as for anybody else. By
    // the place, for the company knows no more of it: "the band next door" was of nobody told of (OR-11648). In the
    // words of a place's own act, which does the same: "Rouse the bone-house" stood beside "To the bone-house".
    rouse: { slot: 'camp', param: 'whence', path: ['Draw them out', 'Of {whence}'],
      alone: 'Draw them from {whence}' },
    teach_companion: { slot: 'camp', param: 'pupil', path: ['Teach a companion', '{skill}, to {pupil}'] },
    look_over: { slot: 'item', param: 'ware', path: ['Look it over'], alone: 'Look {ware} over' },
    // What one who lies senseless was carrying is taken from the pack, under the thing in their keeping, beside what
    // is given or set down there (CL-67's fold): fourteen "Take a candle from Elen for Bran" had stood among the
    // waits, one for each thing and each who could take it (OR-381).
    take_from: { slot: 'item', param: 'cargo', path: ['Take for', '{recipient}'], yours: ['Take it'] },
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
    for (const row of HeroWord.most(Leaders.only(rows, context), context)) { this.place(out, row, each); }
    NewsFold.of(out.targets, context.names, context.news?.lands, context.news?.hearsay);
    for (const acts of [...out.targets.values(), ...out.items.values(), ...out.members.values(), out.camp,
      ...[...out.exits.values()].map(e => e.acts)]) { ActTree.distinguish(acts); }
    return out;
  }
  // What a choice risks, said before it is chosen: a night in the open where that costs something, going on into a
  // bitter night, or where a band lies in wait after dark (see Exposure); and a choice that sets someone on the
  // company (a challenge to single combat) is a fight, weighed up as an attack is (a fresh play took up Sir Hamo's
  // challenge unwarned, a level-one ranger against a knight, and died in two rounds).
  // How the row is taken, as its act says (Press hold. Press long.): held to be taken, its words what a hold takes.
  // In play a press takes, and a hold is asked only of a grave act, one that cannot be undone (Grave "…"; OR-1975's
  // touch that reads and hold that takes are creation's): "Turn your back to the draught" and the last match, held by
  // their act, had answered a first press with nothing but their aside, and been taken at a second (OR-10023).
  private static press(action: Operator): { press?: Held } {
    const label = typeof action.name === 'string' ? action.name : '';
    return !action.press || !action.grave ? {}
      : { press: action.press === 'long' ? Presses.made(label) : Presses.hold(label) };
  }
  private static warn(leaf: object, action: Operator, context: GroupingContext) {
    const b = action.bindings ?? {}, camp = (action.schema ?? action.id) === 'camp';
    const exposed = Exposure.risked(context, camp, b.site ?? '', action.movement?.destination ?? b.destination ?? '');
    if (exposed) { Object.assign(leaf, { grave: exposed }); }
    // Selling what someone has on or in hand is asked about first: a bard's only crossbow had gone at one key, and a
    // companion's armour was on the counter with the rest (round 7).
    if (/^sell/.test(action.schema ?? action.id) && b.ware && context.worn?.has(b.ware)) {
      const whose = b.carrier && b.carrier === context.you ? 'you' : context.names.get(b.carrier ?? '') ?? 'they';
      Object.assign(leaf, { grave: `${whose} would go without it` });
    }
    // A way in reckoned for what is heard there (Provocation.arrival) is said so and stays a way: a risk, it would be
    // led never, and the aim led back to it from outside (OR-2761); a ward is led before it (Wards).
    // And one known to be there (WayPast).
    const going = (action.schema ?? action.id) === 'go';
    const read = Provocation.read(action, context), toss = !!read.failing && ChoiceFight.toss(context.odds?.(action));
    const reckoned = action.resolve?.name === 'reflection' ? ChoiceFight.doubles : context.reckon && (ChoiceFight.of(action, read, context.reckon, context.asks)
      ?? ChoiceFight.known(going ? b.destination : undefined, context));
    const risk = !going && !!reckoned && ChoiceFight.risky(reckoned, context.odds?.(action));
    Object.assign(leaf, reckoned && { reckoned }, risk && { risk }, toss && { toss });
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
  private static owned(action: Operator): { own?: boolean; deed?: boolean; spoken?: boolean } {
    if (!/^\w+__\w/.test(action.id)) { return {}; }
    if (action.speaker && action.topic) { return { own: true }; }
    return { own: true, deed: true, ...action.speaker ? { spoken: true } : {} };
  }
  // A topic's ground, where it has one the company can name (TopicGrounds): none where it was asked before, and the
  // talk itself says how they know of it ("Sit down by Simkin, again").
  private static grounded(action: Operator, context: GroupingContext): { ground?: string } {
    const ground = action.topic && !action.recalls ? context.ground?.(action) : undefined;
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
  // Where a moving act takes the company (Act.to): its movement's destination, else what it binds as its destination
  // (a way's go), never cut from its command's spelling (OR-9547).
  private static goesTo(row: Row, does: string): { to?: string } {
    const moves = !!row.action.movement || !!ChoiceGrouping.rules[does]?.moves;
    const to = row.action.movement?.destination ?? (moves ? row.action.bindings?.destination : undefined);
    return to ? { to } : {};
  }
  private static withheld(row: Row, { teaches, sways }: Pick<GroupingContext, 'teaches' | 'sways'>) {
    const does = row.action.schema ?? row.action.id;
    const targets = Object.entries(row.action.bindings ?? {}).filter(([k]) => !['actor', 'site'].includes(k))
      .map(([, v]) => v);
    return { ...row.wanting ? { disabled: row.wanting } : { command: row.choice.id, act: row.action.id }, does,
      ...targets.length ? { targets } : {}, ...row.action.bindings ? { binds: row.action.bindings } : {},
      ...ChoiceGrouping.goesTo(row, does),
      ...row.action.movement || ChoiceGrouping.rules[does]?.moves ? { moves: true } : {},
      ...teaches?.(row.action) ? { teaches: true } : {}, ...sways?.(row.action) ? { sways: true } : {} };
  }
  // How long a row's act takes, and until when a sleep lasts; of the rows alone (see GroupingContext.rows), only where
  // the row's words say it: a night's camp by day is "Make camp and sleep" (ChoiceList.choice).
  private static timed(row: Row, context: GroupingContext): { minutes?: number; until?: string } {
    const { choice, action } = row;
    if (context.rows && !ActionTime.morning(action)) { return {}; }
    const minutes = context.world ? ActionTime.minutes(action, context.world) : choice.time * 10;
    return { minutes, ...ActionTime.until(action, minutes, context.world) };
  }
  // What doing it takes, in coin and of the day, whether there is one try at it, and whether it rules out others said
  // there.
  private static stakes({ fee, final, spends, follows, looks, hand, decides }: Row['choice']): Partial<Act> {
    return { ...fee ? { costs: fee } : {}, ...spends ? { spends } : {}, ...decides ? { decides } : {},
      ...final ? { final } : {}, ...follows ? { follows } : {}, ...looks ? { looks } : {}, ...hand ? { hand } : {} };
  }
  private static place(out: Grouped, row: Row, context: GroupingContext) {
    const { choice, action } = row;
    const bound = Object.entries(action.bindings ?? {}).filter(([k]) => !['actor', 'site'].includes(k))
      .map(([, v]) => context.names.get(v) ?? '').filter(Boolean);
    const leaf = { ...ChoiceGrouping.withheld(row, context), ...ChoiceGrouping.timed(row, context),
      ...(action.description ? { about: action.description } : {}),
      ...(row.by?.length && !context.solo ? { by: row.by } : {}), ...row.cast ? { cast: row.cast } : {},
      ...(bound.length ? { bound } : {}), ...(action.grave ? { grave: action.grave } : {}), ...this.press(action),
      ...(action.answers || Services.answers.has(action.schema ?? '') ? { answer: true } : {}),
      ...ChoiceGrouping.owned(action), ...ChoiceIds.again(action), ...ChoiceGrouping.stakes(choice),
      ...context.waits?.(action) ? { awaited: true as const, deed: false } : {},
      ...context.rows ? {} : { ...ChoiceGrouping.grounded(action, context), ...Lessons.of(action, context.names) } };
    const schema = action.schema ?? action.id, b = action.bindings ?? {}, by = action.speaker;
    ChoiceGrouping.warn(leaf, action, context);
    if (action.movement) {
      const verb = b.escorted_group ? `Escort ${context.names.get(b.escorted_group) ?? b.escorted_group}` : 'Go';
      const way = action.movement.passage ?? b.way;
      const path = [way && context.several?.has(action.movement.destination)
        ? `${verb} by ${context.names.get(way) ?? way}` : verb];
      this.exit(out, action.movement.destination, { acts: [], path, leaf });
      return;
    }
    if (action.searchPlace) { ActTree.insert(out.camp, ['Search this place'], leaf); return; }
    // A word of the rules said to someone (OR-9500) is placed by its rule, under the one it is said to all the same.
    const rule = this.rules[schema];
    const keyed = choice.keyed ?? choice.name;
    if (by && !rule) {
      ActTree.insert(this.slot(out.targets, by), this.spoken(action, choice.name), leaf, this.spoken(action, keyed));
      return;
    }
    if (!rule) { this.fallback(out, row, context, leaf); return; }
    const told = rule.tells && b[rule.tells] ? context.tell?.(b[rule.tells]!, b.member)
      : ItemUses.offered(schema, b, context);
    Object.assign(leaf, told ? { about: told } : {});
    const data = { choice: choice.name, b, context }, named = { choice: keyed, b, context };
    Object.assign(leaf, ChoiceGrouping.versus(schema, data));
    const { path, keys } = this.paths(rule, action, data, named);
    if (!Carriers.handed(rule.path.at(-1), `${schema}|${b.find}`, data, { paths: [path, keys], leaf })) { return; }
    const doer = rule.doer && b[rule.doer];
    if (doer && doer !== context.you && !leaf.by && !context.solo) { leaf.by = [context.names.get(doer) ?? doer]; }
    if (rule.slot === 'exit' && path.length === 1 && b.way && context.several?.has(b.destination ?? '')) {
      for (const p of [path, keys]) { p[0] = `${p[0]} by ${context.names.get(b.way) ?? b.way}`; }
    }
    if (!ChoiceWords.unfolds.has(schema)) { for (const p of [path, keys]) { p.splice(0, p.length, ...this.whole(p)); } }
    const subject = rule.param ? b[rule.param] : undefined;
    const risky = { ...leaf, ...(rule.risk ? { risk: true } : {}), ...this.alone(rule, subject, data),
      ...this.price(rule, data), ...rule.instead && b[rule.instead] ? { instead: b[rule.instead] } : {} };
    const also = rule.also ? b[rule.also.param] : undefined;
    if (rule.also && also) {
      const under = this.yours(rule.also, data) ?? rule.also.path.map(t => this.fill(t, data));
      ActTree.insert(this.slot(out.targets, also), under, risky, rule.also.path.map(t => this.fill(t, named)));
    }
    this.put(out, rule, { path, keys, leaf: risky }, data);
  }
  // An act laid under what its rule says it is about.
  private static put(out: Grouped, rule: Rule, act: { path: string[]; keys: string[]; leaf: Partial<Act> },
    data: Filling) {
    const { path, keys, leaf } = act, { b, context } = data, subject = rule.param ? b[rule.param] : undefined;
    if (rule.slot === 'exit' && subject) {
      this.exit(out, subject, { acts: [], path, keys, leaf, ...(rule.passage ? { passage: rule.passage } : {}),
        ...(rule.via ? { via: this.fill(rule.via, data) } : {}) });
    } else if (rule.slot === 'target' && subject && context.passageOf.has(subject)) {
      const at = rule.onWay ? { path: rule.onWay.map(t => this.fill(t, data)) } : { path, keys };
      this.exit(out, context.passageOf.get(subject)!, { acts: [], ...at, leaf });
    } else if (rule.slot === 'target' && subject) { ActTree.insert(this.slot(out.targets, subject), path, leaf, keys); }
    else if (rule.slot === 'item' && subject) { ActTree.insert(this.slot(out.items, subject), path, leaf, keys); }
    else if (rule.slot === 'member' && subject) { ActTree.insert(this.slot(out.members, subject), path, leaf, keys); }
    else { ActTree.insert(out.camp, path, leaf, keys); }
  }
  // An act's words as they are said to the one who plays, and as its id is made of them, whoever plays (RowPerson).
  private static paths(rule: Rule, action: Operator, data: Filling, named: Filling):
    { path: string[]; keys: string[] } {
    return { path: this.called(action, data.choice) ?? this.yours(rule, data) ?? rule.path.map(t => this.fill(t, data)),
      keys: this.called(action, named.choice) ?? rule.path.map(t => this.fill(t, named)) };
  }
  // A rule's path where the one who plays is whom it is done to or by (Rule.yours, lone); nothing where they are not.
  private static yours(rule: Pick<Rule, 'path' | 'yours' | 'lone'>, data: Filling): string[] | undefined {
    const { b, context } = data, { you } = context;
    if (!you || !rule.path.some(t => RowPerson.part(t, b, you) !== t)) { return undefined; }
    const path = context.solo && rule.lone || rule.yours;
    const self = (b.caster ?? b.carrier ?? you) === you ? 'yourself' : 'you';
    return path?.map(text => this.fill(text.replace('{self}', self), data))
      ?? rule.path.map(text => SecondPerson.worded(this.fill(RowPerson.part(text, b, you), data)));
  }
  // An act called otherwise for the moment (Called … when …: "Put a battleaxe on the shelf over the bed", OR-8203) is
  // said whole, as it is called, not by its rule's words for the usual case.
  private static called(action: Row['action'], name: string): string[] | undefined {
    return action.called?.some(c => c.text === action.name) ? [name] : undefined;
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
    // pressed on the casket), or else whatever it is done with. An answer to what one who goes with the company asked
    // of it, away from where they asked, is said to them, in their talk (OR-12933): the two of it had been rows of
    // every page for the hours it waits.
    const by = context.waits?.(row.action), changed = by ?? [...row.action.success].flatMap(c => c.call.args)
      .find(id => context.present.has(id)) ?? this.named(row.action.requires).find(id => context.present.has(id));
    const bindings = Object.entries(row.action.bindings ?? {});
    const subject = changed ?? bindings.find(([k, v]) => k !== 'actor' && k !== 'site' && context.present.has(v))?.[1];
    // Said whole ("Lift it — Bran takes the weight"): a name of parts had opened on its second (PB-29).
    const path = [ChoiceWords.whole(row.choice.name)], keys = [ChoiceWords.whole(row.choice.keyed ?? row.choice.name)];
    // One about something on a way out (the words of a speaking door) is done to that thing, at that way: under it,
    // with what else can be done to it, and not said of the way as if it were going in ("Into Gaudumport — press the
    // word Lute" stood apart from the door it is pressed on, and the door's own acts did not show its words: the
    // owner's play, 31 October); one about no one and nothing in view is something the company does here.
    const onWay = bindings.find(([k, v]) => k !== 'actor' && k !== 'site' && context.passageOf.has(v))?.[1];
    // Under whoever it is done to, named without them ("Make much of" under Moss); standing alone, by its own whole
    // name ("Make much of Moss"): three animals' rows in one offer had read "Make much of" three times (FM-07).
    const whole = !leaf.alone ? { ...leaf, alone: path[0]! } : leaf;
    // The spell names the change directly, even when its subject also has a conversation.
    const petition = ['petition', 'rite', 'convey'].includes(row.action.resolve?.name ?? '');
    if (subject && !petition) {
      ActTree.insert(this.slot(out.targets, subject), by ? ['Talk', ...path] : path, whole, by ? ['Talk', ...keys] : keys);
    } else if (onWay && !petition) {
      this.exit(out, context.passageOf.get(onWay)!, { acts: [], path: this.under(onWay, path, context), leaf,
        keys: this.under(onWay, keys, context) });
    }
    else { ActTree.insert(out.camp, path, context.offTrail?.(row.action) ? { ...leaf, offTrail: true } : leaf, keys); }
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
      key === 'lotfee' ? String(this.lot(data)) : key === 'lights' || key === 'lightsfee' ? ServiceRows[key](data) :
      key === 'sellfee' ? String(data.context.fees?.get(`pays:${data.b.buyer}:${data.b.form}`) ?? 0) :
      key === 'worthfee' ? String(data.context.fees?.get(`worth:${data.b.form}`) ?? 0) :
      key === 'finds' || key === 'findsfee' ? String(data.context.fees?.get(`${key}:${data.b.buyer}`) ?? 0) :
      key === 'hirefee' ? ` — ${data.context.fees?.get(`hire:${data.b.recruit}`) ?? 0} coin`.replace(/^ — 0 coin$/, '') :
      key === 'them' || key === 'their' ? PronounWords.of(data.context.world, data.b.companion, key) :
      key === 'versus' ? PurchaseCompare.said(this.compared(data)) :
      key === 'instead' ? PurchaseCompare.instead(data.context, data.b.tool ?? '') :
        data.context.names.get(data.b[key] ?? key) ?? data.b[key] ?? key);
  }
  // So many of a good by the one, at what each of them costs: a lot is called by its number.
  private static lot({ b, context: { fees, names } }: Filling): number {
    return (fees?.get(`${b.seller}:rations`) ?? 0) * Number(names.get(b.lot ?? '') ?? 0);
  }
  // What a thing for sale is beside what its buyer has on (PurchaseCompare.of), as a field of its own (Act.versus).
  private static versus(schema: string, data: Filling): { versus?: string } {
    const versus = schema === 'buy_item' ? this.compared(data) : '';
    return versus ? { versus } : {};
  }
  private static compared({ b, context }: Filling): string {
    return context.world ? PurchaseCompare.of(context.catalog, context.world, b.form ?? '',
      { ...context, recipient: b.recipient ?? '' }) : '';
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
  private static exit(out: Grouped, destination: string,
    meta: ExitActs & { path: string[]; keys?: string[]; leaf: Partial<Act> }) {
    const prior = out.exits.get(destination) ?? { acts: [] };
    const next: ExitActs = { acts: prior.acts };
    const passage = prior.passage && prior.passage !== 'open' ? prior.passage : meta.passage ?? prior.passage;
    const via = passage === prior.passage ? prior.via ?? meta.via : meta.via ?? prior.via;
    if (passage) { next.passage = passage; }
    if (via) { next.via = via; }
    out.exits.set(destination, next);
    ActTree.insert(next.acts, meta.path, meta.leaf, meta.keys);
  }
}
