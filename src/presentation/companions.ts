import type { CampaignView } from '../campaign-view';
import { CompanySenses } from './company-senses';
import { FullReading } from './full-reading';
import { PresenterNode } from './presenter-graph';
import { ModuleWriter, type Operator, type Predicate, type World } from 'kyr-lang';

// Who could join the company (the owner, 11 November: companionship its own facet, grounded in a real recruitment,
// never in mere friendliness): someone willing to come now, or someone with something to be asked of them whose
// answer makes them willing (the inn's traveller, "Ask whether she would come along"). Read from what the world would
// do, never from a name or a role.
export class Companions {
  private static readonly making = new WeakMap<object, Operator[]>();
  // Only those the company could pay to join it (CompanySenses.affordable; OR-8851: on pufopude a would-be companion
  // had been marked as one who might join, and no row asked them, the company short of their price). And no one, while
  // it is as many as it can be (OR-10900): on owner10 the gold had gone to and fro between the aim and a man at the inn
  // who would have come, and whom a company of four could not ask.
  static possible(campaign: CampaignView): Set<string> {
    const actor = campaign.playerActor, world = campaign.world;
    if (!actor || FullReading.full(campaign) || !world.relates('willing')) { return new Set(); }
    return this.seen.of(world, actor);
  }
  // Those who would come, but for more than the company has.
  static dear(campaign: CampaignView): string[] {
    const actor = campaign.playerActor, world = campaign.world;
    if (!actor || !world.relates('willing')) { return []; }
    const ours = new Set(world.related('travelsWith').map(r => r.args[0]!));
    return world.related('willing').filter(r => r.args[1] === actor).map(r => r.args[0]!)
      .filter(w => !ours.has(w) && !CompanySenses.affordable(world, actor, w) && world.test(ModuleWriter.call('able', w)));
  }
  // An unrelated turn leaves the answer alone. A changed price, purse, roster or condition of asking can change it.
  private static readonly seen = new PresenterNode<string, Set<string>>('companions', {
    read: Companions.read,
  });
  private static read(world: World, actor: string): Set<string> {
    const ours = new Set(world.related('travelsWith').map(r => r.args[0]!));
    // The willing at a price the company can pay; one whose answer is still to be asked, whatever their price now,
    // for the answer sets the terms.
    const willing = world.related('willing').filter(r => r.args[1] === actor).map(r => r.args[0]!)
      .filter(w => CompanySenses.affordable(world, actor, w));
    const asked = Companions.speakers(world).filter(o => Companions.askable(world, o, actor)).map(o => o.speaker!);
    return new Set([...willing, ...asked].filter(w => !ours.has(w) && world.test(ModuleWriter.call('able', w))));
  }
  // Whether such a topic could be asked now, were the company where they are: its author's condition, and not said
  // already (the aspect-truth spec, 19 November: a traveller whose asking was barred, "when false", had lit the way
  // to her as someone who might join, and nothing there could be done to have her).
  private static askable(world: World, o: Operator, actor: string): boolean {
    const site = world.one('at', o.speaker!);
    return !!site && world.test(this.apart(o.requires), { actor, site });
  }
  // The same condition made once for each condition, so that the world's readings of a condition, each kept by the
  // condition itself (QueryModes), are kept for it: made afresh at each frame, each was worked out again.
  private static apart(p: Predicate): Predicate {
    let made = this.parted.get(p);
    if (!made) { made = this.there(p); this.parted.set(p, made); }
    return made;
  }
  private static readonly parted = new WeakMap<Predicate, Predicate>();
  // A topic's condition, the company's being there aside (at(actor, site), or the place named: at(actor, granary)).
  private static there(p: Predicate): Predicate {
    if (p.kind === 'call') {
      return p.name === 'at' && p.args[0] === 'actor' ? { kind: 'boolean', value: true } : p;
    }
    if (p.kind === 'not') { return { kind: 'not', value: this.there(p.value) }; }
    return p.kind === 'and' || p.kind === 'or' ? { ...p, left: this.there(p.left), right: this.there(p.right) } : p;
  }
  // An act toward someone that brings them into the company outright (Resolve enlist(them, actor): the oubliette's
  // rope thrown at Wenna's feet, Aled cut loose), with no asking between: they could join as surely as one willing.
  static enlists(o: Pick<Operator, 'resolve' | 'speaker'>): boolean {
    return o.resolve?.name === 'enlist' && o.resolve.args[0] === o.speaker;
  }
  // Those with a topic whose answer makes them willing (Assert willing(them, …)), by the module's own actions.
  private static speakers(world: World): Operator[] {
    const module = world.module, kept = this.making.get(module);
    if (kept) { return kept; }
    const made = module.actions.filter(o => o.speaker && ((o.topic && o.success.some(c => c.kind === 'assert'
      && c.call.name === 'willing' && c.call.args[0] === o.speaker)) || this.enlists(o)));
    this.making.set(module, made);
    return made;
  }
}
