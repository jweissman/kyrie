import { type Call, DeclaredReads, type Observation, type Operator, ModuleLine, ModuleWriter,
  Transitions } from 'kyr-lang';
import { Crossing } from '../campaign/crossing';
import { Nearby } from '../campaign/nearby';
import type { CampaignView } from '../campaign-view';
import { ProcessMemo } from './process-memo';
import { ProcessNeeds } from './process-needs';
import type { ProcessSource } from './process-view';

// Who keeps a place against the company, and what answers them (OR-10487): the bands standing able there, those that
// have warned it off, and whether some act of the author's names one of these, whose asking the company knows enough
// for. Whether one is beyond the company, and what is said of it, is the player's (Guarded).
type At = Pick<ProcessSource, 'world' | 'module' | 'playerActor'>;
export class Keepers {
  // Whoever has warned the company off, standing able at a place. warning is the inhabitants' relation: a world without
  // them has no keepers (DeclaredReads.optional).
  static at({ world: w }: At, place: string): string[] {
    const there = Nearby.standing(w, place);
    return [...new Set(DeclaredReads.optional(w, 'warning').map(r => r.args[0]!))]
      .filter(g => there.has(g) && w.one('at', g) === place && w.test(ModuleWriter.call('able', g)));
  }
  // Whoever holds a way against those come to it from a place (barsFrom: a level's gate).
  static barring({ world: w }: At, place: string): string[] {
    return DeclaredReads.optional(w, 'barsFrom').filter(r => r.args[1] === place).map(r => r.args[0]!);
  }
  // Whoever holds a way from one place to another.
  static across({ world: w }: At, here: string, to: string): string | undefined {
    return DeclaredReads.optional(w, 'guards').find(r => w.test(ModuleWriter.call('connects', r.args[1]!, here, to))
      && w.test(ModuleWriter.call('able', r.args[0]!)))?.args[0];
  }
  // Whether the company, where it stands, could go by whoever holds the way to a place, by craft and no fight.
  static passed(campaign: Pick<CampaignView, 'offered'>, to: string): boolean {
    return campaign.offered().some(o => o.schema === 'slip_past' && Crossing.whither(o) === to);
  }
  // The bands standing able at a place, none of the company's own, nor peaceable: where each is asked only of those
  // standing there (Nearby.standing; every band of the world had been asked after for every place weighed, some 440
  // questions a still turn of the golden walk: OR-8596). Nor one the company does not see there (its author's Seen
  // when): it does nothing to them, and is no word of the page's. The bailiff's men stand on a village's green unseen
  // until she is challenged, and a commoner with a friend down was told for fifteen pages that they held the way to its
  // priest, across the green she had hired him on (OR-14039).
  static bands(campaign: Pick<CampaignView, 'world' | 'playerActor' | 'readout'>, place: string): string[] {
    const w = campaign.world, ours = new Set([campaign.playerActor, ...campaign.readout.partyIds]);
    const { inhabitants } = campaign.readout;
    const here = [...Nearby.standing(w, place)].filter(g => Object.hasOwn(inhabitants, g) && !ours.has(g)
      && w.one('at', g) === place && w.test(ModuleWriter.call('able', g)) && !this.peaceable(w, [g])
      && this.seen(campaign, g));
    // In the order the world keeps its bands.
    return here.length < 2 ? here : Object.keys(inhabitants).filter(g => here.includes(g));
  }
  // The same of those that have sent the company back: from a room it was warned out of, or a fight it ran from.
  static turning(campaign: Pick<CampaignView, 'world' | 'playerActor' | 'readout'>, place: string): string[] {
    const { world: w, playerActor: who } = campaign;
    return who && w.relates('sentBack')
      ? this.bands(campaign, place).filter(g => w.test(ModuleWriter.call('sentBack', who, g))) : [];
  }
  // Whether any band has, anywhere: none has, most often.
  static turned({ world: w }: Pick<CampaignView, 'world'>): boolean {
    return w.relates('sentBack') && w.related('sentBack').length > 0;
  }
  private static seen({ world: w, playerActor }: Pick<CampaignView, 'world' | 'playerActor'>, who: string): boolean {
    return !playerActor || !w.relates('sees') || w.test(ModuleWriter.call('sees', playerActor, who));
  }
  private static peaceable(w: At['world'], who: Call['args']): boolean {
    return w.relates('peaceable') && w.test(ModuleWriter.call('peaceable', ...who));
  }
  // Those of them that fall on whoever comes with no warning first (inhabitants.kyr's temper_falls_on: a savage one).
  static unwarning(campaign: Pick<CampaignView, 'world' | 'playerActor' | 'readout'>, place: string): string[] {
    const w = campaign.world;
    return !w.relates('temperament') ? [] : this.bands(campaign, place)
      .filter(g => w.test(ModuleWriter.call('temperament', g, 'temper_savage')));
  }
  // Whether what a line tells is there for as long as some band is, which lets nobody be (the husks in a web, spoor at
  // the mouth of a way): it warns of them, whatever sense its author declared, by its condition and never by its words.
  static warns({ world: w }: Pick<CampaignView, 'world'>, { when }: Pick<Observation, 'when'>): boolean {
    return ProcessNeeds.conjuncts(when)
      .some(p => p.kind === 'call' && p.name === 'able' && w.test(p) && !this.peaceable(w, p.args));
  }
  // Whether an act of the author's names one, in what it asks or does (as Engaged knows an act that answers a threat),
  // and the company knows what that act asks it to know: the keeper of the vault's rite of the door, read in the book
  // of the dead, is no answer to one who has not read it (it had made the keeper answered for every company, and the
  // way back in to it the aim's again: the gold walk to and fro between the vault and the undercroft).
  static answered(campaign: At & Pick<CampaignView, 'schemaList'>, keeper: string): boolean {
    const party = campaign.playerActor ?? 'party';
    return this.acts(campaign, keeper).some(o => this.asked(o.requires)
      .every(f => campaign.world.test(ModuleWriter.call('knows', party, f))));
  }
  // The acts that name one, found once for a module and a keeper: every act of the world had been gone through for each
  // keeper of each room weighed, a fourteenth of a led life's whole time (the profile of 26 December).
  private static acts(campaign: At & Pick<CampaignView, 'schemaList'>, keeper: string): readonly Operator[] {
    const { module, schemaList } = campaign;
    const kept = ProcessMemo.of(module, 'answering', () => new WeakMap<readonly Operator[],
      Map<string, readonly Operator[]>>());
    const by = kept.get(schemaList) ?? new Map<string, readonly Operator[]>();
    kept.set(schemaList, by);
    const had = by.get(keeper);
    if (had) { return had; }
    const named = this.naming(campaign);
    const acts = [...schemaList, ...module.actions].filter(o => this.names(named, o).has(keeper));
    by.set(keeper, acts);
    return acts;
  }
  // Every name in what an act asks and does, gathered once for each act (every act of the world had been gone through
  // again for every keeper asked of, each glance), and carried on to a module joined from another, whose acts are the
  // same ones and the join's own.
  private static naming({ module }: At): WeakMap<Operator, ReadonlySet<string>> {
    const part = 'naming';
    return ProcessMemo.of(module, part, () => ModuleLine.nearest(module, m =>
      ProcessMemo.had<WeakMap<Operator, ReadonlySet<string>>>(m, part))?.was ?? new WeakMap());
  }
  // Of what is said to somebody, only who it is said to and what it does: one who asks after a beast, or is told that
  // it lives, does nothing about it (OR-12161: a lone warrior was led to a tower a wyvern keeps with no word of it,
  // since whoever sent the company there would hear that it was left alive).
  private static names(kept: WeakMap<Operator, ReadonlySet<string>>, o: Operator): ReadonlySet<string> {
    let names = kept.get(o);
    if (!names) {
      names = new Set(this.strings([Transitions.speaker(o) ?? o.requires, o.success, o.failure]));
      kept.set(o, names);
    }
    return names;
  }
  private static strings(p: unknown): string[] {
    if (typeof p === 'string') { return [p]; }
    return p && typeof p === 'object' ? Object.values(p).flatMap(v => this.strings(v)) : [];
  }
  // The facts a condition asks to be known, by name (not what it asks not to be known).
  private static asked(p: unknown): string[] {
    if (!p || typeof p !== 'object' || (p as { kind?: string }).kind === 'not') { return []; }
    const n = p as { kind?: string; name?: string; args?: string[] };
    const own = n.kind === 'call' && n.name === 'knows' && n.args?.[1] && !n.args[1].startsWith('?') ? [n.args[1]] : [];
    return [...own, ...Object.values(p).flatMap(v => this.asked(v))];
  }
}
