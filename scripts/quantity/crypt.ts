import type { PlaySession } from '../../src/session/play-session';
import { Journey } from '../../src/session/journey';
import { QuantityCaution } from './caution';
import type { Delver } from './descending';
import type { Stager } from './staging';

// What the crypt is cleared with (QuantityExpeditions): a delver's acts, the way between places, and what lies about
// taken up (gather).
export type Clearer = Delver & Stager
  & { gather(s: PlaySession, ids: readonly string[], tried: Set<string>): string | undefined };
// The crypt under the village's church (DR-510), cleared before the deep by a company that has been told it may keep
// all it carries out of there, and has never been in its vault. The first expedition goes by the page's gold, which
// leads most lives through the crypt; a life come about a debt goes down by the old woods instead, and the careful
// player, who after that goes only on from the stair, had never looked in: on each of the four seeds the purse is read
// over, the debt's life had left 119 to 162 coin lying under the church on all three of its trips, and one had come
// home from its second with 19 (OR-12263, 29 December).
export class QuantityCrypt {
  static readonly mouth = 'region__s1_crypt';
  static readonly vault = 'region__s1_crypt_vault';
  static readonly steps = 24;
  // Told of it by whoever keeps the church, and never yet in the vault, as the page's own aim has it (village.kyrt's
  // crypt_go).
  static untouched(s: PlaySession): boolean {
    const w = s.campaign.world, told = `${this.mouth}_told`;
    return w.related('knows', 'party').some(r => r.args[1] === told)
      && !w.test({ kind: 'call', name: 'been', args: ['party', this.vault] });
  }
  static async clear(s: PlaySession, d: Clearer): Promise<void> {
    if (!this.untouched(s)) { return; }
    await d.walk(s, this.mouth);
    const tried = new Set<string>();
    for (let i = 0; i < this.steps && d.standing(s) && d.here(s).startsWith(this.mouth); i++) {
      const id = this.next(s, d, tried);
      if (!id || !await d.act(s, id)) { return; }
      tried.add(id);
    }
  }
  // Whoever is there fought, where the company's reckoning says it would not fall; a light lit in the dark; what lies
  // about taken up; else on toward the vault.
  private static next(s: PlaySession, d: Clearer, tried: Set<string>): string | undefined {
    const ids = d.ids(s), w = s.campaign.world;
    const foe = ids.find(id => id.startsWith('attack(') && !QuantityCaution.mortal(s, QuantityCaution.band(id)));
    const light = w.test({ kind: 'call', name: 'benighted', args: ['party'] })
      ? ids.find(id => id.startsWith('light_item(')) : undefined;
    return foe ?? light ?? d.gather(s, ids, tried) ?? this.on(s, d, ids);
  }
  private static on(s: PlaySession, d: Clearer, ids: readonly string[]): string | undefined {
    if (d.here(s) === this.vault) { return undefined; }
    const [leg] = Journey.way(s.campaign.world, d.here(s), this.vault), go = leg && `go(${leg[0]},${leg[1]})`;
    return go && ids.includes(go) ? go : undefined;
  }
}
