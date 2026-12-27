import { PresentationResources } from '../ports/presentation-resources';
import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../record';
import { type Call, type Objective, type Predicate, World, EntityIndex, ModuleWriter,
  ObservationText } from 'kyr-lang';
import { Undertakings } from './undertakings';
import type { Screen } from './screen-types';
import { Companions } from './companions';
import { DangerSense } from './danger-sense';
import { CompanyRecall } from './company-recall';
import { Strangers } from './strangers';
import { CompanySenses } from './company-senses';
import { PlayerView } from './player-view';
import { CharacterSheets } from './character-sheet';
import { AimLeading } from './aim-lead';
import { Knowing } from './knowing'; import { KnownWays } from './known-ways'; import { SiteOutsides } from './site-outsides';
import { SiteRest } from './site-rest';
import { PlayerRevision } from './player-revision';
import { Processes } from '../process';

// A fight an aim leads to that is beyond the company, as the company itself reckons it (DangerSense: grave or
// deadly), for a company going alone (OR-64, the owner, 17 November: "way too easy for a starting mage to die …
// the initial quest-giver could hint 'you need to get some friends'"). Its giver says so as it is given, pointing to
// someone who could go with the company, where they are.
// Someone to take along, and where they are; before: they stand by where one alone would go in; easier: for a fight the
// company would likely win as it stands, which would go better with them; paid: they come for coin.
export interface Help { who: string; at: string; before?: true; easier?: true; paid?: true }
export class Outmatched {
  static readonly beyond = new Set(['grave', 'deadly']);
  // The first band the aim names, or that stands where it names, which the company reckons beyond it; none for a
  // company that is more than one already.
  static band(campaign: CampaignView, o: Objective): string | undefined {
    // Beyond it or not, by as few fights as settle it (DangerSense.beyond: OR-145 (b)); or one that could fell the one
    // who goes alone, whose lead is then someone to take along, never the attack (OR-412).
    return this.bands(campaign, o).find(id => DangerSense.beyond(campaign, id)
      || !!DangerSense.there(campaign, id)?.mortal);
  }
  // The same, of a fight beyond them alone and not of one they would likely win and could fall in.
  static over(campaign: CampaignView, o: Objective): string | undefined {
    return this.bands(campaign, o).find(id => DangerSense.beyond(campaign, id));
  }
  // The bands an aim names, or that stand where it names, that could be beyond a company going alone.
  private static bands(campaign: CampaignView, o: Objective, alone = true): string[] {
    const w = campaign.world, actor = campaign.playerActor;
    if (!actor || (alone && !this.alone(campaign))) { return []; }
    const byId = EntityIndex.of(campaign.module.entities).byId, named = [...Processes.of(campaign, o).about];
    return [...new Set(named.flatMap(id => byId.get(id)?.space ? w.related('at').filter(r => r.args[1] === id)
      .map(r => r.args[0]!) : [id]).filter(id => id !== actor && byId.get(id)?.type === 'group'
      && w.test(ModuleWriter.call('able', id))
      && !w.test(ModuleWriter.call('letsBe', id, actor))))];
  }
  // Whether the one who plays goes alone: no one of the company, nor travelling with it, besides.
  static alone(campaign: CampaignView): boolean {
    const w = campaign.world;
    return campaign.readout.partyIds.length <= 1 && !(w.relates('travelsWith') && w.related('travelsWith').length);
  }
  // Whether a band the aim names, or that stands where it names, is beyond the company as it stands, allies and all
  // (a contested opening's lead: contested).
  static outmatches(campaign: CampaignView, o: Objective): boolean {
    return this.bands(campaign, o, false).some(id => DangerSense.beyond(campaign, id));
  }
  // Which of a contested opening's aims leads (its drama is followed without being taken up): the first it holds, but
  // one whose fight the company reckons beyond it (grave or deadly) where a later aim it holds is not (the mill's yard,
  // Morrow beyond a thief and a mage with Wenna and Aled beside them: the gold had led nowhere there, and the ford road
  // out was the walk-out OR-8022 gated; the wheel-slot, at its cost, leads instead). Reckoned only where the opening
  // holds more than one aim at once, which its author wrote to be the choice.
  static contested(campaign: CampaignView, held: Objective[]): Objective | undefined {
    return held.length < 2 ? held[0] : held.find(o => !this.outmatches(campaign, o)) ?? held[0];
  }
  // The bands of the aims an act offered here would give (an act asserting what the aim holds by), whose warning the
  // giver says as it is given: reckoned ahead while the player reads (DangerAhead, OR-145 (b)), so that the act reads
  // its verdict kept. A guess at what is worth reckoning, never at what is said: the verdict is the same either way.
  static ahead(campaign: CampaignView): string[] {
    const asserted = new Set(PlayerRevision.of(campaign).offered.flatMap(a => (a.success ?? [])
      .flatMap(c => c.kind === 'assert' ? [World.format(c.call)] : [])));
    const held = new Set(Undertakings.held(campaign).map(o => o.id));
    return [...new Set((campaign.module.objectives ?? []).filter(o => !held.has(o.id)
      && Outmatched.calls(o.when).some(c => asserted.has(c))).flatMap(o => this.bands(campaign, o)))];
  }
  private static calls(p: Predicate): string[] {
    const q = p as { kind: string; left?: Predicate; right?: Predicate; value?: Predicate };
    return q.kind === 'call' ? [World.format(q as Call)] : [q.left, q.right, q.value].flatMap(x => x ? this.calls(x) : []);
  }
  // Whoever would go along, and where, while the aim followed leads into a fight the company reckons beyond it alone:
  // the place then leads with the help as it leads with the aim (OR-64; see Affordances' help).
  static reading(campaign: CampaignView, screen: Screen): { help?: Help } {
    return screen.aims?.some(a => a.followed) ? this.needed(campaign, screen.place.id) : {};
  }
  // The same of the aim followed from where the company stands, read from the world alone (AimAside.stands).
  static needed(campaign: CampaignView, here: string): { help?: Help } {
    const o = Undertakings.followed(campaign), band = o && (this.band(campaign, o) ?? this.culmination(campaign, o));
    const help = o && (band || this.spent(campaign, here)) ? this.helper(campaign) : o && this.beside(campaign, here);
    return help ? { help: band && !DangerSense.beyond(campaign, band) ? { ...help, easier: true } : help } : {};
  }
  // Or whoever stands here and would go along, where one alone stands at the way into a site not yet been in, which
  // the aim goes into: asked before, and not after. Four led lives of sixteen had gone down past the one waiting at the
  // stair, met wolves at the adit's mouth, come straight back up and asked (OR-11319). At the way in, or in a house an
  // hour from it at most: said in a taproom, of a town across the country, it held the setting out up; and let be in
  // the town below the stones, it was said at the stones, and the gold went straight back down for them (OR-12449).
  static beside(campaign: CampaignView, here: string): Help | undefined {
    if (!this.alone(campaign)) { return undefined; }
    const lead = AimLeading.at(campaign, { place: { id: here } }), next = lead?.next[0];
    const site = next && lead.source === 'toward' ? KnownWays.site(campaign, next) : undefined;
    if (!site || SiteRest.goneInto({ campaign }, site) || !this.near(campaign, here, next!, site)) { return undefined; }
    const help = this.helper(campaign);
    return help?.at === here ? { ...help, before: true } : undefined;
  }
  private static near(campaign: CampaignView, here: string, next: string, site: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const way = KnownWays.way(campaign, here, id => id === next || SiteOutsides.siteOf(byId, id) === site,
      { able: true });
    return !!way && way.minutes <= 60;
  }
  // Or the fight the aim builds toward, beyond the company as it stands, however many it is: the core of a situation
  // its author declared, open still, of which the aim is a step (its installation's), a band whom the company has not
  // yet met (OR-7728: the oubliette's chain, flint to yard, had led past Wenna and the bound miller, the help its yard
  // needed, to a captain lowered to a commoner so that one alone could beat him). Recruiting is then the step, as the
  // help is for a band the aim names.
  // Only of an aim that goes into that fight, naming the band or where it stands (OR-9180: on s0, under the aim to
  // take the gear back, the gold had led first to Aled cut loose, the aim shown and the act led at odds; the chain's
  // own aim for him, o_miller, says it when it is his turn).
  static culmination(campaign: CampaignView, o: Objective): string | undefined {
    const cores = Processes.of(campaign, o).openIncidents.filter(i => i.core).flatMap(i => i.of);
    const facing = new Set(cores.length ? this.bands(campaign, o, false) : []);
    return cores.find(id => id !== campaign.playerActor && facing.has(id)
      && !this.settled.has(DangerSense.there(campaign, id)?.danger ?? 'slight'));
  }
  // A culminating fight the company as it stands would settle: help is sought, where there is help to be had, until
  // the company reckons the fight no match for it (the owner's design: allies are knots tied against the last fight;
  // on pufopude, Wenna beside the life, the yard had read fair, and Aled was left bound).
  private static readonly settled = new Set(['slight']);
  // Or, one alone, where nothing more of the site the aim goes into, or stands in, is open to them as they stand, every
  // way on past what they reckon beyond them (SiteRest.spent: "more hands, or more seasoning, first"): the hands are
  // the help (OR-7363: at the cisterns' doorway, the gate-hall's band beyond a lone warrior, the need had been said
  // for eleven acts with nothing gold, Alma waiting at the stair behind). Taken out once for going round with the
  // stair while the vent was read apart (OR-7353), and back since one fact opens the vent from either side.
  private static spent(campaign: CampaignView, here: string): boolean {
    if (campaign.readout.partyIds.length > 1) { return false; }
    const lead = AimLeading.at(campaign, { place: { id: here } }), next = lead?.next[0];
    if (!lead || !next || !['toward', 'deeper', 'here'].includes(lead.source)) { return false; }
    const site = SiteOutsides.siteOf(EntityIndex.of(campaign.module.entities).byId, next);
    return !!site && SiteRest.goneInto({ campaign }, site) && !SiteRest.first({ campaign }, here, site);
  }
  // Why the help leads, and whom to ask: before one goes in alone (before: beside), for a fight beyond them, or one
  // that would go better for it: never that a fight is beyond them whose own row says they would likely win it.
  static need(campaign: CampaignView, { who, before, easier }: Help): string {
    const alone = this.alone(campaign), why = before ? 'Before you go in alone,'
      : easier ? `Your aim's fight would go better with ${alone ? 'someone' : 'one more'} beside you:`
      : `Your aim's fight is beyond ${alone ? 'you alone' : 'the company as it is'}:`;
    return `${why} ${this.asked(campaign, who)}`;
  }
  // Who to take along, and where, said as a need ("ask Arlen, at the taproom of the Laughing Flame, to go with you"):
  // where the company knows them to be (OR-881); by no name, where they were only heard in the dark (Strangers).
  static asked(campaign: CampaignView, who: string): string {
    const at = CompanyRecall.where(campaign, who);
    return `ask ${this.called(campaign, who)}${at ? `, at ${CompanySenses.label(campaign, at)},` : ''} to go with you.`;
  }
  static called(campaign: CampaignView, who: string): string {
    const name = CompanySenses.label(campaign, who);
    return Strangers.unmet({ campaign }, { id: who, name }) ? 'whoever you heard' : name;
  }
  // Someone who could go with the company: of those who could join it, the first.
  static help(campaign: CampaignView): string | undefined { return [...Companions.possible(campaign)][0]; }
  // And where: of those who could join it, the first the company knows where to find (where it last saw them). The
  // world's truth of where they stood had been read, and the way led to someone never met (OR-881).
  // Nor one whose hire the company cannot pay (OR-2430: a commoner mage outmatched in the barrow had been led to
  // Lambert at the stair, willing at a fee she had not got, and from the stair the help was not led, nothing having
  // changed, and the page led nothing at all).
  // Whoever stands here first, then whoever it has met, then one it was only told of (Knowing.toldAt): on kite's
  // market-place, Ide Godsell beside her, a cleric had been sent to the inn for one a rumour had named (OR-11544).
  static helper(campaign: CampaignView): Help | undefined {
    const purse = PlayerView.observe(campaign).resources?.find(r => r.id === 'gold')?.amount ?? 0;
    const here = Knowing.here(campaign), met = CompanyRecall.of(campaign), ranked: Help[][] = [[], [], []];
    for (const who of Companions.possible(campaign)) {
      const at = CompanyRecall.where(campaign, who), hire = at ? CharacterSheets.hire(campaign, who) : 0;
      if (!at || hire > purse) { continue; }
      ranked[at === here ? 0 : met.sawAt(who) ? 1 : 2]!.push({ who, at, ...hire > 0 ? { paid: true as const } : {} });
    }
    return ranked.flat()[0];
  }
  // What the one who gave an aim says of it, where its fight is beyond the company: by those aims just taken.
  static warning(campaign: CampaignView, event: CampaignEvent, taken: { id: string }[]): string | undefined {
    const giver = campaign.operator(event.action)?.speaker, ids = new Set(taken.map(t => t.id));
    const given = (campaign.module.objectives ?? []).filter(o => ids.has(o.id));
    const w = campaign.world, bands = giver ? given.flatMap(o => this.band(campaign, o) ?? []) : [];
    // Nobody warns the company of their own people, nor of themselves (Morrow, asked for his price at the grate, had
    // said "Not on your own" of the fight with Kell, whom he had set on it).
    if (!giver || !bands.some(b => b !== giver && !w.test(ModuleWriter.call('allied', giver, b)))) { return undefined; }
    const helper = this.helper(campaign);
    const voice = PresentationResources.voice<{ help: string; here: string; alone: string }>('outmatched');
    // Someone where the company stands is pointed to, never placed (Finnan, in her own house, had said "Thea at
    // Finnan's house is looking for work").
    const here = helper && helper.at === CompanyRecall.where(campaign, giver);
    const said = here && voice?.here ? voice.here
      : helper ? voice?.help ?? 'Ask {helper}, at {where}, to go with you.'
      : voice?.alone ?? 'The fight may be beyond you alone.';
    return said.replace('{giver}', ObservationText.label(w, giver))
      .replace('{helper}', helper ? ObservationText.label(w, helper.who) : '')
      .replace('{where}', helper ? ObservationText.label(w, helper.at) : '');
  }
}
