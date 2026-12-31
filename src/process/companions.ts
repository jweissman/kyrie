import type { CampaignView } from '../campaign-view';
import { Membership } from '../campaign/membership';
import { ModuleWriter, type Operator, type Predicate, type World } from 'kyr-lang';
import { ProcessMemo } from './process-memo';

type From = Pick<CampaignView, 'module' | 'world' | 'playerActor' | 'partyIds'>;
// Somebody who might be asked, and when they could be, wherever the company stands.
interface Asked { readonly who: string; readonly when: Predicate }
// Those who could join the company as it is, and those who would come but for more than it has.
interface Among { readonly possible: ReadonlySet<string>; readonly dear: readonly string[] }

// Who could join the company (the owner, 11 November: companionship its own facet, grounded in a real recruitment,
// never in mere friendliness): someone willing to come now, or someone with something to be asked of them whose
// answer makes them willing (the inn's traveller, "Ask whether she would come along"). Read from what the world would
// do, never from a name or a role.
export class Companions {
  // Only those the company could pay to join it (affordable; OR-8851: on pufopude a would-be companion
  // had been marked as one who might join, and no row asked them, the company short of their price). And no one, while
  // it is as many as it can be (OR-10900): on owner10 the gold had gone to and fro between the aim and a man at the inn
  // who would have come, and whom a company of four could not ask.
  // An unrelated turn leaves the answer alone. A changed price, purse, roster or condition of asking can change it.
  static possible(campaign: From): ReadonlySet<string> { return this.among(campaign).possible; }
  // Those of them the page marks (the companion's icon, on a way and on whoever would come): for one alone. Once
  // somebody has joined, the icon at every door of an inn says only that people are there, and whoever is wanted for
  // an aim is led to by the aim (Recourses).
  static marked(campaign: From): ReadonlySet<string> {
    return campaign.partyIds.length > 1 ? new Set() : this.possible(campaign);
  }
  // Whether it is as many as it can be, and none could join it whoever would.
  static full({ partyIds }: Pick<From, 'partyIds'>): boolean { return partyIds.length >= Membership.most; }
  static among(campaign: From): Among {
    const actor = campaign.playerActor, { world, partyIds } = campaign;
    if (!actor || this.full({ partyIds }) || !world.relates('willing')) {
      return { possible: new Set(), dear: [] };
    }
    return ProcessMemo.carried(campaign, `companions|${actor}`, () => this.read(world, actor));
  }
  // What one asks for joining, where anybody does.
  static hire(world: World, who: string): number {
    return world.relates('willing') && world.measures('hire') ? world.number(ModuleWriter.call('hire', who)) : 0;
  }
  static purse(world: World, actor: string): number {
    return world.measures('quantity') ? world.number(ModuleWriter.call('quantity', actor, 'gold')) : 0;
  }
  // Whether the company could pay one who would join it for their hire.
  private static affordable(world: World, actor: string, who: string): boolean {
    return !world.measures('hire') || this.hire(world, who) <= this.purse(world, actor);
  }
  private static read(world: World, actor: string): Among {
    const ours = new Set(world.related('travelsWith').map(r => r.args[0]!));
    // The willing at a price the company can pay, or more; one whose answer is still to be asked, whatever their price
    // now, for the answer sets the terms.
    const { willing = [], dear = [] } = Object.groupBy(world.related('willing').filter(r => r.args[1] === actor)
      .map(r => r.args[0]!), w => this.affordable(world, actor, w) ? 'willing' : 'dear');
    const asked = this.asked(world).filter(a => this.askable(world, a, actor)).map(a => a.who);
    // Nor one the company has itself let go: they would come again, and it is for the player to think of it. Parted
    // with at a churchyard, one had been the gold's next step there (OR-13997).
    const gone = new Set(world.relates('dismissed') ? world.relatedTo('dismissed', actor).map(r => r.args[0]!) : []);
    const [possible, more] = [[...willing, ...asked], dear]
      .map(all => all.filter(w => !ours.has(w) && !gone.has(w) && world.test(ModuleWriter.call('able', w))));
    return { possible: new Set(possible), dear: more! };
  }
  // Whether such a topic could be asked now, were the company where they are: its author's condition, and not said
  // already (the aspect-truth spec, 19 November: a traveller whose asking was barred, "when false", had lit the way
  // to her as someone who might join, and nothing there could be done to have her).
  private static askable(world: World, { who, when }: Asked, actor: string): boolean {
    const site = world.one('at', who);
    return !!site && world.test(when, { actor, site });
  }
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
  // Whether what is said to somebody makes them willing to join (Assert willing(them, …)).
  static persuades(o: Pick<Operator, 'success' | 'speaker'>): boolean {
    return !!o.speaker && (o.success ?? []).some(c => c.kind === 'assert' && c.call?.name === 'willing'
      && c.call.args[0] === o.speaker);
  }
  // Those with a topic whose answer makes them willing, by the module's own actions, each condition made once for the
  // module, so that the world's readings of it, each kept by the condition itself (QueryModes), are kept for it: made
  // afresh at each frame, each was worked out again.
  private static asked({ module }: World): readonly Asked[] {
    return ProcessMemo.of(module, 'who might be asked to join', () => module.actions
      .filter(o => o.speaker && ((o.topic && this.persuades(o)) || this.enlists(o)))
      .map(o => ({ who: o.speaker!, when: this.there(o.requires) })));
  }
}
