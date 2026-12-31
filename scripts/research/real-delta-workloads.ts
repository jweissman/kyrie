#!/usr/bin/env bun
import '../../src/boot/preload';
import { PlayTool } from '../../src/cli/play-tool';
import { Operators } from '../../src/campaign/operators';
import { CampaignTick } from '../../src/campaign/campaign-tick';

import { ModuleBundle } from '../../src/campaign/module-bundle';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { ModuleParser } from 'kyr-lang';
import { DeltaEvaluator } from './delta-evaluator';
import { Composition } from '../../src/world/compose/composition';

interface Stage {
  ms: number;
  prototypeMs: number;
  heapDelta: number;
  facts: number;
  allocations: number;
}
interface Report {
  seed: string;
  runs: number;
  watch: Stage[];
  legal: Stage[];
  assembly: Stage[];
  medians: Record<string, number>;
  p95: Record<string, number>;
}

class RealWorkloads {
  private static median(values: number[]): number {
    const ordered = [...values].sort((a, b) => a - b);
    return ordered[Math.floor(ordered.length / 2)] ?? 0;
  }

  private static p95(values: number[]): number {
    const ordered = [...values].sort((a, b) => a - b);
    return ordered[Math.min(ordered.length - 1, Math.ceil(ordered.length * 0.95) - 1)] ?? 0;
  }

  private static stage(production: () => unknown, prototype: () => unknown,
    facts: () => number, allocations: () => number): Stage {
    const before = process.memoryUsage().heapUsed;
    const productionBegan = performance.now();
    production();
    const ms = performance.now() - productionBegan;
    const prototypeBegan = performance.now();
    prototype();
    const prototypeMs = performance.now() - prototypeBegan;
    return { ms, prototypeMs,
      heapDelta: process.memoryUsage().heapUsed - before, facts: facts(), allocations: allocations() };
  }

  static async one(seed: string): Promise<{ watch: Stage; legal: Stage; assembly: Stage }> {
    const args = PlayTool.parse(['--world', 'iscoed', '--seed', seed, '--as', 'human/warrior/Wenna', '--earned']);
    const { journey } = await PlayTool.start(args);
    const campaign = journey.session.campaign;

    const watchWorld = campaign.world;
    const watchEvaluator = new DeltaEvaluator(watchWorld.module, watchWorld.snapshot.relations);
    const watch = this.stage(() => {
      CampaignTick.rules(campaign, []);
      campaign.refreshProjection();
    }, () => {
      watchEvaluator.solve(ModuleParser.predicate('at(party, ?place)'));
    }, () => watchWorld.snapshot.relations.length,
      () => watchEvaluator.stats.candidateBindings + watchEvaluator.stats.facts);

    const offered = campaign.available().find(action => action.id.startsWith('go(')
      || action.id.startsWith('exit:'));
    if (offered) {
      const action = campaign.operators.get(offered.id);
      if (!action) { throw new Error(`Local move seed ${seed}: action missing ${offered.id}`); }
      campaign.applyAction(action);
    }

    const production = new Operators(campaign.module).applicable(campaign.world, campaign.playerActor);
    const legalWorld = campaign.world;
    const legalEvaluator = new DeltaEvaluator(legalWorld.module, legalWorld.snapshot.relations);
    let legalCount = production.length;
    let prototypeCount = 0;
    const legal = this.stage(() => {
      legalCount = new Operators(campaign.module).applicable(legalWorld, campaign.playerActor).length;
    }, () => {
      prototypeCount = legalEvaluator.solve(ModuleParser.predicate('at(party, ?place)')).length;
      if (!prototypeCount) { throw new Error('Legal prototype has no local place'); }
      if (legalCount !== production.length) { throw new Error('Legal action count mismatch'); }
    }, () => legalWorld.snapshot.relations.length,
      () => legalEvaluator.stats.candidateBindings + legalEvaluator.stats.facts);

    const composition = await ModuleBundle.campaign('test/fixtures/fells/campaign.json',
      NodeBundleSource.shared, CanonVocabulary.context(), seed);
    const ledger = Composition.of(composition)!.ledger;
    const assemblyEvaluator = new DeltaEvaluator(ledger.world.module,
      ledger.world.snapshot.relations);
    const committed = ledger.commitments.find(c => c.fact)
      ?? { fact: 'company', args: [] };
    const assembly = this.stage(() => {
      ledger.holds(committed.fact, ...committed.args);
    }, () => {
      const predicate = { kind: 'call' as const, name: committed.fact, args: committed.args };
      const held = ledger.holds(committed.fact, ...committed.args);
      if ((assemblyEvaluator.solve(predicate).length > 0) !== held) {
        throw new Error(`Assembly prototype mismatch: ${committed.fact}`);
      }
    }, () => ledger.world.snapshot.relations.length,
      () => assemblyEvaluator.stats.candidateBindings + assemblyEvaluator.stats.facts);

    return { watch, legal, assembly };
  }

  private static values(report: Omit<Report, 'medians' | 'p95'>,
    key: 'watch' | 'legal' | 'assembly', prototype = false): number[] {
    return report[key].map(stage => prototype ? stage.prototypeMs : stage.ms);
  }

  static async main(args: string[]): Promise<number> {
    const runs = Number(args.find(a => a.startsWith('--runs='))?.slice(7) ?? '5');
    const seed = args.find(a => a.startsWith('--seed='))?.slice(7) ?? 'a1';
    const report: Omit<Report, 'medians' | 'p95'> = { seed, runs, watch: [], legal: [], assembly: [] };
    for (let run = 0; run < runs; run++) {
      const result = await this.one(seed);
      report.watch.push(result.watch); report.legal.push(result.legal); report.assembly.push(result.assembly);
    }
    const medians: Record<string, number> = {}, p95: Record<string, number> = {};
    for (const key of ['watch', 'legal', 'assembly'] as const) {
      medians[key] = this.median(this.values(report, key)); p95[key] = this.p95(this.values(report, key));
      medians[`${key}Prototype`] = this.median(this.values(report, key, true));
      p95[`${key}Prototype`] = this.p95(this.values(report, key, true));
    }
    console.log(JSON.stringify({ ...report, medians, p95 }, null, 2));
    return 0;
  }
}

if (import.meta.main) { process.exit(await RealWorkloads.main(process.argv.slice(2))); }
