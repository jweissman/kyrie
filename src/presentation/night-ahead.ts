import type { Operator } from 'kyr-lang';
import { Acts, Processes } from '../process';
import { FictionalTime } from '../time';
import type { Answer } from './aim-answer';
import type { AimCase } from './aim-case';
import { AimWaits } from './aim-waits';
import { CompanyLodging } from './company-lodging';
import { Knowing } from './knowing';
import { KnownWays } from './known-ways';
import { TalkFocus } from './talk-focus';
import { Undertakings } from './undertakings';

type Campaign = AimCase['campaign'];
// What a sleep would go through of what the aim followed waits for, in watches: the hour that comes, and the waking.
// led: a bed is led to all the same, for somebody whose hurt will not wait.
export interface Slept { comes: number; wakes: number; led?: true }
// A night proposed, as the rule that sleeps it has it (services.kyr, care.kyr) and never by playing it out (OR-13924;
// DR-655: the owner, 30 December): when the company would wake, were it to go to a bed now, and what that would sleep
// through. A bed is slept in until seven the next morning from one in the afternoon on, and for eight hours in the
// forenoon; the page had reckoned eight at any hour, and at two in the afternoon led a weary company to a bed that goes
// past the ten o'clock it had just been told its aim waits for. Where a bed is let, and whether it can be paid for, is
// CompanyLodging's; the one way there, KnownWays'.
export class NightAhead {
  // Whether an act is a sleep: it mends those who lie down (the engine's recover, or rough in the open), and they rise
  // no longer weary.
  static is(action: Operator): boolean {
    return ['recover', 'rough'].includes(action.resolve?.name ?? '')
      && action.success.some(c => c.kind === 'retract' && c.call.name === 'weary');
  }
  // When the company would wake in the bed of a place, walking there now; an evening's work before it, where that is
  // what the bed is had for. None where no way it knows goes there.
  static woken(campaign: Campaign, place: string): number | undefined {
    const here = Knowing.here(campaign), way = here === place ? { minutes: 0 }
      : here && KnownWays.way(campaign, here, id => id === place, { able: true });
    if (!way) { return undefined; }
    const acts = Acts.at(campaign, place, new Set([...TalkFocus.lodging, 'sleep_own_room', 'work_keep']));
    const sleep = acts.find(a => this.is(a)), work = sleep ? undefined : acts[0];
    return this.wakes(campaign, way.minutes + (work ? Acts.takes(campaign, work) : 0), sleep);
  }
  // The watch at which a sleep begun so many minutes from now is over: a bed's, where none is let yet.
  private static wakes(campaign: Campaign, after: number, sleep?: Operator): number {
    const tick = FictionalTime.minutesPerTick;
    const lies = Math.floor(campaign.elapsed + ((campaign.minutes ?? 0) + after) / tick);
    return lies + (sleep ? Acts.takes(campaign, sleep, after) / tick : FictionalTime.untilMorning(lies));
  }
  // What of a night the page would lead to goes past the hour the aim followed waits for: the bed of a place next door
  // or here, or the nearest it knows of; and the rests to be had where it stands, each by its command. Never where
  // nothing will be done for the aim before the company has slept (AimWaits.of).
  static past(campaign: Campaign, rows: readonly { choice: { id: string }; action: Operator }[],
    bed: () => string | undefined): { bed?: Slept; rests: ReadonlyMap<string, Slept> } {
    // Whether anything comes within the day at all, before any bed is looked for: most aims wait for no hour.
    if (!this.through(campaign, campaign.elapsed + this.day) || AimWaits.of(campaign)?.sleep) {
      return { rests: new Map() };
    }
    const rests = new Map(rows.filter(r => this.is(r.action)).flatMap(r => {
      const slept = this.through(campaign, this.wakes(campaign, 0, r.action));
      return slept ? [[r.choice.id, slept] as const] : [];
    }));
    const place = bed() ?? this.nearest(campaign);
    const woken = place === undefined ? undefined : this.woken(campaign, place);
    const slept = woken === undefined ? undefined : this.through(campaign, woken);
    return { rests, ...slept ? { bed: slept } : {} };
  }
  // What of the aim followed a sleep that lasts until then would go past; none where it goes past nothing.
  private static through(campaign: Campaign, wakes: number): Slept | undefined {
    const def = Undertakings.followed(campaign), comes = def && Processes.of(campaign, def).waitsOn.through(wakes);
    return comes === undefined ? undefined : { comes, wakes };
  }
  private static readonly day = 24 * 60 / FictionalTime.minutesPerTick;
  private static nearest(campaign: Campaign): string | undefined {
    const here = Knowing.here(campaign), beds = new Set(CompanyLodging.beds(campaign));
    return !here || beds.has(here) ? here
      : KnownWays.way(campaign, here, id => beds.has(id), { able: true })?.legs.at(-1)?.to;
  }
  // What is said of it: beside the hour the aim waits for, that a sleep begun now would go past it, where one would
  // have been led to; and of a bed led to all the same, that it does.
  static told({ campaign, cands, at: { s: { past } } }: AimCase, answer: Answer): Answer {
    const on = 'again' in answer ? undefined : answer.continuance, def = Undertakings.followed(campaign);
    if (!past || !on?.said || !def) { return answer; }
    const woken = this.said(campaign, past), bed = past.led && on.kind !== 'frontier'
      && cands.find(c => c.choice === on.witness && (c.want === 'bed' || c.whys.includes('night')));
    const waits = on.kind === 'frontier' ? AimWaits.ahead(campaign, def) : undefined;
    const said = bed ? `${on.said} From a bed you would wake at ${woken}, too late for your aim.`
      : waits ? on.said.replace(waits, `${waits} Sleep now, and you would wake at ${woken}, too late for it.`) : on.said;
    return { ...answer, continuance: { ...on, said } };
  }
  // The hour of waking, as it is said: "7:00 a.m. tomorrow".
  private static said({ elapsed }: Pick<Campaign, 'elapsed'>, { wakes }: Slept): string {
    const [day, hour] = FictionalTime.at(wakes).split(', ');
    return day === FictionalTime.at(elapsed).split(', ')[0] ? hour! : `${hour} tomorrow`;
  }
}
