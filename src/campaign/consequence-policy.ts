import { type Changed, type Module, type Predicate, WorldMade } from 'kyr-lang';
import { ConsequencesRead } from '../record/consequences-read';
import type { ActConsequence } from '../record/act-consequence';
import { CreatureDelta } from '../record/creature-delta';

// How each change an act committed is told (the relevance policy of the critical path review of 9 December: committed
// event, typed consequences, relevance, narration): every change in an event's record (CampaignEvent.changes, "+ fact"
// and "- fact") is one of
// - told: the engine tells it, after the act's own words (an ActConsequence told: ToldConsequences);
// - covered: a line tells it already (the authored rule that wrote it, a fall, a fight's end, the place come to,
//   "learns", a condition's words, a note in the journal);
// - merged: told within another (a thing's place gone as it is taken, a shelf one fewer as it is bought);
// - deferred: told by the focused page it opens (an occasion engaged, the tricks of a hand of cards);
// - silent: bookkeeping, of the clock, the dice, the rules' own reckoning, or the world elsewhere.
// A kernel relation has its class here. A module's own (namespaced, "drove__paid") is covered only by a witness of its
// authored telling (Authored): the act that wrote it, its words said (act:<id>); the rule that wrote it, its words
// perceived (rule:<id>); or an observation perceived as it was told that reads it (observation:<id>). One its schema
// keeps private (Relation tried(group) private.) is silent by that declaration (private), told, if at all, by the
// observations and topics that read it; one a rule heard at a place writes, its words not heard, is silent as the
// world elsewhere (elsewhere:<rule>). A relation of none of these is unclassified, which the census fails
// (scripts/continuity-census.ts): a new kernel fact arrives with how it is told, and a module's with its witness or
// its schema's declaration. No relation is covered for being a module's own: that fallback, the old escape hatch, is
// gone (OR-8131's closure;
// doc/architecture/mission-22/beta/baseline-2026-12-12.md (archived: docs-archive-2026-12-28)).
export type ChangeClass = 'told' | 'covered' | 'merged' | 'deferred' | 'silent';
// A change's class and what witnesses it: engine (the act's consequences, told or merged by the engine's line), kernel
// (the kernel's table), act:<id>, rule:<id> or observation:<id> (an authored telling), private (its schema's
// declaration), elsewhere:<rule> (a rule heard at a place, unheard).
export interface Witnessed { class: ChangeClass; witness: string }
// What of an act's authored telling witnesses a module's change: the relations its own changes wrote, by the act
// (act:<id>), where its words were said, and those a rule wrote whose words were perceived (rule:<id>); those an
// observation perceived as it was told reads, by the observation; the relations and measures the module's schemas
// keep private; and those a rule heard at a place writes, by the rule, its words unheard (elsewhere: it was out of
// the company's hearing, the world elsewhere).
export interface Authored {
  wrote: ReadonlyMap<string, string>; perceived: ReadonlyMap<string, string>; kept: ReadonlySet<string>;
  elsewhere: ReadonlyMap<string, string>;
  // The lines the act's telling drew, by what they tell: a kernel relation's change ("name:argument", any of its
  // arguments) witnessed by the line that says it (note:<fact>, the journal's; fight:<event>, a fight's;
  // condition:<c>).
  lines?: ReadonlyMap<string, string>;
}
// Who has heard of a thing by being there as it was handed on (HandedOn, DR-509): said by them afterwards, in words.
// Where an act or a rule has somebody told in its own words, those words are the witness, and are read first.
const heard = ['heardOf'];
const silent = ['canTrain', 'relieves', 'untilTurn', 'dice', 'watch', 'untilDark', 'untilMorning', 'untilLight', 'hour',
  'nightCount', 'day', 'dayDice', 'season', 'lastSlept', 'lingered', 'treatable', 'needsCare', 'carried', 'brings',
  'sorelyHurt', 'capable', 'stale', 'changedBy', 'patience', 'recovered', 'tried', 'unopened', 'nextMeal', 'swappable', 'canCast',
  // Eating sooner for where they are: said beside the hour of the meal, as that is (PartyAside.facts).
  'hungryWork',
  // A difficulty weighed by whoever hears the word, and its edge by whoever says it (bonds.kyr): the rules' own
  // reckoning, said on the row as how the check looks.
  'toBeat', 'edge',
  // A binding tried and not come off is not tried again while they lie there (care.kyr): the rules' own reckoning.
  'bindingTried',
  // What a member can wield, said only of the kinds they carry (belongings.kyr; OR-9360): the rules' reckoning of a
  // calling against a thing held, shown on the sheet, changed as a thing is taken, lit, eaten or bought, never news.
  'proficient',
  // What a member may train or take at a level gained (care.kyr), as canTrain: the projection's reckoning, the level's
  // own page telling what it opens (OR-9518's guard, test/small/kernel-relations-classified).
  // And the perks they hold (core.kyr's holdsPerk), read by the rules that go by one; its act tells the taking.
  'improvable', 'learnable', 'skillOpen', 'featOpen', 'perkOpen', 'holdsPerk',
  // Who each of the company is and what work they have done (core.kyr, inhabitants.kyr), as persona, and the
  // company's watch (keenness, the SRD's passive Perception), as capable: the projection's, read by what notices them,
  // never news.
  'hasCalling', 'hasAncestry', 'craft', 'temperament', 'keenness',
  // A word given, no longer owed for or let go (bonds.kyr, DR-616), and a quarrel made up: those it lies between say
  // so, in whichever story ended it.
  'owedFor', 'letGo', 'letsOff',
  'price', 'goodsPrice', 'itemKind', 'thanksPriced', 'thanksPricedItem', 'withheld', 'objected', 'searched', 'stage',
  'stageDue', 'tolerates', 'peaceable', 'receipt', 'addressed', 'acquainted', 'greeted', 'been', 'tookWay', 'stoodAt',
  'arrivedAt', 'toldMatter', 'toldBy', 'learnedFrom', 'readIn', 'writtenIn', 'warned', 'dark', 'unlit', 'persona',
  'keeps', 'able', 'awake', 'gearMelded',
  // Who else stood by as the company struck a band (Witnesses, OR-11928): what they make of it is told as they act.
  'witnessedAttack',
  // An element let loose where it was (elements.kyr, Exposure): the blow or the spell that did it is told, and whatever
  // the place makes of it by its own rule. A fight won by a spell of dread told the rest of itself and not this.
  'exposedTo',
  // How a thing kept came to whoever has it, and what for (dominion.kyr, OR-11005): the act or the rule that handed it
  // on tells it in its own words.
  'handedOn', 'handedFor', 'handingNumber',
  // And who knows the company forced a thing, and when it did (roles.kyr, passages.kyr; OR-12574): one of them answers
  // it in words, the same turn, and the rest say nothing.
  'knowsForced', 'forcedOn',
  // A way the company has climbed once, which it can climb again (passages.kyr, OR-13010), as tookWay: the climb's
  // own words tell it.
  'climbed',
  // A band's terms (a bout or not: conflict.kyr's yields) are its disposition, as peaceable is: what comes
  // of them is told by the fight's own lines (yielded, routed). The adit's badger takes them as a light shows it
  // (OR-8576), and nothing has happened yet that a line could tell.
  'yields', 'dared',
  // How long a word given lasts, who lets the company by for it alone, and that it was told (inhabitants.kyr's admits,
  // OR-10604): a disposition, as tolerates is; its giving and its end are told in words.
  'admittedUntil', 'underWord', 'wordTold',
  // The rules' own reckoning of a held card's due (arcana.kyr, OR-9563): the meal or sleep already counted (brideMeal,
  // empressMeal, feverSlept, as nextMeal and lastSlept), the day a toll was last taken (maskedHeartPaid,
  // winterSpoiled: the toll's own rule says its words), and the watch a card was taken up (heldSince, its ripeness).
  'brideMeal', 'empressMeal', 'feverSlept', 'maskedHeartPaid', 'winterSpoiled', 'heldSince',
  // A haggle's once-only marks (services.kyr, OR-9563): the price moved by it is told by the haggle's words, and the
  // mark only keeps it from moving again, as tried keeps a try.
  'haggled', 'haggledItem', 'eased', 'easedItem',
  // Who brings up a trouble as the company comes in, and when the next may be (bonds.kyr, OR-11113): the trouble's own
  // rule answers it in their words, which are its telling.
  'bringingUp', 'broughtUpNext', 'broughtUpOn',
  // The same brought up once more, that it was put off, and whether the company is at leisure (OR-14075).
  'remindingOf', 'remindedOf', 'askAgain',
  // Since when somebody has gone along, that they have asked their favour, and when the next may be (bonds.kyr,
  // OR-11135): the favour's own words are its telling.
  'alongSince', 'askedFavour', 'insists', 'favourBy', 'favourNext',
  // That one has left the company for something of their own, and when (people.kyr, OR-13344): told by their words as
  // they go, and by whoever speaks of them after.
  'partedFrom', 'partedAt',
  // On what terms one of the company goes with it (people.kyr, DR-673): until when, on what share and how much of the
  // coin has been shared out, that they have raised it, where they were asked along and that they are on their way back
  // there, and that one left waiting waits no longer. Each is told in words by the act or the rule that made it so (the
  // hiring, the share as coin comes in, the week out), and stands on their page after (CompanyTerms).
  'hiredUntil', 'weekOut', 'hiredAt', 'onShare', 'raisedShare', 'shareDue', 'shareOf', 'purseShared', 'goesBack',
  'waitsHere', 'byTheWeek', 'purseAtHire', 'weekShare',
  // Marks taken off once what they waited on is done (OR-9563): a pile gathered to its last (belongings.kyr),
  // lights bought off a shelf (services.kyr's litFor) or carried again (its unprovided), a rest's meal reckoned
  // (care.kyr's rested), and a band's waiting or forewarning ended with the band or the company's going
  // (inhabitants.kyr's awaits, core.kyr's forewarned), each told by what ended it.
  'pileGathered', 'litFor', 'unprovided', 'rested', 'awaits', 'forewarned',
  // What a band of the deep has with it, taken off as it falls to the floor, and where that was (inhabitants.kyr's
  // band_shed, Aftermath: OR-10695): told by what it let fall. One warned off is gone once the company has left it
  // (band_quits), told where it was as they come by again.
  'deepCarried', 'shedAt', 'quit',
  // The ways a thing can be tried (passages.kyr, written by figments.kyr and probing.kyr, OR-9563): what it answers
  // to, suits and can be probed by, the rules' reckoning of the acts offered on it, as capable and swappable are.
  // The break determines the offered repairs. The change of state tells the repair itself.
  'answers', 'suits', 'probeable', 'repairTo', 'smallBreak',
  // A house cold to what a company is, until it is brought round (roles.kyr, OR-11386): its refusal and its mending are
  // told in words, and so are its prices taken down again (roles.kyr's brought_round, OR-13170). And what a calling has
  // shown a keeper wrong in the house (OR-11385), told by the act.
  'soured', 'sweetened', 'smoothedOver', 'turnedAway', 'eyeUsed',
  // How often a place has been robbed (dominion.kyr), told there by what is seen and said of it; and the price a band
  // names for its ground (inhabitants.kyr), a disposition, as tolerates is, told by the band's own words.
  'losses', 'tribute',
  // Word put about of a thing done, and who tells it in words of their own (discovery.kyr's noised, ownWords): nobody
  // has heard it yet, and it is told a day after, in words, by whoever has.
  'noised', 'ownWords',
  // What the company has set out to do (people.kyr, OR-11560): said by the company where somebody asks it, and told
  // as it changes by the aim that stands for it.
  'undertakes',
  // Whom the company has told where it has been, and what it did there (bonds.kyr): the talk's own words tell it, or
  // the thing they were waiting to hear of, done.
  'outingNamed', 'heardOuting', 'heardDeed',
  // Somebody sent to the company (messengers.kyr, OR-12577): how far along the road they are, whether they have called,
  // and their question taken home unanswered. They tell it themselves, as they come in and as they are met again.
  'messageBy', 'calledOn', 'errandDone', 'replied', 'asks'] as const;
