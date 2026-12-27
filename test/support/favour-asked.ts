import type { Offered, Runner, Said } from '../../src/cli/runner';
import type { CampaignEvent } from '../../src/record';
import type { HonestPlayer } from './honest-player';

// What answers one who goes with the company and has asked a favour of it (OR-11135), the first of its answers, as the
// page leads them, and never the question that may be put about it first (OR-12410). A kept walk with somebody along
// answers there, as a player would: left, it comes back on them.
export class FavourAsked {
  static answer<Row extends Pick<Offered, 'id' | 'does'>>(rows: readonly Row[]): Row | undefined {
    return rows.find(o => /favour(?:town|road|indoors)__(?!question_)/.test(o.does ?? o.id));
  }
  // Answered so, where the turn just said led with it; and whether it was.
  static async answered(r: Runner, said?: Said | { error: string }): Promise<boolean> {
    const asked = !said || 'error' in said ? undefined : this.answer(said.offer.primary);
    if (asked) { await r.ask(JSON.stringify({ act: asked.id })); }
    return !!asked;
  }
  // Answered so, by a player who acts by commands, where what has just come to pass has a favour asked in it.
  static async put(came: readonly Pick<CampaignEvent, 'perceptions'>[], commands: () => string[],
    act: (id: string) => Promise<unknown>): Promise<void> {
    if (!came.some(e => e.perceptions?.some(p => /favour(?:town|road|indoors)__asking$/.test(p.id)))) { return; }
    const asked = this.answer(commands().map(id => ({ id })));
    if (asked) { await act(asked.id); }
  }
  // And by a player who follows the page until something is so, where a favour asked stands beside the aim's step (it
  // never leads in its place): answered with the first of its answers, and the page followed again.
  static async along(p: HonestPlayer, done: () => boolean, most: number): Promise<boolean> {
    for (let i = 0; i < most && !done(); i++) {
      const asked = p.glanced.glance.acts.find(a => a.why === 'favour')?.command;
      if (asked) { p.log.push(`  answers: ${asked}`); await p.glanced.perform(asked); } else { await p.until(done, 1); }
    }
    return done();
  }
}
