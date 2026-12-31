import { CompanyRecall } from './company-recall';
import type { GlancePage } from './glance-page';
import type { Promoted } from './glance-types';
import { Knowing } from './knowing';
import { PlayerFrame } from './player-frame';

// The whole words of what each act is led for, as the world names the choice ("Ask Ebba about a lesson", where her
// talk's row says "Ask about a lesson"): the engine's to say, so that every client calls a talk led for it by what it
// does (TB-01, Doable.called), not the runner by the world's names and the page by its own (MT-18). And whether whoever
// it is a talk with has been spoken with, and has yet to put a question of their own (Promoted.puts): what the company
// chose to ask was answered first, and spoken with again they put theirs; led for the company's next question every
// time, they never had (OR-14094).
export class LedWords {
  static with({ campaign }: Pick<GlancePage, 'campaign'>, acts: Promoted[]): Promoted[] {
    if (!acts.some(a => a.for || a.inside?.length)) { return acts; }
    const names = PlayerFrame.of(campaign).names;
    return acts.map(a => {
      const led = [a.for, ...(a.inside ?? []).map(i => i.command)].filter((c): c is string => !!c && names.has(c));
      return led.length ? { ...a, words: Object.fromEntries(led.map(c => [c, names.get(c)!])),
        ...this.puts(campaign, a.subject) ? { puts: true as const } : {} } : a;
    });
  }
  private static puts(campaign: GlancePage['campaign'], who?: string): boolean {
    return !!who && CompanyRecall.of(campaign).talkedTo(who) && Knowing.greeted(campaign, who);
  }
}
