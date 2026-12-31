import { type Operator, Guards, ModuleWriter, EntityIndex, ObservationText, type Call, type Module, type Predicate,
  type Value, World, Transitions } from 'kyr-lang';
import { Knowing } from './knowing';
import { Checks, type Odds } from '../rules/checks';
import { Harm } from '../rules/harm';
import type { CampaignView } from '../campaign-view';
import type { Creature } from '../creature';
import { Carriers } from './carriers';
import { ChoicePrice } from './choice-price';
import { ItemUses } from './item-uses';
import { OutOf } from './out-of';
import { HeroWord } from './hero-word';
import { ActIndex } from './act-index';
import { Patience } from './patience';
import { PerkText } from './perk-text';
import { ActionTime } from '../time';
import { Traits } from '../ports/traits';
import { Spells } from '../process';
import { Words } from './words';

type Company = readonly Creature[];
// The last words on a choice, once it is grounded: a way not named twice, nor for where the company stands; what a
// thing costs; and how a check looks to the one who would make it.
export class ChoiceWording {
  static readonly chances: Record<Odds, string> = { sure: 'sure', likely: 'likely', even: 'an even chance',
    unlikely: 'unlikely', beyond: 'beyond you' };
  // Where the company stands, as it knows the place.
  static here(campaign: CampaignView): string | undefined {
    const world = campaign.world, at = Knowing.here(campaign);
    const place = at && EntityIndex.of(world.module.entities).byId.get(at);
    return place ? ObservationText.known(world, place) : undefined;
  }
  static word(campaign: CampaignView, action: Operator, at: { name: string; here?: string }): string {
    // A way named for where it goes is not told twice: "Take the track to Obscurusport", not "… to Obscurusport";
    // nor is it named for here when taken from here: "Take the track to the foot of the fell".
    // Nor is a way told as going to itself: "Take the sealed stair", not "… to the sealed stair".
    let name = at.name.replace(/ to (.+) to \1$/, ' to $1').replace(/^(\S+ )(.+) to \2$/, '$1$2');
    if (at.here) { name = name.replace(` to ${at.here} to `, ' to '); }
    // Nor where where it comes to is called by the place its name goes to: "Take the road to the Lull", not "… to the
    // way into the Lull" (round 12, B: T24-19).
    if (action.movement || action.schema === 'go') { name = OutOf.once(this.once(name)); }
    const resolve = action.resolve, world = campaign.world;
    // A hazard is risked on the way to somewhere, and says where (the command stays the trap and who goes first).
    const to = action.schema === 'risk' && world.module.entities.find(e => e.id === action.bindings?.destination);
    if (to) { name = name.replace(/^Risk (.+?)(; |$)/, `Risk $1 on the way to ${ObservationText.known(world, to)}$2`); }
    if (resolve?.name === 'purchase') { name += ` · ${world.number(ModuleWriter.call('price', resolve.args[0]!))} coin`; }
    // And what any other act takes from the purse, by what it does: an offering what its shrine asks, a bed, a
    // healing, a lesson, a toll. "Take a bed and supper from Warryn" had taken three coin unsaid (OR-694, cold play
    // 2). A hire says its own fee (its row's), and words that say the price already are not said twice.
    const fee = action.schema === 'recruit' ? 0 : this.fee(world, action, campaign.playerActor);
    if (fee > 0 && !ChoicePrice.says(name, fee)) { name += ` · ${fee} coin`; }
    // A check says how it looks to the one who would make it: likely, an even chance, beyond you; who of the company
    // makes it, where it is not the one who plays (OR-10164, OR-10272: "Tell Morrow he has no right" had rolled
    // Wenna's persuasion, nothing on the row saying she would speak); and one that cannot be tried again if it fails
    // says so. Put to one who warns the company off, and taking the last of their patience, it says what failing brings
    // (OR-10878).
    if (resolve?.name === 'check') {
      const company = Spells.company(campaign, action);
      const odds = this.looks(campaign, resolve, company);
      const by = this.short(this.maker(campaign, resolve, company)?.name);
      name += `${by ? ` · ${by} tries it` : ''}${odds ? ` · ${odds}` : ''}`
        + `${Patience.stakes(campaign, action, Transitions.takes(action).minutes) ? ` · ${Words.fought}`
          : this.closes(world, campaign.module, action) ? ' · one try' : ''}`;
    }
    // Risking a hazard says what it would do to whoever goes first, once it is understood.
    const hurt = resolve?.name === 'expose' && action.schema === 'risk' ? this.hurt(campaign, action, resolve) : undefined;
    if (hurt) { name += ` · ${hurt}`; }
    // A spell prepared where the one it replaces was already cast says before it is chosen that it waits for a rest
    // (cold play 5, CL-38: "ready after the next rest" had been said only after the hour was spent).
    if (resolve?.name === 'prepare' && this.spent(campaign, resolve)) { name += ' · ready after the next rest'; }
    // A perk says what it changes, by the row that takes it: it is for good (OR-10881).
    const perk = resolve?.name === 'perk' && Traits.declared(resolve.args[1]!);
    // One a rule goes by changes nothing on the sheet: its own words say what it lets them do (PerkText.row, PerkWord).
    const changed = perk && PerkText.row(perk);
    if (changed) { name += ` · ${changed}`; }
    // What is someone else's says so before it is taken (cold play 5, CL-39's 33: the Hall's silver music box had been
    // "Collect a silver music box for Ilse", nothing said of whose it was until the steward showed the company out).
    const theirs = resolve?.name === 'acquire' && Knowing.theirs(world, resolve.args[0]!, campaign.playerActor ?? 'party');
    if (theirs) { name += ` · ${theirs}'s, not yours`; }
    return name;
  }
  // What the act takes from the purse when it comes off, a hire's fee its own row's (see word).
  static costs(world: World, action: Operator, player?: string): number {
    return action.schema === 'recruit' || action.schema === 'grant_share' ? 0 : this.fee(world, action, player);
  }
  // How long a press takes, in minutes, where it is half an hour or more of the day: a try that may fail, a stake as
  // its coin is (OR-11654: two hours over a missing wheel's teeth, and nothing on the row said so); what is paid for
  // (paid: a lesson's coin was on its row, its hour was not, OR-12071); and an act of a story's own, whatever comes of
  // it (OR-13181: a stove stoked, and cabinets gone through, half an hour each, known only once it was spent). None for
  // the rules' own acts that neither fail nor cost: a wait and a rest say their hours in their names.
  static spends(world: World, action: Operator, paid = false): number | undefined {
    const told = paid || action.resolve?.name === 'check' || !!action.schema?.includes('__');
    const minutes = told ? ActionTime.minutes(action, world) : 0;
    return minutes >= this.long ? minutes : undefined;
  }
  private static readonly long = 30;
  // What follows from the act that nothing on its row says, told only once it was done: a load that slows the company
  // ("Gather up what lies here", and then "you will go at half your pace"), and a lamp sold with nothing to burn in it
  // ("It burns oil, and none of you carries any", the coin paid: impatient-presser-v3-11, P20 and P30, 29 December).
  // A stake as its coin is, said before the press.
  static follows(campaign: CampaignView, action: Operator): string | undefined {
    const bought = action.resolve?.name === 'purchase' ? action.resolve.args[1]! : undefined;
    const fuel = bought && ItemUses.fuel(campaign.catalog, bought), dry = fuel && !Carriers.kinds(campaign).has(fuel);
    // And by which word of theirs a line is the hero's to say (HeroWord), in the owner's form: "[high verve]".
    const own = HeroWord.said(action);
    return [...Knowing.slows(campaign, action) ? ['heavy', 'half your pace'] : [], ...dry ? ['you have no oil'] : [],
      ...own ? [`[${own}]`] : []].join(' · ') || undefined;
  }
  // What the act takes from the company's coin when it comes off (Decrease quantity(actor, gold) by …).
  private static fee(world: World, action: Operator, player?: string): number {
    const actor = action.bindings?.actor ?? player ?? 'party';
    const values = action.success.flatMap(c => c.kind === 'decrease' && c.call.name === 'quantity'
      && c.call.args[0] === actor && c.call.args[1] === 'gold' ? [c.value] : []);
    return values.reduce((n, v: Value) => n + (v.kind === 'deem' ? 0 : world.number(v)), 0);
  }
  // Whether the spell a preparation replaces is no longer ready in its slot (Spellcasting.prepare: ready at once only
  // in place of one still ready).
  private static spent(campaign: CampaignView, prepare: Call): boolean {
    const [caster, tier, outgoing] = prepare.args, index = Number(tier?.split('_')[1]) - 1;
    const member = campaign.world.module.entities.find(e => e.id === caster) as { creatureId?: string } | undefined;
    const c = campaign.readout.creatures.find(x => x.id === (member?.creatureId ?? caster));
    return !!c?.state.prepared?.[index]?.includes(outgoing!) && !c.state.ready?.[index]?.includes(outgoing!);
  }
  // "A to B to C", where C ends with B or B with C, is "A to B".
  private static once(name: string): string {
    const m = /^(.* to (.+?)) to (.+)$/.exec(name);
    if (!m) { return name; }
    const [, way, goes, comes] = m, b = this.plain(goes!), c = this.plain(comes!);
    return c.endsWith(b) || b.endsWith(c) ? way! : name;
  }
  private static plain(words: string): string { return words.replace(/^the /i, '').toLowerCase(); }
  // A trap that has a workings to learn (looked at closely) says how bad it is once the company knows it; anything
  // else (a ford in spate) at once. Its harm on an average roll, against the one who goes first as they are now.
  private static hurt(campaign: CampaignView, action: Operator, expose: Call): string | undefined {
    const world = campaign.world, known = `${action.bindings?.trap ?? ''}_known`, entities = world.module.entities;
    if (entities.some(e => e.id === known) && !world.test(ModuleWriter.call('knows', campaign.playerActor ?? '', known))) {
      return undefined;
    }
    const hazard = entities.find(e => e.id === expose.args[0] && e.type === 'hazard');
    const member = entities.find(e => e.id === expose.args[1]) as { creatureId?: string } | undefined;
    const victim = campaign.readout.creatures.find(c => c.id === (member?.creatureId ?? expose.args[1]));
    if (!hazard?.effect || !victim) { return undefined; }
    const harm = Harm.average(hazard.effect), hp = victim.state.hp;
    return harm >= hp ? 'it could kill' : harm * 3 >= hp ? 'it would hurt badly' : 'it would hurt a little';
  }
  // Whether a check, failed, cannot be tried again: what it needs not to hold, failing it makes hold (a band talked to
  // badly is not talked to again), or what it needs, failing it takes away, and nothing in the world undoes that (a
  // word put badly in a disputation can be put again the next day). A cold playtest failed one and learnt only after
  // that it had been the only try (the audit's SLIP-08).
  // The same of an act as it is offered.
  static closes(world: World, module: Module, action: Operator): boolean {
    return action.resolve?.name === 'check' && this.final(Guards.settled(world, action), module);
  }
  static final(action: Operator, module: Module): boolean {
    const needs = this.needs(action.requires);
    const closing = action.failure.filter(c => (c.kind === 'assert' && needs.not.has(World.key(c.call)))
      || (c.kind === 'retract' && needs.so.has(World.key(c.call))));
    if (!closing.length) { return false; }
    const written = ActIndex.of(module.actions).written(module.rules);
    return closing.some(c => !written[c.kind === 'assert' ? 'retract' : 'assert'].has(c.call.name));
  }
  // What a condition asks, as a chain of ands: what must hold, and what must not.
  private static needs(p: Predicate, out = { so: new Set<string>(), not: new Set<string>() }) {
    if (p.kind === 'and') { this.needs(p.left, out); this.needs(p.right, out); }
    if (p.kind === 'call') { out.so.add(World.key(p)); }
    if (p.kind === 'not' && p.value.kind === 'call') { out.not.add(World.key(p.value)); }
    return out;
  }
  // None where its difficulty is the module's own and its rules have not yet set it (see Checks.known).
  // Whether a check is beyond the one who would make it, as its row says.
  static beyond(campaign: CampaignView, check: Call): boolean {
    return this.looks(campaign, check) === this.chances.beyond;
  }
  // How an act's check looks, as its row says it: a stake of its own, where the row's words leave it out (OR-12069).
  static odds(campaign: CampaignView, action: Operator): string | undefined {
    const odds = this.of(campaign, action);
    return odds && this.chances[odds];
  }
  // Who of the company would make its try, where it is not the one who plays: for a row whose own words leave it out.
  static hand(campaign: CampaignView, action: Operator): string | undefined {
    return action.resolve?.name === 'check'
      ? this.maker(campaign, action.resolve, Spells.company(campaign, action))?.id : undefined;
  }
  private static looks(campaign: CampaignView, check: Call, company?: Company): string | undefined {
    const odds = this.chance(campaign, check, company);
    return odds && this.chances[odds];
  }
  // The odds of an act's check as its row says them, the value itself (ChoiceFight.risky reads it, never the words).
  static of(campaign: CampaignView, action: Operator): Odds | undefined {
    return action.resolve?.name === 'check' ? this.chance(campaign, action.resolve, Spells.company(campaign, action)) : undefined;
  }
  private static chance(campaign: CampaignView, check: Call, company?: Company): Odds | undefined {
    const at = this.made(campaign, check, company);
    return at && Checks.odds(campaign.catalog, at.company, at.skill,
      { difficulty: at.difficulty, rests: at.rests, edge: at.edge });
  }
  // The chance itself, none where nothing is checked or its difficulty is not set yet: what a try that failed is
  // reckoned against when it might be made again (Tries).
  static likelihood(campaign: CampaignView, action: Operator): number | undefined {
    const at = action.resolve?.name === 'check'
      ? this.made(campaign, action.resolve, Spells.company(campaign, action)) : undefined;
    return at && Checks.has(campaign.catalog, at.company, at.skill,
      { difficulty: at.difficulty, rests: at.rests, edge: at.edge });
  }
  // Who of the company would make the check (Checks.maker, as the roll finds them), where it is not the one who plays
  // and the company is more than one; and the first of their names, one called by what they are by that ("the
  // woodcutter").
  private static maker(campaign: CampaignView, check: Call, company?: Company): Company[number] | undefined {
    const at = this.made(campaign, check, company), player = campaign.readout.partyIds[0];
    if (!at || at.company.length < 2) { return undefined; }
    const c = Checks.maker(campaign.catalog, at.company, at.skill, { difficulty: at.difficulty, rests: at.rests });
    return c && c.id !== player ? c : undefined;
  }
  private static short(name = ''): string {
    const [first = '', next] = name.split(/[ ,]/);
    return next && first.toLowerCase() === 'the' ? `${first} ${next}` : first;
  }
  // What a check is made by and against, as it stands: the company (as it would stand with a spell cast for the act,
  // where one is: Spells.company), its skill, how hard, and what it rests on.
  private static made(campaign: CampaignView, check: Call, supposed?: Company) {
    const read = campaign.readout, { one, rests, edge } = Checks.framed(campaign.world, check);
    const company = one ? read.creatures.filter(c => c.id === one)
      : supposed ?? read.creatures.filter(c => read.partyIds.includes(c.id));
    const hard = Checks.known(check.args[2]!, id => Checks.measured(id,
      { world: campaign.world, catalog: campaign.catalog, creatures: read.creatures, actors: campaign.actors }));
    return hard === undefined ? undefined : { company, skill: Checks.skill(check.args[1]!), difficulty: hard,
      rests, edge };
  }
}
