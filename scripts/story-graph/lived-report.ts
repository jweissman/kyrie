import { KeptLives, type KeptLife } from './kept-lives';
import { LivedChecks } from './lived-checks';

// The kept traces held to their worlds' graphs, told: what each came to and what its graph missed of it, then, of each
// world, its three counts side by side (LivedChecks.counts). Nonzero where anything was missed.
export class LivedReport {
  static async main(names: readonly string[]): Promise<number> {
    const lives: KeptLife[] = [];
    let missed = 0;
    for (const name of names.length ? names : KeptLives.names()) {
      const kept = await KeptLives.of(name), all = new LivedChecks(kept.graph).misses(kept.life);
      lives.push(kept); missed += all.length;
      console.log(`${name}: ${kept.life.places.size} places, ${kept.life.acts.size} acts, ${kept.life.learnt.size} facts; `
        + `${all.length} missed`);
      for (const m of all) { console.log(`  ${m.kind} ${m.id}: ${m.why}`); }
    }
    for (const graph of new Set(lives.map(l => l.graph))) {
      const of = lives.filter(l => l.graph === graph), counts = new LivedChecks(graph).counts(of.map(l => l.life));
      console.log(`\n${of.map(l => l.name).join(', ')}:`);
      for (const [kind, c] of Object.entries(counts)) {
        console.log(`  ${kind}: possible ${c.possible}; signposted before arrival ${c.signposted ?? 'not asked'}; met ${c.met}`);
      }
    }
    return missed ? 1 : 0;
  }
}
