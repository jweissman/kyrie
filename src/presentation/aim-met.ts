import type { CampaignEvent } from '../record';
import type { ActionFeedback } from './action-feedback';
import type { ExchangeLine } from './narrator';
import type { PlayerSnapshot } from './player-view';
import { FictionalTime } from '../time';
import { AimSaid } from './aim-said';
import { ToldConsequences } from './told-consequences';

type Followed = 'met' | 'turned' | 'past' | 'waits' | 'over';
// The aim followed, met by the act just done: said to be met, and what the company follows now in its place, said
// with it (OR-10865). The sister's pin taken up had said "She went down for the heart of the vein", and the page went
// on with no aim, no gold and no word of either (impatient-presser-v3-4, P113).
export class AimMet {
  // Met where the act's own record has it so (AimsConcluded, OR-11280): an aim that lapsed, whatever else was seen
  // through beside it, or was let go of, is not said to be met; and one led on to the next aim for the same end is said
  // by that next alone (OR-12076).
  // events: the act, and the journey's legs it ended (ToldConsequences.units).
  static of(before: PlayerSnapshot, after: PlayerSnapshot, events: () => readonly CampaignEvent[]):
    Pick<ActionFeedback, Followed> {
    const was = before.followed, now = after.objectives ?? [];
    // Held still and another followed in its place, that is said: an errand taken had put the lamp under the stones
    // before the dead man's map, and no line said so (OR-12608).
    const kept = now.some(o => o.id === was);
    if (!was || (kept && (!after.followed || after.followed === was))) { return {}; }
    const ended = kept ? undefined : events().flatMap(e => ToldConsequences.all(e))
      .flatMap(c => c.kind === 'aim' && c.aim === was ? [c.ended] : [])[0];
    // None after the story's own end: the Warm Wall's drove goes down in the morning, and there is no morning to play
    // (OR-12045).
    const next = after.running === false ? undefined : now.find(o => o.id === after.followed)?.text;
    // Led on to the same undertaking's next part, nothing of it is met: "Your aim is met: now lay the dead carter to
    // rest", of a company come to his cart to lay him to rest (OR-12954).
    const mine = before.objectives?.find(o => o.id === was)?.text;
    if (next && mine && AimSaid.title(mine) === AimSaid.title(next)) { return {}; }
    // In a clause or two: the whole of it is the Book's, and the party's aside's.
    const on = next && AimSaid.told(FictionalTime.prose(next));
    // One that ended by nothing the record can name, and none followed after it, is said to be over all the same: the
    // page had dropped it without a word (OR-13015).
    const over = !kept && !ended && !on && after.running !== false;
    // Which it was is said with it: "Your aim is over." had left the player to remember it.
    const which = mine ? AimSaid.title(FictionalTime.prose(mine)) : '';
    if (ended === 'met') { return { met: on ? { on, ...which ? { which } : {} } : {} }; }
    return { ...ended === 'lapsed' ? { past: which } : {}, ...ended === 'put-off' ? { waits: which } : {}, ...on ? { turned: { on } } : {}, ...over ? { over: which } : {} };
  }
  // What a word with somebody gave the company to do, another aim followed or none: said to be an aim, for its own
  // words had been a promise made and no more ("Say you will kill it for him", the careful reader's P79, OR-12955). A
  // thing only heard of is told in the notes.
  static given(after: PlayerSnapshot, taken: ReadonlySet<string>): Pick<ActionFeedback, 'given'> {
    const given = (after.objectives ?? []).filter(o => taken.has(o.id) && o.id !== after.followed)
      .map(o => AimSaid.told(FictionalTime.prose(o.text)));
    return given.length ? { given } : {};
  }
  // One that a story put another in place of is not said to be met, and what is followed now is said all the same: a
  // ladder found behind the wheel had turned "the cut wall goes up to the sky" into a spider to be got past, and the
  // page went on with another aim and no word of it (OR-11664).
  // Met and led on, where the next bids something done, with the one that was met named ("Your aim to hang the lamp
  // over Randal's door is met. Now look for your sister Edith in the founder's vault."). The two had been two sentences
  // that each began "Your aim", on eighteen pages of four first hours; and then one ("Your aim is met: now look for
  // your sister Edith …"), which the wanderer of batch 67's plays and the judge read as Edith found (OR-14218).
  // One that lapsed is said to have, before what is followed now: the chance is gone, and nothing was won. One put off
  // waits for what is followed now: the wall the crypt goes on by had been "past doing" for the silver taken up beside
  // it, and stood among the company's aims thirty pages on (returner-v3-3, P49 and P82; OR-13478).
  static lines({ given, warned, ...on }: Pick<ActionFeedback, Followed | 'given' | 'warned'>): ExchangeLine[] {
    return [...this.followed(on), ...(given ?? []).map(aim => ({ text: `An aim to take up: ${aim}`, kind: 'change' as const })),
      ...warned ? [{ ...warned, kind: 'speech' as const }] : []];
  }
  private static named(aim: string): string {
    return !aim ? '.' : `: ${AimSaid.doing(aim) ? this.led(aim) : aim}.`;
  }
  private static which(aim = ''): string { return AimSaid.doing(aim) ? `to ${this.led(aim)} ` : ''; }
  private static led(aim: string): string { return `${aim.charAt(0).toLowerCase()}${aim.slice(1)}`; }
  private static followed({ met, turned, past, waits, over }: Pick<ActionFeedback, Followed>):
    ExchangeLine[] {
    if (over !== undefined) { return [{ text: `Your aim is over${this.named(over)}`, kind: 'change' }]; }
    const now = met?.on ?? turned?.on;
    const gone = past !== undefined ? `Your aim is past doing${this.named(past)}`
      : waits !== undefined ? `Your aim waits${this.named(waits)}` : undefined;
    if (gone) { return [{ text: `${gone}${now ? ` Your aim now: ${now}` : ''}`, kind: 'change' }]; }
    const text = !now ? met && 'Your aim is met.' : !met ? `Your aim now: ${now}`
      : AimSaid.doing(now) ? `Your aim ${this.which(met.which)}is met. Now ${this.led(now)}`
        : `Your aim is met. Your aim now: ${now}`;
    return text ? [{ text, kind: 'change' }] : [];
  }
}
