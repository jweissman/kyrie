import type { GlancePage } from './glance-page';
import type { Promoted } from './glance-types';
import { PlayerFrame } from './player-frame';

// The whole words of what each act is led for, as the world names the choice ("Ask Ebba about a lesson", where her
// talk's row says "Ask about a lesson"): the engine's to say, so that every client calls a talk led for it by what it
// does (TB-01, Doable.called), not the runner by the world's names and the page by its own (MT-18).
export class LedWords {
  static with({ campaign }: Pick<GlancePage, 'campaign'>, acts: Promoted[]): Promoted[] {
    if (!acts.some(a => a.for || a.inside?.length)) { return acts; }
    const names = PlayerFrame.of(campaign).names;
    return acts.map(a => {
      const led = [a.for, ...(a.inside ?? []).map(i => i.command)].filter((c): c is string => !!c && names.has(c));
      return led.length ? { ...a, words: Object.fromEntries(led.map(c => [c, names.get(c)!])) } : a;
    });
  }
}
