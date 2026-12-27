import { EntityIndex, type Objective } from 'kyr-lang';
import type { Campaign } from '../campaign/campaign';
import type { SetAside, Waited } from '../campaign/campaign-types';
import { Undertakings } from '../presentation/undertakings';
import { AimAgain } from '../presentation/aim-again';
import { AimAside } from '../presentation/aim-aside';
import { AimLeading } from '../presentation/aim-lead';
import { Knowing } from '../presentation/knowing';
import { CompanyRecall } from '../presentation/company-recall';
import { ContestedOpening, Processes } from '../process';
import { RegionIds } from '../region-ids';

// The aim the company follows, as the player's own state changes it (OR-8709): chosen in the notes, carried on after a
// command into its next part or a job taken up, and gone back to once the command that set it aside has ended. Moved
// out of Undertakings (src/presentation), which reads the aims held and what they lead to and now writes nothing: the
// campaign's current state is the session's to change, never the page's. What an aim leads to is still read there.
export class Pursuit {
  // The player's choice in the notes; none, and nothing is followed.
  static follow(campaign: Campaign, id?: string) {
    const current = campaign.tickState.current;
    if (id && !Undertakings.held(campaign).some(o => o.id === id)) { throw new Error(`No aim ${id} is held`); }
    // One chosen over another still held sets that one aside, to come back to (OR-179), with what it waits on where it
    // waits on more than the company is (AimAgain); those still to be gone back to stay so.
    const was = current.following, kept = was ?? current.resume;
    const held = new Set(Undertakings.held(campaign).map(o => o.id));
    const left = was?.chosen && was.id !== id && held.has(was.id) ? was.id : undefined;
    const on = left && id ? AimAgain.waited(campaign) : undefined;
    const aside = this.aside({ aside: [...kept?.aside ?? [], ...left ? [left] : []],
      waited: { ...this.waiting(campaign, kept?.waited), ...on ? { [left!]: on } : {} } }, a => a !== id);
    delete current.resume;
    if (!id) { delete current.following; return; }
    current.following = { id, chosen: true, ...aside };
  }
  // What each set aside waited on, but for one that waits on it no longer. That is offered first of all (AimAgain); and
  // passed over for another by the player's own press, in the notes or by asking for a job, it waits its turn (resume):
  // three of them in a taproom, each job s4's warrior took from the board had been led past, in gold, for the workings
  // he had set aside (OR-11789).
  private static waiting(campaign: Campaign, waited: Record<string, Waited> = {}): Record<string, Waited> {
    return Object.fromEntries(Object.entries(waited).filter(([id, was]) => AimAgain.waits(campaign, id, was)));
  }
  // Of the aims set aside, those there are still to go back to, with what each waited on; nothing, where there is none.
  private static aside({ aside = [], waited = {} }: SetAside, still: (id: string) => boolean): SetAside {
    const ids = aside.filter(still);
    const on = Object.entries(waited).filter(([id]) => ids.includes(id));
    return { ...ids.length ? { aside: ids } : {}, ...on.length ? { waited: Object.fromEntries(on) } : {} };
  }
  // asked: the question put to someone (a topic) the command was, by its id, where it was one.
  static after(campaign: Campaign, before: string[], asked?: string) {
    const current = campaign.tickState.current, kept = current.following, held = Undertakings.held(campaign);
    const was = new Set(before), now = new Set(held.map(o => o.id));
    const arisen = held.filter(o => !was.has(o.id)), gone = before.filter(id => !now.has(id));
    const then = (campaign.module.objectives ?? []).filter(o => was.has(o.id));
    const followed = kept?.chosen && then.some(o => o.id === kept.id) ? kept.id : undefined;
    // A job asked for is taken up and followed in place of the company's own errand, which is set aside to be gone back
    // to once the job is done (OR-7985): the one aim that arose of a question put to someone, where the question is
    // that job's own asking (by their ids, as part reads a job's parts: …_job_ask, …_job_aim), while what is followed
    // is the errand the life itself sets (its standing's or its origin's: Earn your living, Bran's sale), which waits
    // in the background of every job. Edith, following "Earn your living", took the corn-store's rats from Holgar, and
    // every step of the job was "another aim", the gold leading back to the salt-house. Never a rumour a question let
    // fall (Gesk at the windlass had told of the road-wood's writing, and the gold had gone off the sea-gate: CL-33),
    // whatever its id, where the aim is held for knowing a thing alone (OR-12768: a storekeeper asked of the old halls
    // had told of a stone in them, and the gold went off the wager, which nobody had chosen);
    // nor over a story's aim the player follows (a lead, an opening's drama: the monk following Captain Morrow, asked
    // for work at Finnan's, had gone round between the stair and the stones), which the Follow rows turn from.
    // A contested opening let go of (the mill's yard left behind, OR-9648): its drama had been followed unchosen
    // (Outmatched.contested) and kept the life's own errand out of the aims held, so every aim held before is gone, and
    // nothing chosen was followed past it: the yard had led nothing and said nothing. The origin's errand is the
    // company's again, followed on as the drama was.
    const own = !kept?.chosen && before.length > 0 && gone.length === before.length
      && !ContestedOpening.holds(campaign) && ContestedOpening.began(campaign)
      ? arisen.find(o => Undertakings.background(o)) : undefined;
    if (own) { current.following = { id: own.id, chosen: true }; return; }
    const taken = arisen.length === 1 && !Processes.heard(campaign, arisen, campaign.playerActor ?? 'party').length;
    const job = asked && taken && Undertakings.part(arisen[0]!.id, asked) ? arisen[0] : undefined;
    const errand = followed && then.find(o => o.id === followed);
    if (job && errand && !gone.includes(errand.id) && Undertakings.background(errand)) {
      Pursuit.follow(campaign, job.id);
      return;
    }
    if (followed && gone.includes(followed)) {
      // Or the one aim of the same story that arose with its going: the feverwort given, keeping the cups (the owner, 9
      // November: the errand's next part had been one aim among the town's, and the page had led off to the rats).
      // Or, among several that arose, the one that is the same job's next part, by its id alone (the rats' cellar
      // cleared, the nest down their run, beside the old ways onward: the owner's play of 11 November had fallen back
      // from the rats, chosen, to the errand, and no way was gold).
      const part = arisen.filter(o => Undertakings.part(o.id, followed));
      // Or, where the same command gave rise to aims of other stories as well, the company's own errand of its story
      // alone: the brothers' letter given, the errand's next part had arisen with the woods' own aim to go down, and
      // nothing was followed on, so that no way out of the shrine was gold (OR-2036, the Atlas census).
      const story = Undertakings.story(followed);
      const same = arisen.filter(o => Undertakings.errand(campaign, o) && Undertakings.story(o.id) === story);
      const lone = arisen.length === 1 && (Undertakings.errand(campaign, arisen[0]!)
        || Undertakings.story(arisen[0]!.id) === story) ? arisen[0] : same.length === 1 ? same[0] : undefined;
      // Or, led by the town's word to an adventure and come to its way in, the adventure's own first aim (OR-8125): the
      // journey was toward it, and an aim set aside before had been gone back to at its door.
      // Or the one aim that what it taught opened (OR-10865: the sister's pin found, and what she went down for told by
      // it, the aim to bring that up lay unfollowed among the town's, and the gold stopped for ten presses).
      // Or, where it has none that leads, the road in's, to the first of its people (FirstFolk, OR-11209); and from
      // them, the adventure's own that waited meanwhile.
      const on = RegionIds.onward(followed), led = RegionIds.leadTo(followed) ?? on;
      const come = led && (arisen.find(o => RegionIds.onward(o.id) === led)
        ?? (on ? held : arisen).find(o => Undertakings.story(o.id) === led));
      // Not in the town whose word to an adventure is held: which of the two is the player's to choose, and the page
      // offers the word first (Undertakings.rank). Her errand done at the shrine, a mage of four hit points had been
      // sent on so for the bane the writing told of, back down the barrow, and died there (OR-8125).
      const aside = this.aside(kept ?? {}, a => now.has(a));
      const next = this.ledOn(campaign, followed, held) ?? (part.length === 1 ? part[0] : (come || lone)
        ?? (this.told(campaign, now) ? undefined : Undertakings.opened(campaign, followed, arisen)))
        ?? (aside.aside ? undefined : this.meanwhile(campaign, story, held));
      // Followed on into its next part, as the player's own choice still; or else back to the aim they last set aside
      // for it, if it is held still (OR-179: the pans' cold boat fetched, the drove's sale Bran waited on, chosen
      // before it, had been left followed by nobody); nothing else is followed for them.
      // Gone back to once the command has ended, where it has a step then (see resume).
      // (Never at an adventure's door: come to where the town's word led, what was set aside is not gone back to.)
      if (!next) { delete current.following; if (aside.aside && !led) { current.resume = aside; } return; }
      const passed = !!asked && Undertakings.part(next.id, asked);
      current.following = { id: next.id, chosen: true,
        ...passed ? this.aside({ ...aside, waited: this.waiting(campaign, aside.waited) }, () => true) : aside };
    }
  }
  // The aim the one followed was led on to, held for the same end, as the act's own record has it (AimsConcluded).
  private static ledOn(campaign: Campaign, followed: string, held: readonly Objective[]): Objective | undefined {
    const by = (campaign.history.at(-1)?.consequences ?? [])
      .flatMap(c => c.kind === 'aim' && c.aim === followed && c.ended === 'led-on' ? [c.by] : [])[0];
    return by === undefined ? undefined : held.find(o => o.id === by);
  }
  // A story's next part past the edge of the hex, told of and not held before the map is had (Processes.past,
  // OR-11254): the one other aim of it still held, meanwhile. The sea-gate wound shut and the reeve to be told over the
  // edge, the company goes on after whoever sawed the pawl's pin; nothing had been followed, with the story half done.
  private static meanwhile(campaign: Campaign, story: string, held: readonly Objective[]): Objective | undefined {
    const [other, ...more] = this.of(story, held);
    return other && !more.length && this.of(story, Processes.past(campaign)).length ? other : undefined;
  }
  private static of(story: string, aims: readonly Objective[]): Objective[] {
    return aims.filter(o => Undertakings.story(o.id) === story);
  }
  // Whether the town's word to an adventure is held (held: the aims held, by id), and the company in a town, where
  // whoever knows more of it is to be asked.
  private static told(campaign: Campaign, held: ReadonlySet<string>): boolean {
    const here = Knowing.here(campaign), { byId } = EntityIndex.of(campaign.module.entities);
    return !!here && !!CompanyRecall.town(byId, here) && [...held].some(id => !!RegionIds.leadTo(id));
  }
  // Back to the aim last set aside, once the command that ended the one chosen over it has ended, where that aim has a
  // step now; one beyond the company where it stands is passed over (the first quarter hour's gold walks: the Hall's
  // seal, set aside at the landing for the oak because it was beyond the company there, had been taken up again at
  // once, and the walk led away from the Hall). Read from the world (AimAside.stands, OR-8712), never by building the
  // page; and never held aside for the company's own state (dark, someone down, weary), which is what to do first.
  // None of them open there and then, they are kept, and the first to have a step is gone back to while nothing is
  // followed: let go for good at the one moment they were asked of, a life's own errand had been lost (OR-11543).
  static resume(campaign: Campaign) {
    const current = campaign.tickState.current;
    if (!current.resume || current.following) { return; }
    const held = new Set(Undertakings.held(campaign).map(o => o.id));
    const kept = this.aside(current.resume, a => held.has(a));
    const on = kept.aside?.findLast(a => this.open(campaign, a, kept.waited?.[a]));
    if (on) { current.following = { id: on, chosen: true, ...this.aside(kept, a => a !== on) }; }
    if (on || !kept.aside) { delete current.resume; } else { current.resume = kept; }
  }
  // Whether an aim, were it followed now, stands open to the company where it stands (Undertakings.as), and waits no
  // more on what it waited on when it was set aside.
  private static open(campaign: Campaign, id: string, waited?: Waited): boolean {
    const here = Knowing.here(campaign), as = Undertakings.as(campaign, id);
    return !here || (!AimAside.stands(as, AimLeading.stand(as, { place: { id: here } }))
      && !AimAgain.waits(campaign, id, waited));
  }
}
