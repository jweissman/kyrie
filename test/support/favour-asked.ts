import type { Offered, Runner, Said } from '../../src/cli/runner';
import type { CampaignEvent } from '../../src/record';

// What answers one who goes with the company and has asked a favour of it (OR-11135), the first of its answers, as the
// page leads them. A kept walk with somebody along answers there, as a player would: left, it comes back on them.
export class FavourAsked {
  static answer<Row extends Pick<Offered, 'id' | 'does'>>(rows: readonly Row[]): Row | undefined {
    return rows.find(o => /favour(?:town|road|indoors)__/.test(o.does ?? o.id));
  }
  // Answered so, where the turn just said led with it.
  static async answered(r: Runner, said?: Said | { error: string }): Promise<void> {
    const asked = !said || 'error' in said ? undefined : this.answer(said.offer.primary);
    if (asked) { await r.ask(JSON.stringify({ act: asked.id })); }
  }
  // Answered so, by a player who acts by commands, where what has just come to pass has a favour asked in it.
  static async put(came: readonly Pick<CampaignEvent, 'perceptions'>[], commands: () => string[],
    act: (id: string) => Promise<unknown>): Promise<void> {
    if (!came.some(e => e.perceptions?.some(p => /favour(?:town|road|indoors)__asking$/.test(p.id)))) { return; }
    const asked = this.answer(commands().map(id => ({ id })));
    if (asked) { await act(asked.id); }
  }
}
