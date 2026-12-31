import { FightBudget } from './fight-budget'; import type { Weighs } from './weighed';
import type { ItemCatalog } from '../item-catalog';
import { CharacterFacts } from '../rules/character-facts';
import { Flames } from '../rules/flames';
import { LevelDrain } from '../rules/level-drain';
import { Battle } from '../battle';
import { Beside } from '../campaign/beside';
import { ArrivingBeside } from '../campaign/arriving-beside';
import { CombatProjection } from '../combat-projection';
import { CreatureStore } from '../creature-store';
import { Environment } from '../campaign/environment';
import { FightOdds } from './fight-odds';
import { ReckonSample } from './reckon-sample'; import { PlainBlows } from './plain-blows'; import { Words } from './words';
import { ReckonedWords } from './reckoned-words'; import { LedFight } from './led-fight';
import { Rehearsed, type Trial } from './rehearsed'; import { Warned } from './warned'; import { SparedReading, type Spared, type Spends } from './spared-reading';
import { ForecastKeys, type ForecastKey } from './forecast-key';
import { ForecastScopes, type Scope, type WrittenForecast } from './forecast-scope';
import { ForecastCause } from './forecast-cause'; import { Foreseen } from './foreseen'; import { OpenQuestion } from './open-question';
import { Engagement } from '../campaign/engagement'; import { Muster } from '../muster';
import type { Encounter } from '../campaign/encounters';
import type { CampaignView } from '../campaign-view'; import type { Creature } from '../creature';
import type { CompanyOrder, Fighter, Moment } from '../model';

export type Danger = 'slight' | 'fair' | 'hard' | 'grave' | 'deadly';
// mortal: the one who plays fell in a fight played out (OR-322: a fight that can end a life asks before it is begun).
// bout: said to be a bout, to the first fall, no one killed (the band's terms, yields): what its words promise, carried
// by value, so that what the fight did is held to it (ToldContract's lies, OR-10066), never read from the words.
// odds: the share of such fights its words claim the company wins, the band's (stated); falls: who its words say could
// fall ('you', the one who plays; a name; or someone), none where they say no one would. Carried by value, so that a
// calibration holds the fights to them (ForecastCalibration, OR-10211).
// cause: why it differs from what was reckoned of the same band before, in the world's terms (ForecastCause).
// apt: they may well fall in it, in one such fight in four or more (ReckonedWords, OR-13042).
// long: said to be a long one (grind), so that a row which hears the band says it too (ChoiceFight.hear).
// spared: how it would go fought by the order alone, where that is clearly graver (SparedReading).
// never: whether a company is never led into it, as the lead reads it (DangerSense.shuns), carried beside the words.
// fallen: the same after words that have said already who falls on whom (ReckonedWords.fallen).
export interface Reckoning { danger: Danger; text: string; mortal?: boolean; bout?: true; fallen?: string;
  odds?: readonly [number, number]; falls?: string; apt?: true; cause?: string; never?: boolean; long?: true;
  spared?: Spared }

// Where a fight is fought, and, for one already joined, how it opened.
// Of its campaign's kinds of thing (catalog): what the company fights with is of them.
// offered: nobody of the company has acted yet, and the page offers to engage (Battle.offerTime): it is fought as that
// begins it, in active time from there (OR-13041).
export type Place = ReturnType<typeof Environment.encounter> & { moment?: Moment; activeTime?: boolean;
  offered?: boolean; order?: CompanyOrder; catalog: ItemCatalog };
// A fight to forecast: who would fight it and where, and what its forecast depends on (ForecastKey): its name and its
// whole key written out, made once for it (each of up to 192 trials is kept by them).
export interface Sides { ours: Creature[]; foes: Creature[]; key: ForecastKey; id: string; canon: string; place: Place }


// How a fight with a group would likely go, as the company reckons it before it starts: the fight played out a few
// times from where everyone stands now, both sides fighting as the game's own tactics would. It decides nothing; it
// is what a seasoned eye makes of the odds, said by the most seasoned member in words, not numbers. Each fight played
// is read as Rehearsed reads it.
// worst: the most a fight won took (ReckonSample.worst); harmed: whether any left someone poisoned, or otherwise hurt
// past its end.
// sure: whether the fights won bear out an easy win, at a confidence the reckoning can be acted on (FightOdds).
// mortal: whether the one who plays (the first of the company) fell in any fight played, won or lost.
// mended: what the foes won back in a fight played, on the mean, of their strength (see Trial).
// apt: whether they fell in one fight played in four or more (ReckonSample.apt).
// doubt: the least odds the fights bear out, where they sit across a line still at the most (ReckonSample.doubt).
// warned: whom of the company the fights themselves would have warned of (Warned).
// led: the share of the fights in which the one who plays fell; spends: what they spent in them (SparedReading).
// A trial's seed, whether the company plays it by plain blows (PlainBlows), by the order (spared) or by the game's
// tactics, and who looks on.
interface Played { seed: string; plain?: boolean; spared?: boolean; warned?: Warned | undefined }
// What is asked of a fight that is answered yes or no (Weighs).
type Verdict = Exclude<Weighs['of'], 'there' | 'falling'>;
interface Fight { odds: number; doubt?: number | undefined; fallen: number; hurt: number; frail?: string; held?: string;
  blunted: number; hurtBy: string[]; worst: number; harmed: boolean; sure: boolean; mortal: boolean; mended: number;
  apt?: boolean; never?: boolean | undefined; warned?: string | undefined;
  led: number; spends?: Spends | undefined }
