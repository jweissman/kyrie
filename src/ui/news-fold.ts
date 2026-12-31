import type { Act } from '../presentation/screen-types';
import { ChoiceIds } from '../presentation/choice-ids';

// Each distant telling by command, with whether its destination is already known.
type Lands = ReadonlyMap<string, boolean>;
interface Distant { act: Act; in: Act[]; reason: boolean; sole: boolean }
// What the company knows of what it is asked for (Knowing.news): the distant tellings; whether a topic is hearsay; and
// whether it is of a place that the company has been told of already by some other word.
interface Heard { lands?: Lands; hearsay?(topic: string): boolean; placed?(topic: string): boolean }

// Someone who has heard a good deal is asked once, for news (the owner, 15 November: "I shouldn't open a topic to
// find 30 rumors beneath it. Just sample one and have a 'Heard any news?' question"). Hearsay is the shared ask:
// one act for each thing a person could be asked after, and Mistshaw's innkeeper had fourteen. The many stand as
// one, which tells one of them sampled, and the next when that is heard. A person with only a few keeps them, as an
// authored adventure's asks are.
export class NewsFold {
  static readonly most = 3;
  // A local question can absorb a whole group of distant news. Keep the commands represented
  // by both groups so a client can recognise exactly which rows the question stands for.
  private static commands(acts: Act[]): string[] {
    return acts.flatMap(a => a.folds ?? a.command ?? []);
  }
  // What is told of the countries beyond this one (twenty and more at an inn) is one question too, "what news is
  // there?": the next of them not yet heard, in the order they are written, each heard known as a fact of the world
  // (knows(actor, the discovery), which takes its ask off the offer), so every client asks the same next one (MT-18:
  // the page's talk drawer had folded them by its own memory of what was asked, TalkFocus.beyond, and the engine's rows
  // and the page's menu had offered each by name).
  static readonly beyond = 'Ask what news there is of the lands beyond';
  // Folded wherever they stand among what is said to someone, under their Talk as at its top (int-mat5's CI: at
  // Brockminster the innkeeper's twenty-five were under his Talk, unfolded, and stood before every other question).
  // Give priority to a destination the company has heard of. Name it only when it is the sole such land.
  private static lands(acts: Act[], lands: Lands): Distant | undefined {
    const far = acts.filter(a => !a.children && a.command && lands.has(a.command));
    const reasons = far.filter(a => lands.get(a.command!)), next = reasons[0] ?? far[0];
    const sole = reasons.length === 1;
    let act = next;
    if (next && far.length >= 2) {
      act = { ...next, key: `${acts.length}:beyond`, label: sole ? next.label : this.beyond,
        folds: this.commands(far), alone: sole ? next.alone ?? next.label : this.beyond };
      acts.splice(0, acts.length, ...acts.filter(a => !far.includes(a)), act);
    }
    let found: Distant | undefined = act && { act, in: acts, reason: reasons.length > 0, sole };
    for (const a of acts) {
      if (a.children) {
        const child = this.lands(a.children, lands);
        found ??= child;
      }
    }
    return found;
  }
  // What someone has heard of far places is one question in all (CL-67: at the Stone Horn the word of this country and
  // the news of the lands beyond had stood as two, and the word as six where a client read the offer's rows): the word
  // of this country first, a thing sampled from it, then the lands beyond; but a land the company has reason to ask
  // about before either, in its own words.
  //
  // And what they have heard of a place that the company has been told of by name is asked for by what it is of, one
  // such at a time: told by an innkeeper of a door in the end of a glacier, and to shut it after it, a company had
  // no way to ask who lay behind it but for news, among whatever else was said that week (OR-14031).
  static of(targets: Map<string, Act[]>, names: { get(id: string): string | undefined }, heard: Heard = {}) {
    const { lands } = heard;
    for (const [who, acts] of targets) {
      const far = lands?.size ? this.lands(acts, lands) : undefined;
      const every = acts.filter(a => a.does === 'ask' && a.command && !a.children);
      const placed = every.find(a => a.binds?.topic && heard.placed?.(a.binds.topic));
      const all = every.filter(a => a !== placed);
      // Hearsay is asked for as news, however little of it someone has: its matter, by name, is what the company has
      // not yet heard of (the owner's playtest, 25 November: the first town's character "knows too much", asking a
      // priest at once about "the silk from the sink at a cave in the hillside west of Oakhythe").
      const asks = all.length >= this.most || (all.length && far) ? all : all.filter(a =>
        a.binds?.topic && heard.hearsay?.(a.binds.topic));
      if (!asks.length) { continue; }
      const reason = far?.reason, own = far?.sole;
      const pick = reason ? far.act : asks.length
        ? asks[[...who].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % asks.length]! : far!.act;
      const label = own ? far.act.label : `Ask ${(names.get(who) ?? who).split(', ')[0]} for news`;
      if (far) { far.in.splice(far.in.indexOf(far.act), 1); }
      const kept = acts.filter(a => !asks.includes(a));
      // Whatever they have heard promises nothing of its own, so it bears no colour: everyone in the first town has
      // some each day (AdventureHearsay), and their rows had all been blue for a question on their second page.
      const { teaches, ...told } = pick;
      const taught = reason && teaches ? { teaches } : {};
      targets.set(who, [...kept, { ...told, ...taught, key: ChoiceIds.key(kept, label), label,
        folds: this.commands(far ? [...asks, far.act] : asks), ...reason ? {} : { news: true },
        alone: own ? far.act.alone ?? label : label, about: 'They tell you what they have heard lately.' }]);
    }
  }
}
