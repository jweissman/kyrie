import { Membership } from '../campaign/membership';
import { Bestiary } from '../ports/bestiary';
import { ModuleWriter } from 'kyr-lang';
import { PlaceShelter } from '../place-shelter';
import { Interruption } from '../campaign/interruption';
import { Processes } from '../process';
import { Manners } from '../manners';
import { Owed } from './owed';
import type { CampaignView } from '../campaign-view';
import type { Happening } from './happening';

// The circumstances a happening is told in, as the voice tables name them (see data/voice): who the actor is to the
// one who plays (bond), their manner and the words they are spoken of in, what kind of creature they are, the hour,
// the shelter, whether it has happened with them before, what brought it about, and whether they are many.
export class VoiceContext {
  static readonly manners = Manners.all;
  // Domestic kinds a local species may be like ("the hall dog", like dog): it is spoken of as its kind is.
  static readonly kinds = ['dog', 'cat', 'horse', 'goat', 'sheep', 'hen', 'pig', 'cow', 'pony', 'ram'];
  // pairs: each kind of happening already told of each actor ("pet:o__bolt").
  static of(campaign: CampaignView, h: Happening, pairs: Set<string>): Record<string, string> {
    const actor = h.actor ?? '', world = campaign.world, company = campaign.playerActor ?? 'party';
    const species = this.species(campaign, actor), kind = species ? Bestiary.creature(species).kind ?? 'creature' : 'person';
    const place = world.one('at', company), shelter = (place && PlaceShelter.of(campaign, place)) ?? 'outdoors';
    const bond = this.bond(campaign, actor, company), kept = bond === 'neighbour' && this.kept(campaign, company);
    return { bond, ...this.acquaintance.has(bond) || this.tied(campaign, h, company) ? { known: 'yes' } : {},
      ...kept ? { home: 'kept' } : {},
      ...this.owes(campaign, h, shelter), manner: this.manner(campaign, actor),
      pronoun: this.pronoun(campaign, actor, kind), kind, ...species ? { species: this.base(species) } : {},
      ...this.temper(campaign, actor), ...this.mood(campaign, actor), ...this.owing(campaign, h),
      // Under the ground (or the sea) there is no hour to speak of: clerks in a lamp-lit hall under the sea said "Mind
      // how you go in the dark" (What Tessary Owes, W19).
      time: world.test(ModuleWriter.call('dark')) && shelter !== 'underground' ? 'night' : 'day',
      // Whether they are where the company is, or have it from someone who was (Venn, in his study, told by Dunnet).
      present: !actor || world.one('at', actor) === place ? 'here' : 'away',
      // Whether the company can see them: in the pitch dark they are a voice, never a look or a turned back (OR-9931:
      // Wenna "looks at you for longer than is comfortable" in the oubliette's dark).
      ...Interruption.dark(world, company) ? { sight: 'dark' } : {},
      ...this.free(campaign, actor, company), ...this.idle(campaign, actor, shelter) ? { idle: 'yes' } : {},
      ...['greet', 'address'].includes(h.kind) && kind === 'person' ? this.seen(campaign, actor, company) : {},
      ...h.kind === 'join' && this.kinHere(campaign, actor, company) ? { leaves: 'kin' } : {},
      shelter,
      moment: kept ? 'again' : this.moment(h, pairs), ...h.cause ? { cause: h.cause } : {},
      // The skill a feat was done by (see Telling.feat).
      ...h.kind === 'feat' && h.object ? { capability: h.object.replace(/^.*__/, ''), by: h.actor ? 'companion' : 'you' }
        : {},
      // A band of many (the elders), for the lines said only of many; one alone, for those of one (a band's "one of
      // {them} says" had been said of a lone grave-robber: round 12, B, T24-19).
      number: (campaign.readout.inhabitants?.[actor]?.length ?? 1) > 1 ? 'many' : 'one' };
  }
  // Whether it is the first time with them. A greeting is the first only to someone the company has not had to do with
  // before, and one for a return only where they have talked (see Telling.met): spoken to for the first time, someone
  // who has put in a word of their own from across the room is neither (heard; "'Back again!' says Thamior": OR-11562).
  private static moment(h: Happening, pairs: ReadonlySet<string>): 'first' | 'heard' | 'again' {
    const actor = h.actor ?? '', greeting = ['greet', 'address'].includes(h.kind);
    if (pairs.has(`${h.kind}:${actor}`) || (greeting && pairs.has(`met:${actor}`))) { return 'again'; }
    if (!greeting || !pairs.has(`heard:${actor}`)) { return 'first'; }
    return h.kind === 'address' ? 'heard' : 'again';
  }
  // What a stranger sees of the company as it comes (OR-11380: of twenty-two lives stood before the same people, none
  // had been greeted by what it is): the calling of the one who plays; a station other than a hero's, a prince seen as
  // an aristocrat is; whether one of them is of the speaker's own people, where those are not the country's many; and
  // the house the speaker keeps, since an innkeeper looks for one thing in a thief and a priest for another.
  private static readonly houses: Record<string, string> = { inn_talk: 'inn', shop_talk: 'shop', shrine_talk: 'shrine' };
  private static seen(campaign: CampaignView, actor: string, company: string): Record<string, string> {
    if (this.bond(campaign, actor, company) !== 'stranger') { return {}; }
    const { creatures, partyIds, inhabitants } = campaign.readout, them = inhabitants?.[actor]?.[0];
    const people = creatures.find(c => c.id === them)?.raceId, us = creatures.filter(c => partyIds.includes(c.id));
    const calling = us.find(c => c.id === partyIds[0])?.classId;
    const station = this.given(campaign, 'stationOf', company)?.replace('station_', '');
    const house = this.houses[this.given(campaign, 'hearsTalk', actor, 2) ?? ''];
    return { ...calling ? { calling } : {}, ...house ? { house } : {},
      ...station && station !== 'hero' ? { station: station === 'prince' ? 'aristocrat' : station } : {},
      ...people && people !== 'human' && us.some(c => c.raceId === people) ? { people: 'own' } : {} };
  }
  // Whether they go with the company (one of it, or led by it), and whether they are free to move: held by someone
  // (bound), or lame (hobbled: a broken leg). Wenna, waist-deep behind the grille, had nodded "and works on until you
  // speak"; Gilbert Thorne, his leg broken and gone along with the company, had said "Look after yourself" to it
  // (careful-reader-v3-8, #33, #38; impatient-presser-v3-4, P75, P76: OR-10875).
  private static free(campaign: CampaignView, actor: string, company: string): { going?: string; held?: string } {
    const bound = this.held(campaign, actor);
    return { ...this.holds(campaign, 'travelsWith', actor, company) || this.holds(campaign, 'following', actor, company)
      ? { going: 'with' } : {}, ...bound ? { held: 'bound' } : this.holds(campaign, 'hobbled', actor) ? { held: 'lame' } : {} };
  }
  // Whether they have nothing in hand, for the lines that suppose work: somebody underground, or who would hire out,
  // but for whoever keeps a house or a counter. Edwy, come down a stair in the dark after his brother, had finished
  // "his work before looking round" (careful-reader-v3-13, P107; OR-12762).
  private static idle(campaign: CampaignView, actor: string, shelter: string): boolean {
    const serves = ['hearsTalk', 'offers', 'sells'].some(r => !!this.given(campaign, r, actor));
    return !serves && (shelter === 'underground' || this.hires(campaign.world, actor));
  }
  private static hires(world: CampaignView['world'], actor: string): boolean {
    return world.number(ModuleWriter.call('hire', actor)) > 0;
  }
  // Whether somebody holds them: a captive, by their state or by who took them.
  static held(campaign: CampaignView, actor: string): boolean {
    const w = campaign.world, state = this.given(campaign, 'state', actor);
    return w.relates('captured') && w.related('captured').some(r => r.args[1] === actor)
      || !!state && this.captive.has(state);
  }
  private static readonly captive: ReadonlySet<string> = new Set(['penned', 'chained', 'bound', 'tied', 'captive',
    'shackled', 'caged']);
  // Family first; then someone the one who plays has come to with a letter or an errand (who has not met them),
  // someone they owe, someone they have done a good turn, someone paid to come, someone being seen home, a traveller
  // of the country who would come for nothing, someone of the place they grew up in, or a stranger. An animal is
  // never family, expected, a creditor, a friend or a neighbour, however glad of you it is: those are said in words.
  static bond(campaign: CampaignView, actor: string, company: string): string {
    const person = !this.species(campaign, actor), world = campaign.world;
    if (person && (this.holds(campaign, 'kin', company, actor) || this.holds(campaign, 'kin', actor, company))) { return 'kin'; }
    if (person && this.holds(campaign, 'expects', actor, company)) { return 'expected'; }
    if (person && this.holds(campaign, 'inDebtTo', company, actor)) { return 'creditor'; }
    if (person && this.holds(campaign, 'grateful', actor, company)) { return 'friend'; }
    // And one whose standing with the company is of trust (data/rules/bonds.kyr's trustsYou: six): the shrine's keeper
    // asked along at the end of the path to companionship (OR-2520), never "nothing is keeping me here".
    if (person && world.module.measures.some(r => r.name === 'standingWith')
      && world.number(ModuleWriter.call('standingWith', actor, company)) >= 6) { return 'friend'; }
    if (this.hires(world, actor)) { return 'hire'; }
    if (this.holds(campaign, 'acceptsEscort', actor, company)) { return 'escort'; }
    if (Membership.references(world, actor).some(m => this.holds(campaign, 'fellow', m))) { return 'fellow'; }
    return person && this.neighbour(campaign, actor, company) ? 'neighbour' : 'stranger';
  }
  // Those who knew the company before it spoke to them, of whom nothing said to a stranger is true (OR-8043: a hand of
  // the salt-pans had his master take in his road dust, and "A stranger!" from the landing of his own town).
  private static readonly acquaintance: ReadonlySet<string> = new Set(['kin', 'neighbour', 'creditor', 'friend']);
  // And one written as acquainted with the company before the first page, an old tie of whoever plays (OldTies):
  // "'A stranger!' says Naivara", and the next thing said was the surveyor's road they had walked together (OR-12610).
  private static tied(campaign: CampaignView, h: Happening, company: string): boolean {
    return ['greet', 'address'].includes(h.kind) && campaign.module.initial.some(c => c.kind === 'assert'
      && c.call.name === 'acquainted' && c.call.args[0] === h.actor && c.call.args[1] === company);
  }
  // What the moment is to them besides: as they are left, whether anything they gave the company is still to do, and
  // they may be told of it; and as they come along, whether they are in some plight that it takes them out of
  // (OR-7995: a boy shut in an old drift with a beast between him and the day had joined with "It's not as if anything
  // is keeping me here").
  private static owes(campaign: CampaignView, h: Happening, shelter: string): { errand?: string; plight?: string } {
    const actor = h.actor ?? '';
    if (h.kind === 'farewell') {
      return { errand: Processes.given(campaign, actor) && Processes.hears(campaign, actor) ? 'out' : 'done' };
    }
    return h.kind === 'join' && (shelter === 'underground' || this.mood(campaign, actor).mood) ? { plight: 'yes' } : {};
  }
  // Whether somebody of their own family stands where they do, and is left there as they come along (OR-13183: "It's
  // not as if anything is keeping me here", said the woodcutter, her wounded brother in bed in the same house): never
  // the company they come along with, nor anyone already in it.
  private static kinHere(campaign: CampaignView, actor: string, company: string): boolean {
    return campaign.module.initial.some(c => c.kind === 'assert' && c.call.name === 'kin' && c.call.args.includes(actor)
      && c.call.args.every(id => id === actor || this.staysBy(campaign, id, { actor, company })));
  }
  private static staysBy(campaign: CampaignView, id: string, { actor, company }: Record<'actor' | 'company', string>) {
    return id !== company && this.given(campaign, 'at', id) === this.given(campaign, 'at', actor)
      && !this.holds(campaign, 'travelsWith', id, company);
  }
  private static home(campaign: CampaignView, company: string): string | undefined {
    return campaign.world.module.relations.some(r => r.name === 'homeOf')
      ? campaign.world.related('homeOf').find(r => r.args[0] === company)?.args[1] : undefined;
  }
  // Whether the one who plays has lived there all along (been, of the town itself), and not come back to it.
  private static kept(campaign: CampaignView, company: string): boolean {
    const home = this.home(campaign, company);
    return !!home && this.holds(campaign, 'been', company, home);
  }
  // Someone of the settlement the one who plays grew up in, met there.
  private static neighbour(campaign: CampaignView, actor: string, company: string): boolean {
    const home = this.home(campaign, company);
    const entities = campaign.module.entities;
    for (let at = campaign.world.one('at', actor); home && at; at = entities.find(e => e.id === at)?.space?.parent) {
      if (at === home) { return true; }
    }
    return false;
  }
  private static holds(campaign: CampaignView, name: string, ...args: string[]): boolean {
    return campaign.world.module.relations.some(r => r.name === name)
      && campaign.world.test(ModuleWriter.call(name, ...args));
  }
  // Whether they have something for the company now (see Owed): the job it was sent on done, the wagoner's two coin.
  // Spoken to, they take it as that, not as a stranger with a question: after the solemn reckoning in the catacombs,
  // Leif had grinned "before you have said anything at all" (cold play 3, CL-22). Asked only of a greeting. Or whether
  // it is word they are owed, of somewhere they have asked after (bonds.kyr's outing_named): "'Well?'" said, Elara had
  // been turned to and "inclines her head, and says nothing".
  private static owing(campaign: CampaignView, h: Happening): { owing?: string } {
    if (h.actor && h.kind === 'address' && this.given(campaign, 'askedAfter', h.actor)) { return { owing: 'word' }; }
    return h.actor && ['greet', 'address'].includes(h.kind) && Owed.of(campaign).has(h.actor) ? { owing: 'yes' } : {};
  }
  // What the world gives of someone (their state, their temper; or the `nth` it says of them, the talk they hear), by
  // its own name, without its installation's mark.
  private static given(campaign: CampaignView, relation: string, actor: string, nth = 1): string | undefined {
    const w = campaign.world;
    return w.relates(relation) ? w.related(relation, actor)[0]?.args[nth]?.replace(/^.*__/, '') : undefined;
  }
  // The temper a group has of its own (a place's dwellers: wary, territorial), which colours how it takes anything.
  private static temper(campaign: CampaignView, actor: string): { temper?: string } {
    const temper = this.given(campaign, 'temperament', actor);
    return temper ? { temper: temper.replace(/^temper_/, '') } : {};
  }
  // How they are now, where what they are doing says it (Odile pacing the terrace, fretting for her spiders): it
  // colours a greeting more than their manner does (play 9's Odile, frightened, said "Now then! A new face." as the
  // jovial do: M17-88).
  static readonly moods: Record<string, string> = { worried: 'troubled', fretting: 'troubled', anxious: 'troubled',
    afraid: 'troubled', frightened: 'troubled', scared: 'troubled', desperate: 'troubled', hurt: 'troubled',
    // Held against their will: no host's welcome from a boy penned among stolen sheep (blind playtest 2, BL-10).
    penned: 'troubled', chained: 'troubled', bound: 'troubled', tied: 'troubled', captive: 'troubled',
    shackled: 'troubled', caged: 'troubled',
    grieving: 'grieving', mourning: 'grieving', weeping: 'grieving', angry: 'angry', bitter: 'angry',
    brooding: 'angry' };
  // Nor is whoever will not deal with the company for a thing it did pleased to be spoken to: Mik, his padlock torn off
  // a minute before, had told whoever did it to see to that buckle (OR-12574). Not one who only holds back what is not
  // earned yet (the elders of the barrow's town, their bounty not asked for).
  private static mood(campaign: CampaignView, actor: string): { mood?: string } {
    const state = this.given(campaign, 'state', actor);
    const mood = state && this.moods[state];
    return mood ? { mood } : this.wronged(campaign, actor, campaign.playerActor ?? 'party') ? { mood: 'angry' } : {};
  }
  private static wronged(campaign: CampaignView, actor: string, company: string): boolean {
    return this.holds(campaign, 'soured', actor, company) || this.holds(campaign, 'refusesService', actor, company)
      && !!this.given(campaign, 'answeredFight', actor);
  }
  // Their manner as the world says it; or one of Orsino's seven, the same one each time for the same person.
  static manner(campaign: CampaignView, actor: string): string {
    return campaign.world.one('manner', actor)?.replace(/^manner_/, '') ?? Manners.drawn(actor);
  }
  // The words someone is spoken of in: their own, as the world says them; else they, for a group of more than one or
  // a person, and it. The company's own are those of the one who came alone, as creation chose (CompanyChoices): with
  // anyone else in it, it is many, and they (a company of two, Wren and a recruit, had been "she").
  static pronoun(campaign: CampaignView, actor: string, kind: string): string {
    const many = (campaign.readout.inhabitants?.[actor]?.length ?? 1) > 1;
    if (many && actor === campaign.playerActor) { return 'they'; }
    // One of the company by what they were before they joined: "Thea sets their shoulder to it" (OR-12457).
    const given = Membership.pronouns(campaign.world, actor);
    if (given) { return given; }
    if (many) { return 'they'; }
    return kind === 'person' ? 'they' : 'it';
  }
  // An animal by its name and its kind the first time it is met (Bess the dog): "Bess gets up, stretches, and comes
  // over" was a person to the ear, which has heard of no Bess (OR-11198).
  static introduced(campaign: CampaignView, actor: string, name: string, moment?: string): string {
    const species = moment === 'first' ? this.species(campaign, actor) : undefined;
    return species && /^[A-Z][a-z]+$/.test(name) ? `${name} the ${Bestiary.creature(this.base(species)).name.toLowerCase()}` : name;
  }
  // The species a group is of, when it is a species rather than people with an ancestry and calling.
  static species(campaign: CampaignView, actor: string): string | undefined {
    const readout = campaign.readout, member = readout.inhabitants?.[actor]?.[0];
    const id = member ? readout.creatures.find(c => c.id === member)?.raceId : undefined;
    return id && Bestiary.isSpecies(id) ? id : undefined;
  }
  // A species is spoken of as the domestic kind it is, or is like: "the hall dog" is a dog.
  static base(species: string): string {
    let at: string | undefined = species;
    for (let n = 0; at && n < 6; n++) {
      if (this.kinds.includes(at)) { return at; }
      at = Bestiary.isSpecies(at) ? Bestiary.creature(at).variantOf : undefined;
    }
    return species;
  }
}
