import { KeyedReads, WorldReads, type World, type WorldRule } from '../lang/index';
import { CampaignTick } from './campaign-tick';
import { KeptGroundings, type Given } from './kept-groundings';
import { RuleWakes } from './rule-wakes';

// The full evaluator beside the incremental one (OR-1436, OR-1700): while it is on, every rule passed over unsolved
// (asleep in a pass, nothing it is held on written, the part it is held on failing still) is solved afresh, and every
// schema's grounding given as kept is grounded afresh, each apart from any reading under way; any difference is
// thrown, saying what the result kept depends on (its keys), why it was passed over (those of its keys written since:
// none), and what the full computation gave. A spec's or a debugging run's, never play's: each check is a whole
// solving. What it counts (checked) is how many results it held to the full computation.
export class ReadsOracle {
  static checked = { rules: 0, groundings: 0 };
  static on(): void {
    this.checked = { rules: 0, groundings: 0 };
    CampaignTick.oracle = this.rule.bind(this);
    KeptGroundings.oracle = this.grounding.bind(this);
  }
  static off(): void { CampaignTick.oracle = undefined; KeptGroundings.oracle = undefined; }
  static async during<T>(play: () => Promise<T>): Promise<T> {
    this.on();
    try { return await play(); } finally { this.off(); }
  }
  private static rule(rule: WorldRule, world: World, why: string): void {
    this.checked.rules++;
    const fresh = WorldReads.apart(() => CampaignTick.solved(rule, world)).value;
    if (!fresh.length) { return; }
    const filed = RuleWakes.of(world.module).why(rule, world);
    throw new Error(`ReadsOracle: rule ${rule.id} passed over (${why}), held on ${this.said(filed?.keys)}, `
      + `written since ${this.said(filed?.woken)}; afresh it holds for ${JSON.stringify(fresh[0]![1])}`);
  }
  private static grounding(world: World, { actor, schema, kept, ground, why }: Given): void {
    this.checked.groundings++;
    const fresh = WorldReads.apart(ground).value.map(o => o.id), had = kept.map(o => o.id);
    if (fresh.length === had.length && fresh.every((id, i) => id === had[i])) { return; }
    throw new Error(`ReadsOracle: ${schema.id} for ${actor ?? '(anyone)'} given as [${had.join(' ')}] (${why}); `
      + `afresh [${fresh.join(' ')}]`);
  }
  private static said(keys: readonly string[] | undefined): string {
    return keys?.length ? keys.map(k => KeyedReads.said(k)).join(' ') : 'nothing';
  }
}
