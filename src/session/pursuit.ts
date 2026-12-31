import type { Campaign } from '../campaign/campaign';
import type { SetAside, Waited } from '../campaign/campaign-types';
import { AimsConcluded } from '../campaign/aims-concluded';
import { Undertakings } from '../presentation/undertakings';
import { AimAgain } from '../presentation/aim-again';
import { AimAside } from '../presentation/aim-aside';
import { AimLeading } from '../presentation/aim-lead';
import { Homecoming } from '../presentation/homecoming';
import { Knowing } from '../presentation/knowing';
import { ContestedOpening, Processes } from '../process';
import { RegionIds } from '../region-ids';
import { AimSuccession } from './aim-succession';

// The aim the company follows, as the player's own state changes it (OR-8709): chosen in the notes, carried on after a
// command into its next part or a job taken up, and gone back to once the command that set it aside has ended. Moved
// out of Undertakings (src/presentation), which reads the aims held and what they lead to and now writes nothing: the
// campaign's current state is the session's to change, never the page's. What an aim leads to is still read there.
export class Pursuit {
  // The player's choice in the notes; none, and nothing is followed.
  static follow(campaign: Campaign, id?: string) {
    // One of what the company asked after is an aim from now (Undertakings).
    const chosen = id ? Processes.choose(campaign, id) : undefined;
    if (chosen) { campaign.commitWorld(chosen); }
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
    if (id) { current.following = { id, chosen: true, ...aside }; } else { delete current.following; }
    this.errand(campaign);
  }
  // The troubles brought up unasked that the company goes out of the town without taking up are put off for the errand
  // it goes on (none, where it follows none); and as that errand ends, done, failed or given up, each may be brought up
  // once more, whatever is followed since (Processes.again, OR-14075). An aim led on to a further step of the same end
  // has not ended. Kept as a command ends, or as the player chooses.
  private static errand(campaign: Campaign) {
    const { current } = campaign.tickState, { following, resume } = current, here = Knowing.here(campaign);
    const going = [...resume?.aside ?? [], ...following?.aside ?? [], ...following ? [following.id] : []];
    const left = here && Homecoming.out(campaign, here) ? Processes.passedBy(campaign) : [];
    const off = { ...Object.fromEntries(left.map(f => [f, going.at(-1) ?? ''])), ...current.putOff };
    if (!Object.keys(off).length) { return; }
    const held = new Set(Undertakings.held(campaign).map(o => o.id)), open = going.filter(id => held.has(id));
    const now = Object.entries(off).map(([fact, aim]) => ({ fact,
      aim: [aim, AimsConcluded.onward(campaign, aim)].find(id => id && open.includes(id)) }));
    const on = now.flatMap(({ fact, aim }) => aim ? [[fact, aim]] : []);
    if (on.length) { current.putOff = Object.fromEntries(on); } else { delete current.putOff; }
    const world = Processes.again(campaign, now.filter(x => !x.aim).map(x => x.fact));
    if (world) { campaign.commitWorld(world); }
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
    // (The telling of a story at home, which arises as it is seen through, vies with no part of it: it is asked last,
    // AimSuccession.telling.)
    const arisen = held.filter(o => !was.has(o.id) && !RegionIds.tellingOf(o.id));
    const gone = before.filter(id => !now.has(id));
    const then = (campaign.module.objectives ?? []).filter(o => was.has(o.id));
    const followed = kept?.chosen && then.some(o => o.id === kept.id) ? kept.id : undefined;
    // What is followed is the player's to choose (OR-12955): asked of a woodwright what work there was, the page had
    // put a tally-stick before the crew the player was hiring, chosen by them, and nobody had agreed to anything. A job
    // asked for or taken on is said to be an aim (AimMet.given), and its row offers to follow it (HeldActs, raised).
    // Until then a job asked for was followed in place of the life's own errand (OR-7985).
    // A contested opening let go of (the mill's yard left behind, OR-9648): its drama had been followed unchosen
    // (Outmatched.contested) and kept the life's own errand out of the aims held, so every aim held before is gone, and
    // nothing chosen was followed past it: the yard had led nothing and said nothing. The origin's errand is the
    // company's again, followed on as the drama was.
    const own = !kept?.chosen && before.length > 0 && gone.length === before.length
      && !ContestedOpening.holds(campaign) && ContestedOpening.began(campaign)
      ? arisen.find(o => Undertakings.background(o)) : undefined;
    if (own) { current.following = { id: own.id, chosen: true }; return; }
    if (followed && gone.includes(followed)) {
      // What it goes on into, by the first way there is (AimSuccession).
      const aside = this.aside(kept ?? {}, a => now.has(a));
      const onto = this.onto(campaign, followed);
      const ended = { aim: followed, arisen, held, aside: !!aside.aside, ...onto ? { onto } : {} };
      const on = AimSuccession.of(campaign, ended);
      AimSuccession.witness?.(campaign, ended, on);
      // Followed on into its next part, as the player's own choice still; or else back to the aim they last set aside
      // for it, if it is held still (OR-179: the pans' cold boat fetched, the drove's sale Bran waited on, chosen
      // before it, had been left followed by nobody); nothing else is followed for them.
      // Gone back to once the command has ended, where it has a step then (see resume).
      // Never at an adventure's door, nor while the company is in it: come to where the town's word led, what was set
      // aside is not gone back to there, but for one of that adventure's own, and is kept until they are out of it
      // (within). Let go of at the door, a job at home was named on no page of thirty-nine, and followed by nobody
      // again (OR-13722).
      if (!on) {
        const within = AimSuccession.door(followed);
        delete current.following;
        if (aside.aside) { current.resume = { ...aside, ...within ? { within } : {} }; }
        return;
      }
      // One that asking gave them to do is chosen over what was set aside, as one pressed in the notes is (waiting).
      const passed = !!asked && arisen.includes(on.next) && Undertakings.agreed(campaign, [on.next]).has(on.next.id);
      current.following = { id: on.next.id, chosen: true,
        ...passed ? this.aside({ ...aside, waited: this.waiting(campaign, aside.waited) }, () => true) : aside };
    }
  }
  // Back to the aim last set aside, once the command that ended the one chosen over it has ended, where that aim has a
  // step now; one beyond the company where it stands is passed over (the first quarter hour's gold walks: the Hall's
  // seal, set aside at the landing for the oak because it was beyond the company there, had been taken up again at
  // once, and the walk led away from the Hall). Read from the world (AimAside.stands, OR-8712), never by building the
  // page; and never held aside for the company's own state (dark, someone down, weary), which is what to do first.
  // None of them open there and then, they are kept, and the first to have a step is gone back to while nothing is
  // followed: let go for good at the one moment they were asked of, a life's own errand had been lost (OR-11543).
  static resume(campaign: Campaign) { this.back(campaign); this.errand(campaign); }
  private static back(campaign: Campaign) {
    const current = campaign.tickState.current;
    if (!current.resume || current.following) { return; }
    const held = new Set(Undertakings.held(campaign).map(o => o.id));
    const { within } = current.resume, kept = this.aside(current.resume, a => held.has(a));
    const there = within !== undefined && RegionIds.inside(Knowing.here(campaign) ?? '') === within;
    const on = kept.aside?.findLast(a => (!there || Undertakings.story(a) === within)
      && this.open(campaign, a, kept.waited?.[a]));
    if (on) { current.following = { id: on, chosen: true, ...this.aside(kept, a => a !== on) }; }
    if (on || !kept.aside) { delete current.resume; } else { current.resume = { ...kept, ...there ? { within } : {} }; }
  }
  // Whether an aim, were it followed now, stands open to the company where it stands (Undertakings.as), and waits no
  // more on what it waited on when it was set aside.
  private static open(campaign: Campaign, id: string, waited?: Waited): boolean {
    const here = Knowing.here(campaign), as = Undertakings.as(campaign, id);
    return !here || (!AimAside.stands(as, AimLeading.stand(as, { place: { id: here } }))
      && !AimAgain.waits(campaign, id, waited));
  }
  // The aim one that ended was led on to, held for the same end, as the act's own record has it (AimsConcluded); or
  // one that came with a country drawn since that record was made (the road to the College over the march, and then
  // the way to its hall: OR-12577).
  private static onto(campaign: Campaign, aim: string): string | undefined {
    const by = (campaign.history.at(-1)?.consequences ?? [])
      .flatMap(c => c.kind === 'aim' && c.aim === aim && c.ended === 'led-on' ? [c.by] : [])[0];
    return by ?? AimsConcluded.onward(campaign, aim);
  }
}