export class DangerSense {
  static readonly trials = 6;
  // How a foe is kept from fighting back, by what keeps it so; anything else, from fighting back.
  private static readonly keeping: Record<string, string> = { prone: 'down', asleep: 'asleep' };
  // As the band would fall on the company coming in to it (assault), where it would; why it changed said (OR-10211).
  static reckon(campaign: CampaignView, group: string, assault = false): Reckoning | undefined {
    if (assault) { return this.assault(campaign, group); }
    const set = this.setup(campaign, group, 'there');
    if (!set) { return undefined; }
    return this.caused(campaign, `${group}:attack`, set, Foreseen.keep(this.scope.foreseen, set, this.forecast(set)));
  }
  // With why it changed told, by band and question (ForecastCause), kept with the game's forecasts.
  private static caused(campaign: CampaignView, band: string, set: Sides, reckoning: Reckoning): Reckoning {
    FightBudget.told();
    const party = this.standing(campaign, campaign.readout.partyIds, true);
    return ForecastCause.on(this.scope.causes, band, set, { reckoning, party });
  }
  // The forecast of a fight, kept by its key (OR-7320): played out where it has not been, read where it has. A bout is
  // reckoned as it will be fought, and said to be one, wherever it is reckoned from. One that opens on the moment a
  // band gives is an assault, held to its bar whoever asks it first: made ahead (braced) or joined (of), it had been
  // kept by one key under two bars (OR-9403).
  private static forecast(set: Sides): Reckoning {
    return this.kept(set, () => {
      const reckoning = SparedReading.beside(this.read.bind(this, set));
      return set.place.terms?.yields ? { ...reckoning, bout: true,
        text: `${reckoning.text} ${DangerSense.bout}`, fallen: `${reckoning.fallen} ${DangerSense.bout}` }
        : reckoning;
    });
  }
  private static read(set: Sides, spared: boolean): { read: Fight; said: Reckoning } {
    const read = this.play(set, this.bar(set), spared);
    return { read, said: this.judge(read, set.ours, set.foes) };
  }
  // A fight between creatures as they stand, where an encounter would fight it (its options: Campaign.encounterOf),
  // reckoned as reckon reckons a band met there, with no world to read them from: what a calibration holds to the
  // fights (ForecastCalibration), kept by who stands as they stand.
  static between(ours: Creature[], foes: Creature[], where: Encounter['options'], catalog: ItemCatalog): Reckoning {
    const seed = JSON.stringify(['between', ...[...ours, ...foes].map(c => [c.id, c.state.hp, c.state.mana])]);
    return this.forecast(this.sides(ours, foes, seed, { ...where, offered: true, catalog }));
  }
  // How a fight with a group would go were the company where the group is (its light and ground there, as step
  // reckons it ahead): the same from wherever the company stands, as a band's own room is (OR-2430: the band come
  // to the foot of the stair, reckoned grave there in the dark and fair from the lit forecourt, had sent the company
  // down to it and back up again).
  static there(campaign: CampaignView, group: string): Reckoning | undefined {
    const set = this.setup(campaign, group, 'there');
    return set && this.forecast(set);
  }
  // Whether a fight there asks before it is begun (grave, deadly, or one that could end the one who plays), as there
  // would say, by as few of the same fights as settle that alone (ReckonSample.asks; OR-10391: a page of the first
  // dungeon had played up to 192 fights a band to settle every word of a forecast it says nowhere, only to lead no
  // one into it). Always read of the fights in their order, never of a whole reckoning made before it, so that it is
  // the same whatever was reckoned first. It is the whole reckoning's answer (test/small/forecast-asks) but where the
  // first few fights put past doubt what the later ones undo: none of 504 fights of four worlds (OR-13132).
  // coming: as it falls on whoever comes in to it, held to an assault's bar, as the row of a way in is (assault).
  static asks(campaign: CampaignView, group: string, coming = false): boolean {
    return this.open(campaign, coming ? 'coming' : 'asks', group).answer();
  }
  // Whether the one who plays would fall in one such fight in ten or more, as there would say (mortal), by as few of
  // the same fights as settle that alone (ReckonSample.fells).
  static fells(campaign: CampaignView, group: string): boolean {
    return this.open(campaign, 'fells', group).answer();
  }
  // A verdict on a fight as a question asked of it so many of its fights at a time, beside those of others.
  // Who would fight, and where, is read as it is first asked, once.
  static open(campaign: CampaignView, of: Verdict | 'shuns', group: string): OpenQuestion {
    let set: Sides | undefined, read = false;
    const asked = of === 'shuns' ? this.shunned(campaign) : of;
    return new OpenQuestion(upto => {
      if (!read) {
        const met = this.setup(campaign, group, asked);
        set = met && asked === 'coming' ? this.joins(campaign, group, met) ?? met : met; read = true;
      }
      return !!set && this.settles(set, asked, upto);
    });
  }
  // It, kept by its fight's key: its fights played six at a time, in their order, until they settle it, or so many are.
  private static settles(set: Sides, of: Verdict, upto: number): boolean | undefined {
    const { id, canon } = set, kept = this.scope[of === 'coming' ? 'asks' : of], played: Trial[] = [];
    let said = kept.get(id, canon);
    while (said === undefined && played.length < upto) {
      for (let n = 0; n < this.trials; n++) { played.push(this.trial(set, played.length)); }
      said = this.says(set, of, played);
      if (said !== undefined) { kept.set(id, canon, said); }
    }
    return said;
  }
  private static says(set: Sides, of: Verdict, played: readonly Trial[]): boolean | undefined {
    const line = this.lost(set);
    switch (of) {
      case 'asks': case 'coming': return ReckonSample.asks(played, line, this.bar(set));
      case 'fells': return ReckonSample.fells(played, line, this.bar(set));
      case 'doubted': return LedFight.never(played);
      case 'outclassed': return ReckonSample.leaning(played, line);
      // As reckon would say, whose own fights these are: played to reckon's most, the reckoning is made from them.
      case 'beyond': return ReckonSample.side(played, line)
        ?? (played.length < ReckonSample.most ? undefined : DangerSense.grave.has(this.forecast(set).danger));
    }
  }
  private static coming(campaign: CampaignView, group: string): boolean { return this.asks(campaign, group, true); }
  private static bar({ place }: Sides): number { return place.moment ? ReckonSample.assault : ReckonSample.mortality; }
  // The odds under which a fight is said it could be lost: three in four alone, three in five together (see judge).
  private static lost(set: Sides): number { return set.ours.length === 1 ? 0.75 : 0.6; }
  // Whether a fight is beyond the company (grave or deadly: Outmatched), as reckon would say, by as few of the same
  // fights as settle it (OR-145 (b): a quest given that names a band elsewhere had played up to eighteen fights before
  // its giver's answer, 0.8 s of a1's "Ask Eamon about the king-barrow"). The same fights, keyed as reckon keys them,
  // in its order and to its count, stopped once the rest could not change which side of the line the odds fall on;
  // reckon itself where its count is open. Never read of a reckoning made before it: near the line the two can part,
  // and a verdict that turned on which was asked first led the company by it (OR-9403).
  // Settled sooner than the whole reckoning, often: a new life's start reads a keeper beyond it in a few fights, not
  // the hundred it may take to say how hard it is.
  static beyond(campaign: CampaignView, group: string): boolean {
    return this.open(campaign, 'beyond', group).answer();
  }
  // One fight more toward that verdict, kept by its key, so that it can be reckoned a fight at a time while the player
  // reads (the host's idle: OR-145 (b)) and the act that needs it reads it kept: the verdict once settled, else none
  // yet. The same fights in the same order whenever they are played, so a verdict made ahead is the one of the act.
  static advance(campaign: CampaignView, group: string): boolean | undefined {
    const open = this.open(campaign, 'beyond', group);
    return open.at(0) ?? FightBudget.within(new FightBudget(1, Infinity), () => open.at(ReckonSample.most));
  }
  // Whether the page keeps from leading into a fight with a group (Guarded; the rule is LedFight's), by as few of the
  // fights as settle that: for someone alone, one they could fall in at all (asks). With a friend beside them a hard
  // fight they should win is led to, its row saying what it may cost (DR-397, OR-11133): refused, near every room of a
  // first level had been, and s4's warrior and her friend, goblins behind the first door they would beat three times in
  // four or better, were offered only the way out. Led to alone, a ranger fell in two countries of four within forty
  // moves; led on to every hard fight, "it could go against you" among them, s7's thief and her friend had fallen in
  // the third of three one after another.
  static shuns(campaign: CampaignView, group: string): boolean {
    return this.open(campaign, 'shuns', group).answer();
  }
  private static shunned(campaign: CampaignView): Verdict {
    return this.standing(campaign, campaign.readout.partyIds).length < 2 ? 'asks' : 'doubted';
  }
  private static doubted(campaign: CampaignView, group: string) { return this.open(campaign, 'doubted', group).answer(); }
  // As beyond, by the first two dozen of its fights at the most: weighed of every way in at once (Guarded.ward).
  private static outclassed(campaign: CampaignView, group: string) {
    return this.open(campaign, 'outclassed', group).answer();
  }
  static readonly grave: ReadonlySet<Danger> = new Set(['grave', 'deadly']);
  // Who would fight, the key their fights are seeded by, and where; none where either side has no one standing.
  // Always as it would stand were the company where the group is: its light, ground and laws there, whether it is
  // asked ahead (step), of a band met (reckon) or of one a quest names (advance). One forecast for a band, then, from
  // wherever the company stands (OR-7320: a band elsewhere had been reckoned by where the company stood, the first
  // place it was asked from kept for every other; keyed by its place, the first town's census reckoned each band
  // again from each room it was asked in).
  // of: what is asked of it, by a page (noted, but where it is asked ahead: Weighed).
  private static setup(campaign: CampaignView, group: string, of?: Weighs['of']): Sides | undefined {
    const read = campaign.readout;
    this.within(campaign);
    if (of && !FightBudget.ahead) { this.scope.weighed.note({ of, group }); }
    // And those who would come to stand beside it were the company there (ArrivingBeside: OR-7763).
    const coming = ArrivingBeside.of(campaign, group).flatMap(g => read.inhabitants[g] ?? []);
    const foes = this.standing(campaign, [...Beside.members(campaign.world, read.inhabitants, group), ...coming]);
    const ours = this.standing(campaign, read.partyIds);
    if (!foes.length || !ours.length) { return undefined; }
    // What each has in hand is part of it: a sword bought since is a different fight.
    // So is the level one stands at (drained of some), and what one has used today.
    // And whether the company has a light to fight by where it stands with them: in the dark it had been "easily won"
    // of what nobody could see. A band elsewhere is not reckoned by the light here, which is not the light there.
    const actor = campaign.playerActor, w = Environment.where(campaign.world, actor, group);
    const together = !!actor && w.one('at', group) === w.one('at', actor);
    const dark = together ? Environment.dark(w, actor) : {};
    // (The key seeds the trials: a fight in the light is keyed, and so reckoned, as it was before darkness counted.
    // Nor does it name the light: by a torch, a candle or none, where the place is lit, it is one fight, OR-11623.)
    const seed = JSON.stringify([group, ...dark.dark ? ['dark'] : [], ...[...ours, ...foes].map(c => [c.id, c.state.hp,
      c.state.mana, LevelDrain.level(c), c.state.conditions.map(s => s.id).filter(id => !Flames.idle(id)),
      (c.state.inventory ?? []).filter(i => i.equipped).map(i => i.definition), c.state.daily ?? {}])]);
    // A bout is reckoned as it will be fought, and said to be one: the odds of a sparring bout had read as a killing
    // (the Quiet in the Sky's QIS-04).
    // And as the company would meet it: weary, or ready for it (told of it before: forewarned, OR-4290), as the fight
    // itself has its members (Campaign.encounterBattle); the dark as above.
    const place: Place = { ...Environment.encounter(w, campaign.playerActor, read.partyIds, group), dark: dark.dark,
      offered: true, catalog: campaign.catalog };
    return this.sides(ours, foes, seed, place);
  }
  // A fight to forecast, its key made once (see ForecastKey): the place as it is fought, without the catalog, which is
  // the rules' part.
  private static sides(ours: Creature[], foes: Creature[], seed: string, place: Place): Sides {
    const key = ForecastKeys.of(seed, { ...place, catalog: undefined }, [...ours, ...foes], place.catalog);
    return { ours, foes, key, id: ForecastKeys.id(key), canon: ForecastKeys.canonical(key), place };
  }
  // The forecasts kept for the game reckoned now, and beside it (ForecastScopes).
  private static readonly scopes = new ForecastScopes();
  private static get scope(): Scope { return this.scopes.now; }
  private static within(campaign: CampaignView): number {
    return this.scopes.within(JSON.stringify([campaign.module.id, campaign.readout.seed]), ForecastKeys.rules);
  }
  // A game begun, or taken up from where it was kept: nothing has been said in it yet of how any fight would go.
  static begun<T extends { campaign: CampaignView }>(g: T): T { this.within(g.campaign); return this.scopes.begun(g); }
  // What is reckoned of this game's fights, to be kept with it; and what was kept, given back as it is taken up.
  static written(campaign: CampaignView): WrittenForecast[] { this.within(campaign); return this.scopes.written(); }
  static given(campaign: CampaignView, kept: readonly WrittenForecast[]): void {
    this.scopes.given(kept, this.within(campaign));
  }
  // Every forecast let go, as a host starting over would (and a spec, to make one afresh beside the one kept).
  static forget(): void { this.scopes.forget(); }
  // What a bout is, as it is fought (Morale.yielded, OR-8531): over once most of a side is down, one alone at its first
  // fall; "to the first fall" had been said of the yard, and Aled fell and the bout went on (OR-10021).
  static readonly bout = 'It is a bout, until most of one side is down: no one will be killed.';
  // A fight already joined, as it would go from where everyone stands: what the company reckons in the moment before
  // one that came at it closes, and backs away from if it is beyond it (PT-10). The place's laws are held by the
  // fighters already. Each is built back with what they came in with: built from the fight alone, they had left
  // their packs and arms behind, and a warrior who won such a fight four times in four was told, fighting it again
  // with fists, "They are more than you can take" (the novice viability measure, 2026-10-30). And it is fought as it
  // opens: seen as it began, the company strikes first.
  static of(battle: Battle): Reckoning {
    const set = this.joining(battle);
    const seen = Foreseen.of(this.scope.foreseen, set, !!battle.opening);
    const reckoning = seen ?? this.forecast(set);
    this.lately.set(battle, { active: battle.activeTime, reckoning });
    return reckoning;
  }
  // The same read of the fight alone, never of what was told of it before: what a player who is not at the page decides
  // by (AutoPlayer, the careful company), so that a reckoning asked for beside the game moves nothing in it (OR-9403).
  static alone(battle: Battle): Reckoning { return this.forecast(this.joining(battle)); }
  // A fight joined, as its forecast is keyed: who stands in it as they came in, less what they have spent, and the
  // moment it opens on. The same whether it is the fight itself or the one the company would be drawn into, made
  // ahead (braced).
  private static joining(battle: Battle): Sides {
    const { ours, foes } = this.fighters(battle);
    // On its own terms: a bout joined had been played out as a fight to the death, and said to be no bout (OR-10211).
    const terms = Object.keys(battle.terms).length ? { terms: battle.terms } : {};
    // As it would go fought: a company told to hold strikes no blow, and an order lasts till the next.
    const clock = battle.activeTime ? { activeTime: true, order: 'strike' as const }
      : battle.offerTime ? { offered: true } : {};
    const place = { laws: [], ...clock, ...battle.opening ? { moment: battle.opening } : {},
      ...terms, catalog: battle.catalog };
    return this.sides(ours, foes, this.joined(battle), place);
  }
  // The reckoning of a fight as it stands where it is known already (foreseen, or played out before), else the one it
  // had last, a blow ago; none only before any. A host answers a blow with it at once, and plays the fight out again
  // after (OR-1351: some 85 ms of trials had stood between every blow and the frame answering it).
  static known(battle: Battle): { reckoning?: Reckoning; fresh: boolean } {
    const set = this.joining(battle), scope = this.scope;
    const seen = Foreseen.of(this.scope.foreseen, set, !!battle.opening);
    const last = this.lately.get(battle);
    const now = seen ?? scope.reckoned.get(set.id, set.canon);
    const reckoning = now ?? (last?.active === battle.activeTime ? last.reckoning : undefined);
    return { ...reckoning ? { reckoning } : {}, fresh: !!now };
  }
  private static readonly lately = new WeakMap<Battle, { active: boolean; reckoning: Reckoning }>();
  // Reckoned after the moment (a host's frame already sent): moved is called where the reckoning is not the one known.
  // still: whether the fight is still the one the host waits on; one gone on from (its turn answered, the fight over, a
  // new game begun) is not reckoned again, its fighters let go of (a reckoning after it had thrown between commands).
  // A step at a time, as what is reckoned ahead is: whole, it was 0.8 s and up to 2 that a press made meanwhile waited
  // for, in a mage's fight at the eleventh level (OR-13660).
  static later(battle: Battle, moved: () => void, still?: () => boolean): void {
    const { reckoning, fresh } = DangerSense.known(battle);
    if (fresh) { return; }
    setTimeout(() => { this.stepped(battle, now => { if (now.text !== reckoning?.text) { moved(); } }, still); }, 0);
  }
  private static stepped(battle: Battle, told: (now: Reckoning) => void, still?: () => boolean): void {
    if (still && !still()) { return; }
    const now = FightBudget.within(FightBudget.step(), () => DangerSense.of(battle));
    if (now) { told(now); } else { setTimeout(() => { this.stepped(battle, told, still); }, 0); }
  }
  // A fight's standing as its reckoning is keyed: who stands, as hurt and as spent as they are. Nor by what light, as
  // setup has it: a torch passed from hand to hand had made another fight of the one a band falls on the company with,
  // and what its row said turned on which of the two had been reckoned ahead (OR-11926).
  private static joined(battle: Battle): string {
    const standing = battle.state.combatants.filter(f => f.hp > 0);
    return JSON.stringify(['joined', battle.opening ?? '', ...standing.map(f => [f.id, f.hp, f.mana, f.level,
      f.statuses.map(s => s.id).filter(id => !Flames.idle(id)), f.equipment.weapon.name, f.equipment.armorAc])]);
  }
  // Those still standing in a fight, each side, as the creatures they came into it as, less what they have spent.
  static fighters(battle: Battle): { ours: Creature[]; foes: Creature[] } {
    const standing = battle.state.combatants.filter(f => f.hp > 0);
    return { ours: standing.filter(f => f.team === 'fighters').map(f => this.back(battle, f)),
      foes: standing.filter(f => f.team !== 'fighters').map(f => this.back(battle, f)) };
  }
  private static back(battle: Battle, f: Fighter): Creature {
    return CombatProjection.creature(f, battle.original(f.id));
  }
  private static kept(set: Sides, reckon: () => Reckoning): Reckoning {
    const reckoned = this.scope.reckoned;
    return reckoned.get(set.id, set.canon) ?? reckoned.set(set.id, set.canon, reckon());
  }
  // (Or all of them, down or standing.)
  private static standing(campaign: CampaignView, ids: readonly string[], all = false): Creature[] {
    const creatures = campaign.readout.creatures;
    return ids.map(id => creatures.find(c => c.id === id)).filter((c): c is Creature => !!c && (all || c.state.hp > 0));
  }
  // The fight played out: how often the company wins, and in a win, how many of it fall, how hurt it is, and who fell
  // most often.
  private static play(set: Sides, mortality = ReckonSample.mortality, spared = false): Fight {
    const played: Trial[] = [], line = this.lost(set);
    // Played six at a time until what it says is settled, as many as that takes and no more (OR-6803): its odds clear
    // of every line a word turns on, and whether it could end the one who plays clear of one fight in ten
    // (ReckonSample). A fight that sits near a line is played to the most; one far from all of them is said after a
    // few. Its fights are keyed by who fights and how they stand (setup), so a place reads the same each time it is
    // reckoned.
    // Six had been all most reckonings played: a spider that fells a lone company one fight in twenty was mortal
    // when the six saw it and not when they did not, and the gold came and went with the dice (OR-6803, OR-6802), as
    // did grave and hard about a line (OR-6307).
    while (played.length < (spared ? SparedReading.most : ReckonSample.most)) {
      for (let trial = 0; trial < this.trials; trial++) {
        played.push(this.trial(set, played.length, spared));
      }
      if (ReckonSample.settled(played, line, mortality) || (spared && SparedReading.unhurt(played))) { break; }
    }
    return { ...this.sum(played, set.ours, mortality), doubt: ReckonSample.doubt(played, line, mortality) };
  }
  // What the fights played say: how often the company won them, and of those won, how it came out of them.
  private static sum(played: readonly Trial[], ours: Creature[], mortality: number): Fight {
    const won = played.filter(t => t.won), falls = new Map<string, number>();
    for (const id of won.flatMap(t => t.fell)) { falls.set(id, (falls.get(id) ?? 0) + 1); }
    const held = this.heldBy(won), warned = Warned.of(played);
    const fallen = won.length ? won.reduce((n, t) => n + t.fell.length, 0) / won.length : ours.length;
    // Who falls once in two dozen is not named before one the fights themselves warn of.
    const fell = [...falls].sort((a, b) => b[1] - a[1])[0]?.[0], frail = fallen < this.downed ? warned ?? fell : fell;
    return { odds: won.length / played.length, fallen,
      hurt: won.length ? DangerSense.worse(won.map(t => t.hurt)) : 1, ...frail ? { frail } : {},
      worst: ReckonSample.worst(won.map(t => t.hurt)), harmed: won.some(t => t.harmed),
      mortal: ReckonSample.mortal(played, mortality), apt: ReckonSample.mortal(played, ReckonSample.apt),
      sure: FightOdds.easy(won.length, played.length), never: LedFight.settled(played, this.trials),
      ...held ? { held } : {}, ...this.bite(played), warned, spends: SparedReading.of(played),
      led: played.filter(t => t.lead).length / played.length,
      mended: played.reduce((n, t) => n + (t.mended ?? 0), 0) / (played.length || 1) };
  }
  // How hurt the company could come out of a fight it wins: as it does one time in four, not on average (two great
  // rats were "no match" to a fresh warrior on their mean, and one bit him from fifteen to six: Mission 19's play).
  private static worse(hurts: number[]): number {
    const sorted = hurts.toSorted((a, b) => b - a), mean = hurts.reduce((n, h) => n + h, 0) / (hurts.length || 1);
    return Math.max(mean, sorted[Math.floor(sorted.length / 4)] ?? 0);
  }
  // How much of what the company landed the foes shrugged off, over every fight played, and what hurts them more.
  private static bite(played: readonly Trial[]): Pick<Fight, 'blunted' | 'hurtBy'> {
    const blows = played.reduce((n, t) => n + t.blows, 0), blunted = played.reduce((n, t) => n + t.blunted, 0);
    return { blunted: blows ? blunted / blows : 0, hurtBy: played[0]?.hurtBy ?? [] };
  }
  // What kept the foes from fighting back in most of the fights won, if they were kept so: a lone barrow-king, a
  // level-five revenant, read "no match" to a fresh warrior because Sweep had him prone nearly every turn of it.
  private static heldBy(won: Trial[]): string | undefined {
    const held = won.flatMap(t => t.held ? [t.held] : []), counts = new Map<string, number>();
    if (held.length * 2 <= won.length) { return undefined; }
    for (const h of held) { counts.set(h, (counts.get(h) ?? 0) + 1); }
    return [...counts].sort((a, b) => b[1] - a[1])[0]![0];
  }
  // Each fight played out, kept by its seed (which names the fighters as they stand: see setup), so that a fight
  // played ahead while the player reads (step, advance) is not played again when the reckoning is asked at the act.
  // The nth fight of a forecast, seeded by its random identity (`${seed}:${n}`) and kept by its whole key (where it is
  // fought, who can do what, under which rules): a fight played ahead where the company would stand otherwise than it
  // does is not the one it fights.
  private static trial(set: Sides, n: number, spared = false): Trial {
    const tried = this.scope.tried, at = `${set.id}:${spared ? 'spared:' : ''}${n}`, kept = tried.get(at, set.canon);
    if (kept) { return kept; }
    FightBudget.play();
    DangerSense.played++;
    return tried.set(at, set.canon, this.fought(set.ours, set.foes,
      { seed: `${set.key.seed}:${n}`, plain: !spared && n % 2 === 1, spared,
        warned: spared || n >= Warned.fights ? undefined : new Warned() }, set.place));
  }
  // How many fights have been played out, every reckoning's (a count, for what a forecast costs: forecast-time).
  static played = 0;
  // One fight more toward the whole reckoning of a group as reckon would make it were the company in its room (the same
  // fights, in its order), played while the player reads (DangerAhead, OR-4540): whether all are played now. Only the
  // fights are kept, each by where it is fought: the reckoning is made at the act from them, as it would be (fifteen
  // fights a foe first met had cost a still turn 60 to 120 ms).
  // Its forecast is kept once all are played, so that the screen of its room reads it by its key; and then the fight
  // the band would draw the company into on its coming (braced), so that the fight it joins reads its own kept.
  // At most so many fights, and no more of them once `ms` is gone: a fight is two milliseconds or forty, by who is in
  // it and whether this process has played one like it. None: only who would fight, and where, is read (setup).
  // at: the band, both ways it may be met; or one question a page asked of it (Weighed), as far as that needs.
  static step(campaign: CampaignView, at: string | Weighs, fights = 1, ms = Infinity): boolean {
    const { of, group } = typeof at === 'string' ? { group: at } : at, set = of ? undefined : this.setup(campaign, group);
    return FightBudget.within(new FightBudget(fights, ms), () => {
      if (of) { this[of](campaign, group); }
      if (set) { this.forecast(set); this.braced(campaign, group, set); }
      return true;
    }) ?? false;
  }
  // The fight a band falls on the company with as it comes into its room (Engagement: an assault, opening on the
  // moment it gives), made ahead as Campaign.encounterBattle would make it there, and its forecast played as the fight
  // joined would play it (of): the same key, so the fight joined reads it kept, and none other is changed by it. Where
  // the company comes otherwise than foreseen (hurt on the way, its light gone out), the fight joined has another key
  // and is reckoned there, as it would have been.
  private static braced(campaign: CampaignView, group: string, set: Sides): Reckoning | undefined {
    const joined = this.joins(campaign, group, set);
    return joined && this.forecast(joined);
  }
  private static joins(campaign: CampaignView, group: string, set: Sides): Sides | undefined {
    const moment = Engagement.moment(campaign, group), braced = this.scope.braced;
    const made = moment && braced.get(set.id, set.canon);
    if (!moment || made) { return made; }
    const { catalog, ...where } = set.place, store = new CreatureStore(catalog, [...set.ours, ...set.foes]);
    const battle = Battle.encounter(store, Muster.opposed(set.ours, set.foes),
      { seed: `${set.key.seed}:braced`, ...where, moment, rehearsed: true });
    battle.offerTime = true;
    return braced.set(set.id, set.canon, this.joining(battle));
  }
  // How the fight a band falls on the company with as it comes into its room would go, opening on the moment it gives
  // (braced): what a way into a band heard from here, that falls on whoever comes in, is reckoned by (ChoiceFight's
  // arrival). Reckoned as though met at the door had read a commoner's way into the pump-room's spiders as a fight she
  // should win, and they fell on her and ended her (OR-8981).
  static assault(campaign: CampaignView, group: string): Reckoning | undefined {
    const set = this.setup(campaign, group, 'falling');
    return set && this.caused(campaign, `${group}:assault`, set,
      Foreseen.keep(this.scope.foreseen, set, this.falling(campaign, group, set)!, true));
  }
  private static falling(campaign: CampaignView, group: string, set = this.setup(campaign, group)) {
    return set && (this.braced(campaign, group, set) ?? this.forecast(set));
  }
  // What this game's pages have lately asked of its fights, the last first.
  static askedLately(campaign: CampaignView): Weighs[] { this.within(campaign); return this.scope.weighed.lately; }
  // Those the company could meet a step on, or two (Beside.near): a band with a temper so many ways from here.
  static near(campaign: CampaignView, ways: 1 | 2 = 1): string[] {
    return Beside.near(campaign.world, campaign.playerActor, campaign.readout, ways);
  }
  // One fight played out: whether the company won it, who of it fell, and how hurt it came out.
  private static fought(ours: Creature[], foes: Creature[], at: Played, place: Place): Trial {
    const battle = this.foughtOut(ours, foes, at, place);
    return { ...Rehearsed.read(battle, ours, foes), warned: at.warned?.whom,
      spent: at.warned && SparedReading.spent(battle, ours[0]?.id) };
  }
  private static foughtOut(ours: Creature[], foes: Creature[], at: Played, place: Place): Battle {
    const { seed, plain, spared, warned } = at, { store, sides, muster } = this.mustered(ours, foes, place);
    const maxTurns = FightOdds.turns;
    const battle = Battle.encounter(store, sides, { ...place, seed, maxTurns, rehearsed: true, muster });
    battle.offerTime = !!place.offered;
    // Fought until nothing is left to do, which is when it has ended (its state read, never copied, a turn: view).
    // The foes fight as they do in the fight itself, each by the blow it has shown it means (Battle.chosen): played by
    // the company's tactics instead, two gnolls a warrior and her companion beat one time in two had been reckoned
    // "you would likely beat them" (OR-4290, the second descent's trials). The company by turns as the game's tactics
    // play it and by plain blows, as a player who only presses Attack does (PlainBlows: the careful readers' yard).
    PlainBlows.fight(battle, new Set(ours.map(c => c.id)), plain, { order: place.order, warned, spared });
    return battle;
  }
  // The rounds a fight with a group would take, played out as the reckoning plays it (the same fighters as they stand,
  // where the group is, both sides by the game's own tactics) over so many keyed draws, and who it is against: what
  // the fight is, not one throw of it (the world gate's swarm reading, OR-7114). Nothing is kept or written back.
  static rounds(campaign: CampaignView, group: string, trials: number):
    { foes: Creature[]; rounds: number[] } | undefined {
    const set = this.setup(campaign, group);
    if (!set) { return undefined; }
    const rounds = Array.from({ length: trials }, (_, n) => this.foughtOut(set.ours, set.foes,
      { seed: `${set.key.seed}:rounds:${n}` }, set.place).record.filter(e => e.type === 'initiative').length);
    return { foes: set.foes, rounds };
  }
  // What a reckoning's fights are fought from, made once for its fighters as they stand, where they fight: the store,
  // each on its side, and all of them made ready (Muster). A rehearsal writes nothing back to it (Battle's rehearsed),
  // so each of up to 192 fights had made the same again. The same fighters read afresh in the same place (a fight a
  // step, played ahead: step) are fought from the same, compared with them as they were when it was made (seen).
  private static mustered(ours: Creature[], foes: Creature[], place: Place): NonNullable<Scope['last']> {
    const last = this.scope.last, { catalog, ...where } = place;
    const free = last && !last.store.hasActiveLeases ? last : undefined;
    if (free?.place === place && free.ours === ours && free.foes === foes) { return free; }
    const seen = JSON.stringify([ours, foes, where]);
    if (free?.catalog === catalog && seen === free.seen) {
      return Object.assign(free, { ours, foes, place });
    }
    // (The store copies what it is given.)
    const store = new CreatureStore(catalog, [...ours, ...foes]), all = [...ours, ...foes].map(c => store.peek(c.id));
    const sides = Muster.opposed(ours, foes), muster = new Muster(catalog, all, sides, where);
    return this.scope.last = { seen, ours, foes, place, catalog, store, sides, muster };
  }
  // How many of a company fall, on the mean, in the fights it wins before it is told one of them could (see judge):
  // the fight hard at a fifth, and one said to go down in a fight still fair at a tenth (ForecastCalibration.downed).
  static readonly falls = 0.2;
  // The odds a fight is "no match" at, or better.
  static readonly easy = 0.96;
  static readonly downed = 0.1;
  // Anyone falling in any of the fights played out makes it a hard one: one who falls may not get up. Who would
  // fall is said by name (Wenna, at seven hit points, where the beetles are no match for Tharash).
  private static judge(fight: Fight, ours: Creature[], foes: Creature[]): Reckoning {
    // One who is of a people is spoken of as they are, as a band is: not "it"; one person alone, by name ("Sir Hamo
    // Ashdown is more than you can take", where a challenge to single combat had read "They are more than the company
    // can take" to one who had come alone).
    const people = foes.length > 1 || foes.some(f => !!CharacterFacts.given.ancestries()[f.raceId]);
    const one = foes.length === 1 && people ? foes[0]!.name.split(', ')[0] : undefined;
    const they = one ? `${one} is` : people ? 'they are' : 'it is', them = one ?? (people ? 'them' : 'it');
    // Alone, a fight lost is the end of the game, so "likely" is three in four, not three in five (a lone warrior told
    // she would likely beat the quarry's spiders died to them: the builder's descent of 8 November, M19-122).
    const grave = ours.length === 1 ? 0.75 : 0.6;
    // No match for you only where no fight played went badly and none left anyone poisoned or otherwise hurt past its
    // end: a great centipede told "no match" bit a thief from eight to four and poisoned her (Mission 20's sixth round,
    // J 46–47), its venom a save, round the armour the fights played had mostly kept it from.
    // Nor "should be won", alone, where a fight won had still left the one who fought it near the end: a great
    // centipede reckoned so took five of a lone thief's seven at its first bite and poisoned her (round 7, K 43).
    // Someone falls in a fight it would win: alone, at all (no one would get you up); with others beside you, in one
    // won fight in five or more, not once in two dozen (the second blind playtest, BL-08: every hob fight said "Ander
    // could fall", and every one was won unhurt).
    // And the one who plays falling in any fight played makes it a hard one too, said of them, and asked before it is
    // begun (OR-322): two fights in twelve with the robbers' captain at Holyking felled the warrior, and the company
    // was told only that Carlin could fall.
    // Nor is one lost one time in twenty-five or more ever "no match": the fights won had been read for who fell, and a
    // fight lost by one alone is that one's fall (talirawe's old wolf, a level 1 warrior's first fight underground:
    // lost 12 fights of 192 to its one leap, said to be easily won, and lost on the second press; OR-12444).
    // Nor one that would itself warn of somebody (Warned, OR-14025): it says who could go down, as it does of one that
    // downs somebody in one win of ten.
    const alone = ours.length === 1, risked = fight.odds < DangerSense.easy || (alone && !!fight.warned);
    const falls = fight.fallen > (ours.length === 1 ? 0 : DangerSense.falls) || fight.mortal;
    const danger: Danger = fight.odds < 0.25 ? 'deadly' : fight.odds < grave ? 'grave'
      : fight.odds < 0.9 || falls || (ours.length === 1 && fight.worst > 0.6) ? 'hard'
        : fight.hurt > 0.25 || fight.worst > 0.4 || fight.harmed || fight.fallen > 0 || !fight.sure || risked || fight.warned ? 'fair' : 'slight';
    // The most seasoned says it; of one who would fall, someone else does.
    const judge = [...ours].sort((a, b) => this.fails(a, fight, ours) - this.fails(b, fight, ours)
      || b.base.level - a.base.level || b.state.experience - a.state.experience)[0]!;
    // Alone, the one who could fall is you, and no one would get you up (a lone warrior took on hobs reckoned only
    // "someone could fall", and died).
    const frail = ours.length === 1 || fight.mortal || fight.frail === ours[0]!.id ? 'you' : ours.find(c => c.id === fight.frail)?.name;
    // Likely only at three in four or better: a company told it would likely beat Morrow won seven fights in ten, and
    // lost the one it fought (OR-10020); under that, the doubt is said.
    // And where the fights played to the most still sit across that line, likely only at its doubt's worse side.
    const likely = fight.odds >= DangerSense.likely && (fight.doubt ?? 1) >= DangerSense.likely;
    // A fight won with one of the company down in one in ten or more says who could go down, never only "not unhurt"
    // (impatient-presser v3-1, P54-P62, OR-10182: the barn rats "should be won, though not unhurt", and Wenna, at nine
    // of thirteen, was downed; once in two dozen is still not said, BL-08).
    const downed = danger === 'fair' && (fight.fallen >= DangerSense.downed || (!alone && !!fight.warned));
    const apt = !!fight.apt && !alone;
    const cost = fight.hurt > 0.25 || fight.worst > 0.4 || fight.harmed || fight.fallen > 0;
    const said = ReckonedWords.of({ they, them, it: one ?? (people ? 'they' : 'it'), who: frail ?? 'someone', alone,
      likely, apt, downed, risked, cost });
    // An easy win that rests on keeping the foe from fighting back says so: the company that does not, or cannot,
    // meets the foe as it is.
    const told = said[danger] + (fight.held && (danger === 'slight' || danger === 'fair')
      ? `, so long as you keep ${one ? 'them' : them} ${this.keeping[fight.held] ?? 'from fighting back'}` : '');
    const by = judge.id !== ours[0]!.id ? judge.name : undefined, on = ReckonedWords.grind(fight, them)
      + (DangerSense.grave.has(danger) ? '' : ReckonedWords.mends(fight, one ?? (people ? 'They' : 'It')));
    return { danger, text: Words.upper(by ? `${by} reckons ${told}.` : `${told}.`) + on,
      fallen: ReckonedWords.fallen(danger === 'deadly' ? ReckonedWords.beyond(alone) : told, by) + on,
    ...fight.mortal ? { mortal: true } : {}, odds: this.odds(danger, likely, grave),
    ...fight.blunted > 0.5 ? { long: true } : {},
    ...danger === 'hard' || downed ? { falls: frail ?? 'someone' } : {}, ...danger === 'hard' && apt ? { apt } : {},
    ...!alone && fight.never !== undefined ? { never: fight.never } : {} };
  }
  // The share of fights won a band's words claim (see Reckoning): each word's own line, as judge draws them.
  private static odds(danger: Danger, likely: boolean, grave: number): readonly [number, number] {
    const hard = likely ? [DangerSense.likely, 1] : [grave, DangerSense.likely];
    const odds = { deadly: [0, 0.25], grave: [0.25, grave], hard, fair: [0.9, 1], slight: [0.9, 1] };
    return odds[danger] as [number, number];
  }
  // The odds a reckoning's words claim (its own, else its band's at the widest).
  static stated(r: Reckoning, alone: boolean): readonly [number, number] {
    return r.odds ?? this.odds(r.danger, true, alone ? 0.75 : 0.6);
  }
  // The odds a fight is said to be likely won at, or better (OR-10020); a line a reckoning is played clear of
  // (ReckonSample.lines), so that the word does not turn on the dice.
  static readonly likely = ReckonSample.likely;
  // Whether one is the one who could fall, and so not the one who says it: the one who plays, in a fight that
  // could fell them, before any other who could (it is they who are named).
  private static fails(c: Creature, fight: Fight, ours: Creature[]): number {
    return fight.mortal && c.id === ours[0]!.id ? 2 : Number(c.id === fight.frail);
  }
}
