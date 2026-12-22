import type { WorldRule } from 'kyr-lang';

// A rule the host composes to keep that the company has come into a module's places (ModuleAssembly's present), said
// so where it is made and carried with it as it is installed.
export interface PresenceRule extends WorldRule { presence?: true }

// Which of a world's rules fire once as a game begins, before anyone acts (CampaignAssembly.begin, and a placement
// taken up late as it would have begun: CampaignTick.caughtUp; OR-7975). Not one that says something: it waits for
// the first watch, where it is heard and answered (OR-8030). Nor the latch the host composes for a module's endings,
// that the company has come into one of its places (ModuleAssembly's present): it comes into them in a watch, not by
// beginning in one, so a company set down on Sallowfield's east road that walks off at once is not Sallowfield's to
// end (test/long-ford).
export class BegunRules {
  static fires(rule: PresenceRule): boolean { return !rule.say && !rule.presence; }
  // Of a placement's rules and the shared ones caught up with it (CampaignTick.caughtUp), those that fire as it
  // begins: its own only where they do not ask the company to stand somewhere (before), as in its watches before.
  static caught(asked: readonly WorldRule[], own: readonly WorldRule[], before: readonly WorldRule[]): WorldRule[] {
    const mine = new Set(own), kept = new Set(before);
    return asked.filter(r => this.fires(r) && (!mine.has(r) || kept.has(r)));
  }
}
