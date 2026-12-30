import { EntityIndex, type Objective } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { CompanyRecall } from '../presentation/company-recall';
import { Knowing } from '../presentation/knowing';
import { Undertakings } from '../presentation/undertakings';
import { Processes } from '../process';
import { RegionIds } from '../region-ids';

// An aim followed that a command ended: the aims that arose with its going, those held now, whether one set aside
// before it waits to be gone back to, and the aim it was led on to, held for the same end, where there is one.
export interface AimGone { aim: string; arisen: readonly Objective[]; held: readonly Objective[]; aside: boolean;
  onto?: string }
// The ways one aim goes on into another, in the order they are asked.
export type SucceededBy = 'end' | 'after' | 'door' | 'lone' | 'errand' | 'taught' | 'meanwhile'
  | 'telling';
export interface Successor { by: SucceededBy; next: Objective }

// What an aim followed goes on into once it has ended, and by which way (OR-12937). Pursuit follows the first there is;
// `kyrie inspect --why process` asks for every one. No name is a way: two aims named alike but for their last word had
// been one job's two parts, so that an author who renamed a stage changed what was followed and nothing told them; and
// where the name had been the only tie, the author says now which step is next (Objective … after).
export class AimSuccession {
  // Told of each aim ended and what was chosen after it, by whoever is asking why (WhyAim); nobody, in play.
  static witness?: ((campaign: CampaignView, gone: AimGone, chosen: Successor | undefined) => void) | undefined;
  static readonly order: readonly SucceededBy[] = ['end', 'after', 'door', 'lone', 'errand', 'taught', 'meanwhile',
    'telling'];
  // The first that there is.
  static of(campaign: CampaignView, gone: AimGone): Successor | undefined {
    for (const by of this.order) {
      const next = this.by[by](campaign, gone);
      if (next) { return { by, next }; }
    }
    return undefined;
  }
  // Every one that there is, in their order: the second is what it would go on into, were the first not so.
  static all(campaign: CampaignView, gone: AimGone): Successor[] {
    return this.order.flatMap(by => {
      const next = this.by[by](campaign, gone);
      return next ? [{ by, next }] : [];
    });
  }
  // The adventure an aim leads to the way into, by the town's word or the road's.
  static door(aim: string): string | undefined { return RegionIds.leadTo(aim) ?? RegionIds.onward(aim); }
  private static readonly by: Record<SucceededBy, (c: CampaignView, gone: AimGone) => Objective | undefined> = {
    end: AimSuccession.sameEnd, after: AimSuccession.nextStep, door: AimSuccession.pastDoor, lone: AimSuccession.alone,
    errand: AimSuccession.ownErrand, taught: AimSuccession.opened, meanwhile: AimSuccession.waiting,
    telling: AimSuccession.telling };
  // The aim the one followed was led on to, held for the same end (Pursuit.onto).
  private static sameEnd(this: void, _: CampaignView, { onto, held }: AimGone): Objective | undefined {
    return onto === undefined ? undefined : held.find(o => o.id === onto);
  }
  // The aim its author says is the next step of it (Objective … after), where that is held: the word grown up with
  // heard, the wand asked for, beside the telling of it, which arose with the same answer (Bounds). Held already or
  // not: his takings fetched for a herbalist out of a toll-house, a warrior had his rats there still to smoke out, and
  // was led by nothing for forty pages, the page's one row to a place two days off (OR-13140). One held already gives
  // way to an aim the player set aside, which is gone back to. A step that is not held is passed over for the one after
  // it: nobody asked the company to smoke a ruin out, and its treasure is still to be fetched for whoever offered.
  private static nextStep(this: void, campaign: CampaignView, gone: AimGone): Objective | undefined {
    const { aim, arisen, held, aside } = gone, steps = (campaign.module.objectives ?? []).filter(o => o.after);
    for (let from = [aim]; from.length; from = steps.filter(o => from.includes(o.after!)).map(o => o.id)) {
      const next = (aside ? arisen : held).find(o => o.after && from.includes(o.after));
      if (next) { return next; }
    }
    return undefined;
  }
  // Led by the town's word to an adventure and come to its way in, the adventure's own first aim (OR-8125): the
  // journey was toward it, and an aim set aside before had been gone back to at its door. Or, where it has none that
  // leads, the road in's, to the first of its people (FirstFolk, OR-11209); and from them, the adventure's own that
  // waited meanwhile.
  private static pastDoor(this: void, _: CampaignView, { aim, arisen, held }: AimGone): Objective | undefined {
    const led = AimSuccession.door(aim);
    return led === undefined ? undefined : arisen.find(o => RegionIds.onward(o.id) === led)
      ?? (RegionIds.onward(aim) ? held : arisen).find(o => Undertakings.story(o.id) === led);
  }
  // The one aim that arose with its going, of the same story or the company's own errand: the feverwort given,
  // keeping the cups (the owner, 9 November: the errand's next part had been one aim among the town's, and the page
  // had led off to the rats).
  private static alone(this: void, campaign: CampaignView, { aim, arisen }: AimGone): Objective | undefined {
    const [one, ...more] = arisen;
    return one && !more.length && (Undertakings.errand(campaign, one)
      || Undertakings.story(one.id) === Undertakings.story(aim)) ? one : undefined;
  }
  // Where the same command gave rise to aims of other stories as well, the company's own errand of its story alone: the
  // brothers' letter given, the errand's next part had arisen with the woods' own aim to go down, and nothing was
  // followed on, so that no way out of the shrine was gold (OR-2036, the Atlas census).
  private static ownErrand(this: void, campaign: CampaignView, { aim, arisen }: AimGone): Objective | undefined {
    const same = arisen.filter(o => Undertakings.errand(campaign, o)
      && Undertakings.story(o.id) === Undertakings.story(aim));
    return same.length === 1 ? same[0] : undefined;
  }
  // The one aim that what it taught opened (OR-10865: the sister's pin found, and what she went down for told by it,
  // the aim to bring that up lay unfollowed among the town's, and the gold stopped for ten presses). Not in the town
  // whose word to an adventure is held: which of the two is the player's to choose, and the page offers the word first
  // (Undertakings.rank). Her errand done at the shrine, a mage of four hit points had been sent on so for the bane the
  // writing told of, back down the barrow, and died there (OR-8125). Where what it taught is itself the way to an
  // adventure, it is the word's own aim, and is gone on with, in the town's own wood as anywhere (OR-13724).
  private static opened(this: void, campaign: CampaignView, { aim, arisen, held }: AimGone): Objective | undefined {
    const next = Undertakings.opened(campaign, aim, arisen);
    return next && (RegionIds.leadTo(next.id) || !AimSuccession.told(campaign, held)) ? next : undefined;
  }
  // A story's next part past the edge of the hex, told of and not held before the map is had (Processes.past,
  // OR-11254): the one other aim of it still held, meanwhile, where none set aside waits. The sea-gate wound shut and
  // the reeve to be told over the edge, the company goes on after whoever sawed the pawl's pin; nothing had been
  // followed, with the story half done.
  private static waiting(this: void, campaign: CampaignView, { aim, held, aside }: AimGone): Objective | undefined {
    if (aside) { return undefined; }
    const story = Undertakings.story(aim), [other, ...more] = AimSuccession.within(story, held);
    return other && !more.length && AimSuccession.within(story, Processes.past(campaign)).length ? other : undefined;
  }
  // Last, with nothing more of the story to do, the telling of it where the company lives (RegionBorders.back,
  // OR-13244), before what was set aside for it: no life led through a story had been led home to say so.
  private static telling(this: void, _: CampaignView, { aim, held }: AimGone): Objective | undefined {
    return held.find(o => RegionIds.tellingOf(o.id) === Undertakings.story(aim));
  }
  private static within(story: string, aims: readonly Objective[]): Objective[] {
    return aims.filter(o => Undertakings.story(o.id) === story);
  }
  // Whether the town's word to an adventure is held, and the company in a town, where whoever knows more of it is to be
  // asked.
  private static told(campaign: CampaignView, held: readonly Objective[]): boolean {
    const here = Knowing.here(campaign), { byId } = EntityIndex.of(campaign.module.entities);
    return !!here && !!CompanyRecall.town(byId, here) && held.some(o => !!RegionIds.leadTo(o.id));
  }
}