const covered = ['knows', 'learned', 'weary', 'hungry', 'fallen', 'dead', 'yielded', 'routed', 'willing', 'achieved', 'keyholder', 'hire'] as const;
// What is worn (CreatureFacts, OR-13527): put on or taken off by an act that says so, or gone with its wearer, told
// by what became of them (two footpads fallen on a road had left their cloth and clubs unclassed).
const merged = ['forSale', 'shelf', 'travelsWith', 'wearing'] as const;
const deferred = ['engaged_in', 'tricksHers'] as const;
export interface Tally {
  // tabled: the relations of the changes covered by the kernel's table alone, no line of the telling witnessing them.
  classes: Map<ChangeClass, number>; witnesses: Map<string, number>; tabled: string[]; unclassified: string[];
}
export class ConsequencePolicy {
  static readonly kernel: Readonly<Record<string, ChangeClass>> = Object.fromEntries([
    ...silent.map(n => [n, 'silent'] as const), ...covered.map(n => [n, 'covered'] as const),
    ...merged.map(n => [n, 'merged'] as const), ...deferred.map(n => [n, 'deferred'] as const)]);
  // A change's relation and arguments, from its line ("+ ownedItem(lamp, wenna)", "- quantity(party, gold) = 3").
  static read(line: string): { name: string; args: string[] } {
    const call = line.slice(2).split(' = ')[0]!, open = call.indexOf('(');
    const name = open < 0 ? call : call.slice(0, open), inner = open < 0 ? '' : call.slice(open + 1, call.lastIndexOf(')'));
    return { name, args: inner ? inner.split(', ') : [] };
  }
  // The class of one change of an act, by its consequences (what the act did to the company); undefined, unclassified.
  static classify(line: string, consequences: readonly ActConsequence[], company: string,
    authored: Authored = this.none): ChangeClass | undefined {
    return this.witnessed(line, consequences, company, authored)?.class;
  }
  // Its class and its witness: the engine's, the kernel's table, an authored telling, or none (assumed).
  static witnessed(line: string, consequences: readonly ActConsequence[], company: string,
    authored: Authored = this.none): Witnessed | undefined {
    const { name, args } = this.read(line);
    const told = this.told(name, args, consequences, company);
    if (told) { return { class: told, witness: 'engine' }; }
    if (Object.hasOwn(this.kernel, name)) {
      // A covered one witnessed by the line that says it, else by the act or the rule that wrote it, its words said,
      // else by an observation perceived with it that reads it (Aled seen hanging from the wheel).
      const seen = authored.perceived.get(name);
      const line = this.kernel[name] === 'covered' ? args.map(a => authored.lines?.get(`${name}:${a}`)).find(x => x)
        ?? authored.wrote.get(name) ?? (seen ? `observation:${seen}` : undefined) : undefined;
      return { class: this.kernel[name]!, witness: line ?? 'kernel' };
    }
    const act = authored.wrote.get(name), seen = authored.perceived.get(name), away = authored.elsewhere.get(name);
    if (act) { return { class: 'covered', witness: act }; }
    if (seen) { return { class: 'covered', witness: `observation:${seen}` }; }
    if (authored.kept.has(name)) { return { class: 'silent', witness: 'private' }; }
    if (away) { return { class: 'silent', witness: `elsewhere:${away}` }; }
    return heard.includes(name) ? { class: 'silent', witness: 'kernel' } : undefined;
  }
  // Each class, each witness's kind (engine, kernel, act, rule, observation, private, elsewhere), and the changes
  // unclassified, of an event's record.
  static tally(lines: readonly string[], consequences: readonly ActConsequence[], company: string,
    authored: Authored = this.none): Tally {
    const out: Tally = { classes: new Map(), witnesses: new Map(), tabled: [], unclassified: [] };
    for (const line of lines) {
      const w = this.witnessed(line, consequences, company, authored);
      if (!w) { out.unclassified.push(line); continue; }
      out.classes.set(w.class, (out.classes.get(w.class) ?? 0) + 1);
      const kind = w.witness.split(':')[0]!;
      out.witnesses.set(kind, (out.witnesses.get(kind) ?? 0) + 1);
      if (w.class === 'covered' && w.witness === 'kernel') { out.tabled.push(this.read(line).name); }
    }
    return out;
  }
  static readonly none: Authored = { wrote: new Map(), perceived: new Map(), kept: new Set(), elsewhere: new Map() };
  // An event's authored telling, from the module that committed it: the act's own changes, of the result it had, where
  // it said words (its response), by the act (its id, the event's grounded act less its arguments); each rule's whose
  // words were perceived with it (a rule says "…"), by the rule; and each observation perceived with it, by the
  // relations its condition reads.
  static authored(module: Pick<Module, 'actions' | 'observations' | 'rules' | 'relations' | 'measures'>,
    event: { action: string; result: string; response?: string; perceptions?: readonly { id: string }[];
      unsaid?: readonly string[] }): Authored {
    const id = event.action.split('(')[0]!, act = event.response ? module.actions.find(a => a.id === id) : undefined;
    const changes = act ? event.result === 'success' ? act.success : act.failure : [];
    const wrote = new Map(WorldMade.written(changes).map(c => [c.call.name, `act:${act!.id}`]));
    const ids = new Set([...(event.perceptions ?? []).map(p => p.id), ...event.unsaid ?? []].map(p => p.split('@')[0]!));
    const perceived = new Map<string, string>(), elsewhere = new Map<string, string>();
    for (const r of (module.rules ?? []).filter(x => x.say)) {
      const into = ids.has(r.id) ? wrote : r.place ? elsewhere : undefined, by = ids.has(r.id) ? `rule:${r.id}` : r.id;
      for (const c of into ? r.effects : []) { if (!into!.has(c.call.name)) { into!.set(c.call.name, by); } }
    }
    for (const o of (module.observations ?? []).filter(x => ids.has(x.id))) {
      for (const n of this.reads(o.when)) { if (!perceived.has(n)) { perceived.set(n, o.id); } }
    }
    return { wrote, perceived, kept: this.kept(module), elsewhere };
  }
  // The relations and measures a module's schemas keep private.
  private static kept(module: Pick<Module, 'relations' | 'measures'>): ReadonlySet<string> {
    return new Set([...module.relations, ...module.measures].filter(s => s.private).map(s => s.name));
  }
  private static reads(p: Predicate): string[] {
    switch (p.kind) {
      case 'call': return [p.name];
      case 'not': return this.reads(p.value);
      case 'and': case 'or': return [...this.reads(p.left), ...this.reads(p.right)];
      case 'compare': return [p.left, p.right].flatMap(v => v.kind === 'call' ? [v.name]
        : v.kind === 'count' ? this.reads(v.of) : []);
      default: return [];
    }
  }
  // The creature measures its body's consequences tell, by the consequence's kind.
  private static readonly bodies: Readonly<Record<string, ActConsequence['kind']>> = { creatureXp: 'experience',
    creatureMana: 'mana', creatureHp: 'health', creatureLevel: 'level', creatureCondition: 'condition' };
  // A creature's own state (CreatureDelta, OR-10214): its experience, mana, level, hit points and conditions, of one of
  // the company, as its body's consequences tell them (BodyConsequences: told by the engine, or covered by the part's
  // own events), else a foe's or the world elsewhere (silent); the rest told within another, as the creature's side of
  // a change told already (merged): its slots and uses by the cast that spent them or the rest that gave them back,
  // its coin by the purse's count (quantity(actor, gold)), a thing it holds or wears by the thing's own (ownedItem).
  private static bodily(name: string, args: readonly string[], consequences: readonly ActConsequence[]): ChangeClass {
    const kind = ConsequencePolicy.bodies[name];
    if (!kind) { return 'merged'; }
    const told = consequences.some(c => c.kind === kind && 'who' in c && c.who === args[0]
      && (c.kind !== 'condition' || c.condition === args[1]));
    return told ? 'told' : kind === 'health' ? 'merged' : 'silent';
  }
  // What a command changed that the player is owed a word of, and that nothing typed (DR-248's fifth class, rejected as
  // unclassified): the company's own things and counts, who goes with it, what its members learned, its weariness and
  // hunger, and its creatures' measures and conditions, each by the consequence that would be its own. company: the
  // company and its members, as the world names them; bodies: its creatures.
  static unclassified(changes: readonly Changed[], consequences: readonly ActConsequence[],
    of: { company: ReadonlySet<string>; bodies: ReadonlySet<string> }): Changed[] {
    return changes.filter(c => {
      const [a, b = ''] = c.args as [string, string?], owned = of.company.has(b), ours = of.company.has(a);
      if (this.bodies[c.name]) {
        return of.bodies.has(a) && (c.name === 'creatureCondition' || c.sign === '+')
          && !this.grown(c, consequences) && this.bodily(c.name, c.args, consequences) !== 'told';
      }
      switch (c.name) {
        case 'quantity': return ours && this.counted(changes, b, of.company) !== 0
          && !consequences.some(o => ConsequencesRead.held(o) && o.of === b);
        // Passed from one of the company to another is neither come nor gone.
        case 'ownedItem': return owned && !changes.some(x => x.sign !== c.sign && x.name === c.name && x.args[0] === a
          && of.company.has(x.args[1] ?? '')) && !consequences.some(o => 'item' in o && o.item === a);
        case 'travelsWith': return owned && !consequences.some(o => 'who' in o && o.who === a);
        case 'learned': return ours && c.sign === '+'
          && !consequences.some(o => o.kind === 'learned' && o.who === a && o.what === b);
        case 'weary': case 'hungry': return ours
          && !consequences.some(o => o.kind === 'condition' && o.who === a && o.condition === c.name);
        default: return false;
      }
    });
  }
  // How far what the company holds of a kind moved.
  private static counted(changes: readonly Changed[], kind: string, company: ReadonlySet<string>): number {
    return changes.reduce((n, c) => c.name === 'quantity' && c.args[1] === kind && company.has(c.args[0]!)
      ? n + (c.sign === '+' ? 1 : -1) * (c.value ?? 0) : n, 0);
  }
  // Hit points a level gave are the level's to tell.
  private static grown(c: Changed, consequences: readonly ActConsequence[]): boolean {
    return c.name === 'creatureHp' && consequences.some(o => o.kind === 'level' && o.who === c.args[0]);
  }
  // The relations the engine tells, as the act's consequences say: a thing, a count, someone, a way, the company's
  // place; of the company's, told (or covered, or merged into a thing taken); of the world elsewhere, silent.
  private static told(name: string, args: string[], consequences: readonly ActConsequence[],
    company: string): ChangeClass | undefined {
    const things = consequences.filter(ConsequencesRead.thing);
    switch (name) {
      case 'ownedItem': return things.some(c => c.item === args[0]) ? 'told' : 'silent';
      case 'quantity': return consequences.some(c => ConsequencesRead.held(c) && c.of === args[1]) ? 'told' : 'silent';
      case 'memberOf': return consequences.some(c => (c.kind === 'joined' || c.kind === 'parted') && c.who === args[0])
        ? 'told' : 'silent';
      // Whoever joins or leaves, told by the engine (or its own line), else as the act's bookkeeping (merged).
      case 'travelsWith': return consequences.some(c => (c.kind === 'joined' || c.kind === 'parted') && c.who === args[0])
        ? 'told' : undefined;
      // A spell or art the engine tells (no lesson's line said it), else the kernel's, witnessed by that line.
      case 'learned': return consequences.some(c => c.kind === 'learned' && c.handled === 'told' && c.who === args[0]
        && c.what === args[1]) ? 'told' : undefined;
      // Weariness and hunger, the company's, the engine's to tell (LastingTold).
      case 'weary': case 'hungry': return consequences.some(c => c.kind === 'condition' && c.condition === name)
        ? 'told' : undefined;
      case 'state': return consequences.some(c => c.kind === 'opened') ? 'told' : 'covered';
      // Where a thing was, as it is taken out of it: told with the taking, else the world elsewhere.
      case 'inside': return things.some(c => c.item === args[0]) ? 'merged' : 'silent';
      case 'at': return args[0] === company ? 'covered' : things.some(c => c.item === args[0]) ? 'merged' : 'silent';
      // How someone thinks of the company (RegardConsequences): the engine's to tell of whoever it could see think it,
      // and of anyone else the world elsewhere.
      case 'standingWith': case 'grateful': return consequences.some(c => c.kind === 'regard' && c.who === args[0])
        ? 'told' : 'silent';
      default: return CreatureDelta.named.has(name) ? this.bodily(name, args, consequences) : undefined;
    }
  }
}
