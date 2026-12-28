import type { CampaignEvent } from '../record';
import type { WorldDelta } from 'kyr-lang';
import { Checks, type Check } from '../rules/checks';
import { FictionalTime } from '../time/fictional-time';

// Tries that did not come off, and when each is worth another (OR-13212). One fresh try is led as the company stands
// (OR-241: "or a fresh try"); failed twice, the try is spent, for led on it went round (the gold-follower had levered
// the lettered flag four hours over, its words "It was not made to be lifted": test/porthalen-hall). It had been spent
// for good, unless somebody joined or a level came: at the Dowager's iron an even throw lost twice was never led
// again, nor Dair Sourlow told that his milk was bitter, and both lives left their stories there. Spent, it is worth
// another once something it turned on has changed: the company has slept or a day has turned, or its chance is better
// than it was (another hand, a tool, what it must beat eased: whatever the check is made of, asked of the check
// itself). One that cannot come off as things stand is worth none, however long is slept on it.
//
// times: how many times running it has failed as things stood. rested: the nights slept and the days turned, then.
// chance: its chance then, none where nothing was checked. grown: how often the company had grown (CompanyRecall).
export interface Try { times: number; rested: number; grown: number; chance?: number }
// An act worth no other try as things stand, by its id, and its row's own words.
export interface Spent { act: string; label: string }
type Standing = Pick<Try, 'rested' | 'grown'>;
export class Tries {
  // A try failed: the next as things stood when it last failed, or the first since they changed. rests: whether the try
  // itself turned the day, which changes nothing it turned on: one that takes days would be led for good.
  static failed(was: Try | undefined, event: CampaignEvent, { rested, grown }: Standing, rests: number): Try {
    const check = event.combat.find((e): e is Check => e.type === 'check'), chance = check && Checks.had(check);
    const same = was?.rested === rested && was.grown === grown && (chance ?? 0) <= (was.chance ?? 0);
    return { rested: rested + rests, grown, times: same ? was.times + 1 : 1,
      ...chance === undefined ? {} : { chance } };
  }
  // Whether it is worth another, its chance now as given (none: nothing is checked).
  static open(t: Try, at: Standing, chance: number | undefined): boolean {
    if (chance === 0) { return false; }
    return t.times < 2 || at.rested > t.rested || at.grown > t.grown
      || (chance !== undefined && t.chance !== undefined && chance > t.chance);
  }
  // How many nights a command slept and days it turned: one whichever it did, since a night slept turns the day.
  static rests(delta: WorldDelta, from: number, event: CampaignEvent): number {
    return delta.changes.some(c => c.name === 'lastSlept') || FictionalTime.day(event.elapsed) > FictionalTime.day(from)
      ? 1 : 0;
  }
}
