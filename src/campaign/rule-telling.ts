import type { World, WorldRule } from 'kyr-lang';

// What the company was told, as the campaign keeps it (CampaignState): which it heard, which are holding still, and the
// watch it is.
export interface RuleTold { elapsed: number; told?: string[]; standing?: Record<string, number> }
// What a rule that fires says to the company, and whether it says anything: the words of its first telling and of those
// after, and the silence of one that has nothing new to say.
export class RuleTelling {
  // What a rule says the first time the company hears it (of each it fires for), and after that its words again, where
  // it has them: a nightly show is told in full once (Wapshott's Circus friction 26, WPC-26). Which it has heard is
  // kept with the game, and saved with it.
  // One with lines in turn after its again (`then`) is kept as heard each time, and says the next (QTC-A35).
  static of(current: RuleTold, rule: WorldRule, instance: string): string {
    if (!rule.again) { current.standing = this.stand(current, instance); return rule.say!; }
    const heard = current.told?.filter(t => t === instance).length ?? 0;
    if (heard && !rule.then) { return rule.again; }
    (current.told ??= []).push(instance);
    const turns = [rule.again, ...rule.then ?? []];
    return heard ? turns[(heard - 1) % turns.length]! : rule.say!;
  }
  // Whether it was told already and has gone on holding since, watch by watch, changing nothing as it fires: its words
  // were news when its condition came to hold, and are none while it holds (OR-11504). A forged word found "in the
  // morning" had been found again at every watch of the day after, and a feast's doors opened at every blow of a fight
  // in its hall. Told again where it has let go and come to hold once more; one that changes something is news each
  // time (a tide that takes more of you); and one with words for again says those.
  static holds(current: RuleTold, rule: WorldRule, instance: string, { prior, next }: Record<'prior' | 'next', World>) {
    const { standing, elapsed } = current, last = standing?.[instance];
    if (rule.again || !standing || last === undefined) { return false; }
    if (last < elapsed - 1 || (next !== prior && next.changes(prior).length)) { return false; }
    standing[instance] = elapsed;
    return true;
  }
  // Those holding still as this one is told: whatever last fired before the watch before has let go.
  private static stand(at: RuleTold, instance: string): Record<string, number> {
    const still = Object.entries(at.standing ?? {}).filter(([, last]) => last >= at.elapsed - 1);
    return { ...Object.fromEntries(still), [instance]: at.elapsed };
  }
}
