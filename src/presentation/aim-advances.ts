import { ModuleLine } from 'kyr-lang';
import { Carriers } from './carriers';
import type { CampaignView } from '../campaign-view';
import { type Call, type Module, type Objective, type Operator, type Predicate, ModuleWriter } from 'kyr-lang';
import { Undertakings } from './undertakings';
import { AimLeads } from './aim-leads';
import { AimWaits } from './aim-waits';
import { CampaignReading } from './campaign-reading';
import { ChoiceWording } from './choice-wording';
import { Unread } from './unread';

// What an aim waits on; and, for each call a rule or an act away, what of the aim's own it would bring about.
interface Waited { calls: Call[]; toward: Map<Call, Call[]> }

// Which of the acts offered now advance the aim followed (see Glance): what it waits on, made so or unmade by them.
export class AimAdvances {
  // What, done, changes what the aim followed waits on: its effects assert or retract, or change a measure, of a
  // relation its condition reads (telling the drover's wife what was found, told(wife); giving the brothers' letter,
  // expects(priest, party)). Where the company goes is not it: every way asserts at.
  // Matched call by call, not by a relation's name: knows(party, told) is made so by being told what is out in the
  // country round, not by everything that teaches the company anything (a bed at the inn, its talk overheard, had
  // been drawn as the debt's); a rule's own unknowns (?i) stand for anything.
  // (Of another aim held, where one is given: what the talk sets apart as weighty, see TalkWeight.)
  static of(campaign: CampaignView, rows: readonly { choice: { id: string }; action: Operator }[],
    def = Undertakings.followed(campaign)): Set<string> {
    return this.possible(campaign, rows, this.advancing(campaign, rows, def));
  }
  // Never a check the engine reads beyond the company, where an act offered beside it changes what it must beat (the
  // oubliette's last match "beyond you", gold, and the back turned to the draught that brings it within reach plain:
  // OR-7924): that act is the step, and the check after it.
  private static possible(campaign: CampaignView, rows: readonly { choice: { id: string }; action: Operator }[],
    led: Set<string>): Set<string> {
    const out = new Set(led);
    for (const r of rows.filter(x => led.has(x.choice.id))) {
      const check = r.action.resolve?.name === 'check' ? r.action.resolve : undefined;
      if (!check || !ChoiceWording.beyond(campaign, check)) { continue; }
      const easing = rows.filter(x => x !== r && x.action.success.some(c => (c.kind === 'set' || c.kind === 'decrease')
        && c.call.name === 'toBeat' && c.call.args[0] === check.args[2]));
      if (!easing.length) { continue; }
      out.delete(r.choice.id);
      for (const x of easing) { out.add(x.choice.id); }
    }
    return out;
  }
  private static advancing(campaign: CampaignView, rows: readonly { choice: { id: string }; action: Operator }[],
    def: Objective | undefined): Set<string> {
    if (!def) { return new Set(); }
    // Not what the world holds already (more herbs for a mother keeping feverwort, led as the aim's: round 7, L 25).
    // An assert advances what does not hold yet, a retract what does: the letter given to the priest is the brothers'
    // expecting no longer, and the filter on what holds had lost the order's thread at the shrine (the owner, 12
    // November).
    const { calls, coin } = this.wanted(campaign, def);
    if (!calls.length && !coin) { return new Set(); }
    // An aim short of coin is advanced by selling (the debtor home with the hold's music box, at Tuck's, who buys such
    // things, had been led to ask him every question he knew: Mission 20), or by an act that itself puts coin in the
    // purse (Marsh Howe's den cleared, "Search Marsh Howe for what was dragged in" had been only under `all`, and the
    // foreground only the way out: PL-25); never by what a rule pays for (PL-21). Nor ever by spending (what the debt
    // carries would sell; a ten-foot pole bought is not that).
    const actor = campaign.playerActor ?? 'party';
    // Never what someone has on or in hand: a debt is not paid by selling the weapon that is to be lived by (the owner,
    // 15 November: gold is a viable step, not any act that raises the purse).
    const worn = Carriers.worn(campaign);
    // Read only where a thing could be bought here: who sells it is what the company recalls, a whole perception (a
    // journey's leg asks of its way alone, and builds none: OR-1361).
    const wanted = rows.some(r => r.action.schema === 'buy_item') && AimLeads.sellers(campaign, def).length
      ? AimLeads.wanted(campaign, def) : new Set<string>();
    // Save a thing bought that someone the aim waits on keeping wants (feverwort for the fevered child: PL-28).
    // Nor an order given to one who has joined (stay, come on): what it does to who travels is not the aim's step.
    return new Set(rows.filter(r => !r.action.movement && !/^(hold_here|call_on)$/.test(r.action.schema ?? '') && ((r.action.schema === 'buy_item'
      && wanted.has(r.action.bindings?.form ?? '')) || (!/^buy_/.test(r.action.schema ?? '')
      && (this.brings(r.action).some(c => calls.some(x => this.match(c, x) && this.held(campaign, x) === (c.kind === 'retract')))
        || (coin && !worn.has(r.action.bindings?.ware ?? '') && this.raises(campaign, r.action, actor)))))).map(r => r.choice.id));
  }
  // What the aim waits on, call by call, and whether it is short of coin.
  // Worked out once for each reading of the campaign (CampaignReading.derived: its world and log) and aim: of and
  // schemas both ask it.
  private static wanted(campaign: CampaignView, def: Objective): { calls: Call[]; coin: boolean } {
    return CampaignReading.derived(campaign, 'aim wanted', [def], () => {
      const waited = this.waits(campaign.module, def);
      return { calls: [...waited, ...this.hidden(campaign, waited), ...this.taught(campaign, waited)],
        coin: this.short(campaign, def) };
    });
  }
  // The schemas whose rows of could be among of's (OR-5412: what the attention grounds for the aim, not every act):
  // those whose changes, or what their resolution makes so (brings), touch a relation the aim waits on; and, short of
  // coin, selling and what puts coin in the purse.
  static schemas(campaign: CampaignView, def = Undertakings.followed(campaign)): Set<string> {
    if (!def) { return new Set(); }
    const { calls, coin } = this.wanted(campaign, def);
    if (!calls.length && !coin) { return new Set(); }
    const key = `${coin}|${calls.map(c => `${c.name}(${c.args.join(',')})`).sort().join(' ')}`;
    const module = campaign.module;
    const kept = this.found.get(module) ?? this.found.set(module, new Map()).get(module)!;
    // Found for a module this one was joined from, with the acts the join appended (ModuleLine; OR-4881: the first
    // telling leg after a join had gone through every act of the world again for it).
    const near = kept.has(key) ? undefined : ModuleLine.nearest(module, m => this.found.get(m)?.get(key));
    const added = near && ModuleLine.added(near.from.actions, module.actions);
    const found = kept.get(key) ?? new Set([...near && added ? near.was : [],
      ...(near && added ? added : module.actions).filter(a => this.could(a, calls) || (coin && (/^sell/.test(a.id)
        || (a.success ?? []).some(c => c.kind === 'increase' && c.call?.name === 'quantity')))).map(a => a.id)]);
    kept.set(key, found);
    // Buying, only where of reads it: something someone the aim waits on keeping wants, sold where the company knows.
    return new Set([...found, ...AimLeads.sellers(campaign, def).length ? ['buy_item'] : []]);
  }
  // The schemas found for each set of what an aim waits on (and whether short of coin), for each module: worked out
  // as first asked, over every schema, and nothing else kept (an index of every schema's changes had been a turn's
  // heap more).
  private static readonly found = new WeakMap<Module, Map<string, ReadonlySet<string>>>();
  // Whether an act of this schema could bring about one of these, as match has it of what it brings: a call of the
  // same relation whose every argument is one of its parameters (bound to anything) or meets.
  private static could(schema: Operator, calls: readonly Call[]): boolean {
    const params = new Set((schema.parameters ?? []).map(p => p.name));
    return this.brings(schema).some(c => calls.some(x => x.name === c.call.name
      && this.meets({ ...c.call, args: c.call.args.map(a => params.has(a) ? '?' : a) }, x)));
  }
  // Coin raised for the aim: a sale only of what is worth the selling, as the debt's own Kyr says it (worthSelling:
  // worth five coin or more), else an act that pays. The reference town's debtor had been led to sell the torch, the
  // pole and the candle for a coin each, then to buy a torch for the dark and sell it again, sixteen times, and had
  // gone up to the stones with no light (OR-1504).
  static readonly worthy = 5;
  private static raises(campaign: CampaignView, action: Operator, actor: string): boolean {
    if (!/^sell/.test(action.schema ?? '')) { return this.pays(action, actor); }
    // Its worth as the catalog says it, by the kind the sale names (its form): a kind the catalog does not price is
    // the module's own, and sells.
    const value = campaign.catalog.find(action.bindings?.form ?? '')?.value;
    return value === undefined || value >= this.worthy;
  }
  // Where what the aim followed waits on lies hidden, to be searched for: the places, while it is still to be found.
  // From anywhere else the way there is the aim's (see Glance.ways): inside Murkweard, the cross at its door still to
  // be found outside, the gold had gone up onto the wall-walk (round 10, S).
  static sought(campaign: CampaignView): string[] {
    const def = Undertakings.followed(campaign);
    if (!def) { return []; }
    return this.hidden(campaign, this.waits(campaign.module, def)).map(c => c.args[1]!);
  }
  // Where the aim followed waits on the company having been, not yet come to: a1's cistern, sought down to its
  // spring-head, named only the cistern, and at its door nothing said the way in under the speaking door was the step
  // (PB-16: the gold walker stood there, its four the door's, unguided).
  static unreached(campaign: CampaignView): string[] {
    const def = Undertakings.followed(campaign), w = campaign.world;
    if (!def) { return []; }
    const waited = this.waited(campaign.module, def);
    return waited.calls.filter(c => c.name === 'been' && c.args.length === 2
      && !c.args[1]!.startsWith('?') && !this.done(campaign, waited, c)
      && !w.test(ModuleWriter.call('been', c.args[0]!.startsWith('?') ? 'party' : c.args[0]!, c.args[1]!)))
      .map(c => c.args[1]!);
  }
  // Both: where the aim followed is gone on to, hidden there or to be come to.
  static ahead(campaign: CampaignView): string[] { return [...this.sought(campaign), ...this.unreached(campaign)]; }
  // A thing the aim waits on that is hidden until something is found is first searched for where it is found: the
  // dead man's box, under the stone at the keep's door, had left the gold to go on into the keep and be lost there
  // (round 9, P).
  private static hidden(campaign: CampaignView, calls: Call[]): Call[] {
    const w = campaign.world, things = calls.filter(c => c.name === 'carries' && !c.args.at(-1)!.startsWith('?'))
      .map(c => c.args.at(-1)!);
    const facts = w.related('revealedBy').filter(r => things.includes(r.args[0]!)).map(r => r.args[1]!)
      .filter(f => !w.test(ModuleWriter.call('knows', 'party', f)));
    return (campaign.module.observations ?? []).filter(o => o.teaches && facts.includes(o.teaches) && o.place)
      .map(o => ModuleWriter.call('searched', '?g', o.place!));
  }
  // A fact the aim waits on that is learned by seeing something come about (the marks on Neblalac's pillar read, and
  // so the Water-Wardens' history known: an observation whose condition is the pillar's state) is waited on through
  // what brings that about: reading the marks had been left unmarked, and the gold gone on to an empty sluice-niche
  // (round 11, T).
  private static taught(campaign: CampaignView, calls: Call[]): Call[] {
    const w = campaign.world, facts = calls.filter(c => c.name === 'knows' && !c.args.at(-1)!.startsWith('?'))
      .map(c => c.args.at(-1)!).filter(f => !w.test(ModuleWriter.call('knows', 'party', f)));
    return (campaign.module.observations ?? []).filter(o => o.teaches && facts.includes(o.teaches) && o.when)
      .flatMap(o => this.atoms(o.when!)).filter(c => c.name !== 'knows' && !w.test(c));
  }
  // Where what the aim followed waits on to be known is seen, not yet known (the pillar whose marks tell the
  // Water-Wardens' history): somewhere in a site, it is known to lie within it (see AimLeads.within).
  static taughtAt(campaign: CampaignView): string[] {
    const { places, teachers } = this.learned(campaign);
    return [...places, ...teachers];
  }
  // Where one is who would teach what the aim followed waits on to be known, where it is seen only in what the company
  // cannot read: the steward, who reads the grant in the press aloud, for a warrior without the lore (OR-8840).
  static teachers(campaign: CampaignView): string[] { return this.learned(campaign).teachers; }
  private static learned(campaign: CampaignView): { places: string[]; teachers: string[] } {
    const def = Undertakings.followed(campaign);
    if (!def) { return { places: [], teachers: [] }; }
    const { w, facts } = this.unknown(campaign, def);
    // Seen by an observation, told by a rule where it is heard, or read in a writing that reveals it.
    const shown = (campaign.module.observations ?? []).filter(o => o.teaches && facts.includes(o.teaches) && o.place);
    const heard = (campaign.module.rules ?? []).filter(r => r.teaches && facts.includes(r.teaches) && r.place)
      .map(r => r.place!);
    const read = w.relates('reveals') ? w.related('reveals').filter(r => facts.includes(r.args[1]!))
      .flatMap(r => w.one('at', r.args[0]!) ?? []) : [];
    return { places: [...shown.map(o => o.place!), ...heard, ...read],
      teachers: Unread.teachers(campaign, { w, facts, shown }) };
  }
  // What the aim waits on to be known that the company does not know yet, and the world it is read in.
  static unknown(campaign: CampaignView, def: Objective): { w: CampaignView['world']; facts: string[] } {
    const w = campaign.world;
    return { w, facts: this.waits(campaign.module, def).filter(c => c.name === 'knows' && !c.args.at(-1)!.startsWith('?'))
      .map(c => c.args.at(-1)!).filter(f => !w.test(ModuleWriter.call('knows', campaign.playerActor ?? 'party', f))) };
  }
  // The calls a condition needs to hold, not under a "not".
  private static atoms(e: Predicate): Call[] {
    if (e.kind === 'call') { return [e]; }
    if (e.kind === 'and') { return [...this.atoms(e.left), ...this.atoms(e.right)]; }
    return [];
  }
  // A thing taken is what the aim waits on only where it names that thing: an aim that reads whatever is carried (the
  // debt, worth selling or not) was advanced by every flower gathered on a green.
  // Nor is what the aim waits on through a rule's pattern of unknowns alone (inside(?x, ?y), read by the debt's
  // worthSelling): every flower gathered had matched it.
  private static match(c: { call: Call; thing?: string }, x: Call): boolean {
    if (!x.args.some(a => !a.startsWith('?'))) { return false; }
    return c.thing ? x.name === c.call.name && x.args.at(-1) === c.thing : this.meets(c.call, x);
  }
  // What an act brings about: its own changes, and what its resolution makes so. A thing taken is carried, which its
  // changes do not say (they take it from where it lay): the dead man's box, found, had not been led as the aim's next
  // step, and the gold went on into the cave and was lost there (the owner's player report, 12 November).
  private static brings(action: Operator): { kind: string; call: Call; thing?: string }[] {
    const made = (action.success ?? []).flatMap(c => c.call ? [{ kind: c.kind, call: c.call }] : []);
    // Grounded, the resolution names the thing itself.
    const find = action.resolve?.name === 'acquire' ? action.resolve.args[0] : undefined;
    // A fight won leaves the foe unable, and dead: the rats the corn-store job waits on (`Rule … when not
    // able(rats)`), fought in front of the company, had not been the aim's, and the gold went back out to the empty
    // cellar the aim's words name (M21's playability list, PL-11).
    const foe = action.resolve?.name === 'combat' ? action.resolve.args[0] : undefined;
    return [...made, ...find ? [{ kind: 'assert', thing: find,
      call: ModuleWriter.call('carries', action.actor ?? action.bindings?.actor ?? '?a', find) }] : [],
    ...foe ? [{ kind: 'retract', call: ModuleWriter.call('able', foe) }, { kind: 'assert', call: ModuleWriter.call('dead', foe) }]
      : []];
  }
  // Whether an act's own changes put coin in the company's purse, and take none out of it: not a service had of
  // someone (a bed, a song for supper), nor a reckoning paid to them, which the a1 debt's gold at the inn had been.
  private static pays(action: Operator, actor: string): boolean {
    const purse = (action.success ?? []).filter(c => c.call?.name === 'quantity' && c.call.args[0] === actor
      && c.call.args[1] === 'gold').map(c => c.kind);
    return !action.bindings?.service && purse.includes('increase') && !purse.includes('decrease');
  }
  // Whether the aim followed is short of coin: a find that is spoils (valuable, and nobody's) then pays toward it (see
  // Affordances, opened).
  static wants(campaign: CampaignView): boolean {
    const def = Undertakings.followed(campaign);
    return !!def && this.short(campaign, def);
  }
  // Or by the day it ends on (the heir's creditor: AimWaits.short), while the purse has not come to what it wants then.
  private static short(campaign: CampaignView, def: Objective): boolean {
    const read: Call[] = [];
    this.reads(def.when, read);
    return read.some(c => c.name === 'quantity' && c.args[1] === 'gold') || AimWaits.short(campaign, def);
  }
  // What an aim waits on, call by call, and a rule away what makes it so (the herbs given the fever's mother are
  // kept, and a rule doses the child); never where the company is, nor what is in the purse, which every way and
  // every torch changes. Read once for each aim of a module.
  private static readonly waiting = new WeakMap<Module, Map<string, Waited>>();
  static waits(module: Module, def: Objective): Call[] { return this.waited(module, def).calls; }
  private static waited(module: Module, def: Objective): Waited {
    const kept = this.waiting.get(module) ?? this.waiting.set(module, new Map()).get(module)!;
    if (kept.has(def.id)) { return kept.get(def.id)!; }
    const wanted: Call[] = [], toward = new Map<Call, Call[]>();
    this.reads(def.when, wanted);
    // A rule makes so what it asserts, and what it teaches: the ruts followed, a rule tells the cart found (what the
    // father's aim waits on), and following them had been the aim's only by being a thing at the road it names.
    // Not a rule for what it does to the purse or where anyone is, which every way and every reward changes: every rule
    // that pays a coin had been the debt's (the old man brought home pays one), and asking him along had been the
    // debt's gold at the inn (M21's playability list, PL-21).
    const read = wanted.filter(w => !['at', 'quantity'].includes(w.name));
    for (const rule of module.rules ?? []) {
      const taught = rule.teaches ? [ModuleWriter.call('knows', '?k', rule.teaches)] : [];
      const brought = [...rule.effects.flatMap(c => c.call ? [c.call] : []), ...taught];
      const met = read.filter(w => brought.some(c => this.meets(c, w)));
      if (met.length) {
        const needs: Call[] = [];
        this.reads(rule.when, needs);
        this.step(toward, needs, met);
      }
    }
    this.byActs(module, read, toward);
    const calls = [...wanted, ...toward.keys()].filter(c => !['at', 'quantity'].includes(c.name));
    const waited = { calls, toward };
    kept.set(def.id, waited);
    return waited;
  }
  // And an act that brings it about, for what it needs to be known, been to or held first: the lettered flag
  // pressed lifts it, and pressing it wants the letters known, which are found by searching where they are cut; the
  // gold had had nothing to go by under the flag but rooms not yet been to (the first quarter hour's census, 19
  // November). One step back, and only those: what any act needs besides (to be awake, here, able) is no lead.
  // A fact seen or told somewhere is waited on there (taughtAt), never by the act's other way round to it.
  private static byActs(module: Module, read: Call[], toward: Map<Call, Call[]>) {
    const taught = new Set([...module.observations ?? [], ...module.rules ?? []].flatMap(o => o.teaches ?? []));
    const direct = read.filter(w => !(w.name === 'knows' && taught.has(w.args.at(-1) ?? '')));
    for (const act of module.actions ?? []) {
      const free = this.free.bind(this, new Set((act.parameters ?? []).map(x => x.name)));
      // Only an act that brings about this very thing (a fact, a place, a thing named), never one that tells anyone
      // anything ("knows(?actor, ?statement)"), which had made every fact a priest could tell the aim's.
      const met = direct.filter(w => act.success.some(c => c.call && this.named(free(c.call))
        && this.meets(free(c.call), w)));
      if (met.length) {
        const needs: Call[] = [];
        this.reads(act.requires, needs);
        this.step(toward, needs.filter(c => ['knows', 'been', 'carries'].includes(c.name)).map(free)
          .filter(c => this.named(c)), met);
      }
    }
  }
  private static step(toward: Map<Call, Call[]>, needs: Call[], brought: Call[]) {
    for (const c of needs) { toward.set(c, [...toward.get(c) ?? [], ...brought]); }
  }
  // For each call an aim waits on a rule or an act away: what of the aim's own it would bring about. Done already, it
  // is no step: the workings found by the pit, the rooms that would have found them too (the cellar, the crypt) had
  // drawn the gold down into dens, from the way back up to the green the aim names.
  private static done(campaign: CampaignView, waited: Waited, c: Call): boolean {
    const brought = waited.toward.get(c);
    return !!brought?.length && brought.every(x => this.held(campaign, x));
  }
  // Whether a call names what it is of (its last argument), not only who.
  private static named(c: Call): boolean { return !(c.args.at(-1) ?? '?').startsWith('?'); }
  // An act's call with its own parameters (actor, site) as the unknowns they are.
  private static free(params: Set<string>, c: Call): Call {
    return { ...c, args: c.args.map(x => params.has(x) ? `?${x}` : x) };
  }
  private static meets(a: Call, b: Call): boolean {
    return a.name === b.name && a.args.length === b.args.length
      && a.args.every((x, i) => x === b.args[i] || x.startsWith('?') || b.args[i]!.startsWith('?'));
  }
  private static reads(p: Predicate, into: Call[]) {
    ModuleWriter.conditionCalls(p, call => { into.push(call); return call; });
  }
  private static held(campaign: CampaignView, c: Call): boolean {
    const w = campaign.world;
    return w.relates(c.name) && w.related(c.name).some(r => this.meets(r, c));
  }
}
